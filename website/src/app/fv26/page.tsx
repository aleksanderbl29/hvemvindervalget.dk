import { InlineLink } from "@/components/ui/InlineLink";
import { PageHeader } from "@/components/ui/PageHeader";
import { WeightedPollsBarChart, type WeightedPollEntry } from "@/components/charts/WeightedPollsBarChart";
import { queryDb, toNumber } from "@/lib/db";

export const metadata = {
  title: "Folketingsvalget 2026",
};

async function loadWeightedPolls() {
  return queryDb("fv26", async (sql) => {
    const [rows, pollsterRows, metaRows] = await Promise.all([
      sql`
        SELECT party_code, voteshare
        FROM weighted_poll
        WHERE segment = 'all'
        ORDER BY l_r_scale ASC NULLS LAST
      `,
      sql`SELECT name FROM pollsters ORDER BY name ASC`,
      sql`SELECT MAX(updated_at) AS updated_at FROM weighted_poll`,
    ]);

    const data: WeightedPollEntry[] = rows.flatMap((row) => {
      const value = toNumber(row.voteshare);
      return row.party_code && value !== null ? [{ partyCode: String(row.party_code), value }] : [];
    });

    if (data.length === 0) return null;

    const updatedAt = metaRows[0]?.updated_at;

    return {
      data,
      updatedAt: updatedAt ? new Date(String(updatedAt)).toISOString() : null,
      pollsters: pollsterRows.map((row) => String(row.name ?? "")).filter(Boolean),
    };
  });
}

export default async function Folketingsvalget2026Page() {
  const result = await loadWeightedPolls();

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <PageHeader eyebrow="Folketingsvalget 2026" title="Vægtet gennemsnit af meningsmålingerne">
        Modellen kommer snart på denne side. Indtil da kan du se vægtet gennemsnit af meningsmålingerne.
        Læs mere om gennemsnittet og få en forsmag på modellens metode{" "}
        <InlineLink href="/om/metoder">her</InlineLink>.
      </PageHeader>

      <div className="mt-10">
        {result ? (
          <WeightedPollsBarChart {...result} />
        ) : (
          <p className="text-sm text-slate-500">Ingen data tilgængelig.</p>
        )}
      </div>
    </main>
  );
}
