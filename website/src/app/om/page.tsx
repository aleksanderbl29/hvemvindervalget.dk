import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Om | Hvem vinder valget?",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <PageHeader title="Om">
        Kommer snart. Her beskriver vi formål, datakilder og metode for prognoserne.
      </PageHeader>
    </main>
  );
}
