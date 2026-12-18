import { ChartShell } from "@/components/ui/ChartShell";
import { PlotlyFigureClient } from "@/components/charts/legacy/PlotlyFigureClient";
import type { PlotlySpec } from "@/components/charts/legacy/PlotlyFigure";
import { queryDb } from "@/lib/db";

type Json = Record<string, unknown>;

const asObject = (value: unknown): Json | undefined =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : undefined;

/** `plotly_json` may be stored as an object, a JSON string, or a one-element array of a JSON string. */
function parsePlotlySpec(raw: unknown): PlotlySpec | null {
  let payload = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (Array.isArray(payload) && typeof payload[0] === "string") payload = JSON.parse(payload[0]);

  const spec = asObject(payload);
  if (!spec) return null;

  return {
    data: Array.isArray(spec.data) ? spec.data : [],
    layout: asObject(spec.layout),
    config: asObject(spec.config),
  };
}

async function loadPlotlyChart() {
  return queryDb("analyse", async (sql) => {
    const [row] = await sql`
      SELECT name, plotly_json
      FROM plots
      WHERE name = 'polls'
      ORDER BY last_update DESC
      LIMIT 1
    `;
    const spec = row ? parsePlotlySpec(row.plotly_json) : null;
    return spec ? { title: `Analyse: ${row.name}`, spec } : null;
  });
}

export default async function AnalyseKv25Page() {
  const chart = await loadPlotlyChart();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mt-8 space-y-8">
        {chart ? (
          <ChartShell
            title={chart.title}
            description="Plotly chart loaded from database for deep dive analysis"
          >
            <div className="h-[600px] w-full">
              <PlotlyFigureClient spec={chart.spec} ariaLabel={chart.title} />
            </div>
          </ChartShell>
        ) : (
          <div className="text-center text-slate-500">
            <p>Ingen Plotly chart fundet i databasen.</p>
            <p className="mt-2 text-sm">
              Tjek at der er data i <code>plots</code> tabellen med <code>name = &apos;polls&apos;</code>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
