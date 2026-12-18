# Verian/Gallup do not publish sample sizes; 1500 is based on e-mail
# correspondence with their National Director.
estimated_verian_gallup_respondents <- 1500

# Shared tail for both Verian sources: tag and order the long poll table.
finish_verian_polls <- function(polls) {
  polls |>
    mutate(
      pollster = "Verian",
      n = estimated_verian_gallup_respondents,
      segment = "all"
    ) |>
    select(party_code, party_name, poll_date, value, segment, pollster, n)
}

# Dates come either as "dd-mm-yyyy" strings or as Excel serial numbers.
parse_verian_date <- function(x) {
  coalesce(
    suppressWarnings(dmy(x)),
    janitor::excel_numeric_to_date(suppressWarnings(as.numeric(x)))
  )
}

read_verian_excel <- function(path) {
  import <- readxl::read_excel(path)[5:21, ]

  colnames(import) <- c("party", import[1, 2:ncol(import)])

  import[3:nrow(import), 1:(ncol(import) - 2)] |>
    pivot_longer(!party, names_to = "poll_date", values_to = "value") |>
    filter(!poll_date %in% c("Valget den 1-11-2022", "38370")) |>
    separate(
      party,
      into = c("party_code", "party_name"),
      sep = " – ",
      extra = "merge"
    ) |>
    mutate(
      value = as.numeric(value),
      poll_date = parse_verian_date(poll_date)
    ) |>
    finish_verian_polls()
}

read_gallup_excel <- function(path) {
  readxl::read_excel(path) |>
    select(!c(Andre, SUM)) |>
    pivot_longer(!Dato, names_to = "party", values_to = "value") |>
    separate(
      party,
      into = c("party_code", "party_name"),
      sep = " - ",
      extra = "merge"
    ) |>
    drop_na(value) |>
    mutate(poll_date = parse_verian_date(Dato)) |>
    finish_verian_polls()
}
