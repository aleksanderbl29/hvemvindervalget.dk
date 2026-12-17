import { queryDb, toNumber } from "@/lib/db";

/** One party's model summary: mean plus 10th-90th percentile interval. */
export type PartyForecast = {
  partyCode: string;
  partyName: string;
  value: number;
  lowerBound: number | null;
  upperBound: number | null;
};

export type ForecastSection =
  | { status: "ok"; data: PartyForecast[] }
  | { status: "empty" | "error" };

type ForecastRow = Record<string, unknown>;

function toForecasts(rows: ForecastRow[], valueColumn: string, scale: number): PartyForecast[] {
  const scaled = (value: unknown) => {
    const parsed = toNumber(value);
    return parsed === null ? null : parsed * scale;
  };

  return rows.flatMap((row) => {
    const partyCode = String(row.party_code ?? "").trim();
    const value = scaled(row[valueColumn]);
    if (!partyCode || value === null) return [];

    return [
      {
        partyCode,
        partyName: String(row.party_name_short ?? row.party_name ?? partyCode),
        value,
        lowerBound: scaled(row.p10),
        upperBound: scaled(row.p90),
      },
    ];
  });
}

function toSection(data: PartyForecast[] | null): ForecastSection {
  if (data === null) return { status: "error" };
  return data.length > 0 ? { status: "ok", data } : { status: "empty" };
}

/** Vote shares in percent. The pipeline stores fractions, but percent is accepted too. */
export async function loadVoteForecast(): Promise<ForecastSection> {
  const rows = await queryDb<ForecastRow[]>(
    "model:vote_forecast_summary",
    (sql) => sql`
      SELECT party_code, party_name, party_name_short, mean_vote_share, p10, p90
      FROM vote_forecast_summary
    `,
  );
  if (rows === null) return toSection(null);

  const maxValue = Math.max(
    0,
    ...rows.flatMap((row) => [row.mean_vote_share, row.p10, row.p90].map((v) => toNumber(v) ?? 0)),
  );
  const scale = maxValue <= 1.5 ? 100 : 1;

  return toSection(toForecasts(rows, "mean_vote_share", scale));
}

export async function loadSeatForecast(): Promise<ForecastSection> {
  const rows = await queryDb<ForecastRow[]>(
    "model:seat_summary",
    (sql) => sql`
      SELECT party_code, party_name, party_name_short, mean_seats, p10, p90
      FROM seat_summary
    `,
  );
  return toSection(rows && toForecasts(rows, "mean_seats", 1));
}
