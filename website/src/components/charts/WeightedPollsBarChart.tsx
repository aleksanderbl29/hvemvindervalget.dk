"use client";

import { formatShare } from "@/lib/polls/format";
import { useMemo } from "react";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";

export type WeightedPollEntry = {
  party_code: string;
  value: number;
  l_r_scale: number | null;
};

type SortBy = "size" | "left_right";

type Props = {
  data: WeightedPollEntry[];
  updatedAt?: string | null;
  sortBy?: SortBy;
  pollsters?: string[];
};

export function WeightedPollsBarChart({ data, updatedAt, sortBy = "size", pollsters }: Props) {
  const sorted = useMemo(
    () =>
      [...data]
        .filter((d) => d.value > 0)
        .sort((a, b) => {
          if (sortBy === "left_right") {
            // Sort by left-right political scale
            if (a.l_r_scale !== null && b.l_r_scale !== null) {
              return a.l_r_scale - b.l_r_scale;
            }
            if (a.l_r_scale !== null) return -1;
            if (b.l_r_scale !== null) return 1;
            return a.party_code.localeCompare(b.party_code);
          }
          return b.value - a.value;
        }),
    [data, sortBy],
  );

  const maxValue = Math.max(...sorted.map((d) => d.value), 1);

  return (
    <div className="space-y-5">
      {sorted.map((entry) => {
        const party = PARTY_BY_CODE[entry.party_code];
        const color = partyColor(entry.party_code);
        const barPct = (entry.value / maxValue) * 100;

        return (
          <div
            key={entry.party_code}
            className="grid grid-cols-[20px_1fr_auto] items-baseline gap-x-3 gap-y-2"
          >
            {/* Party letter badge */}
            <div
              className="w-5 shrink-0 text-xs font-bold"
              style={{ color: "#202321", borderBottom: `2px solid ${color}` }}
            >
              {entry.party_code}
            </div>

            {/* Party name */}
            <div className="min-w-0 text-sm text-slate-700">
              {party?.shortName ?? entry.party_code}
            </div>

            {/* Bar track */}
            <div className="order-last col-span-3 h-1.5 overflow-hidden bg-[var(--chart-track)]">
              <div
                className="h-full"
                style={{
                  width: `${barPct}%`,
                  backgroundColor: color,
                }}
              />
            </div>

            {/* Percentage */}
            <div className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums text-slate-800">
              {formatShare(entry.value)}
            </div>
          </div>
        );
      })}

      {(updatedAt || (pollsters && pollsters.length > 0)) && (
        <p className="pt-5 text-xs text-slate-500">
          {updatedAt && (
            <>
              Opdateret:{" "}
              {new Date(updatedAt).toLocaleDateString("da-DK", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </>
          )}
          {updatedAt && pollsters && pollsters.length > 0 && " · "}
          {pollsters && pollsters.length > 0 && (
            <>Baseret på data fra: {pollsters.join(", ")}</>
          )}
        </p>
      )}
    </div>
  );
}
