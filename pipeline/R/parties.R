get_parties <- function() {
  # Founding date (a "01-01" date means only the year is known) and left-right
  # placement (1 = furthest left) for the parties the model tracks.
  party_details <- tribble(
    ~party_code, ~party_begin, ~l_r_scale,
    "Ø", "01-01-1989", 1,
    "Å", "27-11-2013", 2,
    "F", "01-01-1959", 3,
    "A", "01-01-1871", 4,
    "B", "21-05-1905", 5,
    "M", "01-01-2022", 6,
    "V", "01-01-1870", 7,
    "C", "22-02-1916", 8,
    "Æ", "23-06-2022", 9,
    "I", "07-05-2007", 10, # Founded as Ny Alliance
    "O", "06-10-1995", 11,
    "H", "15-01-2025", 12
  ) |>
    mutate(party_begin = dmy(party_begin))

  parties <- aleksandeR::parties |>
    select(party_code, party_name, party_name_short, party_color) |>
    left_join(party_details, by = "party_code")

  write_db_table("parties", parties)
}
