import type { Poll } from "./data";

export type TrendSeries = {
  code: string;
  /** Trend value per entry in `dates`; null when the party has no polls in the window. */
  values: (number | null)[];
};

export type PollTrend = {
  dates: string[];
  series: TrendSeries[];
};

const DAY = 86_400_000;

/**
 * A running average of the polls published up to each date. Older polls
 * count less: a poll's weight halves every `halfLifeDays`, the same time
 * weighting as the published average. Polls older than `windowDays` are left out.
 */
export function computeTrend(
  polls: Poll[],
  { halfLifeDays = 14, windowDays = 60 }: { halfLifeDays?: number; windowDays?: number } = {},
): PollTrend {
  const sorted = [...polls].sort((a, b) => a.date.localeCompare(b.date));
  const dates = [...new Set(sorted.map((poll) => poll.date))];
  const parties = [...new Set(sorted.flatMap((poll) => Object.keys(poll.results)))].sort();
  const times = sorted.map((poll) => Date.parse(poll.date));

  const series = parties.map((code) => ({
    code,
    values: dates.map((date) => {
      const now = Date.parse(date);
      let total = 0;
      let weights = 0;
      for (let index = 0; index < sorted.length && times[index] <= now; index += 1) {
        const value = sorted[index].results[code];
        const age = (now - times[index]) / DAY;
        if (value === undefined || age > windowDays) continue;
        const weight = 2 ** (-age / halfLifeDays);
        total += weight * value;
        weights += weight;
      }
      return weights > 0 ? total / weights : null;
    }),
  }));

  return { dates, series };
}
