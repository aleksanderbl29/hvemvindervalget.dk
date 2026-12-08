import { PollingOverview } from "@/components/pages/PollingOverview";
import { loadPollHistory, loadWeightedPolls } from "@/lib/polls/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [average, history] = await Promise.all([loadWeightedPolls(), loadPollHistory()]);
  return <PollingOverview average={average} history={history} />;
}
