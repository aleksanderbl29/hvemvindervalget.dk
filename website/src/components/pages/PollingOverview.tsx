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
        <div>
          <h1>Hvis der var<br />valg i morgen.</h1>
          <p>Følg partiernes opbakning frem mod næste folketingsvalg.</p>
        </div>
        <a href="#udvikling" className="text-link">Se udviklingen over tid ↓</a>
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
              Gennemsnittet er ikke tilgængeligt lige nu. Du kan stadig læse om
              metoden og følge de enkelte målinger nedenfor.
            </p>
          )}
        </div>

        <aside className="poll-reading" aria-label="Læs gennemsnittet">
          {leader && (
            <div className="poll-reading-item">
              <p className="poll-key-number">{formatShare(leader.value)}</p>
              <h3>
                {PARTY_BY_CODE[leader.party_code]?.shortName ?? leader.party_code} står stærkest i gennemsnittet.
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
            <h3>Flere målinger. Et samlet billede.</h3>
            <p>
              Gennemsnittet samler meningsmålingerne og vægter dem.
              Den enkelte måling kan ligge både over og under.
            </p>
            <Link className="text-link" href="/om/metoder">Sådan vægtes målingerne →</Link>
          </div>
          <div className="poll-reading-item">
            <h3>Fra opbakning til mandater</h3>
            <p>
              Målingerne viser, hvad vælgerne svarer nu. Prognosen skal vise
              modellens bud på valgets udfald.
            </p>
            <Link className="text-link" href="/fv26">Om prognosen →</Link>
          </div>
          {average && average.pollsters.length > 0 && (
            <p className="poll-note">
              Institutter i datagrundlaget<br />{average.pollsters.join(", ")}
            </p>
          )}
        </aside>
      </section>

      <PollHistorySection history={history} />

      <section className="poll-next" aria-label="Læs videre">
        <Link href="/polls">
          <h2>De enkelte målinger <span aria-hidden="true">→</span></h2>
          <p>Find dato, institut og partiernes opbakning i de seneste målinger.</p>
        </Link>
        <Link href="/om/metoder">
          <h2>Hvad fortæller tallene? <span aria-hidden="true">→</span></h2>
          <p>Læs om vægtning, usikkerhed og vejen fra målinger til prognose.</p>
        </Link>
      </section>
    </main>
  );
}
