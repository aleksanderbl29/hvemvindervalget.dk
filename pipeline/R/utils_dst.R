bulk_get_dst_table <- function(table) {
  metadata <- dst_meta(table)
  query <- dkstat:::get_var_options(metadata, dkstat:::get_vars(metadata))

  dst_get_data(
    table = table,
    query = query,
    lang = "da",
    parse_dst_tid = TRUE,
    format = "BULK"
  )
}

st_tibble <- function(df) {
  df |>
    st_drop_geometry() |>
    as_tibble()
}
