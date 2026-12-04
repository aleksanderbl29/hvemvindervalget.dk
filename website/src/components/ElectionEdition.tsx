import Link from "next/link";
import { partyLeaders } from "@/data/party-leaders";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";

const leaders = [...partyLeaders].sort((a, b) => b.percentage - a.percentage).slice(0, 5);
const decimal = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1 });

export function ElectionEdition() {
  return (
    <section className="edition" aria-labelledby="edition-title">
      <div className="edition-rule">Folketingsvalg <span>Danmark</span></div>
      <div className="edition-spread">
        <div>
          <p className="edition-label">Valgresultat · 1. november 2022</p>
          <h1 id="edition-title" className="edition-title">Da Danmark<br />stemte.</h1>
          <p className="edition-intro">Socialdemokratiet fik mere end dobbelt så mange stemmer som Venstre i 2022. Hvordan har opbakningen flyttet sig siden?</p>
          <Link className="edition-action" href="/polls">Følg meningsmålingerne <span aria-hidden="true">↗</span></Link>
        </div>
        <section className="result-sheet" aria-labelledby="result-title">
          <div className="edition-rule">Folketinget <span>FV22</span></div>
          <h2 id="result-title">De fem største partier</h2>
          <p>Andel af gyldige stemmer i Danmark</p>
          <ol>
            {leaders.map(({ partyLetter, partyName, percentage }) => (
              <li key={partyLetter}>
                <span>{PARTY_BY_CODE[partyLetter]?.shortName ?? partyName}</span>
                <strong>{decimal.format(percentage)} %</strong>
                <div className="result-track" aria-hidden="true">
                  <div style={{ width: `${percentage / 30 * 100}%`, background: partyColor(partyLetter) }} />
                </div>
              </li>
            ))}
          </ol>
          <div className="result-scale" aria-hidden="true"><span>0 %</span><span>15 %</span><span>30 %</span></div>
          <a className="mt-4 inline-block text-sm underline" href="https://www.dst.dk/valg/Valg1968094/valgopg/valgopgHL.htm">Fintælling · Danmarks Statistik</a>
        </section>
      </div>
      <nav className="edition-index" aria-label="Udforsk valget">
        <Link href="/fv26">Det vægtede gennemsnit <span aria-hidden="true">→</span></Link>
        <Link href="/om/metoder">Sådan læses prognosen <span aria-hidden="true">→</span></Link>
      </nav>
    </section>
  );
}
