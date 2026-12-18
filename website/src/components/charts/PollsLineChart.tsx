"use client";

import { useState, useLayoutEffect, useMemo, useRef, useCallback, useSyncExternalStore } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
} from "recharts";
import Image from "next/image";
import { partyColor, partyShortName } from "@/data/parties";
import { getPollster } from "@/data/pollsters";
import { PartyBadge } from "@/components/ui/PartyBadge";

/** One chart row: a poll date plus each party's share (in percent) on that date. */
export type PollRow = {
  date: string;
  [partyCode: string]: string | number;
};

const ELECTION_ANNOUNCED_DATE = "2026-02-26";
const AXIS_TICK = { fill: "#64748b", fontSize: 11, fontFamily: "Montserrat, sans-serif" };

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("da-DK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type SyncFn = (label: string | null, values: Record<string, number> | null) => void;

/**
 * Invisible Recharts tooltip content component.
 * Recharts injects `active`, `payload`, and `label` as props on every hover frame.
 * We read those and push the data up to the parent via `onSync`.
 *
 * The `syncKey` trick prevents re-firing when the parent re-renders due to
 * our own setState call (payload ref changes but meaningful content is the same).
 */
function SyncTooltip({
  active,
  payload,
  label,
  onSync,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: unknown }>;
  label?: string;
  onSync: SyncFn;
}) {
  const syncKey = `${active}:${label}:${payload?.length ?? 0}`;
  const onSyncRef = useRef(onSync);
  useLayoutEffect(() => {
    onSyncRef.current = onSync;
  });

  useLayoutEffect(() => {
    if (active && payload?.length && label !== undefined) {
      const values: Record<string, number> = {};
      payload.forEach((p) => {
        if (typeof p.dataKey === "string" && typeof p.value === "number") {
          values[p.dataKey] = p.value;
        }
      });
      if (Object.keys(values).length) {
        onSyncRef.current(label, values);
        return;
      }
    }
    onSyncRef.current(null, null);
  }, [syncKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

type PollsLineChartProps = {
  /** Rows sorted by date, each holding a value for every party in `parties`. */
  rows: PollRow[];
  parties: string[];
  /** date string → pollster names for that date, pre-built on the server */
  pollstersByDate: Record<string, string[]>;
  height?: string;
};

export function PollsLineChart({ rows: pollRows, parties, pollstersByDate, height = "38vh" }: PollsLineChartProps) {
  // useSyncExternalStore is the React-canonical way to detect client vs. server
  // without an effect: server snapshot → false (skeleton), client snapshot → true (chart).
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);

  const latestRow = pollRows.at(-1);

  const rows = useMemo(() => {
    // ReferenceLine on a categorical XAxis only renders when the x value exists
    // in the data array — inject the date as a data-less row if absent.
    if (pollRows.some((r) => r.date === ELECTION_ANNOUNCED_DATE)) return pollRows;
    const insertAt = pollRows.findIndex((r) => r.date > ELECTION_ANNOUNCED_DATE);
    const refRow: PollRow = { date: ELECTION_ANNOUNCED_DATE };
    return insertAt === -1
      ? [...pollRows, refRow]
      : [...pollRows.slice(0, insertAt), refRow, ...pollRows.slice(insertAt)];
  }, [pollRows]);

  const latestValues = useMemo<Record<string, number>>(
    () =>
      Object.fromEntries(
        parties.flatMap((code) => {
          const value = latestRow?.[code];
          return typeof value === "number" ? [[code, value]] : [];
        }),
      ),
    [latestRow, parties],
  );

  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [hoveredValues, setHoveredValues] = useState<Record<string, number>>({});

  // Locked state: clicking a point pins the display to that date
  const [locked, setLocked] = useState<{ label: string; values: Record<string, number> } | null>(
    null,
  );

  // Derived — no separate state or sync effect needed; always reflects the right source
  const displayValues = hoveredLabel !== null ? hoveredValues : (locked?.values ?? latestValues);

  // Track the current hovered position via refs so click handler can read it
  // without relying on Recharts' onClick payload (which can arrive empty).
  const hoveredLabelRef = useRef<string | null>(null);
  const hoveredValuesRef = useRef<Record<string, number>>({});

  // Reassign via ref so SyncTooltip always calls the latest version
  const handleSyncImpl = useRef<SyncFn>((label, values) => {
    if (label && values) {
      hoveredLabelRef.current = label;
      hoveredValuesRef.current = values;
      setHoveredLabel(label);
      setHoveredValues(values);
    } else {
      hoveredLabelRef.current = null;
      hoveredValuesRef.current = {};
      setHoveredLabel(null);
      // displayValues is derived — no explicit fallback needed
    }
  });
  // Give SyncTooltip a stable reference — handleSyncImpl is a ref so [] is safe
  const stableOnSync = useCallback<SyncFn>((l, v) => handleSyncImpl.current(l, v), []);

  // Recharts' onClick payload can arrive empty (tooltip deactivates on mousedown),
  // so we read the hovered position from refs instead — always up-to-date.
  const handleChartClick = () => {
    const label = hoveredLabelRef.current;
    if (!label) return; // cursor not over a data column

    // Clicking the locked date again toggles the lock off.
    setLocked(label === locked?.label ? null : { label, values: hoveredValuesRef.current });
  };

  const sortedParties = parties
    .map((code) => ({ code, value: displayValues[code] ?? 0 }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value);

  // Pollsters for the currently displayed date (hovered → locked → latest)
  const displayDate = hoveredLabel ?? locked?.label ?? latestRow?.date ?? null;
  const activePollsters = (displayDate ? (pollstersByDate[displayDate] ?? []) : []).map(getPollster);

  const xTickFormatter = (val: string) =>
    new Date(val).toLocaleDateString("da-DK", { month: "short", year: "2-digit" });

  // Stable SyncTooltip element — recreating it would unmount/remount the component
  // and break the useLayoutEffect sync on every render.
  const tooltipContent = useMemo(
    () => <SyncTooltip onSync={stableOnSync} />,
    [stableOnSync],
  );

  return (
    <div className="space-y-5">
      {/* Chart */}
      <div style={{ height, minHeight: "280px" }} className="w-full">
        {!ready ? (
          <div className="h-full w-full animate-pulse rounded-lg bg-slate-100" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={rows}
              margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
              onClick={handleChartClick}
              style={{ cursor: "pointer" }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" strokeWidth={0.5} />
              <XAxis
                dataKey="date"
                stroke="#94a3b8"
                strokeWidth={0.5}
                tick={AXIS_TICK}
                tickFormatter={xTickFormatter}
                minTickGap={40}
              />
              <YAxis
                stroke="#94a3b8"
                strokeWidth={0.5}
                tick={AXIS_TICK}
                tickFormatter={(v: number) => `${v}%`}
                width={38}
              />
              <Tooltip
                content={tooltipContent}
                cursor={{ stroke: "#94a3b8", strokeWidth: 1, strokeDasharray: "4 2" }}
              />
              <ReferenceLine
                x={ELECTION_ANNOUNCED_DATE}
                stroke="#94a3b8"
                strokeDasharray="4 3"
                strokeWidth={1}
                label={{
                  value: "Valg udskrevet",
                  position: "insideTopRight",
                  fontSize: 10,
                  fill: "#94a3b8",
                  fontFamily: "Montserrat, sans-serif",
                  dy: 4,
                }}
              />
              {parties.map((code) => (
                <Line
                  key={code}
                  type="monotone"
                  dataKey={code}
                  stroke={partyColor(code)}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                  isAnimationActive={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Date + pollster row */}
      <div className="flex items-center justify-between gap-4 px-1">
        <span className="text-xs text-slate-400">
          {hoveredLabel ? (
            <span className="font-medium text-slate-600">{formatDate(hoveredLabel)}</span>
          ) : locked ? (
            <span className="inline-flex items-center gap-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 16 16"
                fill="currentColor"
                className="h-3 w-3 text-slate-500"
              >
                <path
                  fillRule="evenodd"
                  d="M8 1a3.5 3.5 0 0 0-3.5 3.5V6H4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-.5V4.5A3.5 3.5 0 0 0 8 1Zm2 5V4.5a2 2 0 1 0-4 0V6h4Z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="font-medium text-slate-600">{formatDate(locked.label)}</span>
              <button
                onClick={() => setLocked(null)}
                className="ml-0.5 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Fjern lås"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3">
                  <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
                </svg>
              </button>
            </span>
          ) : (
            <span>
              Seneste måling –{" "}
              {displayDate ? formatDate(displayDate) : ""}
            </span>
          )}
        </span>

        {/* Pollster badge(s) */}
        <div className="flex items-center gap-2">
          {activePollsters.map((p) => (
            <div
              key={p.name}
              className="flex items-center gap-1.5 rounded-md border border-slate-100 bg-white px-2 py-1 shadow-sm"
              title={p.name}
            >
              <Image
                src={p.logoUrl}
                alt={p.shortName}
                width={16}
                height={16}
                className="rounded-sm"
              />
              <span className="text-xs font-medium text-slate-600">{p.shortName}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Party badges */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {sortedParties.map(({ code, value }) => (
          <div
            key={code}
            className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-2 py-1.5 shadow-sm"
          >
            <PartyBadge code={code} />
            <div className="min-w-0">
              <div className="truncate text-[10px] leading-tight text-slate-500">
                {partyShortName(code)}
              </div>
              <div className="text-sm font-semibold leading-tight text-slate-800">
                {value.toFixed(1)}%
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2 text-[11px] text-slate-400">
        Kun opstillingsberettigede partier vises
      </p>
    </div>
  );
}
