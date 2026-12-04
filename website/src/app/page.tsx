import { ElectionEdition } from "@/components/ElectionEdition";
import { ModelLandingPage } from "@/components/pages/ModelLandingPage";
import { runtimeConfig } from "@/lib/config";

export const runtime = "nodejs";

export default function HomePage() {
  return (
    <main>
      <ElectionEdition />
      {!runtimeConfig.waitingMode && <ModelLandingPage />}
    </main>
  );
}
