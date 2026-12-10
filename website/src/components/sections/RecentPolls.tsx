import Link from "next/link";
import { RESULT_2022_BY_CODE } from "@/data/election-2022";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";
import { formatPollDate } from "@/lib/polls/format";
import type { PollHistory } from "@/lib/polls/data";

type RecentPollsProps = {
  history: PollHistory | null;
  limit?: number;
  /** Party codes in display order, usually largest first. Unlisted parties follow. */
  order?: string[];
  /** A short preview that links to the full list. */
  compact?: boolean;
};

const number = (value: number) => value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function RecentPolls({ history, limit = 12, order, compact = false }: RecentPollsProps) {
  const recent = [...(history?.polls ?? [])].reverse().slice(0, limit);
  const present = new Set(recent.flatMap((poll) => Object.keys(poll.results)));
  const rank = (code: string) => {
    const index = order?.indexOf(code) ?? -1;
    return index === -1 ? 100 - (RESULT_2022_BY_CODE[code]?.share ?? 0) : index;
  };
  const parties = [...present].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, "da"));

  return (
    <section className="page-section" id="seneste" aria-labelledby="recent-title">
      <header className="section-head">
        <h2 id="recent-title">De seneste målinger</h2>
        <p>
          {compact
            ? "De nyeste målinger fra institutterne. Stemmeandel i procent."
            : `De ${recent.length} nyeste målinger, nyeste først. Hver række er én måling fra ét institut. Stemmeandel i procent.`}
        </p>
      </header>
      {recent.length > 0 ? (
        <>
          <div
            className="poll-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="De seneste målinger. Rul vandret for at se alle partier."
          >
            <table className="poll-table">
              <caption className="sr-only">Stemmeandel i procent, fordelt på dato, institut og parti</caption>
              <thead>
                <tr>
                  <th scope="col">Måling</th>
                  {parties.map((code) => (
                    <th scope="col" key={code}>
                      <abbr title={PARTY_BY_CODE[code]?.name ?? code} className="party-code" style={{ ["--party" as string]: partyColor(code) }}>
                        {code}
                      </abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((poll) => (
                  <tr key={JSON.stringify([poll.date, poll.pollster])}>
                    <th scope="row">
                      <span className="poll-table-pollster">{poll.pollster}</span>
                      <time dateTime={poll.date}>{formatPollDate(poll.date)}</time>
                    </th>
                    {parties.map((code) => (
                      <td key={code}>{poll.results[code] === undefined ? "–" : number(poll.results[code])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note poll-table-hint">Rul vandret for at se alle partier.</p>
          {compact && (
            <Link className="text-link section-more" href="/polls#seneste">Se alle målinger</Link>
          )}
        </>
      ) : (
        <p className="empty-state">Vi har ingen målinger at vise lige nu.</p>
      )}
    </section>
  );
}
