import { PARTY_BY_CODE } from "@/data/parties";
import { formatPollDate, formatShare } from "@/lib/polls/format";
import type { PollHistory } from "@/lib/polls/data";

export function RecentPolls({ history }: { history: PollHistory | null }) {
  const recent = [...(history?.polls ?? [])].reverse().slice(0, 12);
  const parties = [...new Set(recent.flatMap((poll) => Object.keys(poll.results)))]
    .sort((a, b) => a.localeCompare(b, "da"));

  return (
    <section className="poll-section" id="seneste" aria-labelledby="recent-title">
      <header className="poll-section-heading">
        <div>
          <h2 id="recent-title">De seneste målinger</h2>
          <p>Her vises op til 12 af de seneste målinger, nyeste først. Hver række viser en måling fra ét institut.</p>
        </div>
      </header>
      {recent.length > 0 ? (
        <div>
          <p className="poll-note mb-4 sm:hidden">Rul vandret for at se alle partier.</p>
          <div
            className="poll-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Seneste målinger. Rul vandret for at se alle partier."
          >
            <table className="poll-table">
              <caption className="sr-only">
                Stemmeandel i procent, fordelt på dato, institut og parti
              </caption>
              <thead>
                <tr>
                  <th scope="col">Dato / institut</th>
                  {parties.map((code) => (
                    <th scope="col" key={code}>
                      <abbr title={PARTY_BY_CODE[code]?.name ?? code}>{code}</abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((poll) => (
                  <tr key={JSON.stringify([poll.date, poll.pollster])}>
                    <th scope="row">
                      <time dateTime={poll.date}>{formatPollDate(poll.date)}</time>
                      <span>{poll.pollster}</span>
                    </th>
                    {parties.map((code) => (
                      <td key={code}>
                        {poll.results[code] === undefined ? "–" : formatShare(poll.results[code])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="poll-empty">Vi har ingen målinger at vise lige nu.</p>
      )}
    </section>
  );
}
