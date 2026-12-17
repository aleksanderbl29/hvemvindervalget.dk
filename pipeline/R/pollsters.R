get_pollsters <- function(polls) {
  pollsters <- polls |>
    filter(segment == "all") |>
    group_by(pollster) |>
    summarise(
      n_polls = n(),
      timerange = glue("{year(min(poll_date))} til {year(max(poll_date))}")
    ) |>
    rename(name = pollster)

  write_db_table("pollsters", pollsters)
}
