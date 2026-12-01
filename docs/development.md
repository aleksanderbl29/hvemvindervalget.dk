# Run the website and pipeline in Nix

From the repository root, enter the development shell:

```sh
nix develop
```

The same shell supplies Node.js 24, PNPM 10, R 4.5.2, renv 1.1.6, CmdStan, C++ and Fortran compilers, and the geospatial, database, graphics and networking libraries used by the pipeline. `flake.lock` pins Nix packages. The R version follows `pipeline/renv.lock`; its source hash in `flake.nix` must change when the R version changes. R packages remain pinned by `pipeline/renv.lock` and are restored into the project library. CmdStan comes from Nix, and `CMDSTAN` points cmdstanr at that installation.

## Restore dependencies

Run these commands once, then repeat after a dependency lock changes:

```sh
nix develop -c pnpm --dir website install --frozen-lockfile
nix develop -c Rscript --vanilla pipeline/scripts/restore.R
```

The R restore uses the locked repositories and GitHub commits. It does not load the pipeline's interactive profile or execute targets. The first restore compiles native R packages and requires network access. Nix supplies their system dependencies. Local R libraries and caches are not source files.

## Check the environment

```sh
nix develop -c Rscript --vanilla pipeline/scripts/check-environment.R
nix develop -c pnpm --dir website lint
nix develop -c pnpm --dir website typecheck
```

The R check verifies renv consistency, loads every locked package, checks package versions and GitHub commits, exercises an event-loop callback, converts units, round-trips a map projection, and evaluates JavaScript through V8. It then verifies the CmdStan toolchain and compiles and samples a temporary normal model. It does not fetch polls, access Postgres, or write published data. It is an installation check, not validation of the election model.

To check only R and Stan while restoring the remaining pipeline dependencies, run `nix develop -c Rscript --vanilla pipeline/scripts/check-environment.R --stan-only`. This skips the full package audit. CmdStan precompiled headers are disabled because the Nix store is read-only.

The shell sets the native runtime library path for packages compiled by renv. Run R through Nix when using the restored library, so shared libraries such as OpenSSL remain available.

The locked S2 package uses C++17. The shell selects Abseil's 2025 LTS build with C++17 and puts its pkg-config files first, so S2 uses matching headers and libraries.

## Run the applications

```sh
nix develop -c pnpm --dir website dev
nix develop -c sh -c 'cd pipeline && Rscript -e "targets::tar_make()"'
nix develop -c sh -c 'cd pipeline && Rscript -e "plumber::plumb(\"plumber.R\")\$run(host = \"127.0.0.1\", port = 8000)"'
```

Configure the website using `website/env.example`. The pipeline's existing `env.R` setup supplies Postgres and S3-compatible storage credentials. Those services and the source datasets remain external inputs. Running targets can fetch source data and overwrite database tables, so the environment check is the appropriate first command.

No direnv configuration is required. Use the explicit `nix develop -c` commands in automation and agent sessions.

The flake supports Linux on x86-64 and ARM64, and macOS on Apple Silicon. The pinned Nixpkgs no longer supports Intel macOS. Runtime validation for this change uses x86-64 Linux.
