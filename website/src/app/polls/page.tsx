import { PollHistorySection } from "@/components/sections/PollHistorySection";
import { RecentPolls } from "@/components/sections/RecentPolls";
import { loadPollHistory, loadWeightedPolls } from "@/lib/polls/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Meningsmålinger | Hvem vinder valget?" };

export default async function PollsPage() {
  const [history, average] = await Promise.all([loadPollHistory(), loadWeightedPolls()]);
  const pollsters = new Set(history?.polls.map((poll) => poll.pollster));
  return (
    <main className="page">
      <header className="page-head">
        <h1>Meningsmålingerne</h1>
        <p>
          {history && history.polls.length > 0
            ? `${history.polls.length.toLocaleString("da-DK")} målinger fra ${pollsters.size} institutter siden folketingsvalget 1. november 2022.`
            : "Alle meningsmålinger siden folketingsvalget 1. november 2022."}
        </p>
        <a href="#seneste" className="text-link">Gå til de seneste målinger</a>
      </header>
      <PollHistorySection history={history} />
      <RecentPolls history={history} order={average?.data.map((entry) => entry.party_code)} />
    </main>
  );
}
