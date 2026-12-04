import { PollsLineChart } from "@/components/charts/PollsLineChart";
import type { PollHistory } from "@/lib/polls/data";

export function PollHistorySection({ history }: { history: PollHistory | null }) {
  return (
    <section className="poll-section" id="udvikling" aria-labelledby="history-title">
      <header className="poll-section-heading">
        <div>
          <h2 id="history-title">Partiernes opbakning over tid</h2>
          <p>Meningsmålinger siden folketingsvalget i 2022. Stemmeandel i procent.</p>
        </div>
      </header>
      {history && history.polls.length > 0 ? (
        <>
          <PollsLineChart chartData={history.lineData} pollstersByDate={history.pollstersByDate} height="420px" />
          <p className="poll-note">Hvis flere institutter har målt på samme dato, viser grafen gennemsnittet for hvert parti. Klik på et punkt for at fastholde datoen.</p>
        </>
      ) : <p className="poll-empty">Vi kan ikke vise målingerne lige nu. Prøv igen senere.</p>}
    </section>
  );
}
