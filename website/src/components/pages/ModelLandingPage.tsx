import type { ReactNode } from "react";
import { VoteShareBarChart } from "@/components/charts/VoteShareBarChart";
import { SeatHalfCircleDotPlot } from "@/components/charts/SeatHalfCircleDotPlot";
import { ChartShell } from "@/components/ui/ChartShell";
import { InlineLink } from "@/components/ui/InlineLink";
import { PageHeader } from "@/components/ui/PageHeader";
import { hasDatabase } from "@/lib/db";
import { loadSeatForecast, loadVoteForecast, type ForecastSection, type PartyForecast } from "@/lib/forecast";

const CARD_CLASS = "rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm";

function SectionContent({
  section,
  emptyMessage,
  render,
}: {
  section: ForecastSection;
  emptyMessage: string;
  render: (data: PartyForecast[]) => ReactNode;
}) {
  if (section.status === "ok") return render(section.data);

  return (
    <p className="text-sm text-slate-500">
      {section.status === "empty"
        ? emptyMessage
        : "Data kunne ikke hentes fra databasen. Tjek serverlogs for detaljer."}
    </p>
  );
}

export async function ModelLandingPage() {
  const forecasts = hasDatabase()
    ? await Promise.all([loadVoteForecast(), loadSeatForecast()])
    : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="space-y-8">
        <section className="max-w-3xl">
          <PageHeader eyebrow="Model" title="Modellens prognose for folketingsvalget">
            Her vises modellens forventede stemmeandel og mandatfordeling på baggrund af den seneste
            modelkørsel. Intervallerne viser spændet fra 10. til 90. percentil. Læs mere om modellen{" "}
            <InlineLink href="/om/metoder">her</InlineLink>.
          </PageHeader>
        </section>

        {!forecasts ? (
          <section className={CARD_CLASS}>
            <p className="text-sm text-slate-500">
              Modellen kan ikke vises endnu, fordi databasen ikke er konfigureret.
            </p>
          </section>
        ) : (
          <>
            <ChartShell
              card
              title="Stemmeprognose"
              description="Modelens gennemsnitlige stemmeandel for hvert parti."
            >
              <SectionContent
                section={forecasts[0]}
                emptyMessage="Ingen stemmeprognose fundet i databasen."
                render={(data) => <VoteShareBarChart data={data} />}
              />
            </ChartShell>

            <ChartShell
              card
              title="Mandatprognose"
              description="Mandatfordelingen vist som en halvcirkel med ét punkt per mandat."
            >
              <SectionContent
                section={forecasts[1]}
                emptyMessage="Ingen mandatprognose fundet i databasen."
                render={(data) => <SeatHalfCircleDotPlot data={data} />}
              />
            </ChartShell>
          </>
        )}
      </div>
    </main>
  );
}
