import type { ModelSummaryDatum } from "@/components/charts/ModelSummaryBarChart";
import { RESULT_2022_BY_CODE } from "@/data/election-2022";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";
import { formatShare } from "@/lib/polls/format";

/**
 * The forecast vote share per party as a ranked list: a dot for the
 * expected share, a band from the 10th to the 90th percentile and a mark
 * for the 2022 result.
 */
export function ForecastRanges({ data }: { data: ModelSummaryDatum[] }) {
  const rows = [...data].filter((entry) => entry.value > 0).sort((a, b) => b.value - a.value);
  const top = Math.max(...rows.map((entry) => Math.max(entry.upperBound ?? entry.value, RESULT_2022_BY_CODE[entry.partyCode]?.share ?? 0)), 1);
  const scale = Math.ceil(top / 10) * 10;
  const at = (value: number) => `${(value / scale) * 100}%`;
  const ticks = Array.from({ length: scale / 10 + 1 }, (_, index) => index * 10);

  return (
    <figure className="standings">
      <div className="standings-key" aria-hidden="true">
        <span><i className="ranges-key-dot" />Forventet</span>
        <span><i className="ranges-key-band" />80 % sandsynligt</span>
        <span><i className="standings-key-mark" />Valget 2022</span>
      </div>
      <table className="standings-table">
        <caption className="sr-only">
          Modellens forventede stemmeandel for hvert parti med intervallet fra 10. til 90. percentil og resultatet ved valget i 2022.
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
            <th scope="col">Forventet stemmeandel</th>
            <th scope="col">Valget 2022</th>
            <th scope="col">Interval</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => {
            const color = partyColor(entry.partyCode);
            const previous = RESULT_2022_BY_CODE[entry.partyCode]?.share;
            const low = entry.lowerBound ?? entry.value;
            const high = entry.upperBound ?? entry.value;
            return (
              <tr key={entry.partyCode}>
                <th scope="row">
                  <span className="party-code" style={{ ["--party" as string]: color }}>{entry.partyCode}</span>
                  <span className="standings-name">{PARTY_BY_CODE[entry.partyCode]?.shortName ?? entry.partyName}</span>
                </th>
                <td className="standings-value num">{formatShare(entry.value)}</td>
                <td className="standings-bar">
                  <span className="standings-track ranges-track">
                    <span className="ranges-band" style={{ left: at(low), width: at(high - low), background: color }} />
                    <span className="ranges-dot" style={{ left: at(entry.value), background: color }} />
                    {previous !== undefined && <span className="standings-mark" style={{ left: at(previous) }} />}
                  </span>
                  <span className="sr-only">{previous === undefined ? "Stillede ikke op i 2022" : formatShare(previous)}</span>
                </td>
                <td className="standings-change num">
                  {entry.lowerBound !== null && entry.upperBound !== null
                    ? `${Math.round(entry.lowerBound)}–${Math.round(entry.upperBound)}`
                    : "–"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="standings-scale" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ left: at(tick) }}>{tick} %</span>
        ))}
      </div>
    </figure>
  );
}
