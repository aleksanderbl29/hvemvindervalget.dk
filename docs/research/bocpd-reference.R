update_batch <- function(mean, variance, batch) {
  log_predictive <- 0
  for (row in seq_len(nrow(batch))) {
    y <- batch$y[row]
    noise <- batch$variance[row]
    log_predictive <- log_predictive + dnorm(y, mean, sqrt(variance + noise), log = TRUE)
    next_variance <- 1 / (1 / variance + 1 / noise)
    mean <- next_variance * (mean / variance + y / noise)
    variance <- next_variance
  }
  list(mean = mean, variance = variance, log_predictive = log_predictive)
}

log_sum_exp <- function(x) max(x) + log(sum(exp(x - max(x))))

filter_calendar <- function(batches, hazard, prior_mean = 0, prior_variance = 4) {
  states <- list(update_batch(prior_mean, prior_variance, batches[[1]]))
  log_weights <- 0
  log_evidence <- states[[1]]$log_predictive
  if (length(batches) > 1L) {
    for (day in 2:length(batches)) {
      reset <- update_batch(prior_mean, prior_variance, batches[[day]])
      growth <- lapply(states, function(state) {
        update_batch(state$mean, state$variance, batches[[day]])
      })
      next_weights <- c(
        log(hazard) + reset$log_predictive,
        log1p(-hazard) + log_weights + vapply(growth, function(x) x$log_predictive, numeric(1))
      )
      normalizer <- log_sum_exp(next_weights)
      log_evidence <- log_evidence + normalizer
      log_weights <- next_weights - normalizer
      states <- c(list(reset), growth)
    }
  }
  list(log_evidence = log_evidence, weights = exp(log_weights), states = states)
}

enumerate_calendar <- function(batches, hazard, prior_mean = 0, prior_variance = 4) {
  days <- length(batches)
  paths <- expand.grid(rep(list(c(FALSE, TRUE)), days - 1L))
  if (days == 1L) paths <- data.frame(dummy = FALSE)
  logs <- runs <- means <- numeric(nrow(paths))
  for (path in seq_len(nrow(paths))) {
    breaks <- if (days == 1L) logical() else as.logical(paths[path, ])
    starts <- c(1L, which(breaks) + 1L)
    ends <- c(starts[-1L] - 1L, days)
    logp <- sum(ifelse(breaks, log(hazard), log1p(-hazard)))
    for (segment in seq_along(starts)) {
      batch <- do.call(rbind, batches[starts[segment]:ends[segment]])
      count <- nrow(batch)
      if (count) {
        covariance <- diag(batch$variance, nrow = count) + prior_variance
        residual <- batch$y - prior_mean
        logp <- logp - (count * log(2 * pi) +
          as.numeric(determinant(covariance, logarithm = TRUE)$modulus) +
          as.numeric(crossprod(residual, solve(covariance, residual)))) / 2
      }
    }
    logs[path] <- logp
    runs[path] <- days - tail(starts, 1L)
    last <- do.call(rbind, batches[tail(starts, 1L):days])
    means[path] <- (prior_mean / prior_variance + sum(last$y / last$variance)) /
      (1 / prior_variance + sum(1 / last$variance))
  }
  evidence <- log_sum_exp(logs)
  probabilities <- exp(logs - evidence)
  weights <- vapply(0:(days - 1L), function(run) sum(probabilities[runs == run]), numeric(1))
  list(log_evidence = evidence, weights = weights, mean = sum(probabilities * means))
}

empty <- data.frame(y = numeric(), variance = numeric())
batches <- list(
  data.frame(y = c(-0.1, 0.2), variance = c(0.2, 0.3)),
  empty,
  data.frame(y = 0.1, variance = 0.2),
  data.frame(y = c(2.8, 3.1), variance = c(0.2, 0.4)),
  data.frame(y = 3, variance = 0.2),
  empty
)
hazard <- 0.05
for (day in seq_along(batches)) {
  filtered <- filter_calendar(batches[seq_len(day)], hazard)
  enumerated <- enumerate_calendar(batches[seq_len(day)], hazard)
  filtered_mean <- sum(filtered$weights * vapply(filtered$states, function(x) x$mean, numeric(1)))
  stopifnot(abs(filtered$log_evidence - enumerated$log_evidence) < 1e-10)
  stopifnot(max(abs(filtered$weights - enumerated$weights)) < 1e-10)
  stopifnot(abs(filtered_mean - enumerated$mean) < 1e-10)
}
reversed <- lapply(batches, function(batch) batch[rev(seq_len(nrow(batch))), , drop = FALSE])
stopifnot(max(abs(filter_calendar(reversed, hazard)$weights - filtered$weights)) < 1e-10)
stopifnot(abs(filter_calendar(rep(list(empty), 6L), hazard)$weights[1] - hazard) < 1e-10)
before_shift <- filter_calendar(batches[1:3], hazard)$weights[1]
at_shift <- filter_calendar(batches[1:4], hazard)$weights[1]
stopifnot(at_shift > before_shift)
old_weights <- c(0.2, 0.8)
old_predictives <- c(0.01, 0.7)
after_observation_reset <- sum(old_weights * old_predictives * hazard) /
  sum(old_weights * old_predictives)
stopifnot(abs(after_observation_reset - hazard) < 1e-15)
cat("Calendar recursion matches exhaustive paths, evidence and posterior mean.\n")
cat("Same-day ordering, empty days and reset indexing checks passed.\n")

if ("--stan" %in% commandArgs(trailingOnly = TRUE)) {
  options(renv.consent = TRUE)
  stan_source <- normalizePath("docs/research/bocpd-reference.stan")
  renv::load(project = "pipeline")
  cmdstanr::set_cmdstan_path(Sys.getenv("CMDSTAN"))
  work <- tempfile("bocpd-reference-")
  dir.create(work)
  stan_file <- file.path(work, "bocpd-reference.stan")
  file.copy(stan_source, stan_file)
  model <- cmdstanr::cmdstan_model(stan_file)
  y <- c(-0.1, 0, 0.1, 3, 3.1, 0)
  observed <- c(1L, 0L, 1L, 1L, 1L, 0L)
  data <- list(T = length(y), y = y, observed = observed, hazard = hazard,
    prior_mean = 0, prior_variance = 4, noise = 0.2)
  fit <- model$sample(data = data, fixed_param = TRUE, chains = 1L,
    iter_warmup = 0L, iter_sampling = 1L, seed = 42L, refresh = 0L,
    output_dir = work, sig_figs = 18L)
  stopifnot(all(fit$return_codes() == 0L))
  stan_result <- as.numeric(posterior::as_draws_matrix(fit$draws("result"))[1, ])
  reference <- filter_calendar(lapply(seq_along(y), function(day) {
    if (observed[day]) data.frame(y = y[day], variance = 0.2) else empty
  }), hazard)
  expected <- c(reference$log_evidence, reference$weights)
  stopifnot(max(abs(stan_result - expected)) < 1e-10)
  cat("Stan and R agree on marginal evidence and run probabilities.\n")
  unlink(work, recursive = TRUE)
}
