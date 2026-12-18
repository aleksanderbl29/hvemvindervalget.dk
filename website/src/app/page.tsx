import { WaitingPage } from "@/components/WaitingPage";
import { ModelLandingPage } from "@/components/pages/ModelLandingPage";
import { waitingMode } from "@/lib/config";

export default function HomePage() {
  return waitingMode ? <WaitingPage /> : <ModelLandingPage />;
}
