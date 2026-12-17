get_mcp_hist_results <- function(election_results) {
  election_results |>
    group_by(kommune, valg, party_code) |>
    summarise(voteshare = sum(votes) / sum(total_votes), .groups = "drop")
}

# Pivot a wide table (`kommune` + one column per variable) into a
# municipality-by-municipality table of min-max scaled values.
coerce_to_correlation <- function(df) {
  df |>
    pivot_longer(cols = -1, names_to = "variable", values_to = "value") |>
    group_by(variable) |>
    mutate(
      value = (value - min(value, na.rm = TRUE)) /
        (max(value, na.rm = TRUE) - min(value, na.rm = TRUE))
    ) |>
    pivot_wider(names_from = kommune, values_from = value) |>
    na.omit() |>
    ungroup() |>
    select(-variable)
}

get_vote_correlation <- function(mcp_hist_results) {
  mcp_hist_results |>
    mutate(election_party = paste0(valg, "_", party_code)) |>
    select(kommune, voteshare, election_party) |>
    pivot_wider(
      names_from = election_party,
      values_from = voteshare,
      values_fill = 0
    ) |>
    coerce_to_correlation()
}

get_region_correlation <- function(mcp_info) {
  # One indicator column per region, one row per municipality.
  mcp_info |>
    select(kommune, region) |>
    filter(kommune != "Christiansø") |>
    mutate(value = 1) |>
    pivot_wider(
      names_from = region,
      values_from = value,
      values_fill = 0
    ) |>
    janitor::clean_names() |>
    coerce_to_correlation()
}

construct_correlation_matrix <- function(vote_covariance, regions_covariance) {
  message(glue(
    "Constructing C with vote_covariance={nrow(vote_covariance)}x{ncol(vote_covariance)} ",
    "and regions_covariance={nrow(regions_covariance)}x{ncol(regions_covariance)}."
  ))

  vote_covariance <- as.matrix(vote_covariance)
  regions_covariance <- as.matrix(regions_covariance)
  vote_covariance[is.na(vote_covariance)] <- 0
  regions_covariance[is.na(regions_covariance)] <- 0

  common_ids <- intersect(colnames(vote_covariance), colnames(regions_covariance))

  if (length(common_ids) == 0) {
    message("No shared ids between covariance matrices; falling back to vote covariance only.")
    regions_covariance <- matrix(0, nrow(vote_covariance), ncol(vote_covariance), dimnames = dimnames(vote_covariance))
  } else {
    vote_covariance <- vote_covariance[common_ids, common_ids, drop = FALSE]
    regions_covariance <- regions_covariance[common_ids, common_ids, drop = FALSE]
  }

  # Weights estimated in a separate model.
  baseline_w <- 0.04175
  vote_w <- 0.25825
  region_w <- 0.1

  C <- baseline_w + vote_w * vote_covariance + region_w * regions_covariance

  # Ensure no correlations are above 1
  C[C > 1] <- 1
  C
}
