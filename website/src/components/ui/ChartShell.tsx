import type { ReactNode } from "react";

type ChartShellProps = {
  title: string;
  description?: string;
  /** Wrap the chart in a bordered white card. */
  card?: boolean;
  children: ReactNode;
};

export function ChartShell({ title, description, card = false, children }: ChartShellProps) {
  return (
    <section
      className={card ? "rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm" : "w-full"}
    >
      <header className="mb-4">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </header>
      {children}
    </section>
  );
}
