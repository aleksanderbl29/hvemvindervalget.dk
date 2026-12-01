if (!file.exists("pipeline/renv.lock")) {
  stop("Run from the repository root with nix develop -c Rscript --vanilla pipeline/scripts/restore.R")
}

options(renv.consent = TRUE)
project <- normalizePath("pipeline")
renv::restore(project = project, library = renv::paths$library(project = project), prompt = FALSE)
