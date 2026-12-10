import { RESULT_2022_BY_CODE } from "@/data/election-2022";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";
import { formatPoints, formatShare } from "@/lib/polls/format";

type Entry = { party_code: string; value: number };

/**
 * The weighted average as a ranked list. Each bar is the party's share now;
 * the thin vertical mark is its result at the 2022 election.
 */
export function PollStandings({ data }: { data: Entry[] }) {
  const rows = data.filter((entry) => entry.value > 0).sort((a, b) => b.value - a.value);
  const top = Math.max(...rows.map((entry) => Math.max(entry.value, RESULT_2022_BY_CODE[entry.party_code]?.share ?? 0)), 1);
  const scale = Math.ceil(top / 10) * 10;
  const ticks = Array.from({ length: scale / 10 + 1 }, (_, index) => index * 10);

  return (
    <figure className="standings">
      <div className="standings-key" aria-hidden="true">
        <span><i className="standings-key-bar" />Gennemsnit nu</span>
        <span><i className="standings-key-mark" />Valget 2022</span>
        <span className="standings-key-change">Ændring</span>
      </div>
      <table className="standings-table">
        <caption className="sr-only">
          Partiernes stemmeandel i det vægtede gennemsnit, deres resultat ved valget i 2022 og ændringen i procentpoint.
        </caption>
        <colgroup>
          <col className="c-name" />
          <col className="c-value" />
          <col />
          <col className="c-change" />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col">Parti</th>
            <th scope="col">Gennemsnit nu</th>
            <th scope="col">Valget 2022</th>
            <th scope="col">Ændring</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => {
            const party = PARTY_BY_CODE[entry.party_code];
            const color = partyColor(entry.party_code);
            const previous = RESULT_2022_BY_CODE[entry.party_code]?.share;
            const change = previous === undefined ? null : entry.value - previous;
            return (
              <tr key={entry.party_code}>
                <th scope="row">
                  <span className="party-code" style={{ ["--party" as string]: color }}>{entry.party_code}</span>
                  <span className="standings-name">{party?.shortName ?? entry.party_code}</span>
                </th>
                <td className="standings-value num">{formatShare(entry.value)}</td>
                <td className="standings-bar">
                  <span className="standings-track">
                    <span className="standings-fill" style={{ width: `${(entry.value / scale) * 100}%`, background: color }} />
                    {previous !== undefined && (
                      <span className="standings-mark" style={{ left: `${(previous / scale) * 100}%` }} />
                    )}
                  </span>
                  <span className="sr-only">{previous === undefined ? "Stillede ikke op i 2022" : formatShare(previous)}</span>
                </td>
                <td className={`standings-change num${change === null ? " is-new" : change > 0 ? " is-up" : change < 0 ? " is-down" : ""}`}>
                  {change === null ? "Ny" : formatPoints(change)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="standings-scale" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ left: `${(tick / scale) * 100}%` }}>{tick} %</span>
        ))}
      </div>
    </figure>
  );
}
