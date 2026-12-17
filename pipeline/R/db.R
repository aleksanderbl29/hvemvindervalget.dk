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
