# Candidate B: daily Stan support model with jump/quiet innovations

Research design, 2026-11-30. No runtime implementation. This is an independent whole-shape candidate for the support-today product. **It is not Adams–MacKay BOCPD**: the proposed production estimator integrates a daily innovation-mixture indicator, not a run-length distribution. If exact BOCPD is a hard requirement rather than a research comparison, this candidate does not satisfy it.

## Usage (caller's view)

A reader opens `/meningsmaalinger/gennemsnit` and sees “Partiernes opbakning i dag”: estimated national support among decided voters, including an explicit Other category, posterior means and central 80% intervals, polls included, evidence cutoff, and last successful update. The page says this estimates current support, not the next election or seats. Its default history is archived estimates as known at each cutoff; a separately labelled retrospective view can show revised history.

Proposed R call sites, not executable implementations:

```r
# Scheduled daily run: the scheduler supplies one explicit information cutoff.
request <- support_request(
  as_of = as.POSIXct("2026-11-30 18:00:00", tz = "Europe/Copenhagen"),
  archive = "data/poll-archive", specification = "support-mixture-v1"
)
release <- estimate_support(request)
receipt <- publish_support(release, destination = "support-production")

# Genuine availability replay, with independently fitted parameters at each cutoff.
replay <- replay_support(
  cutoffs = historical_cutoffs,
  archive = "data/poll-archive", specification = "support-mixture-v1"
)

# Retrospective research: not allowed into the archived-filtered series.
revision <- revise_support_history(request)
```

`estimate_support()` returns a publishable filtered endpoint and a private fit artifact. `revise_support_history()` returns a distinct retrospective artifact. `publish_support()` accepts only a validated support release, with an optional explicitly typed retrospective attachment; it never accepts an arbitrary fit or forecast table. Callers do not assemble covariance matrices, choose reference columns, prune observations, or invoke Stan directly.

## Problem and repository grounding

The current code has two independent estimators, neither BOCPD. [`weight_poll()`](../../../pipeline/R/polls.R) uses `sqrt(n)` and a time half-life, reads `Sys.Date()` internally and overwrites `weighted_poll`. [`_targets.R`](../../../pipeline/_targets.R) fixes that half-life at 14 days and ties ingestion and the Stan path to `election_day = 2026-03-24`. [`bind_polls()`](../../../pipeline/R/polls.R) both filters against that election and writes the database. A support-today pipeline cannot depend on this target: doing so would truncate later observations and inherit unrelated side effects.

The current [`Stan model`](../../../pipeline/stan/denmark_election_model.stan) has correlated random-walk innovations but independent ALR observation coordinates, using essentially `1/n` as their sampling variance. [`model.R`](../../../pipeline/R/model.R) extracts only election-day support and permits discovery of a mutable home-directory CmdStan installation. Its successful chain exit check is not a convergence gate.

Three preparation hazards require a new boundary, not a wrapper around `prepare_model_inputs()`:

- **Party order:** [`get_forecast_parties()`](../../../pipeline/R/forecast_utils.R) puts reference party A last, whereas the completed grid and unsorted `pivot_wider()` can encounter A first. `select(-poll_id)` never explicitly restores numeric `party_id` order. ALR uses the last physical column and extraction assumes indexed party order. This is a source-level mismatch risk, not an executed reproduction. The new builder must select columns by its canonical registry and assert their exact names before any transform.
- **Missing versus zero:** `complete_poll_party_grid()` coalesces absent reports to zero, then floors and renormalizes them. Missing reporting is not evidence of negligible support; neither is a party absent from the ballot the same as a rounded zero.
- **Future information:** [`build_national_prior()`](../../../pipeline/R/national_prior.R) uses the last supplied election and all supplied historical swings without an as-of cutoff. [`calc_house_effects()`](../../../pipeline/R/house_effects.R) likewise uses the latest supplied historical election. Reusing those objects for earlier cutoffs would leak future outcomes. A batch path for earlier days also uses later polls unless refitted at each cutoff.

The current [`/fv26` page](../../../website/src/app/fv26/page.tsx) reads `weighted_poll` and describes it as a temporary precursor to a forecast. [`ModelLandingPage`](../../../website/src/components/pages/ModelLandingPage.tsx) reads vote and seat forecast tables and guesses fraction versus percent scale from observed values. Reuse visual primitives only after adapting validated data; neither loader nor the forecast presentation defines this product.

## Shape and contracts

Use one private R module for the statistical product, one Stan model, and one release adapter. This concentrates inference policy without a chain of preparation wrappers (boundary-discipline and minimize-reader-load).

| Proposed owner | Knowledge owned |
| --- | --- |
| `pipeline/support/R/support.R` | Exported calls above; immutable archive selection, party/reporting registry, fieldwork weights, priors, Stan packing, fit diagnostics and posterior summaries. Internal functions remain inside a module environment; expose only the documented facade. |
| `pipeline/support/stan/support_mixture.stan` | Daily latent state, correlated measurement model, centered house effects, marginalized innovation mixture. No elections or seat allocation. |
| `pipeline/support/R/publication.R` | Release schema, transaction and version selection; sole writer of support tables. |
| `pipeline/support/_targets.R` | Standalone target graph calling the facade, with its own store; no dependency on forecast targets or `tar_source()` over all existing R files. |
| `website/src/lib/support-average.ts` | Parse the versioned release contract into page domain values; sole website reader. |
| `website/src/app/meningsmaalinger/gennemsnit/page.tsx` | Support-specific copy, current intervals, archived history and source coverage. |

Proposed signatures, with bodies intentionally absent:

```r
support_request <- function(as_of, archive, specification) # -> SupportRequest
estimate_support <- function(request)                     # -> SupportRelease
replay_support <- function(cutoffs, archive, specification) # -> FilteredReplay
revise_support_history <- function(request)               # -> RetrospectiveSupport
publish_support <- function(release, destination,
                            retrospective = NULL)         # -> PublicationReceipt
```

R classes are constructor-validated contracts, not compile-time proof. Validate raw archive records and requests once; check output integrity at serialization. Do not claim an S3 class makes malformed lists impossible. Internal Stan data is not an exported return type.

- `SupportRequest`: immutable UTC instant, Copenhagen support date, archive snapshot identity, specification hash and fixed seed. No implicit current date. Specification owns prior versions and registry epochs.
- `PollObservation`: stable survey ID plus revision ID; publisher, pollster and methodology era; raw source hash/URL; publication and first-seen times; availability provenance; fieldwork interval or explicit date-proxy variant; target population and denominator; measured/estimated/unknown sample-size variant; reporting partition, shares, rounding resolution and exclusions. Multiple stories about one survey remain one observation.
- `PartyRegistry`: ordered category codes including Other, active epoch, named reference and generated contrast matrix. It owns all matrix/draw mappings. Changing party eligibility creates an explicit epoch, not a zero-filled column.
- `SupportRelease`: schema/model/input hashes, seed, cutoff, support date, fitted window, run status, diagnostics, inclusion/exclusion manifest and joint draw artifact. Public rows carry `party_code`, `mean`, `p10`, `p90`, `unit = "fraction"`, `information_cutoff`, `support_date`, `semantics = "filtered"`. Bounds are marginal, not simultaneous; marginal quantiles need not sum to one. Means do, and block totals must be computed from joint draws.
- `RetrospectiveSupport`: the same units with `semantics = "smoothed"`, one fit cutoff and many earlier support dates. It cannot overwrite filtered history.

Dominant access patterns are keyed explicitly: survey/revision for deduplication, availability for replay, registry index for matrices, `(release_id, date, party_code)` for chart rows. The facade hides model internals while exposing the cutoff, reproducibility and semantics that callers genuinely need. The website receives a versioned storage contract, not CmdStan output or raw database transport types.

## Statistical model

The following equations specify this candidate's proposed model, not an established calibrated Danish estimator.

### Daily latent support and the mixture

Within a fixed K-category epoch let `x_t` be K−1 ALR coordinates, with `p_t = softmax(x_t, 0)`. Include every calendar day through the support date, including days without polling. Set `x_1 ~ MVN(m_0, V_0)` with a proper, cutoff-safe initial prior; do not insert an election-day endpoint or reuse election-to-election variability as a daily innovation scale.

For each daily difference `d_t = x_t − x_(t−1)`, use

\[
p(d_t)=(1-\pi)\,N(0,Q)+\pi\,N(0,c^2Q),\qquad c>1.
\]

One indicator governs the whole multivariate innovation. It represents a day with potentially greater movement, not independent per-party change events. Start with regularized diagonal scales and a shared correlation matrix for Q; do not estimate separate unconstrained quiet and jump correlations. A fixed illustrative prior experiment is `pi ~ Beta(1,49)`, daily scales `HalfNormal(0,0.01)` in ALR units, `log(c−1) ~ Normal(log(4),0.5)`, and an LKJ(2) correlation prior. These are tuning hypotheses: prior predictive support changes and no-poll uncertainty must justify or replace them before release. Fixing pi/c in a sensitivity arm may be necessary when polling is sparse.

Stan integrates the discrete indicator with the per-day contribution

```stan
// Mathematical sketch only; not a complete Stan program.
target += log_mix(pi,
  multi_normal_cholesky_lpdf(delta | zero, c * L_Q),
  multi_normal_cholesky_lpdf(delta | zero, L_Q));
```

This uses one mixture over the vector, inside the day loop. Quiet and jump labels are identified by `c>1`; ordered scales do not solve weak identification between volatility and poll error. Marginalization and `log_mix` follow the [Stan finite-mixture guide](https://mc-stan.org/docs/stan-users-guide/finite-mixtures.html). For posterior diagnostics, average conditional jump responsibilities over draws. Do not present them as BOCPD changepoint probabilities: the state remains connected to the previous level and no independent segment reset occurs. By contrast, [Adams and MacKay](https://arxiv.org/abs/0710.3742) infer a posterior over time since a reset under a segment model.

### Poll measurement, composition and correlated error

For poll i from house h, define its expected full composition as

\[
\bar q_i=\sum_{t=a_i}^{b_i} w_{it}\operatorname{softmax}(x_t+b_h,0),\quad
w_{it}\geq0,\quad\sum_t w_{it}=1.
\]

Use documented daily respondent weights if available, otherwise uniform fieldwork weights with an explicit assumption. Average probabilities, not logits. A reporting matrix `A_i` aggregates full categories into an exhaustive disjoint reported partition, so `q_i=A_i qbar_i`. It may combine unreported named parties into a known residual, but must never silently renormalize a partial party list.

For strictly positive usable shares `y_i`, take `z_i=ALR(y_i)` and model

\[
z_i\sim N\{ALR(q_i),\ S_i(q_i,n_i,d_i)+B_i\Omega B_i^\top\}.
\]

Here `d_i` is design effect, `n_eff=n_i/d_i`, and the delta-method multinomial approximation is

\[
S_i=J_i\{\operatorname{diag}(q_i)-q_iq_i^\top\}J_i^\top/n_{eff,i},
\qquad J_{ka}=\mathbf1(a=k)/q_{ik}-\mathbf1(a=K_i)/q_{iK_i}.
\]

Consequently `S_kk = (1/q_k + 1/q_ref)/n_eff` and `S_kl = 1/(n_eff*q_ref)` for distinct coordinates. This is an explicit derivation from multinomial proportions: negative share correlations become shared-reference ALR covariance. Independent errors of variance `1/n` miss both effects. `B_i` is the Jacobian of `ALR(A_i softmax(v,0))` with respect to the full ALR vector at `v=ALR(qbar_i)`; it maps a regularized full-coordinate residual covariance Ω into each reporting partition. For a full partition it is identity. This too is an approximation, to be tested for small shares and strong aggregation.

Use reported design effects where known. Otherwise fix a transparent conservative value per quality class and run sensitivity analyses; do not freely estimate effective n, Ω, jump frequency and house drift simultaneously from three sparse pollster series. Ω captures residual poll-specific error; b_h captures persistent offsets. Estimated n=1500 is not a measured n. Unknown n requires either a predeclared calibrated uncertainty model or exclusion with a reason.

The normal ALR approximation fails at observed zero. For v1, quarantine unresolved zero/partial reports rather than floor them. Rounded zeros require a future interval-censored likelihood; genuine unweighted category counts can use a count likelihood, but weighted rounded percentages must not be converted into fake integer counts. Preserve Other and undecided-denominator metadata. Do not publish until coverage loss from this rule is quantified and acceptable. Genuine structural absence is handled by registry epochs, not epsilon.

### House effects and identifiability

Estimate b_h jointly with support, with a shrinkage prior and a fixed equal-weight sum-to-zero constraint over the declared house roster in the specification. A house with few polls shrinks toward zero; a methodology change becomes a documented new era with partial pooling, not an unexplained jump in public opinion. Report effects as `softmax(x_t+b_h,0)−p_t` at a stated date, so their percentage-point meaning is clear.

This identifies support relative to the modeled pollster consensus; polling alone cannot identify bias shared by every house. Show that limitation in methods copy. Avoid adding an unidentifiable common bias process merely to promise “true support.” Historical election residuals mix timing, turnout and common polling error with house effects, and the existing `result_share−value` sign is opposite to an additive observed-poll offset. They are not direct priors for b_h. Pollster overlap and prior sensitivity are release prerequisites.

## Availability, fieldwork and historical semantics

Availability and measurement time are separate axes. A poll released on Friday about Monday–Wednesday belongs only to cutoffs at or after its availability, but informs Monday–Wednesday latent states. Archive source revisions immutably. Use evidenced publication times for reconstructed public-information replay; use first-seen times for “what this system knew.” A newly backfilled poll cannot be inserted into an archived operational release. Select the latest eligible revision of each survey, not all revisions.

The present adapters retain only `poll_date`; Epinion derives it from `validFromDate`. [`verian.R`](../../../pipeline/R/verian.R) hardcodes n=1500, drops Other from the Gallup sheet and labels that reader's output Verian. Audit source identities, sample provenance and reporting totals before fitting. Do not invent fieldwork dates. A date-only exploratory run must expose its point-date approximation, widen/sensitivity-test lag assumptions, and cannot be marketed as exact availability replay.

For cutoff C, a batch posterior endpoint `p_C | D_available≤C` is filtered with respect to that information set even though HMC samples the whole state path. Earlier states `p_t | D_available≤C` for t<C are smoothed. Archived filtered history requires independent cutoff fits including cutoff-safe hyperparameters, registry, priors and revisions. It cannot be extracted from today's fit. Label a replay using a model specified later as a retrospective backtest, even when its input cutoffs are honest.

On days without new observations, propagate latent uncertainty through the calendar to today; do not freeze uncertainty at the last poll. If fitting fails, retain the last accepted release with its actual support date and a stale badge. Do not relabel yesterday's result as today's. Fixed-window initialization must use pre-window information only and propagate its uncertainty, or use a documented broad prior with window-length sensitivity; never initialize from today's smoothed history.

## Standalone targets and publication

Proposed graph:

```text
explicit cutoff + immutable raw snapshot + specification
    -> support request -> support release -> publication receipt
archive + cutoff sequence + specification -> filtered replay (research only)
support request -> retrospective support (separate, optional publication)
```

The independent targets script uses a separate store and explicit archive dependencies. A scheduler-provided cutoff file changes daily; hiding `Sys.Date()` in a cached function would not reliably invalidate targets. Source acquisition persists immutable snapshots without calling `bind_polls()` or writing `polls`/`weighted_poll`. Daily fitting can process a whole epoch initially; any bounded window is a documented model decision. No election results download, municipalities, seat simulation, or forecast table is an ancestor of the publication target.

Publish `support_release`, `support_summary`, `support_history` and `support_included_poll` under an immutable release ID derived from input/specification/cutoff hashes. Joint draws and full diagnostics live in versioned artifact storage, not the page query. Write all rows and advance a single current-release pointer in one transaction after gates pass. Repeating the same publication is idempotent. Distinct worker outputs have distinct directories; a compare-and-set pointer update prevents an older cutoff finishing late from replacing a newer one. Corrections at the same cutoff require an explicit revision successor. Unlike `safe_db_write_table()`, failures must propagate rather than return an ignored FALSE.

The page reads one release ID and retrieves all sections from it, avoiding mixtures of new bars and old metadata. Convert fractions to percent only in the presentation adapter; never infer units from values. List only included pollsters, not all rows in the existing `pollsters` table. Show empty, unavailable and stale as distinct states, with no automatic substitution of the deterministic average. Keep `/fv26` and the forecast component operational; add a link to the independent page. Election forecasting remains deferred, including mandates, threshold-event forecasts and election-day projections.

## Comparison with an R run-length filter

This comparison concerns inference structure, not a claim of measured runtime superiority.

| Decision | Candidate B: Stan daily mixture | R run-length filter |
| --- | --- | --- |
| Hidden state | Daily continuous support; mixture indicators summed out | Distribution over run length and segment sufficient statistics |
| Change meaning | Larger movement around yesterday's level | Reset to an independently drawn segment parameter |
| Smooth drift | Directly represented | Requires an explicit within-run dynamic model or accepts piecewise constant support |
| Fieldwork and delayed releases | Joint likelihood links arbitrary earlier states in each cutoff fit | Out-of-sequence observations and intervals spanning resets require replay or an enlarged state |
| House/variance uncertainty | Joint posterior with latent support | Exact simple recursion normally conditions on shared parameters; learning them requires integration or approximation |
| Public surface | A complete cutoff release; inference settings private | Can also offer a deep release interface, but internally owns checkpointing, sufficient statistics, replay and pruning policy |
| Computation | Full batch HMC per cutoff; budget must be measured | Unpruned run states grow with history; capped/pruned states trade exactness for bounded work |
| Best reason to choose | Daily support with fieldwork and nuisance uncertainty is primary | Run-length/changepoint inference is itself a required output |

An R filter is the stronger choice if exact Adams–MacKay semantics are non-negotiable and a defensible segment likelihood fits the observations. It loses as the default for this candidate because the real observation model crosses segment boundaries and shares uncertain house parameters. Calling a plug-in or pruned implementation “exact BOCPD” would conceal those compromises. Stan is not inherently incompatible with BOCPD: marginalization can express its likelihood too.

### A viable restricted BOCPD likelihood in Stan

A research comparator can use Gaussian segment means in ALR space. Conditional on shared parameters φ (house effects, covariance/hazard parameters), each segment has `mu ~ MVN(m0,V0)` and point-time observations `z_i ~ MVN(mu+b_h,V_i)`. Here V_i is positive definite and may vary by poll, but must not depend on the unknown segment mean for this conjugate construction. Obtain sampling covariances from a frozen, cutoff-safe plug-in rule and disclose this approximation. Collapse same-day observations into a joint Gaussian segment likelihood using precision sufficient statistics; empty days contribute likelihood one.

For an inclusive segment s:t, posterior precision and information vector are

\[
\Lambda_{s:t}=V_0^{-1}+\sum_{i\in s:t}V_i^{-1},\qquad
\eta_{s:t}=V_0^{-1}m_0+\sum_{i\in s:t}V_i^{-1}(z_i-b_{h_i}).
\]

Integrate mu analytically to obtain the full marginal `M(s:t)` including its normalization constants; obtain a day's predictive likelihood by `M(s:t)/M(s:t−1)`. Prefix sums of precision, information and quadratic/log-determinant terms avoid rescanning every segment. Conditional on φ this is a finite differentiable recursion suitable for a Stan user-defined log-density.

Use an explicit **change-before-current-day** convention: r is the number of days in the current segment, beginning at 1. Initialize the first day with its prior predictive. With constant daily hazard h and normalized previous log weights a, the next unnormalized weights are

\[
a'_t(1)=\operatorname{logsumexp}_r a_{t-1}(r)+\log h+\log M(t:t),
\]
\[
a'_t(r+1)=a_{t-1}(r)+\log(1-h)
 +\log M(t-r:t)-\log M(t-r:t-1).
\]

Add `log_sum_exp(a'_t)` to the Stan target and normalize a' for the next day. This convention differs by indexing from reset-after-observation recursions; test it against brute-force partitions before using it. Retain all run lengths for exact conditional recursion. The triangular computation has O(T²) segment evaluations, with additional matrix costs; truncation changes the model or approximates it and must be labelled. Calendar days, not numbers of released polls, determine hazard opportunities.

Stan samples continuous φ while summing out runs and segment means. Recompute normalized forward messages in generated quantities for run-length posterior summaries. At today's endpoint, integrating over φ's posterior is appropriate; earlier messages using φ learned from later data are not historical filtered results. Those still require prefix fits. Stan's [latent-discrete guide](https://mc-stan.org/docs/stan-users-guide/latent-discrete.html) establishes the marginalization mechanism, not this particular polling model; the recursion above is a proposed derivation whose test oracle is enumeration.

This comparator is exact only conditional on its Gaussian point-time model and parameters, with Monte Carlo error in continuous posterior integration. It is not an exact solution to candidate B's fieldwork likelihood: an interval straddling a reset couples segment means and invalidates the simple sufficient statistics. Use it as a controlled reference on compatible synthetic data and a clearly approximated point-date poll panel, not a quiet alternative production backend.

## Validation and data prerequisites

Before implementation, obtain stable survey IDs and revision history; evidenced availability; fieldwork bounds or explicit proxy classifications; true sample/denominator metadata; complete category partitions including Other; pollster and methodology identity; and historical party eligibility. Quantify how much current and historical coverage survives those requirements. Availability replay is not reconstructible exactly from the current normalized rows alone.

The validation plan has four gates:

1. **Input invariants.** Permuting rows or source party order leaves named posterior inputs unchanged. A fixture with A last in the registry catches the current ordering risk. Missing shares fail or become a justified aggregate, never zero. Duplicate survey/revision ingestion has no effect. Appending a poll, election, registry revision or prior calibration available after cutoff cannot change that cutoff's request inputs. Test a late publication and a corrected vintage explicitly.
2. **Statistical recovery.** Simulate stable support, slow drift, one shared jump, one isolated bad poll, house entry/exit, asynchronous releases and long no-poll gaps. Check recovery of joint support, posterior interval coverage, false jump assignments and uncertainty growth. Run prior predictive checks and [simulation-based calibration](https://mc-stan.org/docs/stan-users-guide/simulation-based-calibration.html); SBC checks computation under the assumed generative model, not whether that model describes real polls. Enumerate short BOCPD sequences to verify the comparator's evidence and run weights.
3. **Out-of-sample evidence.** Rolling availability cutoffs, refitting nuisance parameters within each prefix. Compare the mixture with quiet-only daily Stan, the restricted R run-length model and a cutoff-safe 14-day deterministic baseline. Score next-poll joint predictive log density and marginal interval coverage/sharpness; do not assign a probabilistic score to a point-only baseline without an explicit predictive distribution. Assess prediction by house and sample-quality class. Election results are a separate stress test, not ground truth for every prior day's support. Select model variants on training cutoffs, then evaluate on untouched cutoffs.
4. **Operational release.** Require successful chains, no unresolved divergences, R-hat at most 1.01 for monitored states/scales, adequate bulk/tail ESS and Monte Carlo error small relative to displayed rounding. Record treedepth saturation and energy diagnostics; passing a single threshold is insufficient. Verify interval ordering, means summing to one, matching registry hashes and publication transaction rollback/idempotency. Reject incomplete or diagnostically failed fits; retain the previous release.

No speed or accuracy result is claimed. Measure compilation separately from sampling, per-cutoff wall time, memory and replay cost on the actual epoch length, recording hardware, chain settings and diagnostics. A batch schedule is viable only if validated fits reliably finish inside its publication budget.

Environment evidence: the initial 2026-11-30 Nix shell lookup found make and C++, but no R, Rscript or stanc. At that time the flake supplied Node 24 and PNPM 10. During this design task another workspace actor expanded [`flake.nix`](../../../flake.nix) with R, renv, CmdStan and system dependencies; a subsequent shell entry began downloading dependencies and was stopped rather than claiming validation of that concurrent work. [`renv.lock`](../../../pipeline/renv.lock) records R 4.5.2 and a GitHub-pinned cmdstanr 0.9.0.9000; [`pipeline/.Rprofile`](../../../pipeline/.Rprofile) activates renv. Before model work, validate the updated environment and its CmdStan pin, restore the lock through that environment, and document the commands. Do not substitute a global R installation or mutable `~/.cmdstan` discovery. No R test, model compilation or sampling was performed for this candidate; this document has only source-level review.

## Tradeoffs accepted

- We accept full cutoff refits and costly historical replay in exchange for joint inference across fieldwork intervals and house uncertainty.
- We accept a mixture model without run-length semantics in exchange for continuous daily drift plus occasional larger movement.
- We accept explicit exclusions and a limited first release in exchange for avoiding invented zeros, sample sizes and timestamps.
- We accept support relative to a modeled pollster consensus in exchange for an identifiable polling-only estimator.
- We accept separately labelled revised history in exchange for preserving an honest record of what each published estimate knew.

## Alternatives considered

The R run-length filter is the principal whole-shape alternative described above. It hides sequential inference well but must additionally own replay and checkpoint validity; fieldwork-crossing changes make its state substantially richer. A deterministic weighted average has the smallest implementation and a deep enough interface for point estimates, but cannot provide the proposed joint posterior or explicit latent movement/measurement decomposition. Extending the election-forecast graph is rejected because its caller would inherit election selection, priors and seat-oriented output semantics merely to request current support.

## Synthesis decision

Not made: this is candidate B for comparison by the parent task. No other candidate has been selected, merged or represented as reviewed. Its load-bearing proposition is that fieldwork-aware support inference is more valuable for the first product than literal BOCPD output. If the final research requirement insists on run lengths, choose a compatible run-length architecture rather than rename this mixture.

## Open questions and risks

- Can source archives recover enough publication/fieldwork metadata and complete reporting partitions for a useful first release?
- Does pollster overlap identify house offsets separately from support movement, and does the conclusion survive roster and prior sensitivity?
- Can the available polling density distinguish jump innovations from residual poll error without fixing more parameters?
- What measured daily runtime budget and maximum stale age should govern deployment?
- Is exact BOCPD a required shipped feature, or may a better-validated support estimator win the research comparison?

## Next implementation step

Build a cutoff-safe, registry-indexed archive fixture and input constructor that proves ordering, missingness and availability invariants before fitting either candidate.
