# Aggregate areas in DST tables that are not municipalities.
dst_areas_filter <- c(
  "084 Region Hovedstaden",
  "085 Region Sjælland",
  "000 Hele landet",
  "081 Region Nordjylland",
  "082 Region Midtjylland",
  "083 Region Syddanmark",
  "411 Christiansø"
)

get_mcp_geo <- function(date) {
  # Region Hovedstaden and Region Sjælland merge into Region Østdanmark.
  geodk::municipalities() |>
    select(-region_code) |>
    mutate(
      region_name = if_else(
        region_name %in% c("Region Hovedstaden", "Region Sjælland"),
        "Region Østdanmark",
        region_name
      )
    )
}

get_mcp_info <- function(mcp_geo) {
  mcp_geo |>
    st_tibble() |>
    mutate(kommune_id = as.numeric(substr(code, 2, 4))) |>
    select(kommune_id, kommune = name, region = region_name)
}

get_mcp_accounts <- function(date) {
  # REGK11: Kommunernes regnskaber på hovedkonti - efter område, hovedkonto,
  # dranst, art og prisenhed. Filtered to løbende priser pr. indbygger (kr.).
  bulk_get_dst_table("REGK11") |>
    janitor::clean_names() |>
    filter(
      str_starts(prisenhed, "INDL"),
      !omrade %in% dst_areas_filter
    ) |>
    mutate(year = year(tid)) |>
    select(omrade, funk1, dranst, art, year, value)
}

get_mcp_daycare_pricing <- function(date) {
  # RES88: Årstakster i børnepasning efter område og foranstaltningsart
  dst_get_all_data("RES88")
}

get_turnout_pct <- function(date) {
  dst_get_all_data("KVPCT")
}
