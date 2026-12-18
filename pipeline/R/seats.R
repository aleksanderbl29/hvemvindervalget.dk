# Folketing seat structure: 135 constituency seats in 10 storkredse plus 40
# compensatory seats spread over 3 landsdele, 175 seats in total.
get_folketing_seat_metadata <- function() {
  constituencies <- tribble(
    ~landsdel_nr, ~storkreds_nr, ~storkreds, ~constituency_seats,
    1L, 1L, "Kobenhavns Storkreds", 17L,
    1L, 2L, "Kobenhavns Omegns Storkreds", 11L,
    1L, 3L, "Nordsjaellands Storkreds", 10L,
    1L, 4L, "Bornholms Storkreds", 2L,
    2L, 5L, "Sjallands Storkreds", 20L,
    2L, 6L, "Fyns Storkreds", 12L,
    2L, 7L, "Sydjyllands Storkreds", 17L,
    3L, 8L, "Ostjyllands Storkreds", 19L,
    3L, 9L, "Vestjyllands Storkreds", 13L,
    3L, 10L, "Nordjyllands Storkreds", 14L
  )

  provinces <- tribble(
    ~landsdel_nr, ~landsdel, ~compensatory_seats,
    1L, "Hovedstaden", 12L,
    2L, "Sjalland-Syddanmark", 14L,
    3L, "Midtjylland-Nordjylland", 14L
  ) |>
    left_join(
      constituencies |>
        group_by(landsdel_nr) |>
        summarise(constituency_seats = sum(constituency_seats)),
      by = "landsdel_nr"
    )

  list(
    constituencies = constituencies,
    provinces = provinces,
    total_seats = 175L
  )
}

get_latest_storkreds_baseline <- function(election_results, forecast_parties, seat_metadata) {
  latest_results <- election_results |>
    filter(date == max(date))

  total_votes <- latest_results |>
    group_by(landsdel_nr, storkreds_nr) |>
    summarise(total_votes = sum(votes, na.rm = TRUE), .groups = "drop")
  national_total_votes <- sum(total_votes$total_votes)

  party_votes <- latest_results |>
    filter(party_code %in% forecast_parties$party_code) |>
    group_by(landsdel_nr, storkreds_nr, party_code) |>
    summarise(votes = sum(votes, na.rm = TRUE), .groups = "drop") |>
    right_join(
      seat_metadata$constituencies |>
        select(landsdel_nr, storkreds_nr) |>
        crossing(party_code = forecast_parties$party_code),
      by = c("landsdel_nr", "storkreds_nr", "party_code")
    ) |>
    mutate(votes = coalesce(votes, 0)) |>
    left_join(total_votes, by = c("landsdel_nr", "storkreds_nr")) |>
    left_join(
      forecast_parties |>
        select(party_code, party_id, party_name_short),
      by = "party_code"
    ) |>
    mutate(
      storkreds_share = votes / total_votes,
      storkreds_vote_weight = total_votes / national_total_votes
    )

  national_baseline <- party_votes |>
    group_by(party_code, party_id, party_name_short) |>
    summarise(votes = sum(votes), .groups = "drop") |>
    mutate(national_share = votes / sum(votes))

  list(
    storkreds_votes = party_votes,
    national_baseline = national_baseline
  )
}

# Hare quota with largest remainders.
allocate_by_largest_remainder <- function(votes, n_seats) {
  quota <- sum(votes) / n_seats

  if (quota <= 0) {
    return(rep(0L, length(votes)))
  }

  raw <- votes / quota
  seats <- floor(raw)
  remaining <- n_seats - sum(seats)

  if (remaining > 0) {
    winners <- order(raw - seats, decreasing = TRUE)[seq_len(remaining)]
    seats[winners] <- seats[winners] + 1
  }

  seats
}

# Highest-averages allocation: each seat goes to the largest votes / divisor_fn(seats so far).
allocate_divisor_seats <- function(votes, n_seats, divisor_fn) {
  seat_counts <- rep(0L, length(votes))

  for (seat_idx in seq_len(n_seats)) {
    winner <- which.max(votes / divisor_fn(seat_counts))
    seat_counts[winner] <- seat_counts[winner] + 1L
  }

  seat_counts
}

# Sum projected votes over the given grouping columns.
sum_projected_votes <- function(projected_votes, ...) {
  projected_votes |>
    group_by(...) |>
    summarise(votes = sum(projected_votes), .groups = "drop")
}

# Scale the latest election's storkreds results so national shares match one
# posterior draw, shrinking 15% towards a uniform national swing.
project_vote_draw_to_storkreds <- function(draw_votes, baseline) {
  draw_share <- set_names(draw_votes$vote_share, draw_votes$party_code)

  baseline$storkreds_votes |>
    left_join(
      baseline$national_baseline |> select(party_code, national_share),
      by = "party_code"
    ) |>
    group_by(landsdel_nr, storkreds_nr) |>
    mutate(
      draw_share = draw_share[party_code],
      stabilized_raw = case_when(
        national_share > 1e-6 ~
          0.85 * storkreds_share * (draw_share / national_share) +
            0.15 * draw_share * storkreds_vote_weight,
        .default = draw_share * storkreds_vote_weight
      ),
      projected_share = normalize_simplex(stabilized_raw),
      projected_votes = projected_share * first(total_votes)
    ) |>
    ungroup()
}

# A party qualifies for compensatory seats with a constituency seat, the
# province quota in at least 2 of 3 landsdele, or 2% of the national vote.
compute_party_eligibility <- function(projected_votes, seat_metadata, constituency_seats_by_party) {
  province_quota <- projected_votes |>
    sum_projected_votes(landsdel_nr) |>
    left_join(seat_metadata$provinces, by = "landsdel_nr") |>
    transmute(landsdel_nr, quota = votes / constituency_seats)

  province_hits <- projected_votes |>
    sum_projected_votes(landsdel_nr, party_code, party_id) |>
    left_join(province_quota, by = "landsdel_nr") |>
    group_by(party_code, party_id) |>
    summarise(province_hits = sum(votes >= quota), .groups = "drop")

  projected_votes |>
    sum_projected_votes(party_code, party_id) |>
    mutate(national_share = votes / sum(votes)) |>
    left_join(province_hits, by = c("party_code", "party_id")) |>
    left_join(
      constituency_seats_by_party |>
        group_by(party_code, party_id) |>
        summarise(constituency_seats = sum(constituency_seats), .groups = "drop"),
      by = c("party_code", "party_id")
    ) |>
    mutate(
      province_hits = coalesce(province_hits, 0L),
      constituency_seats = coalesce(constituency_seats, 0L),
      eligible = constituency_seats > 0 | province_hits >= 2 | national_share >= 0.02
    )
}

# Distribute each party's compensatory seats over landsdele (Sainte-Laguë
# divisors 1, 3, 5, ... counting constituency seats already won), subject to
# each landsdel's fixed number of compensatory seats.
allocate_compensatory_province_seats <- function(
  projected_votes,
  seat_metadata,
  constituency_seats_by_party,
  party_total_seats
) {
  province_grid <- expand_grid(
    landsdel_nr = seat_metadata$provinces$landsdel_nr,
    party_id = party_total_seats$party_id
  ) |>
    left_join(
      projected_votes |> sum_projected_votes(landsdel_nr, party_id),
      by = c("landsdel_nr", "party_id")
    ) |>
    left_join(
      constituency_seats_by_party |>
        group_by(landsdel_nr, party_id) |>
        summarise(constituency_seats = sum(constituency_seats), .groups = "drop"),
      by = c("landsdel_nr", "party_id")
    ) |>
    mutate(
      votes = coalesce(votes, 0),
      constituency_seats = coalesce(constituency_seats, 0L)
    )

  to_party_matrix <- function(values_from) {
    province_grid |>
      select(party_id, landsdel_nr, all_of(values_from)) |>
      pivot_wider(names_from = landsdel_nr, values_from = all_of(values_from), values_fill = 0) |>
      arrange(party_id) |>
      select(-party_id) |>
      as.matrix()
  }
  party_vote_matrix <- to_party_matrix("votes")
  party_constituency_matrix <- to_party_matrix("constituency_seats")

  party_quota <- party_total_seats |>
    mutate(compensatory_seats = pmax(total_seats - constituency_seats, 0L)) |>
    arrange(party_id)

  province_quota <- seat_metadata$provinces |>
    arrange(landsdel_nr) |>
    pull(compensatory_seats)

  assigned <- matrix(
    0L,
    nrow = nrow(party_quota),
    ncol = length(province_quota),
    dimnames = list(party_quota$party_id, sort(seat_metadata$provinces$landsdel_nr))
  )

  for (seat_idx in seq_len(sum(party_quota$compensatory_seats))) {
    quotients <- party_vote_matrix / (2 * (party_constituency_matrix + assigned) + 1)
    quotients[rowSums(assigned) >= party_quota$compensatory_seats, ] <- -Inf
    quotients[, colSums(assigned) >= province_quota] <- -Inf

    winner <- which(quotients == max(quotients), arr.ind = TRUE)[1, ]
    assigned[winner[1], winner[2]] <- assigned[winner[1], winner[2]] + 1L
  }

  as_tibble(assigned, rownames = "party_id") |>
    pivot_longer(cols = -party_id, names_to = "landsdel_nr", values_to = "compensatory_seats") |>
    mutate(across(c(party_id, landsdel_nr), as.integer)) |>
    left_join(party_quota |> select(party_id, party_code), by = "party_id")
}

# Within each landsdel, place a party's compensatory seats in its storkredse
# using divisors 1, 4, 7, ... counting constituency seats already won.
allocate_compensatory_storkreds_seats <- function(
  projected_votes,
  seat_metadata,
  constituency_seats_by_party,
  province_compensatory
) {
  storkreds_grid <- seat_metadata$constituencies |>
    select(landsdel_nr, storkreds_nr) |>
    left_join(
      projected_votes |> sum_projected_votes(landsdel_nr, storkreds_nr, party_id),
      by = c("landsdel_nr", "storkreds_nr"),
      relationship = "one-to-many"
    ) |>
    left_join(
      constituency_seats_by_party |> select(landsdel_nr, storkreds_nr, party_id, constituency_seats),
      by = c("landsdel_nr", "storkreds_nr", "party_id")
    ) |>
    mutate(constituency_seats = coalesce(constituency_seats, 0L))

  province_compensatory |>
    filter(compensatory_seats > 0) |>
    pmap(function(party_id, landsdel_nr, compensatory_seats, party_code) {
      storkredse <- storkreds_grid |>
        filter(landsdel_nr == !!landsdel_nr, party_id == !!party_id) |>
        arrange(storkreds_nr)

      tibble(
        landsdel_nr = landsdel_nr,
        storkreds_nr = storkredse$storkreds_nr,
        party_id = party_id,
        party_code = party_code,
        compensatory_seats = allocate_divisor_seats(
          storkredse$votes,
          compensatory_seats,
          function(seats) 1 + 3 * (storkredse$constituency_seats + seats)
        )
      )
    }) |>
    bind_rows()
}

simulate_folketing_seats <- function(
  vote_forecast_draws,
  election_results,
  forecast_parties
) {
  seat_metadata <- get_folketing_seat_metadata()
  baseline <- get_latest_storkreds_baseline(election_results, forecast_parties, seat_metadata)

  simulate_draw <- function(draw_votes) {
    projected_votes <- project_vote_draw_to_storkreds(draw_votes, baseline)

    constituency_by_party <- projected_votes |>
      left_join(
        seat_metadata$constituencies |> select(storkreds_nr, n_seats = constituency_seats),
        by = "storkreds_nr"
      ) |>
      group_by(landsdel_nr, storkreds_nr) |>
      mutate(
        # D'Hondt; a storkreds without votes awards no seats.
        constituency_seats = if (sum(projected_votes) > 0) {
          allocate_divisor_seats(projected_votes, first(n_seats), function(seats) seats + 1)
        } else {
          0L
        }
      ) |>
      ungroup() |>
      select(landsdel_nr, storkreds_nr, party_code, party_id, constituency_seats)

    eligible_parties <- compute_party_eligibility(projected_votes, seat_metadata, constituency_by_party) |>
      filter(eligible) |>
      select(party_code, party_id)

    eligible_votes <- projected_votes |>
      semi_join(eligible_parties, by = c("party_code", "party_id"))
    eligible_constituency <- constituency_by_party |>
      semi_join(eligible_parties, by = c("party_code", "party_id"))

    party_total_seats <- eligible_votes |>
      sum_projected_votes(party_code, party_id) |>
      mutate(total_seats = allocate_by_largest_remainder(votes, seat_metadata$total_seats)) |>
      left_join(
        eligible_constituency |>
          group_by(party_id) |>
          summarise(constituency_seats = sum(constituency_seats), .groups = "drop"),
        by = "party_id"
      ) |>
      mutate(constituency_seats = coalesce(constituency_seats, 0L))

    province_compensatory <- allocate_compensatory_province_seats(
      eligible_votes,
      seat_metadata,
      eligible_constituency,
      party_total_seats
    )

    storkreds_compensatory <- allocate_compensatory_storkreds_seats(
      eligible_votes,
      seat_metadata,
      eligible_constituency,
      province_compensatory
    )

    draw_votes |>
      select(.draw, party_id, party_code, party_name, party_name_short) |>
      left_join(
        party_total_seats |> select(party_id, total_seats, constituency_seats),
        by = "party_id"
      ) |>
      left_join(
        storkreds_compensatory |>
          group_by(party_id) |>
          summarise(compensatory_seats = sum(compensatory_seats), .groups = "drop"),
        by = "party_id"
      ) |>
      mutate(across(c(total_seats, constituency_seats, compensatory_seats), \(x) coalesce(x, 0L))) |>
      relocate(.draw, .after = last_col())
  }

  vote_forecast_draws |>
    distinct(.draw, party_id, party_code, party_name, party_name_short, vote_share) |>
    arrange(.draw, party_id) |>
    group_split(.draw) |>
    map(simulate_draw) |>
    bind_rows() |>
    arrange(.draw, desc(total_seats), party_code)
}

summarise_seat_draws <- function(seat_draws) {
  seat_draws |>
    summarise_draws(
      total_seats,
      "seats",
      c("party_code", "party_name", "party_name_short"),
      win_constituency_seat_prob = mean(constituency_seats > 0)
    ) |>
    arrange(desc(mean_seats))
}
