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
        <div><h1>Fra målinger<br />til valgprognose.</h1><p>Modellens bud på stemmer og mandater ved folketingsvalget.</p></div>
      </header>
      {runtimeConfig.waitingMode ? (
        <section className="forecast-waiting">
          <h2>Prognosen er på vej</h2>
          <div><p>Her kommer modellens resultater, når de er klar. Indtil da kan du følge partiernes opbakning i meningsmålingerne og det vægtede gennemsnit.</p><Link href="/" className="text-link">Se, hvor partierne står nu →</Link><Link href="/om/metoder" className="text-link">Læs om modellen →</Link></div>
        </section>
      ) : <ModelLandingPage />}
    </main>
  );
}
