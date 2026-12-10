import Link from "next/link";
import { BlocRace } from "@/components/charts/BlocRace";
import { BlocTrendChart } from "@/components/charts/BlocTrendChart";
import { PollStandings } from "@/components/charts/PollStandings";
import { PollHistorySection } from "@/components/sections/PollHistorySection";
import { RecentPolls } from "@/components/sections/RecentPolls";
import { RESULT_2022_BY_CODE } from "@/data/election-2022";
import { PARTY_BY_CODE } from "@/data/parties";
import { sumBlocTrend, sumBlocs, type BlocTotal } from "@/lib/polls/blocs";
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

function headline(blocs: BlocTotal[]) {
  const red = blocs.find((bloc) => bloc.id === "red");
  const blue = blocs.find((bloc) => bloc.id === "blue");
  if (!red || !blue) return null;
  const [ahead, behind] = red.share >= blue.share ? [red, blue] : [blue, red];
  const lead = ahead.share - behind.share;
  if (lead < 0.5) return "Rød og blå blok står næsten lige i målingerne";
  return `${ahead.name} fører med ${decimal(lead)} procentpoint i målingerne`;
}

export function PollingOverview({ average, history }: PollingOverviewProps) {
  const parties = average?.data.filter((entry) => entry.value > 0) ?? [];
  const blocs = sumBlocs(parties);
  const title = parties.length > 0 ? headline(blocs) : null;
  const [leader] = parties;
  const previous = leader ? RESULT_2022_BY_CODE[leader.party_code]?.share : undefined;
  const middle = blocs.find((bloc) => bloc.id === "middle");
  const blocTrend = history ? sumBlocTrend(history.trend) : null;

  return (
    <main className="page">
      <header className="front-head" aria-labelledby="front-title">
        <p className="dateline">
          <span>Folketingsvalg 2026</span>
          <span>Gennemsnit af meningsmålingerne</span>
          {average?.updatedAt && (
            <span>Opdateret <time dateTime={average.updatedAt}>{formatPollDate(average.updatedAt)}</time></span>
          )}
        </p>
        {parties.length > 0 ? (
          <>
            <h1 id="front-title">{title ?? `${nameOf(leader.party_code)} står til ${formatShare(leader.value)} i målingerne`}</h1>
            <BlocRace blocs={blocs} />
            <p className="front-dek">
              Tallene er stemmer, ikke mandater.
              {middle && middle.share > 0 && <> Moderaterne står uden for blokkene med {formatShare(middle.share)}.</>}{" "}
              Største parti er {nameOf(leader.party_code)} med {formatShare(leader.value)}
              {previous !== undefined
                ? `, ${decimal(Math.abs(leader.value - previous))} procentpoint ${leader.value < previous ? "under" : "over"} valget i 2022.`
                : "."}
            </p>
          </>
        ) : (
          <>
            <h1 id="front-title">Meningsmålingerne kan ikke vises lige nu</h1>
            <p className="front-dek">Vi henter tallene igen, så snart der er forbindelse til databasen. Prøv at genindlæse siden om lidt.</p>
          </>
        )}
      </header>

      {parties.length > 0 && average && (
        <div className="front-grid">
          <section aria-labelledby="average-title">
            <header className="section-head">
              <h2 id="average-title">Partierne siden valget</h2>
              <p>
                Hvert parti nu og ved valget i 2022. Gennemsnittet vægter nyere målinger og målinger med flere deltagere mest.{" "}
                <Link className="text-link" href="/om/metoder">Sådan vægtes målingerne</Link>
              </p>
            </header>
            <PollStandings data={parties} />
            {average.pollsters.length > 0 && (
              <p className="note">Målinger fra {listJoin(average.pollsters)}.</p>
            )}
          </section>

          <aside className="front-aside" aria-label="Blokkene over tid og prognosen">
            {blocTrend && (
              <section aria-labelledby="blocs-title">
                <header className="section-head">
                  <h2 id="blocs-title">Blokkene over tid</h2>
                  <p>
                    Rød blok er {listJoin(blocs.find((bloc) => bloc.id === "red")?.parties ?? [])}. Blå blok er{" "}
                    {listJoin(blocs.find((bloc) => bloc.id === "blue")?.parties ?? [])}. Et spring i en linje betyder, at et nyt parti er kommet med i målingerne.
                  </p>
                </header>
                <BlocTrendChart trend={blocTrend} />
              </section>
            )}

            <section className="forecast-slot" aria-labelledby="forecast-title">
              <h2 id="forecast-title">Prognosen</h2>
              {runtimeConfig.waitingMode ? (
                <p>Stemmer er ikke mandater. Modellens bud på, hvordan de 175 mandater fordeles, er ikke offentliggjort endnu. Når den er klar, står den her.</p>
              ) : (
                <p>Modellen omsætter målingerne til et bud på de 175 mandater og viser, hvor sikkert buddet er.</p>
              )}
              <Link className="text-link" href={runtimeConfig.waitingMode ? "/om/metoder" : "/fv26"}>
                {runtimeConfig.waitingMode ? "Læs om modellen" : "Se mandatprognosen"}
              </Link>
            </section>
          </aside>
        </div>
      )}

      <PollHistorySection history={history} />
      <RecentPolls history={history} limit={6} order={parties.map((entry) => entry.party_code)} compact />
    </main>
  );
}
