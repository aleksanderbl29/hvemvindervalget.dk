# Recover the pipeline's locked R sources

The full Nix restore on 2026-11-30 exposed two existing lockfile defects.

`RPostgres` 1.4.8 declares `plogr (>= 0.2.0)` in LinkingTo, but the lockfile had no plogr record. The repair pins plogr 0.2.0. A check across every package's Depends, Imports and LinkingTo now finds no missing non-base dependency records.

The locked `aleksandeR` 0.0.0.9004 cannot be downloaded from its recorded R-universe source or its archive paths. The current source serves 0.0.0.9005, which adds a patchwork dependency. Updating to that version would change the project dependencies merely to restore the environment.

Instead, pin the public source commit [24db82758261b708bd16a187d3a4d652b279b253](https://github.com/aleksanderbl29/aleksandeR/commit/24db82758261b708bd16a187d3a4d652b279b253), which introduced version 0.0.0.9004. Its [DESCRIPTION](https://github.com/aleksanderbl29/aleksandeR/blob/24db82758261b708bd16a187d3a4d652b279b253/DESCRIPTION) matches the locked version and Imports. The project directly uses its `parties` dataset in `pipeline/R/parties.R`.

The original lock entry did not identify a commit or archive hash. Matching the version and dependency metadata does not prove byte-for-byte identity with the lost R-universe tarball. This change establishes an explicit, retrievable source from now on. The environment check verifies installed GitHub commit IDs as well as package versions.

This repair changes source provenance, not the requested package version. It does not validate the party dataset against an electoral authority.
