# Parties active on election day, with A moved last so it becomes the
# reference category of the additive log-ratio (ALR) transform.
get_forecast_parties <- function(parties, election_day) {
  active_parties <- parties |>
    filter(party_begin <= election_day) |>
    arrange(party_code)

  ref_party <- if ("A" %in% active_parties$party_code) "A" else active_parties$party_code[1]

  active_parties |>
    arrange(party_code == ref_party) |>
    mutate(party_id = row_number())
}

# Party label columns joined onto model draws.
party_labels <- function(forecast_parties) {
  forecast_parties |>
    select(party_id, party_code, party_name, party_name_short)
}

normalize_simplex <- function(x, eps = 1e-6) {
  x <- pmax(x, eps)
  x / sum(x)
}

alr_transform <- function(x) {
  x <- normalize_simplex(x)
  log(x[-length(x)] / x[length(x)])
}

inv_alr_transform <- function(z) {
  exp_z <- exp(c(z, 0))
  exp_z / sum(exp_z)
}

# Mean, 10th, 50th and 90th percentile of `value` per group. Extra summaries
# can be passed through `...`.
summarise_draws <- function(draws, value, name, by, ...) {
  draws |>
    group_by(across(all_of(by))) |>
    summarise(
      "mean_{name}" := mean({{ value }}),
      p10 = quantile({{ value }}, 0.1),
      "median_{name}" := quantile({{ value }}, 0.5),
      p90 = quantile({{ value }}, 0.9),
      ...,
      .groups = "drop"
    )
}
