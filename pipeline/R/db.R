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

# Upsert `value` into table `name`, keyed by `by`: matching rows are updated,
# new keys appended, and rows not in `value` (plus any extra columns) are kept.
# A missing table is created from `value`. Otherwise `value` is staged in a
# temporary table so the update and the append run as plain SQL inside one
# transaction (all or nothing). Uses update + append rather than
# `rows_upsert()` so no unique constraint on `by` is required.
# Needs a direct (non-pooled) DB_HOST: the temporary staging table must live on
# the same server session as the transaction, which PgBouncer transaction
# pooling (Neon "-pooler" hosts) does not guarantee.
upsert_db_table <- function(name, value, by) {
  con <- connect_to_db()
  on.exit(DBI::dbDisconnect(con))
  if (!DBI::dbExistsTable(con, name)) {
    DBI::dbWriteTable(con, name = name, value = value)
    return(invisible(Sys.time()))
  }
  staged <- dplyr::copy_to(
    con, value,
    name = paste0(name, "_staged"), overwrite = TRUE
  )
  DBI::dbWithTransaction(con, {
    table <- dplyr::tbl(con, name)
    new_rows <- dplyr::anti_join(staged, table, by = by)
    dplyr::rows_update(
      table, staged,
      by = by, unmatched = "ignore", in_place = TRUE
    )
    dplyr::rows_append(table, new_rows, in_place = TRUE)
  })
  invisible(Sys.time())
}
