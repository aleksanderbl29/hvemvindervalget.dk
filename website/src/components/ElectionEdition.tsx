import Link from "next/link";
import { BlocBar } from "@/components/charts/BlocBar";
import { ELECTION_2022 } from "@/data/election-2022";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";
import { sumBlocs } from "@/lib/polls/blocs";
import { formatShare } from "@/lib/polls/format";

const results = [...ELECTION_2022.results].sort((a, b) => b.share - a.share);
const scale = Math.ceil(Math.max(...results.map((result) => result.share)) / 10) * 10;
const seatBlocs = sumBlocs(results.filter((result) => result.seats > 0).map((result) => ({ party_code: result.code, value: result.seats })));
const seatsOf = (id: string) => seatBlocs.find((bloc) => bloc.id === id)?.share ?? 0;
const [winner, runnerUp] = results;
const nameOf = (code: string) => PARTY_BY_CODE[code]?.shortName ?? code;

export function ElectionEdition() {
  return (
    <main className="page">
      <header className="page-head" aria-labelledby="edition-title">
        <p className="dateline"><span>Valgresultat</span><span><time dateTime={ELECTION_2022.date}>1. november 2022</time></span></p>
        <h1 id="edition-title">Folketingsvalget 2022</h1>
        <p>
          {nameOf(winner.code)} blev største parti med {formatShare(winner.share)} af stemmerne, mere end dobbelt så mange som {nameOf(runnerUp.code)}.
          Rød blok fik {seatsOf("red")} af de {ELECTION_2022.seats} mandater i Danmark, blå blok {seatsOf("blue")} og Moderaterne {seatsOf("middle")}.
        </p>
        <Link className="text-link" href="/">Se, hvordan målingerne har flyttet sig siden</Link>
      </header>

      <div className="front-grid">
        <section aria-labelledby="result-title">
          <header className="section-head">
            <h2 id="result-title">Stemmer og mandater</h2>
            <p>Andel af de gyldige stemmer i Danmark og mandater ud af {ELECTION_2022.seats}. Partier under spærregrænsen på 2 % fik ingen mandater.</p>
          </header>
          <figure className="standings">
            <table className="standings-table">
              <caption className="sr-only">Resultatet af folketingsvalget 2022: stemmeandel og mandater for hvert parti.</caption>
              <colgroup>
                <col className="c-name" />
                <col className="c-value" />
                <col />
                <col className="c-change" />
              </colgroup>
              <thead>
                <tr className="standings-head">
                  <th scope="col">Parti</th>
                  <th scope="col" className="standings-value">Stemmer</th>
                  <td aria-hidden="true" />
                  <th scope="col" className="standings-change">Mandater</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr key={result.code}>
                    <th scope="row">
                      <span className="party-code" style={{ ["--party" as string]: partyColor(result.code) }}>{result.code}</span>
                      <span className="standings-name">{PARTY_BY_CODE[result.code]?.shortName ?? result.code}</span>
                    </th>
                    <td className="standings-value num">{formatShare(result.share)}</td>
                    <td className="standings-bar" aria-hidden="true">
                      <span className="standings-track">
                        <span className="standings-fill" style={{ width: `${(result.share / scale) * 100}%`, background: partyColor(result.code) }} />
                      </span>
                    </td>
                    <td className="standings-change num standings-seats">{result.seats}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
          <p className="note">
            Kilde: <a className="text-link" href={ELECTION_2022.sourceUrl}>{ELECTION_2022.sourceName}</a>. Mandaterne fra Færøerne og Grønland er ikke medregnet.
          </p>
        </section>

        <aside className="front-aside" aria-label="Blokkene i 2022">
          <section aria-labelledby="seat-blocs-title">
            <header className="section-head">
              <h2 id="seat-blocs-title">Blokkene</h2>
              <p>Mandater i Danmark. Et flertal i Folketinget kræver {ELECTION_2022.majority} af de 179 mandater, inklusive Færøerne og Grønland.</p>
            </header>
            <BlocBar
              blocs={seatBlocs}
              total={ELECTION_2022.seats}
              format={(value) => `${value} mandater`}
              mark={{ value: ELECTION_2022.majority, label: `${ELECTION_2022.majority}` }}
            />
          </section>
        </aside>
      </div>
    </main>
  );
}
