# BOCPD for multiparty poll aggregation

Research checked on 2026-11-30 against primary papers, official Stan documentation, CRAN records, and package source. Scope is research and design. No implementation or dependency selection is implied. Mathematical consequences and proposed adaptations below are identified separately from source claims.

This note describes the pipeline at the start of the investigation. Subsequent R and Stan execution results are in [the feasibility experiment](bocpd-experiment.md). The user subsequently requested the [expanded Nix environment](../development.md).

## Finding

Adams–MacKay Bayesian online changepoint detection is a useful candidate for sequential evidence about changes in polling distributions. Applying it to latent Danish voting intention requires a polling observation model, a calendar-time convention, and joint uncertainty over parties and polling bias. A univariate detector on published percentages does not supply those pieces.

The immediate design constraint is that, under the paper's indexing and a constant hazard, `P(run_length = 0 | data)` is exactly the hazard. Thresholding that number cannot detect surprising polls. Use an explicitly defined recent-boundary posterior, delayed inference, or a different generative convention with its own recursion.

## What the current pipeline does

These observations describe the working-tree files inspected for this note, including existing uncommitted work. The executable national model takes precedence over the older municipal-model description in `pipeline/README.md`.

- [`pipeline/_targets.R`](../../pipeline/_targets.R) builds national priors, prepares polls, calls `make_stan_data()` and `run_model()`, extracts election-day vote draws, and simulates seats. It sets a 365-day lookback and an election date of 2026-03-24. A separate `weighted_poll` target uses a 14-day half-life. BOCPD is absent.
- [`prepare_model_inputs()` in polls.R](../../pipeline/R/polls.R) keeps the selected election, `segment == "all"`, and positive nonmissing sample sizes. It creates a complete poll-party grid, replaces missing party values with zero, floors shares through `safe_party_share()`, normalizes them, and computes additive log ratios. Polls are indexed by date, pollster, segment, sample size, and election metadata rather than an upstream unique survey identifier.
- [`forecast_utils.R`](../../pipeline/R/forecast_utils.R) places party A last when available and uses that last party as the ALR denominator. There are `K - 1` coordinates for `K` parties. Party shares are floored at `5e-4` before normalization.
- [`denmark_election_model.stan`](../../pipeline/stan/denmark_election_model.stan) has a daily correlated ALR random walk and centered pollster effects. Observation coordinates are conditionally independent normals with standard deviation `sqrt(sigma_obs[k]^2 + 1/n_eff[i])`. [`make_stan_data()`](../../pipeline/R/model.R) floors `n_eff` at 100. The model does not derive a full poll-level ALR sampling covariance from multinomial shares.
- The day grid extends from the earliest selected poll to election day, including days without polls. Generated `election_day_vote` draws describe latent support at that horizon, not a newly sampled poll. [`run_model()`](../../pipeline/R/model.R) compiles through cmdstanr and samples the full supplied dataset.
- [`house_effects.R`](../../pipeline/R/house_effects.R) compares historical polls within 60 days of elections with results. [`national_prior.R`](../../pipeline/R/national_prior.R) uses historical ALR swings for priors and correlations, and historical polling RMSE for house-effect scales. These historical discrepancies also contain opinion movement and other errors.
- The selected poll schema retains one `poll_date`, not fieldwork intervals or publication timestamps. [`epinion.R`](../../pipeline/R/epinion.R) and [`verian.R`](../../pipeline/R/verian.R) feed that schema. Their dates must be traced to source semantics before defining an online chronology.

Design implications: preserve the simplex and shared party covariance, retain pollster information, and separate missing party coverage from true zero support. A new party entering the reporting universe can otherwise resemble a changepoint. Replaying the current election-day cutoff without an as-of availability cutoff would allow future polls into a historical online evaluation.

## Exact Adams–MacKay recursion

The original paper assumes independent segment parameters and observations that are i.i.d. within a segment conditional on its parameter. Its run-length filter uses a two-outcome transition, growth or reset, and integrates segment parameters through predictive distributions. Conjugate exponential-family models permit sufficient-statistic updates. See [Adams and MacKay, sections 1–2 and Algorithm 1](https://arxiv.org/pdf/0710.3742).

Use the paper's boundary-after-observation convention. State zero has an empty active segment. Let:

\[
q_{t-1}(r)=P(r_{t-1}=r\mid x_{1:t-1}),\qquad
\pi_t(r)=\int p(x_t\mid\theta)\,
p(\theta\mid x_{t-r:t-1})\,d\theta.
\]

For `r = 0`, the integral uses the segment prior and an empty history. Initialize `q_0(0) = 1` when the beginning is a known boundary. A truncated observation window need not actually begin at a boundary, so initialization is also a modeling choice.

For segment-length distribution `p_gap`, the discrete hazard is:

\[
H(a)=\frac{p_{\rm gap}(a)}{\sum_{g=a}^{\infty}p_{\rm gap}(g)}.
\]

Write the update using the previous normalized distribution. The unnormalized weights and their normalizer are:

\[
\begin{aligned}
\widetilde q_t(r+1)&=q_{t-1}(r)\pi_t(r)[1-H(r+1)],\\
\widetilde q_t(0)&=\sum_r q_{t-1}(r)\pi_t(r)H(r+1),\\
Z_t&=\sum_{j=0}^{t}\widetilde q_t(j)
    =\sum_r q_{t-1}(r)\pi_t(r),\\
q_t(j)&=\widetilde q_t(j)/Z_t.
\end{aligned}
\]

This is the normalized form of the paper's joint-message update. Update each growth branch's sufficient statistics with `x_t`. The reset branch receives the untouched prior statistics. The cumulative log evidence is `sum(log(Z_t))`. Use full predictive densities, including normalizing constants, and compute sums in log space.

### Why the constant-hazard reset probability is a trap

The following identity is an algebraic consequence of that recursion, not an empirical finding. If `H(a) = h` for every age,

\[
q_t(0)=\frac{h\sum_r q_{t-1}(r)\pi_t(r)}
{\sum_r q_{t-1}(r)\pi_t(r)}=h.
\]

The current observation scores the previous segment on both outgoing branches. The reset is the boundary after that observation, before the next one. It is not a posterior probability that the current poll was generated by a fresh regime. This remains true for a step-specific hazard `h_t` that is constant across run-length states. Pruning and numerical error can disturb the identity without turning it into a valid alarm statistic.

An unexpected observation can instead move mass from long runs to short positive runs. For a fixed observation-window size `L`,

\[
A_t(L)=\sum_{r=0}^{L-1}q_t(r)
\]

is the posterior that the latest boundary lies in the last `L` transition opportunities under this indexing. It includes the uninformative newest-boundary contribution `h`. For `L = 1`, it reduces to the trap. For calendar windows, select states by their boundary dates rather than using a fixed number of polls. This event is neither the probability of a change at one particular historical date nor a distribution over all changepoints.

A boundary *before* `x_t` is a different convention. For a constant hazard independent of the previous segment, let `m_0(x_t)` be the fresh-segment prior predictive and `m_cont(x_t)` the continuation predictive mixed over the previous run states. Then Bayes' rule gives:

\[
P(C_t=1\mid x_{1:t})=
\frac{h\,m_0(x_t)}{h\,m_0(x_t)+(1-h)m_{\rm cont}(x_t)}.
\]

This probability can react immediately because reset and continuation use different emissions. It must not be substituted for `q_t(0)` while retaining the paper's sufficient-statistic indexing. Another option is delayed inference about an earlier boundary using later observations. Report the boundary event and information cutoff explicitly.

## Predictive uncertainty is a mixture

The paper's one-step forecast averages segment predictive distributions over run lengths rather than selecting a most likely run. See [equations 1 and 11](https://arxiv.org/pdf/0710.3742).

\[
p(x_{t+1}\mid x_{1:t})=\sum_r q_t(r)\,
p(x_{t+1}\mid r,x_{1:t}).
\]

For this project, the following consequences follow from mixture probability, independently of a particular package:

- If component means and variances are `mu_r` and `v_r`, total variance is `sum(q_r * v_r) + sum(q_r * (mu_r - mu_bar)^2)`. Selecting the MAP run loses the second term. Uncertain segment parameters belong inside each component predictive.
- Draw one shared run hypothesis, then a joint vector of party support and nuisance parameters, then apply inverse ALR. Transforming a posterior mean is not the same as averaging transformed draws. Independent run choices for each party do not define a common national regime.
- A credible interval for latent support excludes new-poll sampling noise. A predictive interval for a poll includes pollster effects, sampling variation, and extra survey error. Election-day forecasts additionally require future latent movement and future changepoints through the election horizon.
- A reset prior strongly affects the forecast mixture. A broad reset can absorb an isolated outlier, while an overly concentrated reset can miss a real shift. Sensitivity to hazard, reset prior, and observation tails is part of the design assessment.

The unpruned filter keeps a growing number of run states. With fixed-cost sufficient-statistic operations, updates take linear time in the elapsed observations and quadratic total time. Keeping all historical posterior columns also takes quadratic storage. A cap or probability pruning changes the inference. Check retained mass and compare with an unpruned short-series reference before interpreting results.

## Stan and cmdstanr

Stan requires latent discrete parameters to be marginalized. The official changepoint example sums over the unknown boundary with `log_sum_exp`. cmdstanr's `$sample()` invokes Stan's MCMC algorithms. It does not add an online discrete sampler. See [Stan latent discrete parameters](https://mc-stan.org/docs/stan-users-guide/latent-discrete.html), the [explicit changepoint derivation](https://mc-stan.org/docs/2_32/stan-users-guide/change-point.html), and [cmdstanr sampling reference](https://mc-stan.org/cmdstanr/reference/model-method-sample.html).

Design options for this repository are:

1. An R run-length filter can use analytically integrated segment predictives, with historically calibrated nuisance parameters. Treating these parameters as fixed is an empirical-Bayes approximation. Carrying their posterior uncertainty requires a coherent joint update, not independently averaging each predictive and discarding the resulting parameter/run dependence.
2. A custom Stan forward recursion can marginalize run states conditional on continuous hyperparameters. Segment marginal likelihoods must integrate segment parameters or otherwise retain enough state for exact filtering. Shared unknown house effects can be sampled as continuous parameters, conditional on which the recursion must be valid. Re-running this model on each expanding prefix is batch inference at successive cutoffs, not a persistent constant-cost online update.
3. A continuous jump mixture in the existing daily random walk can marginalize jump indicators with `log_mix`. This retains latent daily support but changes the model to a jump process. It is not automatically Adams–MacKay BOCPD with independent segment parameters.

### Why the built-in HMM functions are not a direct replacement

Stan's `hmm_marginal(log_omega, Gamma, rho)` uses a fixed finite state set, state-by-time emission log densities, and one transition matrix for all transitions. `hmm_hidden_state_prob` and `hmm_latent_rng` condition on the supplied observation sequence. See the [official HMM function contracts](https://mc-stan.org/docs/functions-reference/hidden-markov-models.html).

For BOCPD, run-length support grows with time, emissions depend on the candidate segment's history, and calendar gaps can require different transitions. A fixed finite regime HMM also reuses regime-specific parameters on return to a state, whereas independent-segment BOCPD draws new parameters at a reset. A bounded run-state construction may be possible with carefully constructed emissions, but needs explicit terminal-state and history semantics. None of the built-ins resolves those choices. Full-series HMM posterior probabilities are smoothed probabilities, not historical online alarms.

## R implementations and limits

Package status below was checked on the research date. This is a targeted survey, not an exhaustive claim about CRAN.

| Package | Primary evidence | Applicability and limitation |
| --- | --- | --- |
| `ocp` 0.1.1 | [CRAN status](https://cran.r-project.org/web/packages/ocp/index.html), [package DESCRIPTION](https://raw.githubusercontent.com/cran/ocp/master/DESCRIPTION), [onlineCPD source](https://raw.githubusercontent.com/cran/ocp/master/R/onlineCPD.R) | Direct Adams–MacKay implementation for Gaussian and Poisson data. CRAN archived it on 2026-10-12 because issues were not corrected despite reminders. It supports continuation from a previous object, a hazard function, custom probability models, run-length truncation, and optional posterior storage. It is an archived reference candidate, not a current CRAN dependency recommendation. |
| `RegimeChange` 0.1.1 | [CRAN manual, bocpd and hazard entries](https://cran.r-project.org/web/packages/RegimeChange/RegimeChange.pdf) | Documents `bocpd()`, vector or matrix input, run-length posteriors, `prob_change`, and an optional run cap. `constant_hazard(lambda)` means probability per step, not mean duration. A documented probability label does not establish that it avoids the reset-probability trap. Source-level verification and a step-sequence check remain required before trusting its alarm output. |
| `bcp` 4.0.4 | [CRAN package record](https://cran.r-project.org/web/packages/bcp/index.html) | Implements Barry–Hartigan product-partition MCMC, with multivariate and graph-regression extensions. Useful as a retrospective comparator. It is not the Adams–MacKay sequential filter. |

The `ocp` [Gaussian source](https://raw.githubusercontent.com/cran/ocp/master/R/gaussian.R) computes coordinatewise Student densities and maintains coordinatewise scale statistics. Its multivariate option is not evidence of a full correlated multivariate Student observation model. The [author's vignette](https://raw.githubusercontent.com/cran/ocp/master/vignettes/introduction.Rmd) documents Gaussian, Poisson, mixed dimensions, missing-data handling, and alternative changepoint extraction rules. Those rules are different summaries of a run-length posterior, not interchangeable calibrated probabilities.

Design assessment: these packages can support reference experiments. None of the inspected interfaces establishes a complete model for pollster-specific bias, poll-specific effective sample size, overlapping fieldwork, and compositional sampling covariance. A matrix input alone does not establish those capabilities. No package was installed or executed for this note. Attempts to retrieve a `RegimeChange` implementation file at guessed source paths failed, so this note makes no source-audited correctness claim for that implementation.

## Irregular observations and polling bias

The following are proposed adaptations and checks for the repository, rather than properties supplied by the base BOCPD algorithm.

### Define calendar time and information availability

A constant hazard per poll makes an unchanged political process more likely to reset during periods with more published surveys. To express an exponential calendar-time boundary process with rate `rho` per day, the probability of at least one boundary in a gap `delta` is:

\[
h(\Delta)=1-\exp(-\rho\Delta).
\]

This follows from the exponential survival function. It describes whether a gap contains a boundary, not the number or exact time of boundaries. Collapsing a long gap into one endpoint reset loses that information. Under independent resets, the post-gap prior may still be appropriate, but exact boundary-date inference requires a calendar grid or integration over possible dates. A duration-dependent hazard must also condition on segment age.

The existing daily grid is a natural alternative. Advance the state every day and apply no observation likelihood on no-poll days. Do not turn absent surveys into zero-share data, carry-forward measurements, or independently observed interpolated averages. Keep run lengths in days when the hazard is per day.

Multiple polls on the same day should share the day's latent political state and transition opportunity. Use their joint conditional likelihood, with dependence where needed. Under a pure gap-based hazard, same-time sequential observations have zero elapsed-time hazard after the first transition. Avoid order-dependent between-poll resets.

Collect fieldwork start, fieldwork end, publication time, revision time, survey identifier, pollster, and methodology. A fieldwork interval measures support averaged over that interval. Its publication date determines availability. A midpoint approximation cannot locate a sudden shift more precisely than the fieldwork permits. Overlapping samples and repeated releases may require correlated observation errors or deduplication. Historical replay must use only releases and revisions available at its cutoff.

### Model polling changes separately from political changes

Primary evidence that this matters comes from [Shirani-Mehr, Rothschild, Goel, and Gelman, *Disentangling Bias and Variance in Election Polls*](https://sites.stat.columbia.edu/gelman/research/published/polling-errors.pdf). Their analysis of US election polls finds shared election-level bias and variance exceeding simple sampling-error calculations. Their [replication repository](https://github.com/stanford-policylab/polling-errors) supplies the data and code. This motivates modeling shared errors. Its US estimates do not calibrate Danish multiparty priors.

For this pipeline, retain partial pooling of pollster effects and consider common election error separately. Centering house effects identifies an average-pollster baseline but cannot prove that baseline equals electorate truth. A changing mix of pollsters, a method change, a sample-composition shift, or a shared nonresponse shift can all mimic an opinion changepoint. An outlier component or heavier observation tails can compete with a political-reset explanation.

For idealized multinomial proportions, a direct covariance calculation gives `Var(p_hat_k) = p_k(1-p_k)/n` and `Cov(p_hat_j, p_hat_k) = -p_j*p_k/n`. The delta method for `z_k = log(p_k/p_ref)` gives diagonal variance approximately `(1/p_k + 1/p_ref)/n` and off-diagonal covariance `1/(n*p_ref)`. These are mathematical reference calculations, not assertions about weighted survey counts. They show why the current coordinate-independent `1/n_eff` term cannot capture all sampling covariance, especially for small parties. Effective sample sizes, design effects, and extra survey error remain necessary. Rounded published percentages are not exact multinomial counts.

## Design gates before implementation

1. Specify the event to report: a boundary before the current observation, a recent calendar-window boundary, or delayed evidence for a historical date. Record both event time and detection time. Never describe constant-hazard `q_t(0)` as a learned probability of a current political change.
2. Choose a joint party observation model, treatment of incomplete party coverage, and whether resets affect support levels, slopes, innovation scales, or polling methodology. Independent segment-level resets can be implausibly large for opinion series. Compare that assumption with jumps around the previous state.
3. Establish the as-of input contract and survey identity before evaluation. The current `poll_date` schema cannot by itself prove causality or independence of poll releases.
4. Use small enumerated segmentations to validate the exact recursion, indexing, prior initialization, and evidence. Check that unpruned constant-hazard reset mass equals `h`. Test both an isolated outlier and a persistent shift. Evaluate no-change false alarms, detection delay, and sensitivity to a changing pollster mix and poll frequency.
5. Compare rolling-origin forecasts with the current daily random walk and weighted average using joint predictive scores and interval coverage. Keep nuisance estimation within each historical cutoff. Distinguish next-poll prediction, latent support estimation, and election-day prediction. Quantify approximation error from truncation before accepting speed or memory claims.

Only this research note was added. No pipeline execution, compilation, package installation, or statistical validation was performed. The repository Nix shell currently declares Node.js and PNPM, not an R/CmdStan research toolchain. Any later executable experiment needs its tools declared in the project environment before running it.
