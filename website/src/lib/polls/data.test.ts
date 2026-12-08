import assert from "node:assert/strict";
import test from "node:test";
import { buildPollHistory } from "./data";

test("keeps individual institute results and averages same-day chart points", () => {
  const history = buildPollHistory([
    { party_code: "A", poll_date: "2026-03-01", value: "20", pollster: "Institut 1" },
    { party_code: "A", poll_date: "2026-03-01", value: 24, pollster: "Institut 2" },
    { party_code: "V", poll_date: "2026-03-01", value: 12, pollster: "Institut 1" },
    { party_code: "A", poll_date: new Date("2026-03-02"), value: 21, pollster: "Institut 1" },
  ]);
  assert.equal(history.polls.length, 3);
  assert.equal(history.polls[0].results.A, 20);
  assert.equal(history.polls[1].results.A, 24);
  assert.deepEqual(history.pollstersByDate["2026-03-01"], ["Institut 1", "Institut 2"]);
  assert.deepEqual(history.lineData.series.find((series) => series.name === "A")?.data, [
    { date: "2026-03-01", value: 22 },
    { date: "2026-03-02", value: 21 },
  ]);
  assert.deepEqual(history.lineData.series.find((series) => series.name === "V")?.data, [
    { date: "2026-03-01", value: 12 },
  ]);
});

test("preserves observed zeroes and skips missing or invalid observations", () => {
  const row = { party_code: "A", poll_date: "2026-03-01", pollster: "Institut" };
  const history = buildPollHistory([
    { ...row, value: 0 },
    { ...row, party_code: "V", value: null },
    { ...row, party_code: "M", value: "invalid" },
    { ...row, party_code: "F", poll_date: "invalid", value: 10 },
    { ...row, party_code: "Ø", value: 101 },
  ]);
  assert.equal(history.polls.length, 1);
  assert.deepEqual(history.polls[0].results, { A: 0 });
  assert.deepEqual(buildPollHistory([]).polls, []);
});
