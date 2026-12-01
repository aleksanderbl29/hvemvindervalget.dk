# Candidate A: R run-length filter with Stan calibration

Research proposal only. No runtime implementation or production replacement is authorized by this document.

## Usage (caller's view)

The caller asks for national support as known on a date. The module returns joint party-share draws, summaries, and diagnostics. It owns calendar construction, observation validation, run-length inference, and mixture sampling. These are proposed R call sites, not executable additions:

```r
# Historical evaluation: train on closed cycles before a held-out cycle.
calibration <- calibrate_poll_filter(training_archive, training_spec, seed = 42L)
held_out <- estimate_poll_average(held_out_archive, calibration,
	as_of = as.Date("2022-10-20"), seed = 42L)

# Daily research target: immutable inputs, explicit cutoff, no database writes.
current <- estimate_poll_average(poll_archive, calibration,
	as_of = run_date, seed = 42L)
current$summary
current$diagnostics

# Replay uses the same operation, not a second incremental-update API.
replay <- lapply(cutoffs, function(day) {
	estimate_poll_average(poll_archive, calibration, as_of = day, seed = 42L)
})
```

`current$draws` describes latent current support. It is not an election-day forecast, poll prediction, or seat distribution. A changepoint diagnostic is evidence of a statistical regime change under the model, not evidence of a political cause.

## Problem and repository grounding

`pipeline/R/polls.R::weight_poll()` currently weights percentage observations by `sqrt(n) * 2^(-age_days / 14)`, using `Sys.Date()`, and writes `weighted_poll` to the database. Each party is averaged separately. Its input is the bound poll history, with no explicit recent-cycle restriction in this function. Half-life 14 is set in `pipeline/_targets.R`.

The separate forecast prepares a 365-day window anchored to `election_day`, selects segment `all`, fills absent party rows with zero, floors shares, normalizes, and forms ALR observations. `get_forecast_parties()` places reference party A last when available. `model.R` supplies a repaired election-swing correlation matrix, floors sample sizes to 100, and runs Stan. `denmark_election_model.stan` uses a correlated daily ALR random walk, centered pollster effects, and independent coordinate observation variances `sigma_obs[k]^2 + 1/n_eff`. Its final-day softmax is the election forecast. This smoother must not supply future-conditioned latent support to an online backtest.

`national_prior.R` builds means, scales, and correlations from election results and historical house effects. It has no as-of argument. Reusing its full-data output in a historical replay would leak later elections and estimates. ADR 0003 also says that existing correlation weights lack recovered validation evidence. They are not automatically calibrated priors for this proposal.

The current poll contract retains only `poll_date`, not publication, first availability, fieldwork intervals, or source revision identity. Election assignment uses that date. Those omissions limit what can be proved from the existing archive.

## Shape and data contracts

Keep one public module, proposed `pipeline/R/poll_filter.R`, with two operations. Stan owns offline continuous-parameter calibration in a separate proposed `pipeline/stan/poll_filter_calibration.stan`. The R module owns the observation model and recursion specification used to check the Stan likelihood. It exposes neither mutable checkpoint state nor individual run updates. This concentrates policy per boundary-discipline and minimizes reader load.

Proposed signatures, in Markdown only:

```r
calibrate_poll_filter <- function(training_archive, training_spec, seed) {
	stop("not implemented") # returns PollFilterCalibration
}
estimate_poll_average <- function(poll_archive, calibration, as_of, seed) {
	stop("not implemented") # returns PollAverage
}
```

R classes provide contracts, not compile-time guarantees. Constructors internal to the module validate the following invariants once:

- `PollArchive` has stable `poll_id`, `revision_id`, source identity, pollster, segment, positive respondent count, units, party cells, `published_at`, `first_seen_at`, and nullable fieldwork start and end. It retains revisions instead of overwriting them. Availability is the later of publication and first observation for operational replay. A separately labeled historical-publication replay may use a verifiable publication archive. Neither invents a historical first-seen timestamp from today's import.
- `PartyBasis` fixes ordered party codes, reference, residual Other, electorate denominator, and eligibility interval for one evaluation epoch. Its hash travels with calibration and output. New parties require an explicit basis transition and replay, never a silent extra coordinate.
- `TrainingSpec` fixes disjoint training cycles, cutoff, online start day, party basis, date policy, priors, candidate settings, and held-out folds. No `Sys.Date()` or election horizon hides inside the filter.
- `PollFilterCalibration` contains joint draws of all static parameters, draw weights, training cutoff, eligible pollster identities, basis hash, model version, training data hash, and sampling diagnostics. Unknown pollsters receive persistent hierarchical bias draws, shared across their polls, not a new independent bias for every observation.
- `PollAverage` contains `as_of`, provenance hashes, joint draws keyed by draw and party, marginal means and intervals in fractions, daily run probabilities, reset probabilities, predictive scores, exclusions, parameter effective sample size, and any discarded run mass. All party draws sum to one. Quantiles need not sum to one.

The archive boundary deduplicates respondent samples across sources and revisions, selects `all`, and records rejection reasons. Count `n` once per poll, never once per party. Identical date, pollster, and sample size do not establish identity. A revision replaces the previous version only after its availability time and triggers deterministic replay.

Missing parties are not zero. For the first research version, admit only complete compositions with a documented residual Other and positive, unrounded underlying proportions where available. An explicit rounded zero uses a fixed declared floor followed by closure, labeled an observation approximation. Reject unexplained omissions, totals outside a declared rounding tolerance, missing reference shares, invalid `n`, and subgroup-only polls. Do not renormalize the observed subset into a whole electorate. Later support for partial or censored compositions needs a marginalized or rounding-interval likelihood, which forfeits simple Gaussian conjugacy. Structural absence before party formation requires an epoch-specific basis, not an epsilon pseudo-observation.

This is a deep interface: callers choose an information cutoff; the module hides likelihood construction and inference. Poll providers still own source metadata. `targets` owns scheduling and persistence. A future publishing adapter owns database writes. There is one estimator entry point, one party basis per epoch, and no competing checkpoint writer. These choices address the architect red flags for split ownership, hand-synced party lists, and temporal decomposition.

## Statistical model and exact conditional recursion

The following is a proposed Gaussian release-day model. Its equations are the candidate's derivation, not a claim that the current forecast implements BOCPD. Run-length marginalization follows the approach in [Adams and MacKay, 2007](https://arxiv.org/abs/0710.3742). That paper treats independent segment parameters and mixes predictions over possible run lengths. Here a run counts calendar days, not polls, and reset occurs before the day's observations.

For K parties including Other, let D = K - 1 and `z_i[k] = log(p_i[k]/p_i[K])`. Conditional on static calibration parameters θ, define:

\[
C_t\sim\operatorname{Bernoulli}(h),\quad h=1-\exp(-\lambda),\quad
\mu_t=\begin{cases}\mu_{t-1}&C_t=0\\
u_t,\ u_t\sim N_D(m_0,V_0)&C_t=1.\end{cases}
\]

`lambda` is a daily rate, so mean regime duration is `1/h` days. Initialize the first calendar day's level with the same reset prior, without reporting a detected change. θ includes λ, m₀, positive-definite V₀, shared pollster effects b, and observation covariance parameters. Pollster ALR effects have hierarchical Gaussian shrinkage and a fixed training-universe sum-to-zero identification constraint. A changing roster must not recenter every bias each day.

For the batch Bₜ of polls available that day:

\[
z_i=\mu_t+b_{j(i)}+\epsilon_i,\qquad
\epsilon_i\sim N_D(0,R_i),\qquad
R_i=\Omega+\kappa C/n_i.
\]

Ω and C are positive-definite matrices and κ is positive, all fixed conditional on θ. Fix the scale of C, for example `trace(C)=D`, to identify κ. This is a calibrated Gaussian error model for reported log ratios. It is not the exact multinomial sampling covariance and does not make `n` an effective independent sample count. Ω captures a poll-level noise floor. Conditional independence across polls assumes no shared respondents or shared errors beyond b. Overlapping panels and coordinated releases violate it; deduplicate samples and stress-test residual correlation rather than silently multiply their evidence.

Stack bias-adjusted observations as yₜ, with Aₜ a vertical stack of D-dimensional identity matrices and Rₜ block diagonal in Rᵢ. Given a Gaussian branch prior `N(m,V)`, its integrated likelihood and posterior update are:

\[
L_t(m,V)=\phi(y_t;A_tm,R_t+A_tVA_t^\top),
\quad V^+=(V^{-1}+A_t^\top R_t^{-1}A_t)^{-1},
\quad m^+=V^+(V^{-1}m+A_t^\top R_t^{-1}y_t).
\]

Use Cholesky solves rather than explicit inverses. With no polls, L = 1 and the update is identity. Assimilate every day's batch under one shared change indicator. A joint batch likelihood is invariant to poll ordering; running a hazard transition for each same-day poll is a different model.

Let wₜ₋₁(r) be normalized conditional run probabilities and mᵣ,Vᵣ their Gaussian level posteriors. With r = 0 meaning a reset immediately before today's batch:

\[
\widetilde w_t(0)=L_t(m_0,V_0)\sum_r h\,w_{t-1}(r),\qquad
\widetilde w_t(r+1)=L_t(m_r,V_r)(1-h)w_{t-1}(r),
\]

\[
Z_t=\sum_s\widetilde w_t(s),\qquad w_t(s)=\widetilde w_t(s)/Z_t.
\]

Store the reset branch's Gaussian posterior after updating m₀,V₀ with Bₜ. Update each growth branch with its own prior. Work in log space. Conditional on θ, this recursion is exact for the stated model with no pruning. Because each reset has an independent level, prior paths that reset today can merge into one branch.

Advance through every empty day. Reset risk then accumulates with survival `exp(-lambda * gap_days)`. A one-step gap approximation that allows only one reset location loses the distribution of last-reset dates. Daily iteration preserves it. Constant-level segments do not diffuse during a long gap; the mixture instead moves toward the reset prior. This can pull the mean toward historical support without new data. It is a substantive model risk, not merely numerical behavior.

The constant-hazard reset trap depends on indexing. If one computes both growth and reset using the same old-run predictive likelihood and then resets *after* observing today's poll, normalized reset mass equals h identically. It cannot be presented as a data-driven surprise detector. The proposed before-observation reset uses the reset prior's predictive likelihood on the reset branch, so wₜ(0) can respond to the batch. Empty-day reset probability conditional on θ remains h, as it should. Define any recent-change statistic explicitly, such as `P(r_t < 7 | data)`; do not mix the two conventions.

This estimate is an adaptive average in ALR space. Within a regime, precision-weighted observations accumulate; reset probability controls how much older evidence survives. Large `n` eventually encounters the Ω floor. There is no universal scalar poll weight, fixed half-life, or equivalence to the current square-root sample weighting. Separate univariate party filters would discard compositional dependence.

## Time, fieldwork, and uncertainty

Use a fixed Europe/Copenhagen end-of-day information cutoff and derive calendar dates from timestamps consistently. Exclude unavailable revisions before constructing batches. Election dates neither define the current average's time axis nor select future poll windows.

The conjugate model above treats each release as measuring release-day support. That is an explicit approximation. Real fieldwork measures an interval, and polls released together may refer to different earlier periods. Retain fieldwork metadata, report lag distributions, and test exclusion by lag. Moving a late release back into an already published historical estimate leaks information. A fieldwork-correct model would observe a weighted average of daily simplex support over the interval, conditional on availability. That couples old latent states and regime boundaries and needs a delayed-observation particle filter or offline refit. It is not an exact extension of the small Gaussian sufficient statistics above. If lag sensitivity changes substantive conclusions, reject this first version.

Draw θ, run length, and a Gaussian level conditional on both, then apply a numerically stable inverse ALR to every draw. Summaries integrate within-run, between-run, house-effect, and calibration uncertainty. The softmax of the mean ALR is not the mean party share. Poll predictions add observation noise and pollster effects; current-support intervals do not. Shared biases preserve dependence across repeated polls. Common industry bias remains unidentified by poll agreement and needs external calibration or an explicitly stated limitation.

## Stan calibration and the static-draw risk

Prefer a separate calibration model fitted to closed, disjoint historical cycles using the same Gaussian observation model and run-length marginal likelihood. Stan cannot sample discrete parameters directly; a finite discrete process must be marginalized. See the [Stan guide on latent discrete parameters](https://mc-stan.org/docs/stan-users-guide/latent-discrete.html). Accumulate `sum(log(Z_t(theta)))` within each training cycle, restarting its latent level at the cycle boundary. Use hierarchical priors for house effects and regularizing priors for hazard, reset spread, and noise. Check that the data distinguish them. The existing daily-RW forecast fit can inform prior sensitivity, but its draws are not calibration draws for this different model.

For joint training draws θₘ with initial weights a₀ₘ, run one conditional filter per draw. New online data also update θ:

\[
a_{tm}\propto a_{t-1,m}Z_t(\theta_m),\qquad
p(\mu_t\mid B_{1:t},\text{training})\approx
\sum_m a_{tm}\sum_r w_{tm}(r)N(m_{tmr},V_{tmr}).
\]

This is sequential importance reweighting on a static finite support. The conditional recursion is exact; the joint posterior is only a Monte Carlo approximation. Weights can collapse, and no observation can move a particle outside training support. Monitor `1/sum(a_tm^2)` and largest weight. Resampling identical static draws does not restore missing parameter support. A failed threshold marks the estimate unsuitable until a new disjoint calibration or full joint refit and replay replaces it. Do not quietly return narrow intervals.

Keeping θ weights equal is a deliberate modular or cut approximation, not the posterior of the joint model. Reweighting by a plug-in level likelihood instead of integrated Zₜ is also incoherent with the stated model. Training data must never be re-assimilated after using their posterior as an online prior. Training ends before the online epoch starts, whose initial level is independently drawn from the specified reset prior. Calibrating on a current partial run instead would require its joint posterior over θ, level, and run state, not independent parameter draws paired with a fresh level.

For leakage-safe evaluation, use outer held-out election cycles, with calibration and setting selection restricted to earlier cycles and inner rolling cutoffs. Rebuild party membership, election-result priors, source versions, and house effects available at each cutoff. If historical availability cannot be recovered, label the exercise retrospective and do not claim operational performance. Score the next available batch before assimilation. Held-out election outcomes can test eventual forecast extensions but must not tune the same fold's current-support estimator. Sparse elections do not identify daily changepoints by themselves.

## Targets and environment integration

Proposed research dependencies are `poll_archive + training_spec -> filter_calibration`, then `poll_archive + filter_calibration + run_date -> adaptive_poll_average`, then summaries and diagnostic artifacts. Historical folds branch independently with immutable outputs. The calibration target depends on a frozen training manifest, not daily incoming polls. Each as-of output replays from the declared start, which is idempotent under retries and revisions. Caching later must preserve the same result and single-writer ownership.

Do not feed the existing side-effecting `bind_polls()` or `weight_poll()` into historical replay as a data adapter. They upload data, and the former drops availability metadata and filters relative to an election. Archive ingestion must preserve raw metadata before those transformations. Keep the existing weighted average as a labeled research comparator during evaluation. A later adoption would give the published average one owner. The election forecast continues to consume raw polls, never the adaptive average as additional independent evidence from those same polls.

`pipeline/renv.lock` records R 4.5.2, cmdstanr 0.9.0.9000, posterior 1.6.1, targets 1.11.4, and stantargets 0.1.2.9000. No BOCPD dependency is needed for the proposed small R recursion. The repository flake currently provides only Node.js 24 and PNPM 10. `pipeline/.Rprofile` activates renv; the Dockerfile installs packages but does not establish the locked R and CmdStan toolchain. Before implementation checks, extend the existing development environment with the required R, compiler, system libraries, and pinned CmdStan, and restore renv through it. Do not substitute a global R or modify the environment during this research-only task.

## Alternatives considered

- Extend the existing Stan daily random walk with robust innovations or switching volatility. This keeps fieldwork-aware latent trajectories and uncertainty in one model and may fit gradual drift better. It hides more statistical complexity from R callers, but needs full historical refits or a more complex marginalized switching process. Prefer it if BOCPD gives no held-out benefit or release lag invalidates the conjugate filter.
- Put the entire marginalized run-length model in Stan and refit each day. This avoids static-particle support collapse and retains joint parameter inference behind a small interface. It duplicates repeated fitting work and still requires the same observation and calendar choices. It is the reference for checking the R approximation, and a credible production alternative if computation is acceptable.
- Use an R switching-state particle filter with interval observations and within-regime drift. This handles fieldwork and gradual change more naturally. It hides a larger state space and exposes particle degeneracy, rejuvenation, and additional tuning to maintainers. Choose it only if lag or drift failures justify that burden.
- Keep the fixed 14-day half-life average. It has the smallest maintenance cost and is the required baseline. It exposes a fixed recency policy and supplies no coherent joint uncertainty or house-effect correction. A simpler robust state-space average is also a serious baseline before accepting changepoint complexity.

## Tradeoffs accepted

We accept piecewise constant release-day support in exchange for analytic per-run updates. We accept finite calibration support in exchange for online R updates, provided its failure diagnostics gate use. We accept replay cost in exchange for deterministic revision handling and no mutable shared checkpoint. The exact unpruned filter needs O(T) run states per calibration draw and O(T²) total run updates over T days, apart from matrix costs. Any cap, pruning, or Gaussian branch merging changes the approximation and must report its effect.

## Acceptance plan

Before adoption, require these checks against the actual estimator:

1. On a short synthetic multivariate calendar, enumerate every changepoint path and compare joint likelihood, run probabilities, Gaussian moments, and simplex draws with the recursion. Compare R and Stan conditional log likelihoods at fixed θ. Exercise both reset conventions to catch the constant-hazard trap.
2. Verify identical output under within-day poll permutations, duplicate input replay, and unchanged revision replay. Verify that a future release cannot change an earlier as-of estimate. Exercise empty calendars, long gaps, late revisions, new pollsters, missing parties, rounded zeros, and basis mismatches.
3. Simulate stable support, abrupt shifts, gradual drift, house-only changes, outliers, and dependent releases. Evaluate coverage, false alarms, detection delay, and lag sensitivity. A single unusual poll must not be assumed to establish a shared political change.
4. In held-out cycles, compare prequential log scores, predictive interval calibration, and support stability against the 14-day average with a separately fitted predictive error model and a robust daily-state baseline. Current latent truth is unobserved; next-poll prediction and simulated coverage answer different questions. Predeclare noninferiority margins and alert tolerances on training folds before opening outer folds.
5. Compare the weighted-draw approximation with full joint refits on selected prefixes. Require no unresolved parameter-weight collapse. If pruning is introduced, compare with unpruned results and record discarded mass and changes to intervals. Record actual wall time and memory under the supported environment before making performance claims.

Reject adoption if availability cannot support the intended claim, lag sensitivity is material, intervals under-cover, or the simpler baseline performs as well within the predeclared margin. No results or speedups are claimed here.

## Synthesis decision, open questions, and next step

This is independent candidate A, with no cross-candidate synthesis performed. Its recommendation is the R filter with matched Stan calibration because callers get one deterministic current-support operation while inference remains inspectable.

Can source history establish publication and revision availability? How much fieldwork delay is tolerable for the current-support use case? Can training cycles distinguish hazard from outlier noise and changing house effects? These questions determine whether the Gaussian release-day approximation is viable.

If selected after research review, first build a tiny enumerated-calendar reference and the availability-preserving archive contract, then validate the conditional recursion before fitting real calibration data.
