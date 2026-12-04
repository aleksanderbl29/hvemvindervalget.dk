import Link from "next/link";
import { ModelLandingPage } from "@/components/pages/ModelLandingPage";
import { runtimeConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Prognose | Hvem vinder valget?" };

export default function ForecastPage() {
  return (
    <main className="poll-page">
      <header className="poll-front-heading">
        <div><h1>Valgprognosen</h1><p>Modellens bud på stemmer og mandater ved folketingsvalget.</p></div>
      </header>
      {runtimeConfig.waitingMode ? (
        <section className="forecast-waiting">
          <h2>Prognosen er ikke klar endnu</h2>
          <div><p>Vi offentliggør modellens resultater her, når de er klar. Indtil da viser forsiden det vægtede gennemsnit af meningsmålingerne.</p><Link href="/" className="text-link">Se det vægtede gennemsnit →</Link><Link href="/om/metoder" className="text-link">Læs om modellen →</Link></div>
        </section>
      ) : <ModelLandingPage />}
    </main>
  );
}
