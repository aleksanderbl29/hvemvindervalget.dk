import Link from "next/link";
import { WeightedPollsBarChart } from "@/components/charts/WeightedPollsBarChart";
import { PollHistorySection } from "@/components/sections/PollHistorySection";
import { PARTY_BY_CODE } from "@/data/parties";
import type { PollHistory, WeightedPolls } from "@/lib/polls/data";
import { formatPollDate, formatShare } from "@/lib/polls/format";

type PollingOverviewProps = {
  average: WeightedPolls | null;
  history: PollHistory | null;
};

export function PollingOverview({ average, history }: PollingOverviewProps) {
  const leader = average?.data.find((entry) => entry.value > 0);
  const second = average?.data[1];

  return (
    <main className="poll-page">
      <header className="poll-front-heading">
        <h1>Hvad viser målingerne?</h1>
        <a href="#udvikling" className="text-link">Se tidligere målinger ↓</a>
      </header>

      <section className="poll-lead" aria-labelledby="average-title">
        <div className="poll-average">
          <header className="poll-section-heading">
            <div>
              <h2 id="average-title">Det vægtede gennemsnit</h2>
              <p>
                {average?.updatedAt && (
                  <>Opdateret <time dateTime={average.updatedAt}>{formatPollDate(average.updatedAt)}</time> · </>
                )}
                Stemmeandel i procent
              </p>
            </div>
          </header>
          {average && average.data.length > 0 ? (
            <WeightedPollsBarChart data={average.data} />
          ) : (
            <p className="poll-empty">
              Vi kan ikke vise gennemsnittet lige nu. Prøv igen senere.
            </p>
          )}
        </div>

        <aside className="poll-reading" aria-label="Læs gennemsnittet">
          {leader && (
            <div className="poll-reading-item">
              <p className="poll-key-number">{formatShare(leader.value)}</p>
              <h3>
                {PARTY_BY_CODE[leader.party_code]?.shortName ?? leader.party_code} har den højeste stemmeandel i gennemsnittet.
              </h3>
              {second && (
                <p>
                  Afstanden til {PARTY_BY_CODE[second.party_code]?.shortName ?? second.party_code} er{" "}
                  {(leader.value - second.value).toLocaleString("da-DK", { maximumFractionDigits: 1 })} procentpoint.
                </p>
              )}
            </div>
          )}
          <div className="poll-reading-item">
            <h3>Sådan beregner vi gennemsnittet</h3>
            <p>
              Nyere målinger og målinger med flere deltagere får større vægt.
            </p>
            <Link className="text-link" href="/om/metoder">Sådan vægtes målingerne →</Link>
          </div>
          <div className="poll-reading-item">
            <h3>Valgprognosen</h3>
            <p>
              Modellen beregner partiernes forventede stemmeandele og mandater
              samt usikkerheden på beregningerne.
            </p>
            <Link className="text-link" href="/fv26">Om prognosen →</Link>
          </div>
          {average && average.pollsters.length > 0 && (
            <p className="poll-note">
              Målinger fra<br />{average.pollsters.join(", ")}
            </p>
          )}
        </aside>
      </section>

      <PollHistorySection history={history} />

      <Link className="text-link" href="/polls#seneste">
        Se de seneste målinger fra institutterne <span aria-hidden="true">→</span>
      </Link>
    </main>
  );
}
