import type { BlocTrend } from "@/lib/polls/blocs";
import { formatShare, formatShortDate } from "@/lib/polls/format";

const W = 400;
const H = 180;

/** Rød and blå blok since the last election, drawn against half of the votes. */
export function BlocTrendChart({ trend }: { trend: BlocTrend }) {
  const lines = trend.blocs.filter((bloc) => bloc.id === "red" || bloc.id === "blue");
  const values = lines.flatMap((bloc) => bloc.values.filter((value): value is number => value !== null));
  if (values.length === 0 || trend.dates.length < 2) return null;

  const low = Math.floor(Math.min(...values, 50) / 5) * 5;
  const high = Math.ceil(Math.max(...values, 50) / 5) * 5;
  const t0 = Date.parse(trend.dates[0]);
  const t1 = Date.parse(trend.dates.at(-1)!);
  const x = (date: string) => ((Date.parse(date) - t0) / Math.max(t1 - t0, 1)) * W;
  const y = (value: number) => H - ((value - low) / (high - low)) * H;
  const pct = (value: number) => `${(y(value) / H) * 100}%`;

  const latest = lines.map((bloc) => {
    const index = bloc.values.findLastIndex((value) => value !== null);
    return { ...bloc, last: index === -1 ? null : bloc.values[index] };
  });

  // Leave out the 50 % label when an end value would sit on top of it.
  const clear = latest.every((bloc) => bloc.last === null || Math.abs(y(bloc.last) - y(50)) > 16);

  return (
    <figure className="bloc-trend">
      <div className="bloc-trend-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <line className="bloc-trend-half" x1={0} x2={W} y1={y(50)} y2={y(50)} />
          {lines.map((bloc) => {
            let d = "";
            let pen = false;
            bloc.values.forEach((value, index) => {
              if (value === null) { pen = false; return; }
              d += `${pen ? "L" : "M"}${x(trend.dates[index]).toFixed(1)},${y(value).toFixed(1)}`;
              pen = true;
            });
            return <path key={bloc.id} d={d} stroke={bloc.color} />;
          })}
        </svg>
        {clear && <span className="bloc-trend-half-label" style={{ top: pct(50) }}>50 %</span>}
        {latest.map((bloc) => bloc.last !== null && (
          <span key={bloc.id} className="bloc-trend-end num" style={{ top: pct(bloc.last), color: bloc.color }}>
            {formatShare(bloc.last)}
          </span>
        ))}
      </div>
      <div className="bloc-trend-axis" aria-hidden="true">
        <span>{formatShortDate(trend.dates[0])}</span>
        <span>{formatShortDate(trend.dates.at(-1)!)}</span>
      </div>
      <p className="sr-only">
        {latest.map((bloc) => bloc.last !== null && `${bloc.name} står til ${formatShare(bloc.last)} i trenden. `)}
      </p>
    </figure>
  );
}
