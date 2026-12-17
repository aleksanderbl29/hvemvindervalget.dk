get_pollsters <- function(polls) {
  polls |>
    filter(segment == "all") |>
    distinct(across(all_of(poll_key_cols))) |>
    group_by(pollster) |>
    summarise(
      n_polls = n(),
      timerange = paste(year(min(poll_date)), "til", year(max(poll_date)))
    ) |>
    rename(name = pollster)
}
