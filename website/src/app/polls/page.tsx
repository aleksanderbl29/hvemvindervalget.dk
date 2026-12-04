import { PollHistorySection } from "@/components/sections/PollHistorySection";
import { RecentPolls } from "@/components/sections/RecentPolls";
import { loadPollHistory } from "@/lib/polls/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Meningsmålinger | Hvem vinder valget?" };

export default async function PollsPage() {
  const history = await loadPollHistory();
  return (
    <main className="poll-page">
      <header className="poll-front-heading">
        <div><h1>Meningsmålinger</h1><p>Se udviklingen siden folketingsvalget i 2022 og de seneste målinger fra hvert institut.</p></div>
        <a href="#seneste" className="text-link">Til de seneste målinger ↓</a>
      </header>
      <PollHistorySection history={history} />
      <RecentPolls history={history} />
    </main>
  );
}
