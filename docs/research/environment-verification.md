# Environment verification

Verified on 2026-11-30 on x86-64 Linux, through the repository's Nix shell. The runtime is R 4.5.2, renv 1.1.6, cmdstanr 0.9.0.9000 and CmdStan 2.40.0, alongside Node.js 24 and PNPM 10.

## Results

| Check | Result |
| --- | --- |
| `nix flake show --all-systems --no-write-lock-file` | The three advertised shells evaluate: x86-64 Linux, ARM64 Linux and Apple Silicon macOS. |
| Full R dependency restore | Completed. Repeating the restore reports that the library is synchronized with the lockfile. |
| `renv::status()` | No issues. Source dependencies, lockfile and library are consistent. |
| Full environment script | All 225 locked packages load; normalized versions and GitHub commit IDs match. |
| Native runtime operations | Private event-loop callback, kilometre-to-metre conversion, coordinate-projection round trip and V8 evaluation pass. |
| CmdStan | A fresh normal model compiles and runs two sequential HMC chains with finite draws and successful return codes. |
| BOCPD reference | R matches exhaustive segmentation. Stan matches R evidence and run probabilities within `1e-10`. |
| Website dependency install | Frozen PNPM lockfile install succeeds. |
| Website checks | Lint, typecheck and the working-tree comment tests pass. |
| Diff whitespace check | Passes. |

Use [the development guide](../development.md) to reproduce setup and the full runtime check. Reproduce the statistical reference with:

```sh
nix develop -c Rscript --vanilla docs/research/bocpd-reference.R --stan
```

The [dependency-repair record](restore-provenance.md) explains the missing package entries, recovered personal-package source, patched dependency releases and native-library choices. No global R or home-directory CmdStan installation was used.

## Limits

The BOCPD experiment is a scalar numerical reference, not a fitted Danish polling model. Real-poll calibration, fieldwork-lag sensitivity and historical backtests remain the implementation gates in [the architecture](poll-average-architecture.md).

The production targets graph, database publication and election forecast were not run. They need external data and service configuration. Website checks used the existing working tree, which includes the user's pre-existing uncommitted changes. Runtime validation covers x86-64 Linux; the other two shells were evaluated, not executed on their target hardware.
