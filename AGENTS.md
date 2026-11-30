# Development environment

Use the repository's Nix development shell for project commands. Run commands
with `nix develop -c <command>` from the repository root. The shell provides
Node.js 24, PNPM 10, the locked R version, renv, CmdStan, and native pipeline
dependencies. Restore dependencies and run checks as described in
`docs/development.md`. Do not use a global R or install CmdStan outside Nix.
