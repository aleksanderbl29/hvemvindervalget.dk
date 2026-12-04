import { PollsLineChart } from "@/components/charts/PollsLineChart";
import type { PollHistory } from "@/lib/polls/data";

export function PollHistorySection({ history }: { history: PollHistory | null }) {
  return (
    <section className="poll-section" id="udvikling" aria-labelledby="history-title">
      <header className="poll-section-heading">
        <div>
          <h2 id="history-title">Opbakning over tid</h2>
          <p>Meningsmålinger siden folketingsvalget i 2022. Stemmeandel i procent.</p>
        </div>
      </header>
      {history && history.polls.length > 0 ? (
        <>
          <PollsLineChart chartData={history.lineData} pollstersByDate={history.pollstersByDate} height="420px" />
          <p className="poll-note">Flere målinger på samme dato vises som et gennemsnit for hvert parti. Vælg et punkt for at fastholde datoen.</p>
        </>
      ) : <p className="poll-empty">Målingerne er ikke tilgængelige lige nu. Prøv igen senere.</p>}
    </section>
  );
}
