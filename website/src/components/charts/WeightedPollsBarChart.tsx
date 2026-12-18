import { partyColor, partyShortName } from "@/data/parties";
import { PartyBadge } from "@/components/ui/PartyBadge";

export type WeightedPollEntry = {
  partyCode: string;
  value: number;
};

type Props = {
  data: WeightedPollEntry[];
  updatedAt: string | null;
  pollsters: string[];
};

export function WeightedPollsBarChart({ data, updatedAt, pollsters }: Props) {
  const sorted = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const maxValue = Math.max(...sorted.map((d) => d.value), 1);

  const footer = [
    updatedAt &&
      `Opdateret: ${new Date(updatedAt).toLocaleDateString("da-DK", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/Copenhagen",
      })}`,
    pollsters.length > 0 && `Baseret på data fra: ${pollsters.join(", ")}`,
  ].filter(Boolean);

  return (
    <div>
      {sorted.map((entry, i) => (
        <div
          key={entry.partyCode}
          className={`flex items-center gap-3 px-1 py-[5px] ${i === 0 ? "" : "border-t border-slate-100"}`}
        >
          <PartyBadge code={entry.partyCode} />

          <div className="w-40 shrink-0 truncate text-sm text-slate-700">
            {partyShortName(entry.partyCode)}
          </div>

          <div className="relative h-6 flex-1 overflow-hidden rounded-sm bg-slate-100">
            <div
              className="h-full rounded-sm"
              style={{
                width: `${(entry.value / maxValue) * 100}%`,
                backgroundColor: partyColor(entry.partyCode),
                opacity: 0.82,
                transition: "width 0.4s ease",
              }}
            />
          </div>

          <div className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums text-slate-800">
            {entry.value.toFixed(1)}%
          </div>
        </div>
      ))}

      {footer.length > 0 && (
        <p className="pt-5 text-[11px] text-slate-400">{footer.join(" · ")}</p>
      )}
    </div>
  );
}
