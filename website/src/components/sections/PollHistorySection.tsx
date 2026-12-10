import Link from "next/link";
import { PollTrendChart } from "@/components/charts/PollTrendChart";
import type { PollHistory } from "@/lib/polls/data";

export function PollHistorySection({ history }: { history: PollHistory | null }) {
  const hasPolls = Boolean(history && history.polls.length > 1);
  return (
    <section className="page-section" id="udvikling" aria-labelledby="history-title">
      <header className="section-head">
        <h2 id="history-title">Opbakningen siden valget i 2022</h2>
        {hasPolls && <p>
          Linjerne er et løbende gennemsnit af målingerne, hvor en måling tæller halvt så meget for hver 14 dage, den bliver ældre.
          Punkterne er de enkelte målinger. Peg på grafen for at se en dato, eller vælg et parti for at fremhæve det.
        </p>}
      </header>
      {history && hasPolls ? (
        <PollTrendChart trend={history.trend} polls={history.polls} pollstersByDate={history.pollstersByDate} />
      ) : (
        <p className="empty-state">
          Vi kan ikke vise målingerne lige nu. Prøv igen senere, eller <Link href="/om/metoder">læs om, hvor tallene kommer fra</Link>.
        </p>
      )}
    </section>
  );
}
