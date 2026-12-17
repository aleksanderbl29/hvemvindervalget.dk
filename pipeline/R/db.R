connect_to_db <- function() {
  DBI::dbConnect(
    RPostgres::Postgres(),
    dbname = "neondb",
    host = Sys.getenv("DB_HOST"),
    user = Sys.getenv("DB_USER"),
    password = Sys.getenv("DB_PASS"),
    sslmode = "require"
  )
}

# Overwrite table `name` with `value`. Errors propagate on purpose: publishing
# happens in dedicated `*_db` targets, so a failed write fails (and is retried
# by) that target only, while `error = "continue"` lets the rest run.
write_db_table <- function(name, value) {
  con <- connect_to_db()
  on.exit(DBI::dbDisconnect(con))
  DBI::dbWriteTable(con, name = name, value = value, overwrite = TRUE)
  invisible(Sys.time())
}

# Upsert `value` into existing table `name`, keyed by `by`: matching rows are
# updated, new keys appended, and rows not in `value` (plus any extra columns)
# are kept. Uses update + append rather than `rows_upsert()` so no unique
# constraint on `by` is required.
upsert_db_table <- function(name, value, by) {
  con <- connect_to_db()
  on.exit(DBI::dbDisconnect(con))
  table <- dplyr::tbl(con, name)
  existing <- table |>
    dplyr::distinct(dplyr::across(dplyr::all_of(by))) |>
    dplyr::collect()
  dplyr::rows_update(
    table, value,
    by = by, unmatched = "ignore", copy = TRUE, in_place = TRUE
  )
  new_rows <- dplyr::anti_join(value, existing, by = by)
  if (nrow(new_rows) > 0) {
    DBI::dbAppendTable(con, name, new_rows)
  }
  invisible(Sys.time())
}
