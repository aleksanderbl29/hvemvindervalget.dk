import { readableTextColor } from "@/lib/color";
import { partyColor } from "@/data/parties";

/** Square party-letter badge in the party's brand color. */
export function PartyBadge({ code }: { code: string }) {
  const color = partyColor(code);

  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-xs font-bold"
      style={{ backgroundColor: color, color: readableTextColor(color) }}
    >
      {code}
    </div>
  );
}
