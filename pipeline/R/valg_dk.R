valg_dk_election_id <- "47b883ef-d0d3-4cb6-9da5-91963f0e9ba0" # fv26 (kv25: 1705ff7b-7390-48d8-b701-6bcd430dc835)

# valg.dk rejects requests without a session-looking cookie; any random
# 32-character hex string works.
valg_dk_cookie <- "NSC_mc_wt_wbm_qspe=0dde57ead4f0f501e1df555e53be196b"

valg_dk_request <- function(url, election_header = TRUE) {
  headers <- list(Cookie = valg_dk_cookie)
  if (election_header) headers[["X-Election-ID"]] <- valg_dk_election_id

  request(url) |>
    req_headers(!!!headers)
}

valg_dk_json <- function(url, ...) {
  valg_dk_request(url, ...) |>
    req_perform() |>
    resp_body_string() |>
    jsonlite::fromJSON()
}

get_election_overview <- function(
  base_url = "https://valg.dk/api/overview/ge-election-overview"
) {
  overview <- valg_dk_json(base_url)
  areas <- as_tibble(overview$mapAreaDtoList)

  # Not every area has a `name`; fall back to displayName, then code.
  if (!"name" %in% names(areas)) {
    fallback <- intersect(c("displayName", "code"), names(areas))
    areas$name <- if (length(fallback) > 0) areas[[fallback[1]]] else NA_character_
  }

  areas |>
    mutate(lastUpdate = as_datetime(overview$voteCountStatusDto$recentUpdateTimestamp))
}

get_data_csv <- function(municipality) {
  municipality_id <- municipality$id
  url <- glue(
    "https://valg.dk/api/export-data/export-ge-data-csv",
    "?ElectionId={valg_dk_election_id}&MunicipalityId={municipality_id}"
  )

  message(glue(
    "Fetching valg.dk export for municipality_id={municipality_id} ",
    "with election_id={valg_dk_election_id}."
  ))

  response <- tryCatch(
    valg_dk_request(url) |> req_perform(),
    error = function(e) {
      message(glue("valg.dk request failed for get_data_csv({municipality_id}): {conditionMessage(e)}"))
      NULL
    }
  )

  results <- if (is.null(response)) {
    tibble(status = "request_failed")
  } else {
    response |>
      resp_body_string() |>
      read_csv2(col_types = cols("c", "c", "c", "c", "d")) |>
      janitor::clean_names() |>
      mutate(status = "ok")
  }

  Sys.sleep(api_sleep_time)

  results |>
    mutate(
      municipality = municipality$name,
      municipality_id = municipality_id,
      last_pull = now(),
      .before = status
    )
}

get_election_ids <- function() {
  valg_dk_json("https://valg.dk/api/election", election_header = FALSE) |>
    _$municipalElections |>
    as_tibble() |>
    mutate(electionDate = ymd(electionDate)) |>
    arrange(desc(electionDate))
}
