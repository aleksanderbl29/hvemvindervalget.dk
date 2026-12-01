# Executable BOCPD feasibility check

Verified on 2026-11-30 in the repository's Nix shell on x86-64 Linux, with R 4.5.2, cmdstanr 0.9.0.9000 and CmdStan 2.40.0.

## Run the reference

After the dependency restore described in [the development guide](../development.md), run:

```sh
nix develop -c Rscript --vanilla docs/research/bocpd-reference.R
nix develop -c Rscript --vanilla docs/research/bocpd-reference.R --stan
nix develop -c Rscript --vanilla pipeline/scripts/check-environment.R --stan-only
```

All three commands passed. The final command compiles a separate normal-mean model and runs two HMC chains. It checks installation and finite draws, not substantive model calibration. CmdStan precompiled headers are disabled in the shell to prevent regeneration of dependency files in the read-only Nix store.

## What was proved

The base-R reference implements a one-dimensional Gaussian segment model with known observation variances, a proper independent reset prior and a daily constant hazard. Resets occur before each day's observations. A second implementation enumerates every segmentation of each short prefix and calculates segment marginal densities directly using covariance matrices.

On the six-day fixture, the filter matches enumeration for marginal log evidence, final run probabilities and posterior level means within `1e-10`. The fixture includes multiple polls in a day, heterogeneous variances, empty days and a persistent shift. Same-day permutation and empty-day checks pass. The shift raises the before-observation reset probability. A separate algebra check confirms that the after-observation constant-hazard reset mass equals the hazard.

The Stan reference has no discrete parameters. Its function explicitly marginalizes run states and returns evidence and run probabilities as generated quantities. Cmdstanr compiles and executes that program in fixed-parameter mode. For a fixture with one observation or no observation each day, its evidence and run probabilities match R within `1e-10`. This is an executable demonstration that the required recursion can run in Stan through this project's interface.

The existing `pipeline/stan/denmark_election_model.stan` also passes `stanc --warn-pedantic` syntax checking. Its existing warnings concern data-dependent priors and parameter scales. Syntax acceptance does not establish convergence or correctness of that election model.

## What remains unverified

This is a numerical reference experiment, not the polling-average implementation. It does not fit real Danish polls, estimate house effects, validate the joint party likelihood, handle fieldwork intervals, learn calibration parameters or test importance-weight collapse. The Stan reference's fixed-parameter run does not demonstrate efficient HMC for a full marginalized BOCPD calibration model.

The reference lives outside the pipeline target graph and writes compilation artifacts to temporary directories. The proposed production architecture and its statistical acceptance conditions are in [the architecture note](poll-average-architecture.md). [Full environment verification](environment-verification.md) records dependency restoration and runtime checks separately from this numerical experiment.
