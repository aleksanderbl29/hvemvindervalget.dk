"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { PARTY_BY_CODE, partyColor } from "@/data/parties";
import type { Poll } from "@/lib/polls/data";
import { formatShare, formatShortDate } from "@/lib/polls/format";
import type { PollTrend } from "@/lib/polls/trend";

const MARKERS = [{ date: "2026-02-26", label: "Valget udskrevet" }];
const RANGES = [
  { id: "all", label: "Siden valget i 2022", days: Infinity },
  { id: "year", label: "Seneste 12 måneder", days: 365 },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

const MARGIN = { top: 12, right: 58, bottom: 30, left: 34 };
const DAY = 86_400_000;

type Props = {
  trend: PollTrend;
  polls: Poll[];
  pollstersByDate?: Record<string, string[]>;
};

/** Spread end labels so they never overlap, keeping them as close to their line as possible. */
function placeLabels(items: { code: string; y: number }[], gap: number, min: number, max: number) {
  const sorted = [...items].sort((a, b) => a.y - b.y).map((item) => ({ ...item, at: item.y }));
  for (let index = 1; index < sorted.length; index += 1) {
    sorted[index].at = Math.max(sorted[index].at, sorted[index - 1].at + gap);
  }
  const overflow = (sorted.at(-1)?.at ?? 0) - max;
  if (overflow > 0) {
    sorted.at(-1)!.at -= overflow;
    for (let index = sorted.length - 2; index >= 0; index -= 1) {
      sorted[index].at = Math.min(sorted[index].at, sorted[index + 1].at - gap);
    }
  }
  return new Map(sorted.map((item) => [item.code, Math.max(min, item.at)]));
}

export function PollTrendChart({ trend, polls, pollstersByDate = {} }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  const [range, setRange] = useState<RangeId>("all");
  const [hover, setHover] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const [hoverParty, setHoverParty] = useState<string | null>(null);
  const [pinnedParty, setPinnedParty] = useState<string | null>(null);
  const focusParty = hoverParty ?? pinnedParty;

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const height = width < 640 ? 300 : 420;
  const innerWidth = Math.max(width - MARGIN.left - MARGIN.right, 10);
  const innerHeight = height - MARGIN.top - MARGIN.bottom;

  const view = useMemo(() => {
    const days = RANGES.find((option) => option.id === range)?.days ?? Infinity;
    const last = Date.parse(trend.dates.at(-1) ?? "1970-01-01");
    const from = Number.isFinite(days) ? last - days * DAY : -Infinity;
    const start = Math.max(0, trend.dates.findIndex((date) => Date.parse(date) >= from));
    const dates = trend.dates.slice(start);
    const series = trend.series
      .map((series) => ({ ...series, values: series.values.slice(start) }))
      .filter((series) => series.values.some((value) => value !== null));
    const visiblePolls = polls.filter((poll) => Date.parse(poll.date) >= Date.parse(dates[0] ?? "1970-01-01"));
    const highest = Math.max(
      ...series.flatMap((series) => series.values.filter((value): value is number => value !== null)),
      ...visiblePolls.flatMap((poll) => Object.values(poll.results)),
      5,
    );
    return { dates, series, polls: visiblePolls, top: Math.ceil(highest / 5) * 5 };
  }, [trend, polls, range]);

  const t0 = Date.parse(view.dates[0] ?? "1970-01-01");
  const t1 = Date.parse(view.dates.at(-1) ?? "1970-01-02");
  const x = useCallback((date: string) => MARGIN.left + ((Date.parse(date) - t0) / Math.max(t1 - t0, 1)) * innerWidth, [t0, t1, innerWidth]);
  const y = useCallback((value: number) => MARGIN.top + innerHeight - (value / view.top) * innerHeight, [innerHeight, view.top]);

  const lastIndex = view.dates.length - 1;
  const active = hover ?? locked ?? lastIndex;
  const activeDate = view.dates[active];

  const paths = useMemo(() => view.series.map((series) => {
    let d = "";
    let pen = false;
    series.values.forEach((value, index) => {
      if (value === null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(view.dates[index]).toFixed(1)},${y(value).toFixed(1)}`;
      pen = true;
    });
    return { code: series.code, d };
  }), [view, x, y]);

  const labels = useMemo(() => placeLabels(
    view.series.flatMap((series) => {
      const value = series.values[lastIndex];
      return value === null || value === undefined ? [] : [{ code: series.code, y: y(value) }];
    }),
    width < 640 ? 12 : 14,
    MARGIN.top + 4,
    MARGIN.top + innerHeight,
  ), [view.series, lastIndex, y, width, innerHeight]);

  const yTicks = Array.from({ length: view.top / 5 + 1 }, (_, index) => index * 5)
    .filter((tick) => view.top <= 20 || tick % 10 === 0);
  const xTicks = useMemo(() => {
    const first = new Date(t0);
    const months = Math.max((t1 - t0) / (30 * DAY), 1);
    const step = months > 30 ? (width < 640 ? 12 : 6) : months > 12 ? (width < 640 ? 6 : 3) : (width < 640 ? 3 : 2);
    const ticks: string[] = [];
    const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1));
    while (cursor.getUTCMonth() % step !== 0) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    for (; cursor.getTime() <= t1; cursor.setUTCMonth(cursor.getUTCMonth() + step)) ticks.push(cursor.toISOString().slice(0, 10));
    return ticks;
  }, [t0, t1, width]);

  const pick = (event: { currentTarget: SVGRectElement; clientX: number }) => {
    const box = event.currentTarget.getBoundingClientRect();
    const time = t0 + ((event.clientX - box.left) / box.width) * (t1 - t0);
    let best = 0;
    view.dates.forEach((date, index) => {
      if (Math.abs(Date.parse(date) - time) < Math.abs(Date.parse(view.dates[best]) - time)) best = index;
    });
    return best;
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    if (event.key === "ArrowLeft") setLocked((current) => Math.max(0, (current ?? lastIndex) - step));
    else if (event.key === "ArrowRight") setLocked((current) => Math.min(lastIndex, (current ?? lastIndex) + step));
    else if (event.key === "Home") setLocked(0);
    else if (event.key === "End" || event.key === "Escape") setLocked(null);
    else return;
    event.preventDefault();
  };

  const readout = view.series
    .flatMap((series) => {
      const value = series.values[active];
      return value === null || value === undefined ? [] : [{ code: series.code, value }];
    })
    .sort((a, b) => b.value - a.value);
  const pollstersToday = activeDate ? pollstersByDate[activeDate] ?? [] : [];

  if (view.dates.length < 2) return null;

  return (
    <div className="trend">
      <div className="trend-controls" role="group" aria-label="Vælg periode">
        {RANGES.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={range === option.id}
            onClick={() => { setRange(option.id); setLocked(null); setHover(null); }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div
        ref={frame}
        className="trend-frame"
        tabIndex={0}
        role="group"
        aria-label="Linjediagram over partiernes opbakning. Brug piletasterne for at gå frem og tilbage i tid."
        onKeyDown={onKey}
      >
        <svg style={{ width: "100%", height: "auto" }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={focusParty ? "has-focus" : undefined}>
          {yTicks.map((tick) => (
            <g key={tick} className="trend-grid">
              <line x1={MARGIN.left} x2={MARGIN.left + innerWidth} y1={y(tick)} y2={y(tick)} />
              <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick} %</text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <text key={tick} className="trend-axis" x={x(tick)} y={height - 8} textAnchor="middle">
              {new Date(tick).toLocaleDateString("da-DK", { month: "short", year: "2-digit", timeZone: "UTC" })}
            </text>
          ))}
          {MARKERS.filter((marker) => Date.parse(marker.date) >= t0 && Date.parse(marker.date) <= t1).map((marker) => (
            <g key={marker.date} className="trend-marker">
              <line x1={x(marker.date)} x2={x(marker.date)} y1={MARGIN.top} y2={MARGIN.top + innerHeight} />
              <text x={x(marker.date) - 6} y={MARGIN.top + 10} textAnchor="end">{marker.label}</text>
            </g>
          ))}
          <g className="trend-dots">
            {view.polls.flatMap((poll) => Object.entries(poll.results).map(([code, value]) => (
              <circle
                key={`${poll.date}${poll.pollster}${code}`}
                cx={x(poll.date)}
                cy={y(value)}
                r={width < 640 ? 1.4 : 1.8}
                fill={partyColor(code)}
                data-party={code}
                className={focusParty && focusParty !== code ? "is-muted" : undefined}
              />
            )))}
          </g>
          <g className="trend-lines">
            {paths.map((path) => (
              <path
                key={path.code}
                d={path.d}
                stroke={partyColor(path.code)}
                className={focusParty ? (focusParty === path.code ? "is-focus" : "is-muted") : undefined}
              />
            ))}
          </g>
          {activeDate && (
            <line className="trend-cursor" x1={x(activeDate)} x2={x(activeDate)} y1={MARGIN.top} y2={MARGIN.top + innerHeight} />
          )}
          {view.series.map((series) => {
            const value = series.values[active];
            return value === null || value === undefined ? null : (
              <circle key={series.code} className="trend-point" cx={x(activeDate)} cy={y(value)} r={3} fill={partyColor(series.code)} />
            );
          })}
          <g className="trend-labels">
            {view.series.map((series) => {
              const at = labels.get(series.code);
              if (at === undefined) return null;
              return (
                <text
                  key={series.code}
                  x={MARGIN.left + innerWidth + 8}
                  y={at}
                  dy="0.32em"
                  fill={partyColor(series.code)}
                  className={focusParty && focusParty !== series.code ? "is-muted" : undefined}
                >
                  {series.code}
                  <tspan dx={4} className="trend-label-value">{Math.round(series.values[lastIndex] ?? 0)}</tspan>
                </text>
              );
            })}
          </g>
          <rect
            className="trend-hit"
            x={MARGIN.left}
            y={MARGIN.top}
            width={innerWidth}
            height={innerHeight}
            onPointerMove={(event) => setHover(pick(event))}
            onPointerLeave={() => setHover(null)}
            onClick={(event) => {
              const index = pick(event);
              setLocked(locked === index ? null : index);
            }}
          />
        </svg>
      </div>

      <div className="trend-readout" aria-live="polite">
        <p className="trend-date">
          {active === lastIndex && hover === null && locked === null ? "Seneste" : "Valgt dato"}{" "}
          <time dateTime={activeDate}>{formatShortDate(activeDate)}</time>
          {pollstersToday.length > 0 && <span> · Måling fra {pollstersToday.join(", ")}</span>}
          {locked !== null && (
            <button type="button" className="trend-reset" onClick={() => setLocked(null)}>Vis seneste</button>
          )}
        </p>
        <ul>
          {readout.map(({ code, value }) => (
            <li key={code}>
              <button
                type="button"
                aria-pressed={pinnedParty === code}
                onClick={() => setPinnedParty((current) => (current === code ? null : code))}
                onMouseEnter={() => setHoverParty(code)}
                onMouseLeave={() => setHoverParty(null)}
              >
                <span className="party-code" style={{ ["--party" as string]: partyColor(code) }}>{code}</span>
                <span className="trend-name">{PARTY_BY_CODE[code]?.shortName ?? code}</span>
                <span className="num">{formatShare(value)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
