import { PageHeader } from "@/components/ui/PageHeader";

type MunicipalityPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function MunicipalityPage({ params }: MunicipalityPageProps) {
  const { slug } = await params;

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <PageHeader eyebrow="Kommune" title={slug}>
        Kommer snart. Kommunevisningerne er midlertidigt slået fra.
      </PageHeader>
    </main>
  );
}
