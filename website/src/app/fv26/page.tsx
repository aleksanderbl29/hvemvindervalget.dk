import Link from "next/link";
import { ModelLandingPage } from "@/components/pages/ModelLandingPage";
import { runtimeConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Prognose | Hvem vinder valget?" };

export default function ForecastPage() {
  return (
    <main className="page">
      <header className="page-head">
        <h1>Valgprognosen</h1>
        <p>Modellen omsætter meningsmålingerne til et bud på stemmer og mandater og viser, hvor usikkert buddet er.</p>
      </header>
      {runtimeConfig.waitingMode ? (
        <section className="forecast-waiting" aria-labelledby="waiting-title">
          <h2 id="waiting-title">Prognosen er ikke offentliggjort endnu</h2>
          <div>
            <p>
              Vi offentliggør modellens resultater her, når de er klar. Indtil da viser forsiden det vægtede
              gennemsnit af meningsmålingerne.
            </p>
            <nav aria-label="Indtil prognosen er klar">
              <Link href="/" className="text-link">Se gennemsnittet af målingerne</Link>
              <Link href="/om/metoder" className="text-link">Læs om modellen</Link>
            </nav>
          </div>
        </section>
      ) : <ModelLandingPage />}
    </main>
  );
}
