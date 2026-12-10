/**
 * Official result of Folketingsvalget 1 November 2022 in Denmark (excluding
 * the Faroe Islands and Greenland). Vote share in percent of valid votes,
 * seats out of the 175 seats elected in Denmark.
 * Source: Danmarks Statistik.
 */
export const ELECTION_2022 = {
  date: "2022-11-01",
  seats: 175,
  majority: 90,
  sourceName: "Danmarks Statistik",
  sourceUrl: "https://www.dst.dk/valg/Valg1968094/valgopg/valgopgHL.htm",
  results: [
    { code: "A", share: 27.5, seats: 50 },
    { code: "V", share: 13.3, seats: 23 },
    { code: "M", share: 9.3, seats: 16 },
    { code: "F", share: 8.3, seats: 15 },
    { code: "Æ", share: 8.1, seats: 14 },
    { code: "I", share: 7.9, seats: 14 },
    { code: "C", share: 5.5, seats: 10 },
    { code: "Ø", share: 5.1, seats: 9 },
    { code: "B", share: 3.8, seats: 7 },
    { code: "D", share: 3.7, seats: 6 },
    { code: "Å", share: 3.3, seats: 6 },
    { code: "O", share: 2.6, seats: 5 },
    { code: "Q", share: 0.9, seats: 0 },
    { code: "K", share: 0.5, seats: 0 },
  ],
} as const;

export const RESULT_2022_BY_CODE: Record<string, { share: number; seats: number }> =
  Object.fromEntries(ELECTION_2022.results.map(({ code, share, seats }) => [code, { share, seats }]));
