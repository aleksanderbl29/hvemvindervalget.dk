# A standalone BOCPD polling average

Proposed architecture, 2026-11-30. The user confirmed Adams and MacKay BOCPD and a polling-average product with its own page. Election forecasting and seat estimates are outside the first release.

## Recommendation

Build a joint multiparty BOCPD estimator in R, using Stan to calibrate its continuous parameters and to check full joint inference. Publish its output through a separate targets graph and an immutable release contract. The public product estimates national support today relative to the modeled pollster consensus.

BOCPD supplies an adaptive memory rather than a fixed moving window. When recent polls fit the current regime, old observations keep contributing. When the evidence favors a new regime, the average places more probability on shorter histories. Keep the full distribution over histories; do not reset the average at a hard threshold. There is no single half-life or scalar weight for each poll in this joint model.

This is a research recommendation, conditional on the validation below. The existing archive does not yet establish reliable availability times, complete compositions or fieldwork dates. A public claim of precise current support needs those limitations resolved or measured. No accuracy advantage over the existing average has been demonstrated.

## Usage first

These signatures describe the implementation contract. They are not implemented by this research branch.

```r
calibration <- calibrate_poll_average(training_archive, specification, seed = 42L)
release <- estimate_poll_average(poll_archive, calibration,
	as_of = as.POSIXct("2026-11-30 18:00:00", tz = "Europe/Copenhagen"),
	seed = 42L)
publish_poll_average(release, connection)

historical <- lapply(cutoffs, function(cutoff) {
	estimate_poll_average(poll_archive, calibration, as_of = cutoff, seed = 42L)
})
```

Calibration must predate each evaluation epoch. A historical study rebuilds calibration using that fold's training data. The same estimator handles daily runs and historical replay. Database access belongs exclusively to publication; estimation is a pure operation over an immutable archive, calibration and explicit cutoff.

## Statistical contract

For K categories in a declared reporting universe, use a fixed K−1-dimensional additive log-ratio basis. Include Other only when it represents a documented part of that universe. Party order and reference are derived from one registry. Every output draw is transformed back to the simplex before summaries or block totals are computed.

The initial model has a constant latent level within each segment. Each day either retains that level or draws a fresh one from a proper multivariate normal reset prior. A shared change indicator governs the party vector. Poll observations have partially pooled pollster offsets, a full positive-definite ALR covariance and a sample-size contribution with a residual error floor.

Conditional on continuous parameters theta:

\[
\mu_t=\mu_{t-1}\quad\text{with probability }1-h,
\qquad \mu_t\sim N(m_0,V_0)\quad\text{with probability }h,
\]

\[
z_i\mid\mu_t,\theta\sim N(\mu_t+b_{j(i)},R_i),
\qquad R_i=\Omega+\kappa C/n_i,\quad \operatorname{tr}(C)=K-1.
\]

This is a calibrated Gaussian likelihood for reported log ratios. It is not an exact multinomial likelihood. Rounded percentages are not independent respondent counts. The fixed covariance conditional on theta preserves Gaussian conjugacy. State-dependent multinomial covariance, censoring and interval fieldwork cannot be inserted into the same update while still claiming exactness.

One transition occurs before the day's entire batch. If `L_t(m,V)` is the batch likelihood integrated over a shared Gaussian level and `q_(t-1)(r)` is the run distribution:

\[
\tilde q_t(0)=h L_t(m_0,V_0),\qquad
\tilde q_t(r+1)=(1-h)q_{t-1}(r)L_t(m_r,V_r).
\]

Normalize with the sum of both branches. Update each branch's Gaussian level with the batch. Start day one directly from the initial prior, without calling it a detected boundary. Empty days have likelihood one and still advance the daily hazard. Multiple same-day polls share one latent state; their order cannot introduce extra transitions.

The original paper's after-observation reset convention uses the old-run predictive on both branches. With a constant hazard its normalized probability of run length zero equals the hazard. It is not a surprise score. The proposed before-observation convention uses the fresh prior predictive on the reset branch. Its current-boundary probability can therefore respond to the data. Report a named recent-boundary event, such as a reset within seven days, only with this indexing documented. Exclude initialization from that event during startup, so the first fitted day is not counted as evidence of change. See [the source research and derivation](bocpd-sources.md).

Each theta draw has its own conditional filter. Weight theta draws by their integrated predictive evidence, retaining dependence between theta and run length. Monitor importance-weight concentration and compare selected prefixes with full joint Stan fits. Equal fixed calibration weights constitute a separate approximation and must not be presented as full Bayes.

If importance support becomes inadequate, retain the last accepted public release and run a full joint prefix fit through the same estimator. That fit includes training and current data once. Its posterior theta draws then combine with conditional run distributions using equal posterior-draw weights. Resume online updates only from the full joint endpoint state or replay from the declared start; never pair a current-prefix posterior with an independent fresh run state and ingest that prefix again.

Stan can marginalize run lengths in a custom forward recursion and sample theta. It cannot sample a discrete change indicator as a parameter. The existing cmdstanr compile/sample infrastructure is reusable; the existing random-walk model and election-derived priors are not BOCPD. Built-in finite-state HMM functions do not supply the required growing history-dependent run states. See [Stan's discrete-parameter guide](https://mc-stan.org/docs/stan-users-guide/latent-discrete.html).

## Time and observation limits

Availability determines whether a poll can enter a cutoff. Fieldwork determines what time it measures. Preserve both, plus source IDs, revisions and first-seen timestamps. Historical public-information reconstructions and records of what this system actually knew are different datasets. Label them accordingly.

The first conjugate experiment treats a poll as a measurement at its release date. This is a declared approximation, not a solution to publication lag. Quantify fieldwork lags and compare lag-restricted samples and simulated delayed releases. If those choices materially change support estimates or apparent shifts, this version cannot support the public product. An interval-fieldwork BOCPD extension needs richer latent history and different inference. Candidate B's interval likelihood cannot be grafted onto the small conjugate state.

Other risks require explicit experiments:

- Independent resets can move support toward an old reset prior during a gap without new polls. Test gap behavior and prior sensitivity.
- Gradual opinion drift can cause repeated artificial boundaries. Compare a quiet random-walk baseline.
- Changing pollster mix, methodology or shared nonresponse can resemble political movement. A statistical boundary is not a causal claim.
- A Gaussian likelihood may reset on an outlier. Test isolated extremes against persistent cross-pollster shifts before considering a richer likelihood.
- Sum-to-zero house effects identify consensus, not bias shared by the whole polling industry. Public methods copy must explain that distinction.

## Data structures and boundaries

Constructors validate external data once. R classes alone cannot prevent callers constructing malformed lists. Keep implementation functions in a private module environment and expose only calibration, estimation and publication.

`PollArchive` stores stable survey and revision IDs, source, pollster and methodology era, publication and first-seen instants, fieldwork interval, target population, reporting universe, denominator, measured/estimated/unknown n, raw reporting cells and source hashes. Keep total interviews and party-choice respondents separate when supplied. Select one eligible revision per survey. Duplicate stories about one respondent sample are not separate polls.

`PartyRegistry` stores ordered category codes, a residual category when meaningful, reference, reporting universe, electorate denominator and eligibility epoch. Use its order explicitly when selecting matrix columns. Its hash travels with calibration and releases. New parties trigger an explicit registry transition, not zero-filled historical observations. Do not mix an eligible-party-only composition with an unrestricted party composition by silently renormalizing either.

For the first experiment admit complete, positive compositions within a documented rounding tolerance. Quantify the excluded fraction by date, party and pollster before release. Quarantine unexplained missing categories, rounded zeros and unknown denominators instead of silently filling them. A later censored or aggregated-report likelihood is a statistical change. The existing forecast's missing-to-zero preparation must not be reused.

The [live DR metadata inspection](poll-source-metadata.md) confirms that survey IDs and provider publication timestamps are available upstream. Its sample description also supplies fieldwork dates and separate interview and party-choice counts. Preserve these fields before normalization. The sample covers ballot-eligible parties, which is why the registry must not require an invented Other category. Historical revision availability remains unproved.

`Calibration` stores joint parameter draws, training cutoff and manifest, registry and specification hashes, priors, fixed pollster roster and fit diagnostics. An unseen pollster receives one persistent hierarchical offset per draw, shared across its observations. Do not recenter offsets whenever the daily pollster roster changes.

`PollAverageRelease` stores release ID, cutoff, support date, schema/model/input/calibration hashes, seed, exclusions, diagnostics, included survey IDs and private joint draws. Public party rows contain `party_code`, `mean`, `p10`, `p90`, `unit = "fraction"`, and `semantics = "filtered"`. Means sum to one. Marginal interval endpoints need not. An information cutoff is distinct from a successful publication timestamp.

## Modules and publication

Use a separate graph so the average runs independently of election configuration, seat simulation and unrelated targets:

```text
pipeline/poll-average/
  R/average.R                 private statistical module and public facade
  R/publication.R             release validation and sole database writer
  stan/calibration.stan       marginalized run-length likelihood
  _targets.R                  independent graph and targets store
website/src/lib/poll-average.ts
website/src/app/meningsmaalinger/gennemsnit/page.tsx
```

The standalone graph consumes availability-preserving ingestion before the election-filtering, side-effecting `bind_polls()` path. Its dependencies are archive and training specification to calibration, then archive/calibration/cutoff to release, then a publication target. The scheduler supplies a new cutoff input on each scheduled run; a cached target containing only `today()` does not establish a daily refresh. Do not run the existing whole graph merely to refresh the average.

Publish a complete release transactionally to versioned `poll_average_releases` and `poll_average_values` tables. Values use `(release_id, support_date, party_code)` as their key. Commit the release's current pointer only after every row passes validation. Atomically reject updates from an older cutoff, so a delayed replay cannot replace a newer release. A unique input/specification/cutoff identity makes retries idempotent. Read the current release and its values consistently in one query. Publication failure propagates as failure; do not reuse the existing writer that catches errors and returns an ignored FALSE.

The website adapter is the sole reader and validates explicit units and the registry. Parse unknown SQL rows with the existing Zod dependency and infer TypeScript types from that parser's schema. A malformed value must fail the release read, not become zero support. The adapter receives public summaries, not CmdStan objects. Reuse existing chart primitives behind this adapter only if they support intervals and their units are explicit. The page shows current support and 80% intervals, a history of archived cutoff estimates, included polls, data cutoff, update time, source coverage and methods. Label an old accepted release as stale using its actual support date. Do not relabel it as today's estimate after a failed run.

History defaults to what was estimated at each cutoff. Today's fit cannot overwrite earlier filtered estimates with smoothed values. Defer a retrospective-history switch and election-forecast integration. If a forecast later consumes this posterior, redesign the joint data flow so raw polls are not counted twice.

## Synthesis decision

Both independent candidates were read against the same six criteria. Scores below are design judgments, not measured statistical performance.

| Criterion, 1–5 | R run-length filter | Stan jump mixture |
| --- | ---: | ---: |
| BOCPD fidelity | 5 | 1 |
| Polling likelihood and timing | 3 | 5 |
| Uncertainty coherence | 4 | 5 |
| Small maintainable interface | 4 | 3 |
| Independent publication | 2 | 5 |
| Testability | 5 | 4 |

The independent cross-judge agreed on candidate A as the base because it meets the confirmed BOCPD requirement. Adopt candidate B's standalone graph, release schema, transactional publishing, stale behavior, matrix-order checks and source audit. Keep its full joint Stan BOCPD reference, but do not import its state-dependent covariance or fieldwork likelihood into a conjugate filter. Reject its jump-mixture estimator as the primary answer because it changes the requested statistical model. Retain that model as a comparator if the BOCPD assumptions fail.

Defer mutable checkpoints, a second replay implementation and retrospective publication. They add ownership and consistency problems before replay cost has been measured. Both designs use one registry and one writer. R/Stan likelihood parity is a required check against their remaining duplicated statistical specification. Candidate documents record the original exploration context; their initial environment restrictions were superseded by the user's request to extend Nix.

## Implementation and acceptance sequence

1. Complete the Nix environment and verify R package loading, CmdStan compilation and sampling. Keep installation checks separate from evidence that BOCPD is appropriate for polls.
2. Build a tiny archive fixture and registry constructor. Prove survey identity, cutoff selection, revision handling, explicit party ordering and missingness. Audit real-source retention and exclusions before expanding scope.
3. Validate the unpruned conditional recursion against exhaustive short-calendar segmentations. Compare evidence, run probabilities and level moments. Check same-day permutation invariance, empty days, reset indexing and future-input exclusion. Match R and Stan likelihoods at fixed theta before fitting calibration.
4. Simulate stable levels, shifts, gradual drift, outliers, gaps, house entry and publication delays. Evaluate coverage, false alarms and detection delay. Choose thresholds and acceptable errors on training fixtures, not after seeing held-out outcomes.
5. Evaluate untouched time periods with calibration confined to earlier data. Compare against a cutoff-safe 14-day average and a quiet daily-state model. Score next-poll joint predictions with explicit predictive distributions and test latent-support coverage on simulations. Current daily support is unobserved; election results do not provide its daily ground truth.
6. Compare online parameter reweighting with joint prefix Stan fits. Gate releases on convergence, Monte Carlo error and approximation sensitivity. Measure runtime and memory under the supported environment before choosing pruning, caching or a daily schedule.
7. Implement versioned publication and the separate page only after the statistical and data gates pass. Exercise publication retries, rollback, stale fallback, units and archived history with fixtures.

The [scalar enumeration and R/Stan parity experiment](bocpd-experiment.md) now passes. The next statistical implementation is the archive contract and multivariate conditional filter, checked against an expanded oracle. The next product decision is whether actual source coverage and fieldwork lag support the release-day approximation. No production estimator or page is implemented in this research branch.
