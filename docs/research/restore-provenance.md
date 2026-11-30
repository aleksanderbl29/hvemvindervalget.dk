# Recover the pipeline's locked R sources

The full Nix restore on 2026-11-30 exposed two existing lockfile defects.

`RPostgres` 1.4.8 declares `plogr (>= 0.2.0)` in LinkingTo, but the lockfile had no plogr record. The repair pins plogr 0.2.0. A check across every package's Depends, Imports and LinkingTo now finds no missing non-base dependency records.

The locked `aleksandeR` 0.0.0.9004 cannot be downloaded from its recorded R-universe source or its archive paths. The current source serves 0.0.0.9005, which adds a patchwork dependency. Updating to that version would change the project dependencies merely to restore the environment.

Instead, pin the public source commit [24db82758261b708bd16a187d3a4d652b279b253](https://github.com/aleksanderbl29/aleksandeR/commit/24db82758261b708bd16a187d3a4d652b279b253), which introduced version 0.0.0.9004. Its [DESCRIPTION](https://github.com/aleksanderbl29/aleksandeR/blob/24db82758261b708bd16a187d3a4d652b279b253/DESCRIPTION) matches the locked version and Imports. The project directly uses its `parties` dataset in `pipeline/R/parties.R`.

The original lock entry did not identify a commit or archive hash. Matching the version and dependency metadata does not prove byte-for-byte identity with the lost R-universe tarball. This change establishes an explicit, retrievable source from now on. The environment check verifies installed GitHub commit IDs as well as package versions.

This repair changes source provenance, not the requested package version. It does not validate the party dataset against an electoral authority.

## Native compatibility

`later` 1.4.5 fails to compile against the pinned glibc 2.44 headers. Its bundled TinyCThread header defines a global `once_flag` macro that changes glibc's later declaration of that type. Compiling in C17 mode reproduces the same error, so the C language default is not the fix.

The [1.4.8 tagged source](https://github.com/r-lib/later/blob/v1.4.8/src/tinycthread.h) removes the unused once-flag definitions. The lock now pins 1.4.8. It compiles with the existing Rcpp 1.1.1 pin and executes a scheduled callback. The full environment check also exercises a callback in a private event loop. No compiler-standard override or local third-party source patch remains.

The locked S2 1.1.9 package requests C++17, while the default Abseil 2026 library exposes C++20 ordering types in its configured headers. The resulting `std::partial_ordering` errors occur before linking. The Nix shell now selects Abseil 20250512.2 built with C++17 and prioritizes that build's pkg-config files. S2 compiles unchanged and computes a finite polygon area. The choice lives in `flake.nix`, not a patch to the R package.

SF 1.0-24 fails against GDAL 3.13 because its metadata helpers accept `char **`, while GDAL now returns `CSLConstList`. SF 1.1-1 uses the const-correct interface. The lock now pins that release, also selected by the pinned Nixpkgs. It compiles with the existing locked dependencies and passes a Copenhagen coordinate round trip between EPSG:4326 and EPSG:3857 within `1e-8` degrees. This verifies the GDAL/PROJ installation, not the entire election-data pipeline.

The pipeline startup profile conditionally calls `rprofile::load()`, but rprofile was absent from the lock. All locked packages could load while `renv::status()` still reported this referenced dependency missing. Rprofile 0.4.0 is now pinned, and renv reports a consistent project. The full environment check asserts that status in addition to checking installed versions and commit IDs.
