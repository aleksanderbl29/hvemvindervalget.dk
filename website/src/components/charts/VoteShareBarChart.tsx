import { byLeftRightThenValue, partyColor, partyShortName } from "@/data/parties";
import type { PartyForecast } from "@/lib/forecast";

type VoteShareBarChartProps = {
  data: PartyForecast[];
};

const CHART_HEIGHT = 340;
const MARGIN = { top: 18, right: 24, bottom: 84, left: 48 };
const TICK_STEP = 5;
const THRESHOLD_PERCENT = 2;
const WHISKER_HALF_WIDTH = 7;
/** Each whisker is drawn twice: a white halo underneath a dark stroke. */
const WHISKER_STROKES = [
  { stroke: "#ffffff", strokeWidth: 4 },
  { stroke: "#0f172a", strokeWidth: 2 },
];

function Whisker({ x, top, bottom }: { x: number; top: number; bottom: number }) {
  const segments = [
    [x, top, x, bottom],
    [x - WHISKER_HALF_WIDTH, top, x + WHISKER_HALF_WIDTH, top],
    [x - WHISKER_HALF_WIDTH, bottom, x + WHISKER_HALF_WIDTH, bottom],
  ];

  return WHISKER_STROKES.map((style) =>
    segments.map(([x1, y1, x2, y2], i) => (
      <line
        key={`${style.stroke}-${i}`}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        {...style}
        strokeLinecap="round"
      />
    )),
  );
}

export function VoteShareBarChart({ data }: VoteShareBarChartProps) {
  const sortedData = data.filter((entry) => entry.value > 0).sort(byLeftRightThenValue);

  const chartWidth = Math.max(820, sortedData.length * 64 + 120);
  const innerWidth = chartWidth - MARGIN.left - MARGIN.right;
  const innerHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;
  const baselineY = MARGIN.top + innerHeight;
  const maxValue = Math.max(
    ...sortedData.map((entry) => Math.max(entry.value, entry.upperBound ?? entry.value)),
    20,
  );
  const yAxisMax = Math.ceil(maxValue / TICK_STEP) * TICK_STEP;
  const toY = (value: number) => baselineY - (value / yAxisMax) * innerHeight;
  const slotWidth = innerWidth / Math.max(sortedData.length, 1);
  const barWidth = Math.min(34, slotWidth * 0.58);
  const ticks = Array.from({ length: yAxisMax / TICK_STEP + 1 }, (_, i) => i * TICK_STEP);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}
          className="min-w-[820px] w-full"
          role="img"
          aria-label="Søjlediagram over partiernes forventede stemmeandele"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                y1={toY(tick)}
                x2={MARGIN.left + innerWidth}
                y2={toY(tick)}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={MARGIN.left - 10}
                y={toY(tick) + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {tick}%
              </text>
            </g>
          ))}

          <line
            x1={MARGIN.left}
            y1={baselineY}
            x2={MARGIN.left + innerWidth}
            y2={baselineY}
            stroke="#94a3b8"
            strokeWidth="1"
          />

          <line
            x1={MARGIN.left}
            y1={toY(THRESHOLD_PERCENT)}
            x2={MARGIN.left + innerWidth}
            y2={toY(THRESHOLD_PERCENT)}
            stroke="#0f172a"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.45"
          />

          {sortedData.map((entry, index) => {
            const xCenter = MARGIN.left + slotWidth * (index + 0.5);
            const barY = toY(entry.value);
            const whiskerTop = toY(entry.upperBound ?? entry.value);
            const whiskerBottom = toY(entry.lowerBound ?? entry.value);
            const label = partyShortName(entry.partyCode, entry.partyName);

            return (
              <g key={entry.partyCode}>
                <Whisker x={xCenter} top={whiskerTop} bottom={whiskerBottom} />
                <rect
                  x={xCenter - barWidth / 2}
                  y={barY}
                  width={barWidth}
                  height={Math.max(baselineY - barY, 2)}
                  rx="6"
                  fill={partyColor(entry.partyCode)}
                  opacity="0.88"
                />
                <text
                  x={xCenter}
                  y={Math.max(MARGIN.top + 12, Math.min(barY, whiskerTop) - 18)}
                  textAnchor="middle"
                  className="fill-slate-800 text-[11px] font-semibold"
                >
                  {entry.value.toFixed(1)}%
                </text>
                <text
                  x={xCenter}
                  y={baselineY + 18}
                  textAnchor="middle"
                  className="fill-slate-800 text-[11px] font-semibold"
                >
                  {entry.partyCode}
                </text>
                <text
                  x={xCenter}
                  y={baselineY + 34}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px]"
                >
                  {label.length > 12 ? `${label.slice(0, 12)}.` : label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="text-[11px] text-slate-400">
        Søjlerne viser modellens gennemsnitlige stemmeandel. Stregerne viser intervallet fra 10. til 90. percentil.
      </p>
    </div>
  );
}
