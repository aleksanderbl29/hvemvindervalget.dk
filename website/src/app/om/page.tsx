import Link from "next/link";

export const metadata = { title: "Om | Hvem vinder valget?" };

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="text-4xl">Om Hvem vinder valget?</h1>
      <div className="mt-8 space-y-6 text-base leading-relaxed text-slate-600">
        <p>Hvem vinder valget? samler meningsmålinger om folketingsvalget. Forsiden viser partiernes vægtede gennemsnit og deres opbakning over tid.</p>
        <p>På siden med meningsmålinger kan du se dato, institut og stemmeandele for hver måling. Vi offentliggør modellens resultater på prognosesiden, når de er klar.</p>
        <p>På metodesiden forklarer vi, hvordan vi vægter målingerne, og hvordan modellen beregner mulige valgudfald.</p>
      </div>
      <nav className="mt-10 flex flex-wrap gap-6" aria-label="Udforsk siden">
        <Link href="/" className="text-link">Se overblikket →</Link>
        <Link href="/om/metoder" className="text-link">Læs metoden →</Link>
      </nav>
    </main>
  );
}
