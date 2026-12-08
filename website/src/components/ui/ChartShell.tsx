import { ReactNode } from "react";
import type { ChartSummary } from "@/lib/api/types";
import { ChartRenderer } from "../charts/ChartRenderer";

type ChartShellProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  chart?: ChartSummary;
  showMeta?: boolean;
  variant?: "default" | "bare";
  className?: string;
};

export function ChartShell({
  title,
  description,
  children,
  chart,
  showMeta = true,
  variant = "default",
  className,
}: ChartShellProps) {
  const outerClassName =
    variant === "bare"
      ? `w-full ${className ?? ""}`
      : `chart-panel ${className ?? ""}`;

  const innerClassName =
    variant === "bare"
      ? "h-full flex flex-col"
      : "min-h-[320px] text-sm text-slate-600";

  return (
    <section className={outerClassName}>
      <header className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        {description && (
          <p className="text-sm text-slate-500">{description}</p>
        )}
      </header>
      <div className={innerClassName}>
        {chart ? (
          <ChartRenderer chart={chart} />
        ) : (
          <div className={variant === "bare" ? "flex-1" : ""}>
            {children ?? "Visualisering kommer her."}
          </div>
        )}
      </div>
      {showMeta && chart ? (
        <footer className="mt-3 text-xs text-slate-500">
          Opdateret {new Date(chart.updatedAt).toLocaleString("da-DK")} · Kilde: {chart.dataSource}
        </footer>
      ) : null}
    </section>
  );
}

