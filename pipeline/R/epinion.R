epinion_api_url <- "https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData"

# DR's party ids are lower-case party letters with Æ/Ø/Å spelled out.
epinion_party_codes <- c(ae = "Æ", oe = "Ø", aa = "Å")

get_epinion_poll_list <- function(base_url = epinion_api_url) {
  request(base_url) |>
    req_perform() |>
    resp_body_string() |>
    jsonlite::fromJSON() |>
    as_tibble() |>
    filter(!coalesce(as.logical(isElection), FALSE))
}

get_epinion_polls <- function(poll_list, parties, base_url = epinion_api_url) {
  response <- request(base_url) |>
    req_url_query(id = poll_list$id) |>
    req_perform() |>
    resp_body_string() |>
    jsonlite::fromJSON()

  # The sample size is the last number in the description, e.g. "1.234" or "987".
  n <- str_extract_all(response$description, "\\d+\\.\\d{3}|\\b\\d{3}\\b")[[1]] |>
    unique() |>
    str_remove_all("[.]") |>
    tail(n = 1) |>
    as.numeric()

  polls <- response$surveyDataPoints |>
    as_tibble() |>
    mutate(
      poll_date = as_date(poll_list$validFromDate),
      pollster = "Epinion",
      n = n,
      party_code = coalesce(unname(epinion_party_codes[partyId]), str_to_upper(partyId)),
      value = percentage
    ) |>
    left_join(parties, by = join_by(party_code)) |>
    drop_na() |>
    select(party_code, party_name, poll_date, value, segment, pollster, n)

  Sys.sleep(api_sleep_time)

  polls
}
