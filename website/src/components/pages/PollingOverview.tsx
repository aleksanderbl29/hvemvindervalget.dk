import Link from "next/link";
import { BlocBar } from "@/components/charts/BlocBar";
import { PollStandings } from "@/components/charts/PollStandings";
import { PollHistorySection } from "@/components/sections/PollHistorySection";
import { RecentPolls } from "@/components/sections/RecentPolls";
import { RESULT_2022_BY_CODE } from "@/data/election-2022";
import { PARTY_BY_CODE } from "@/data/parties";
import { sumBlocs } from "@/lib/polls/blocs";
import { runtimeConfig } from "@/lib/config";
import type { PollHistory, WeightedPolls } from "@/lib/polls/data";
import { formatPollDate, formatShare } from "@/lib/polls/format";

type PollingOverviewProps = {
  average: WeightedPolls | null;
  history: PollHistory | null;
};

const decimal = (value: number) => value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nameOf = (code: string) => PARTY_BY_CODE[code]?.shortName ?? code;

function listJoin(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} og ${items.at(-1)}`;
}

function Story({ average }: { average: WeightedPolls }) {
  const parties = average.data.filter((entry) => entry.value > 0);
  const [leader, second] = parties;
  const previous = RESULT_2022_BY_CODE[leader.party_code]?.share;
  const blocs = sumBlocs(parties);
  const red = blocs.find((bloc) => bloc.id === "red");
  const blue = blocs.find((bloc) => bloc.id === "blue");
  const [ahead, behind] = [red, blue].sort((a, b) => (b?.share ?? 0) - (a?.share ?? 0));

  return (
    <>
      <h1 id="front-title">
        {nameOf(leader.party_code)} står til {formatShare(leader.value)} i&nbsp;målingerne
      </h1>
      <p className="front-dek">
        {previous !== undefined && (
          <>
            Det er {decimal(Math.abs(leader.value - previous))} procentpoint {leader.value < previous ? "under" : "over"} valget i 2022.{" "}
          </>
        )}
        {second && <>{nameOf(second.party_code)} er næststørst med {formatShare(second.value)}. </>}
        {ahead && behind && ahead.share > 0 && behind.share > 0 && (
          <>
            {ahead.name} samler {formatShare(ahead.share)} af stemmerne og {behind.name.toLowerCase()} {formatShare(behind.share)}.
          </>
        )}
      </p>
    </>
  );
}

export function PollingOverview({ average, history }: PollingOverviewProps) {
  const hasAverage = Boolean(average && average.data.some((entry) => entry.value > 0));
  const blocs = hasAverage && average ? sumBlocs(average.data.filter((entry) => entry.value > 0)) : [];

  return (
    <main className="page">
      <header className="front-head" aria-labelledby="front-title">
        <p className="dateline">
          <span>Folketingsvalg 2026</span>
          {average?.updatedAt && (
            <span>Opdateret <time dateTime={average.updatedAt}>{formatPollDate(average.updatedAt)}</time></span>
          )}
        </p>
        {hasAverage && average ? (
          <Story average={average} />
        ) : (
          <>
            <h1 id="front-title">Meningsmålingerne kan ikke vises lige nu</h1>
            <p className="front-dek">Vi henter tallene igen, så snart der er forbindelse til databasen. Prøv at genindlæse siden om lidt.</p>
          </>
        )}
      </header>

      {hasAverage && average && (
        <div className="front-grid">
          <section aria-labelledby="average-title">
            <header className="section-head">
              <h2 id="average-title">Partierne i gennemsnittet</h2>
              <p>
                Stemmeandel i procent. Nyere målinger og målinger med flere deltagere vægter mest.{" "}
                <Link className="text-link" href="/om/metoder">Sådan vægtes målingerne</Link>
              </p>
            </header>
            <PollStandings data={average.data} />
            {average.pollsters.length > 0 && (
              <p className="note">Målinger fra {listJoin(average.pollsters)}.</p>
            )}
          </section>

          <aside className="front-aside" aria-label="Blokkene og prognosen">
            <section aria-labelledby="blocs-title">
              <header className="section-head">
                <h2 id="blocs-title">Blokkene</h2>
                <p>Partiernes samlede stemmeandel. Mandaterne fordeles først ved valget, og partier under spærregrænsen på 2 % får ingen.</p>
              </header>
              <BlocBar blocs={blocs} />
            </section>

            <section className="forecast-slot" aria-labelledby="forecast-title">
              <h2 id="forecast-title">Prognosen</h2>
              {runtimeConfig.waitingMode ? (
                <p>Modellens bud på stemmer og mandater er ikke offentliggjort endnu. Når den er klar, står den her og på prognosesiden.</p>
              ) : (
                <p>Modellen omsætter målingerne til et bud på mandater og viser, hvor sikkert buddet er.</p>
              )}
              <Link className="text-link" href={runtimeConfig.waitingMode ? "/om/metoder" : "/fv26"}>
                {runtimeConfig.waitingMode ? "Læs om modellen" : "Se prognosen"}
              </Link>
            </section>
          </aside>
        </div>
      )}

      <PollHistorySection history={history} />
      <RecentPolls history={history} limit={6} order={average?.data.map((entry) => entry.party_code)} compact />
    </main>
  );
}
