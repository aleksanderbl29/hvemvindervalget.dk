import assert from "node:assert/strict";
import test from "node:test";
import { sumBlocTrend, sumBlocs } from "./blocs";
import { computeTrend } from "./trend";

const poll = (date: string, results: Record<string, number>) => ({ date, pollster: "Institut", results });

test("trend weights recent polls more and ignores polls outside the window", () => {
  const trend = computeTrend([
    poll("2026-01-01", { A: 30 }),
    poll("2026-01-15", { A: 20, V: 10 }),
    poll("2026-06-01", { A: 18 }),
  ]);
  assert.deepEqual(trend.dates, ["2026-01-01", "2026-01-15", "2026-06-01"]);
  const a = trend.series.find((series) => series.code === "A")!;
  assert.equal(a.values[0], 30);
  // 14 days old → half weight: (30 * 0.5 + 20) / 1.5
  assert.ok(Math.abs(a.values[1]! - 35 / 1.5) < 1e-9);
  assert.equal(a.values[2], 18);
  const v = trend.series.find((series) => series.code === "V")!;
  assert.deepEqual(v.values, [null, 10, null]);
});

test("blocs sum their members and collect unlisted parties as others", () => {
  const blocs = sumBlocs([
    { party_code: "A", value: 20 },
    { party_code: "F", value: 10 },
    { party_code: "V", value: 12 },
    { party_code: "M", value: 4 },
    { party_code: "K", value: 1 },
  ]);
  assert.deepEqual(blocs.map((bloc) => [bloc.id, bloc.share]), [
    ["red", 30], ["middle", 4], ["blue", 12], ["other", 1],
  ]);
});

test("bloc trend sums member lines per date", () => {
  const trend = sumBlocTrend({
    dates: ["2026-01-01", "2026-01-02"],
    series: [
      { code: "A", values: [20, 21] },
      { code: "F", values: [10, null] },
      { code: "V", values: [null, 12] },
    ],
  });
  const red = trend.blocs.find((bloc) => bloc.id === "red")!;
  const blue = trend.blocs.find((bloc) => bloc.id === "blue")!;
  const middle = trend.blocs.find((bloc) => bloc.id === "middle")!;
  assert.deepEqual(red.values, [30, 21]);
  assert.deepEqual(blue.values, [null, 12]);
  assert.deepEqual(middle.values, [null, null]);
});
