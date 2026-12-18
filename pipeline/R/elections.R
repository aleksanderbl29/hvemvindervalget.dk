# https://valgdatabase.dst.dk/data?query=a93a130b-4358-4fed-8b72-aa0d8ea0c927-5

read_election_dates <- function(path) {
  read_csv2(path) |>
    select(valg_dato = Valgdag, valg_id = ValgId) |>
    mutate(valg_dato = ymd(valg_dato)) |>
    # Placeholder row (id 999) for the 2025 municipal election, which is not in
    # the DST export.
    add_row(valg_dato = ymd("2025-11-18"), valg_id = 999) |>
    arrange(valg_dato) |>
    mutate(valg = paste0("FV", year(valg_dato)))
}

read_election_results <- function(
  path,
  election_dates,
  mcp_info,
  parties
) {
  # One row per polling station x election x column ("FVyyyy - <party or total>").
  results <- read_csv2(path) |>
    select(
      gruppe = Gruppe,
      valgsted_id = ValgstedId,
      kreds_nr = KredsNr,
      storkreds_nr = StorKredsNr,
      landsdel_nr = LandsdelsNr,
      starts_with("FV") & !ends_with(c("Afgivne stemmer", "Andre ugyldige stemmer", "Blanke stemmer"))
    ) |>
    mutate(across(!c(gruppe, valgsted_id), ~ as.double(str_replace_all(., ",", ".")))) |>
    pivot_longer(cols = starts_with("FV"), names_to = "valg", values_to = "stemmer") |>
    # Party columns can contain " - " themselves; only the first split matters.
    separate(col = valg, into = c("valg", "party_code"), sep = " - ", extra = "drop")

  total_votes <- results |>
    filter(party_code == "Gyldige stemmer") |>
    distinct(valgsted_id, valg, total_votes = stemmer)

  results |>
    filter(!party_code %in% c("Stemmeberettigede", "Gyldige stemmer")) |>
    left_join(total_votes, by = c("valgsted_id", "valg")) |>
    left_join(election_dates, by = "valg") |>
    mutate(
      valg = as.factor(valg),
      percent = (stemmer / total_votes) * 100,
      kommune_id = as.numeric(substr(valgsted_id, 1, 3)),
      party_code = substr(party_code, 1, 1)
    ) |>
    left_join(parties, by = join_by(party_code)) |>
    left_join(mcp_info, by = join_by(kommune_id)) |>
    drop_na(percent, party_name) |>
    filter(valg_dato > party_begin) |>
    select(
      kommune,
      kommune_id,
      storkreds_nr,
      landsdel_nr,
      valgsted = gruppe,
      valg,
      date = valg_dato,
      total_votes,
      votes = stemmer,
      percent,
      party_code,
      party_name
    )
}
