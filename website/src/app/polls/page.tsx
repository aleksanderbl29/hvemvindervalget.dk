import { ChartShell } from "@/components/ui/ChartShell";
import { PollsLineChart, type PollRow } from "@/components/charts/PollsLineChart";
import { LAST_ELECTION_DATE } from "@/lib/config";
import { queryDb, toIsoDate, toNumber } from "@/lib/db";

async function loadPollsData() {
  const rows = await queryDb(
    "polls",
    (sql) => sql`
      SELECT party_code, poll_date, value, pollster
      FROM polls
      WHERE segment = 'all'
        AND poll_date >= ${LAST_ELECTION_DATE}
      ORDER BY poll_date ASC
    `,
  );
  if (!rows || rows.length === 0) return null;

  const parties = new Set<string>();
  const valuesByDate = new Map<string, Map<string, number>>();
  const pollstersByDate = new Map<string, Set<string>>();

  for (const row of rows) {
    const date = toIsoDate(row.poll_date);
    const value = toNumber(row.value);
    const partyCode = row.party_code ? String(row.party_code) : null;
    if (!date || !partyCode || value === null) continue;

    if (!valuesByDate.has(date)) valuesByDate.set(date, new Map());
    // Several polls on one date: the last one wins.
    valuesByDate.get(date)!.set(partyCode, value);
    parties.add(partyCode);

    if (row.pollster) {
      if (!pollstersByDate.has(date)) pollstersByDate.set(date, new Set());
      pollstersByDate.get(date)!.add(String(row.pollster));
    }
  }

  const partyCodes = [...parties].sort();
  const pollRows: PollRow[] = [...valuesByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => ({
      date,
      ...Object.fromEntries(partyCodes.map((code) => [code, values.get(code) ?? 0])),
    }));

  return {
    rows: pollRows,
    parties: partyCodes,
    pollstersByDate: Object.fromEntries(
      [...pollstersByDate.entries()].map(([date, names]) => [date, [...names].sort()]),
    ),
  };
}

export default async function PollsPage() {
  const data = await loadPollsData();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mt-8">
        {data ? (
          <ChartShell
            title="Meningsmålinger siden sidste folketingsvalg"
            description="Hvem ville du stemme på, hvis der var valg i morgen?"
          >
            <PollsLineChart {...data} />
          </ChartShell>
        ) : (
          <p className="text-sm text-slate-500">Ingen måledata tilgængelig.</p>
        )}
      </div>
    </main>
  );
}
