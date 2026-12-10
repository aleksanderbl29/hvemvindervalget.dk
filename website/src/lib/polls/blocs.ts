/**
 * The two traditional blocs in Danish politics. Moderaterne sit between them
 * and are counted on their own. Parties not listed here count as "others".
 */
export const BLOCS = [
  { id: "red", name: "Rød blok", parties: ["A", "F", "Ø", "B", "Å"], color: "#b23a35" },
  { id: "middle", name: "Moderaterne", parties: ["M"], color: "#7c5a8f" },
  { id: "blue", name: "Blå blok", parties: ["V", "I", "C", "Æ", "O", "D", "H"], color: "#2c5891" },
] as const;

export type BlocTotal = {
  id: string;
  name: string;
  color: string;
  share: number;
  parties: string[];
};

/** Sum vote shares into blocs. Only parties present in `entries` are listed. */
export function sumBlocs(entries: { party_code: string; value: number }[]): BlocTotal[] {
  const listed = new Set<string>(BLOCS.flatMap((bloc) => [...bloc.parties]));
  const totals: BlocTotal[] = BLOCS.map((bloc) => {
    const members = entries.filter((entry) => (bloc.parties as readonly string[]).includes(entry.party_code));
    return {
      id: bloc.id,
      name: bloc.name,
      color: bloc.color,
      share: members.reduce((sum, entry) => sum + entry.value, 0),
      parties: members.map((entry) => entry.party_code),
    };
  });
  const others = entries.filter((entry) => !listed.has(entry.party_code) && entry.value > 0);
  if (others.length > 0) {
    totals.push({
      id: "other",
      name: "Øvrige",
      color: "#9a9e98",
      share: others.reduce((sum, entry) => sum + entry.value, 0),
      parties: others.map((entry) => entry.party_code),
    });
  }
  return totals;
}

export type BlocTrend = {
  dates: string[];
  blocs: { id: string; name: string; color: string; values: (number | null)[] }[];
};

/** Bloc totals over time from the party trend lines. A member without a value on a date is left out of that sum. */
export function sumBlocTrend(trend: { dates: string[]; series: { code: string; values: (number | null)[] }[] }): BlocTrend {
  return {
    dates: trend.dates,
    blocs: BLOCS.map((bloc) => {
      const members = trend.series.filter((series) => (bloc.parties as readonly string[]).includes(series.code));
      return {
        id: bloc.id,
        name: bloc.name,
        color: bloc.color,
        values: trend.dates.map((_, index) => {
          const present = members.filter((series) => series.values[index] !== null);
          return present.length === 0 ? null : present.reduce((sum, series) => sum + (series.values[index] ?? 0), 0);
        }),
      };
    }),
  };
}
