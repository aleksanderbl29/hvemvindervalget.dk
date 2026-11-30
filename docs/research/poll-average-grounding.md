# Polling average: scope and existing pipeline

Research branch: `research/bayesian-online-poll-average`.

The user confirmed Adams and MacKay's BOCPD. The first product is an independent polling average with its own website page, estimating support today. Integration into an election forecast is deferred. This branch contains research and architecture, not a production implementation.

## Overview

There are two existing estimators. `weight_poll()` in `pipeline/R/polls.R` writes a deterministic average to the `weighted_poll` database table. `run_model()` in `pipeline/R/model.R` fits a separate daily latent-support model in Stan and extracts election-day draws. Neither currently implements BOCPD.

## Key concepts

A polling average estimates present support from imperfect measurements. An election forecast additionally projects future support and electoral outcomes. Filtering uses only information available at the requested cutoff. Smoothing revises history using subsequent observations. These should be explicit products rather than silently interchangeable chart lines.

## How it works

`pipeline/_targets.R` ingests Epinion, Verian and Gallup, binds polls, writes tables and runs models. `weight_poll()` assigns `sqrt(n) * 0.5^(age_days / half_life)` weights; the target fixes half-life at 14 days. It uses `Sys.Date()` internally and does not apply a cycle cutoff or joint compositional likelihood.

The forecast path selects polls relative to `election_day` (currently fixed at 2026-03-24), builds a complete party grid, substitutes zero for missing shares, floors shares, normalizes and applies additive log ratios (ALR). The last column is the reference party, explicitly placed last by `get_forecast_parties()`. The Stan model has correlated daily random-walk innovations and centered pollster effects, with coordinatewise independent observation errors. Generated quantities expose election-day support, not daily polling-average draws.

`calc_house_effects()` compares historical polls to elections. Those differences also contain movement between fieldwork and election day and common polling error. They are not direct, unbiased observations of present-day pollster bias. Its percentage-point sign convention also differs from the ALR model's additive pollster effect.

## Where things live

- Poll preparation and current weighted average: `pipeline/R/polls.R`.
- Party order, ALR and inverse transform: `pipeline/R/forecast_utils.R`.
- Stan execution and draw extraction: `pipeline/R/model.R`.
- Current likelihood: `pipeline/stan/denmark_election_model.stan`.
- Election-derived priors: `pipeline/R/national_prior.R`.
- Dependencies: `pipeline/renv.lock`, `pipeline/.Rprofile`, `flake.nix`.
- Orchestration and side effects: `pipeline/_targets.R`, `pipeline/R/db.R`.

## Gotchas

The normalized poll rows retain a single `poll_date`, not separate publication and fieldwork dates or stable source IDs. Epinion uses `validFromDate`; Verian/Gallup sample sizes may be estimated. Missing values cannot safely mean zero support. Availability-based replay cannot be reconstructed exactly from the present rows. Party sets and reporting categories can change over time.

The current Nix shell declares Node 24 and PNPM 10. On 2026-11-30, `nix develop -c sh -c 'command -v Rscript; command -v R; command -v make; command -v c++; command -v stanc'` evaluated and started the shell, found make and C++, and found no Rscript, R or stanc. The command exited 1 because its final executable lookup failed. `pipeline/renv.lock` records R 4.5.2 and cmdstanr 0.9.0.9000 pinned to a GitHub SHA; it does not pin or provide a CmdStan installation. No sampling, package restore or model compilation has been verified. Do not substitute globally installed tools.

Existing uncommitted changes predate this task. Research must not include them in a commit.
