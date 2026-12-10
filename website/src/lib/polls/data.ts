import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { LAST_ELECTION_DATE } from "@/lib/config";
import { partyColor } from "@/data/parties";
import type { RechartsChartData } from "@/lib/api/types";
import { computeTrend, type PollTrend } from "./trend";

const share = z.union([z.number(), z.string().trim().min(1)])
  .transform(Number).pipe(z.number().finite().min(0).max(100));
const pollRow = z.object({
  party_code: z.string().min(1),
  poll_date: z.union([z.string(), z.date()])
    .transform((value) => value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10))
    .pipe(z.iso.date()),
  value: share,
  pollster: z.string().nullable(),
});
const weightedRow = z.object({
  party_code: z.string().min(1),
  value: share,
  l_r_scale: z.coerce.number().nullable(),
});

export type Poll = {
  date: string;
  pollster: string;
  results: Record<string, number>;
};
export type PollHistory = {
  polls: Poll[];
  lineData: RechartsChartData;
  pollstersByDate: Record<string, string[]>;
  trend: PollTrend;
};
export type WeightedPolls = {
  data: z.infer<typeof weightedRow>[];
  updatedAt: string | null;
  pollsters: string[];
};

export function buildPollHistory(rows: unknown[]): PollHistory {
  const polls = new Map<string, Poll>();
  for (const row of rows) {
    const parsed = pollRow.safeParse(row);
    if (!parsed.success) continue;
    const { party_code, poll_date, value, pollster } = parsed.data;
    const name = pollster ?? "Ukendt institut";
    const key = JSON.stringify([poll_date, name]);
    const poll = polls.get(key) ?? { date: poll_date, pollster: name, results: {} };
    poll.results[party_code] = value;
    polls.set(key, poll);
  }
  const sorted = [...polls.values()].sort((a, b) => a.date.localeCompare(b.date) || a.pollster.localeCompare(b.pollster));
  const dates = [...new Set(sorted.map((poll) => poll.date))];
  const parties = [...new Set(sorted.flatMap((poll) => Object.keys(poll.results)))].sort();
  const byDate = new Map(dates.map((date) => [date, sorted.filter((poll) => poll.date === date)]));
  return {
    polls: sorted,
    lineData: {
      type: "line",
      xAxisLabel: "Dato",
      yAxisLabel: "Stemmeandel (%)",
      series: parties.map((name) => ({
        name,
        color: partyColor(name),
        data: dates.flatMap((date) => {
          const values = (byDate.get(date) ?? []).flatMap((poll) =>
            poll.results[name] === undefined ? [] : [poll.results[name]]);
          return values.length ? [{ date, value: values.reduce((sum, value) => sum + value, 0) / values.length }] : [];
        }),
      })),
    },
    trend: computeTrend(sorted),
    pollstersByDate: Object.fromEntries(dates.map((date) => [
      date, [...new Set((byDate.get(date) ?? []).map((poll) => poll.pollster))].sort(),
    ])),
  };
}

export async function loadPollHistory(): Promise<PollHistory | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT party_code, poll_date, value, pollster
      FROM polls
      WHERE segment = 'all' AND poll_date >= ${LAST_ELECTION_DATE}
      ORDER BY poll_date ASC
    `;
    return buildPollHistory(rows);
  } catch (error) {
    console.error("[polls] Failed to load history", error);
    return null;
  }
}

export async function loadWeightedPolls(): Promise<WeightedPolls | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [rows, metaRows, pollsterRows] = await Promise.all([
      sql`SELECT party_code, voteshare AS value, l_r_scale FROM weighted_poll WHERE segment = 'all'`,
      sql`SELECT MAX(updated_at) AS updated_at FROM weighted_poll WHERE segment = 'all'`,
      sql`SELECT DISTINCT pollster AS name FROM polls WHERE segment = 'all' AND poll_date >= ${LAST_ELECTION_DATE} AND pollster IS NOT NULL ORDER BY name ASC`,
    ]);
    const data = rows.flatMap((row) => {
      const parsed = weightedRow.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    }).sort((a, b) => b.value - a.value);
    const updatedAt = z.union([z.string(), z.date()]).nullable().safeParse(metaRows[0]?.updated_at);
    const timestamp = updatedAt.success && updatedAt.data ? new Date(updatedAt.data) : null;
    return {
      data,
      updatedAt: timestamp && Number.isFinite(timestamp.getTime()) ? timestamp.toISOString() : null,
      pollsters: pollsterRows.flatMap((row) => typeof row.name === "string" ? [row.name] : []),
    };
  } catch (error) {
    console.error("[polls] Failed to load weighted average", error);
    return null;
  }
}
