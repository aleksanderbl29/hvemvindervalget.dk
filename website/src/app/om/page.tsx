import Link from "next/link";

export const metadata = { title: "Om | Hvem vinder valget?" };

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="text-4xl">Om Hvem vinder valget?</h1>
      <div className="mt-8 space-y-6 text-base leading-relaxed text-slate-600">
        <p>Her samler vi meningsmålinger og viser, hvordan opbakningen til partierne udvikler sig frem mod folketingsvalget. Det vægtede gennemsnit giver et samlet billede på tværs af målingerne.</p>
        <p>Du kan følge udviklingen over tid og finde dato, institut og partiernes stemmeandele i de seneste målinger. Prognosesiden samler modellens resultater, når de er klar.</p>
        <p>Metoden beskriver, hvordan målingerne vægtes, og hvordan modellen bruger dem til at beregne mulige valgudfald.</p>
      </div>
      <nav className="mt-10 flex flex-wrap gap-6" aria-label="Udforsk siden">
        <Link href="/" className="text-link">Se overblikket →</Link>
        <Link href="/om/metoder" className="text-link">Læs metoden →</Link>
      </nav>
    </main>
  );
}
