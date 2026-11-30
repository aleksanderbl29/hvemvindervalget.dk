if (!file.exists("pipeline/renv.lock")) {
  stop("Run from the repository root with nix develop -c Rscript --vanilla pipeline/scripts/check-environment.R")
}

options(renv.consent = TRUE)
lock <- renv::lockfile_read("pipeline/renv.lock")
renv::load(project = "pipeline")
stopifnot(as.character(getRversion()) == lock$R$Version)
if (!"--stan-only" %in% commandArgs(trailingOnly = TRUE)) {
  stopifnot(isTRUE(renv::status()$synchronized))
  packages <- names(lock$Packages)
  missing <- packages[!vapply(packages, requireNamespace, logical(1), quietly = TRUE)]
  if (length(missing)) {
    stop("Locked packages cannot load: ", paste(missing, collapse = ", "))
  }
  versions <- vapply(packages, function(package) {
    as.character(utils::packageVersion(package))
  }, character(1))
  expected <- vapply(lock$Packages, function(package) {
    as.character(package_version(package$Version))
  }, character(1))
  stopifnot(identical(versions, expected))
  for (package in packages) {
    expected_sha <- lock$Packages[[package]]$RemoteSha
    if (!is.null(expected_sha)) {
      stopifnot(identical(utils::packageDescription(package)$RemoteSha, expected_sha))
    }
  }
  loop <- later::create_loop()
  callback_completed <- FALSE
  later::later(function() callback_completed <<- TRUE, loop = loop)
  later::run_now(loop = loop)
  stopifnot(callback_completed)
  point <- sf::st_sfc(sf::st_point(c(12.5683, 55.6761)), crs = 4326)
  round_trip <- sf::st_transform(sf::st_transform(point, 3857), 4326)
  stopifnot(max(abs(sf::st_coordinates(point) - sf::st_coordinates(round_trip))) < 1e-8)
  kilometre <- units::set_units(1, "km", mode = "standard")
  stopifnot(as.numeric(units::set_units(kilometre, "m", mode = "standard")) == 1000)
  context <- V8::v8()
  stopifnot(identical(context$eval("1 + 1"), "2"))
  cat("Loaded", length(packages), "locked packages\n")
}

cmdstanr::set_cmdstan_path(Sys.getenv("CMDSTAN"))
cmdstanr::check_cmdstan_toolchain(fix = FALSE, quiet = FALSE)
cat("R:", as.character(getRversion()), "\n")
cat("CmdStan:", as.character(cmdstanr::cmdstan_version()), "\n")

work <- tempfile("stan-environment-")
dir.create(work)
stan_file <- file.path(work, "normal.stan")
writeLines(c(
  "data { int<lower=1> N; vector[N] y; }",
  "parameters { real mu; }",
  "model { mu ~ normal(0, 1); y ~ normal(mu, 1); }"
), stan_file)
model <- cmdstanr::cmdstan_model(stan_file, quiet = TRUE)
fit <- model$sample(
  data = list(N = 4L, y = c(-0.2, 0.1, 0.3, -0.1)),
  seed = 42L, chains = 2L, parallel_chains = 1L,
  iter_warmup = 200L, iter_sampling = 200L, refresh = 0L,
  output_dir = work
)
stopifnot(all(fit$return_codes() == 0L))
stopifnot(all(is.finite(posterior::as_draws_matrix(fit$draws("mu")))))
cat("Stan compilation and sampling passed\n")
unlink(work, recursive = TRUE)
