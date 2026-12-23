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
