// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { markLaneChangeFinals } from "../src/lane-change-final-notes.js";

const note = (id, kind, beatCenterMs) => ({ id, kind, beatCenterMs });

test("marks only the final punch/flow beat before each left/right cut", () => {
  const targets = [note("a", "flow", 1000), note("b", "flow", 2000), note("c", "flow", 2000), note("bomb", "bomb", 2500), note("d", "flow", 4000), note("e", "punch", 9000)];
  const timeline = { cues: [{ kind: "left", startMs: 1500, endMs: 3000 }, { kind: "flow", startMs: 5000, endMs: 6000 }, { kind: "right", startMs: 7000, endMs: 9500 }] };
  const marked = markLaneChangeFinals(targets, timeline);
  const turn = Object.fromEntries(marked.map((t) => [t.id, /** @type {any} */ (t).laneChangeFinal?.turn ?? null]));
  assert.deepEqual(turn, { a: null, b: "left", c: "left", bomb: null, d: null, e: "right" });
});

test("a later turn never re-marks notes before the previous cut", () => {
  const targets = [note("x", "punch", 1000), note("y", "punch", 5000)];
  const timeline = { cues: [{ kind: "right", startMs: 500, endMs: 2000 }, { kind: "left", startMs: 2500, endMs: 4000 }] };
  const marked = markLaneChangeFinals(targets, timeline);
  assert.equal(/** @type {any} */ (marked[0]).laneChangeFinal.turn, "right");
  assert.equal(/** @type {any} */ (marked[1]).laneChangeFinal, undefined);
});

test("no lane turns leaves targets untouched", () => {
  const targets = [note("a", "flow", 1000)];
  assert.equal(markLaneChangeFinals(targets, { cues: [{ kind: "flow", startMs: 0, endMs: 2000 }] }), targets);
  assert.equal(markLaneChangeFinals(targets, null), targets);
});

test("lcf: marks chosen from the whole chart never move to an earlier visible note", async () => {
  const { laneChangeFinalMarks, applyLaneChangeFinals } = await import("../src/lane-change-final-notes.js");
  const chart = [note("n1", "flow", 1000), note("n2", "flow", 2000), note("n3", "flow", 3000), note("n4", "flow", 4000)];
  const timeline = { cues: [{ kind: "left", startMs: 3500, endMs: 5000 }] };
  const marks = laneChangeFinalMarks(chart, timeline);
  // Early in the song only n1..n2 are visible; the real final (n4) has not spawned yet.
  const early = applyLaneChangeFinals(chart.slice(0, 2), marks);
  assert.ok(early.every((t) => /** @type {any} */ (t).laneChangeFinal === undefined));
  // The old per-frame behaviour marked the latest visible note instead.
  assert.equal(/** @type {any} */ (markLaneChangeFinals(chart.slice(0, 2), timeline)[1]).laneChangeFinal?.turn, "left");
  const late = applyLaneChangeFinals(chart.slice(2), marks);
  assert.deepEqual(late.map((t) => /** @type {any} */ (t).laneChangeFinal?.turn ?? null), [null, "left"]);
});

test("lcf: whole-chart candidates come from render events of every mode segment", async () => {
  const { laneChangeNoteCandidates } = await import("../src/session-render-projection.js");
  const events = [
    { eventId: "f", centerTimestampMs: 100, authoredBeat: { type: "note" } },
    { eventId: "p", centerTimestampMs: 200, authoredBeat: { type: "straight_left" } },
    { eventId: "b", centerTimestampMs: 300, authoredBeat: { type: "bomb" } },
  ];
  assert.deepEqual(laneChangeNoteCandidates(events), [{ id: "f", kind: "flow", beatCenterMs: 100 }, { id: "p", kind: "punch", beatCenterMs: 200 }]);
});

test("bxmym: only One-handed marks a directionless Flow final as Any; two hands keep the >> mark", async () => {
  const { applyLaneChangeFinals } = await import("../src/lane-change-final-notes.js");
  const marks = new Map([["a", "right"], ["d", "right"], ["p", "right"]]);
  const targets = [{ id: "a", kind: "flow", direction: null }, { id: "d", kind: "flow", direction: "right" }, { id: "p", kind: "punch", direction: null }];
  assert.deepEqual(applyLaneChangeFinals(targets, marks).map((t) => /** @type {any} */ (t).laneChangeFinal), [{ turn: "right" }, { turn: "right" }, { turn: "right" }], "two hands: unchanged marks");
  assert.deepEqual(applyLaneChangeFinals(targets, marks, true).map((t) => /** @type {any} */ (t).laneChangeFinal), [{ turn: "right", any: true }, { turn: "right" }, { turn: "right" }], "One-handed: Any Flow final only");
});
