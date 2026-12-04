import type { Metadata } from "next";
import { Link } from "@/components/ui/Link";
import { InlineLink } from "@/components/ui/InlineLink";
import { InlineMath, BlockMath } from "react-katex";
import "katex/dist/katex.min.css";

export const metadata: Metadata = {
  title: "Metoder | hvemvindervalget.dk",
  description: "Læs om, hvordan hvemvindervalget.dk beregner valgprognoserne.",
};

export default function MetoderPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <nav className="mb-8 text-sm text-slate-500 flex items-center justify-between">
        <div>
          <Link href="/om" className="hover:text-slate-700 transition">
            Om
          </Link>
          <span className="mx-2">/</span>
          <span className="text-slate-800">Metoder</span>
        </div>
        <a
          href="https://github.com/aleksanderbl29/hvemvindervalget.dk/commits/main/website/src/app/om/metoder/page.tsx"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-slate-700 transition"
        >
          Versionshistorik
        </a>
      </nav>
      <h1 className="text-4xl font-semibold text-slate-900">Metoder</h1>

      <section className="mt-10 space-y-8 text-base text-slate-700 leading-relaxed">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">
            Vægtet gennemsnit af meningsmålingerne
          </h2>

          <p>
            Vi beregner gennemsnittet ved at vægte hver måling efter dens
            <em> alder</em> og <em>antal deltagere</em>. Vægten er produktet af de to vægte.
          </p>

          <BlockMath math="w_i \;=\; w_{\text{tid},i} \times w_{\text{størrelse},i}" />

          <p>
            Tidsvægten halveres for hver 14 dage. En 14 dage gammel måling får derfor
            halvt så stor tidsvægt som en ny måling.
          </p>

          <BlockMath math="w_{\text{tid},i} \;=\; 2^{-a_i \,/\, 14}" />

          <p>
            Vi vægter også efter antallet af deltagere, <em>n</em>. Vægten er kvadratroden
            af <em>n</em>, så en fordobling af antallet af deltagere giver mindre end dobbelt vægt.
          </p>

          <BlockMath math="w_{\text{størrelse},i} \;=\; \sqrt{n_i}" />

          <p>Vi beregner stemmeandelen for parti <InlineMath math="p" /> med følgende formel.</p>

          <BlockMath math="\hat{v}_p \;=\; \frac{\sum_{i} w_i\, v_{ip}}{\sum_{i} w_i}" />

          <p className="text-sm text-slate-500 pt-2">
            Se beregningerne i{" "}
            <InlineLink href="https://github.com/aleksanderbl29/hvemvindervalget.dk/blob/main/pipeline/R/polls.R#L97-L126">
              polls.R
            </InlineLink>
            .
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">
            Sådan laver modellen en prognose
          </h2>

          <p>
            Modellen beregner partiernes forventede stemmeandele og mandater,
            hvis der var valg i dag.
          </p>

          <p>
            Modellen bruger de nyeste meningsmålinger og tager højde for systematiske
            forskelle mellem institutterne. Nogle institutter måler ofte en højere
            eller lavere opbakning til bestemte partier. Modellen forsøger at skelne
            disse forskelle fra ændringer i vælgernes opbakning.
          </p>

          <p>
            Tidligere valgresultater indgår også i beregningen. De har især betydning,
            når der er få nye målinger, eller usikkerheden er stor.
          </p>

          <p>
            Modellen beregner mange mulige valgudfald med forskellige stemmeandele
            til partierne. På siden viser vi gennemsnittet og usikkerhedsintervallet
            fra disse beregninger.
          </p>

          <p>
            Modellen omsætter stemmeandelene til mandater og tager højde for fordelingen
            i storkredse. Derfor kan to partier med næsten samme stemmeandel få
            forskelligt antal mandater.
          </p>

          <p className="text-sm text-slate-500 pt-2">
            Se beregningerne i{" "}
            <InlineLink href="https://github.com/aleksanderbl29/hvemvindervalget.dk/blob/main/pipeline/R/model.R">
              model.R
            </InlineLink>
            ,{" "}
            <InlineLink href="https://github.com/aleksanderbl29/hvemvindervalget.dk/blob/main/pipeline/R/national_prior.R">
              national_prior.R
            </InlineLink>
            ,{" "}
            <InlineLink href="https://github.com/aleksanderbl29/hvemvindervalget.dk/blob/main/pipeline/R/storkreds_prior.R">
              storkreds_prior.R
            </InlineLink>{" "}
            og{" "}
            <InlineLink href="https://github.com/aleksanderbl29/hvemvindervalget.dk/blob/main/pipeline/R/seats.R">
              seats.R
            </InlineLink>
            .
          </p>
        </div>
      </section>
    </main>
  );
}

