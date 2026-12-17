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

# Overwrite table `name` with `value`. Failures are logged rather than thrown so
# a database outage does not stop the rest of the pipeline. Returns `value`
# invisibly so it can sit at the end of a pipe.
write_db_table <- function(name, value) {
  tryCatch(
    {
      con <- connect_to_db()
      on.exit(DBI::dbDisconnect(con))
      DBI::dbWriteTable(con, name = name, value = value, overwrite = TRUE)
    },
    error = function(e) {
      message(glue("DB write failed for table `{name}`: {conditionMessage(e)}"))
    }
  )

  invisible(value)
}
