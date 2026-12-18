import { byLeftRightThenValue, partyColor, partyShortName } from "@/data/parties";
import { hexToRgba } from "@/lib/color";
import { PartyBadge } from "@/components/ui/PartyBadge";
import type { PartyForecast } from "@/lib/forecast";

type SeatHalfCircleDotPlotProps = {
  data: PartyForecast[];
};

type SeatAllocation = {
  partyCode: string;
  partyName: string;
  seats: number;
};

type Dot = {
  x: number;
  y: number;
  partyCode: string;
};

const WIDTH = 700;
const HEIGHT = 420;
const CENTER_X = WIDTH / 2;
const BASELINE_Y = HEIGHT - 28;
const OUTER_RADIUS = 300;
const ROW_GAP = 34;
const ROW_CAPACITIES = [42, 34, 29, 24, 20, 15, 11];
const MAJORITY_SEATS = 90;

/** Rounds mean seats to whole seats with the largest-remainder method, ordered left to right. */
function allocateSeats(data: PartyForecast[]): SeatAllocation[] {
  const sorted = data.filter((entry) => entry.value > 0).sort(byLeftRightThenValue);
  const targetSeats = Math.round(sorted.reduce((sum, entry) => sum + entry.value, 0));
  const seats = new Map(sorted.map((entry) => [entry.partyCode, Math.floor(entry.value)]));
  let remaining = targetSeats - [...seats.values()].reduce((sum, n) => sum + n, 0);

  const byRemainder = [...sorted].sort(
    (a, b) => (b.value - Math.floor(b.value)) - (a.value - Math.floor(a.value)),
  );
  for (const entry of byRemainder) {
    if (remaining <= 0) break;
    seats.set(entry.partyCode, (seats.get(entry.partyCode) ?? 0) + 1);
    remaining -= 1;
  }

  return sorted.map((entry) => ({
    partyCode: entry.partyCode,
    partyName: entry.partyName,
    seats: seats.get(entry.partyCode) ?? 0,
  }));
}

function buildDots(allocation: SeatAllocation[]): Dot[] {
  const seatParties = allocation.flatMap((entry) =>
    Array.from({ length: entry.seats }, () => entry.partyCode),
  );

  const positions = ROW_CAPACITIES.flatMap((capacity, rowIndex) => {
    const radius = OUTER_RADIUS - rowIndex * ROW_GAP;
    return Array.from({ length: capacity }, (_, dotIndex) => {
      const angle = Math.PI - ((dotIndex + 0.5) / capacity) * Math.PI;
      return {
        x: CENTER_X + Math.cos(angle) * radius,
        y: BASELINE_Y - Math.sin(angle) * radius,
        angle,
        radius,
      };
    });
  });

  // Fill by chamber slice first so party colors form vertical bands.
  positions.sort((a, b) =>
    Math.abs(a.angle - b.angle) > 0.0001 ? b.angle - a.angle : b.radius - a.radius,
  );

  return seatParties.slice(0, positions.length).map((partyCode, index) => ({
    x: positions[index].x,
    y: positions[index].y,
    partyCode,
  }));
}

export function SeatHalfCircleDotPlot({ data }: SeatHalfCircleDotPlotProps) {
  const allocation = allocateSeats(data);
  const totalSeats = allocation.reduce((sum, entry) => sum + entry.seats, 0);
  const dots = buildDots(allocation);

  return (
    <div className="space-y-5">
      <div className="mx-auto max-w-3xl">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full"
          role="img"
          aria-label="Halvcirkel med mandatfordeling"
        >
          <defs>
            <filter id="partyHalo" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.2" />
            </filter>
            <filter id="partyHaloShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="1.6" stdDeviation="3.2" floodColor="#0f172a" floodOpacity="0.06" />
            </filter>
          </defs>

          <path
            d={`M ${CENTER_X - OUTER_RADIUS} ${BASELINE_Y} A ${OUTER_RADIUS} ${OUTER_RADIUS} 0 0 1 ${CENTER_X + OUTER_RADIUS} ${BASELINE_Y}`}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeDasharray="4 6"
          />

          {allocation.map(({ partyCode }) => (
            <g key={partyCode} filter="url(#partyHaloShadow)">
              <g filter="url(#partyHalo)">
                {dots
                  .filter((dot) => dot.partyCode === partyCode)
                  .map((dot, index) => (
                    <circle
                      key={index}
                      cx={dot.x}
                      cy={dot.y}
                      r="12.75"
                      fill={hexToRgba(partyColor(partyCode), partyCode === "O" ? 0.2 : 0.16)}
                    />
                  ))}
              </g>
            </g>
          ))}

          {dots.map((dot, index) => (
            <circle
              key={index}
              cx={dot.x}
              cy={dot.y}
              r="7.5"
              fill={partyColor(dot.partyCode)}
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="0.75"
            />
          ))}

          <text x={CENTER_X} y={HEIGHT - 6} textAnchor="middle" className="fill-slate-500 text-[12px]">
            {totalSeats} mandater i alt · flertal ved {MAJORITY_SEATS}
          </text>
        </svg>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {allocation.map((entry) => (
          <div
            key={entry.partyCode}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <PartyBadge code={entry.partyCode} />
              <p className="min-w-0 truncate text-sm font-medium text-slate-800">
                {partyShortName(entry.partyCode, entry.partyName)}
              </p>
            </div>
            <p className="text-right text-sm font-semibold text-slate-800">{entry.seats}</p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-slate-400">
        Hver prik er ét mandat. Halvcirklen er afrundet til hele mandater ud fra modellens gennemsnit og fordelt fra venstre mod højre efter partiernes ideologiske placering.
      </p>
    </div>
  );
}
