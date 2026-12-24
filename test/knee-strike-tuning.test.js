// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultKneeStrikeTuning as tuning, kneeDifficulties, kneePhasesFor, kneeSpawnTiming } from "../src/knee-strike-tuning.js";
import { createSessionTargetIndex, projectSessionTargets } from "../src/session-render-projection.js";

const phases = { prepareStartMs: 11399, holdStartMs: 13399, descentStartMs: 14399, contactMs: 14999, recoveryEndMs: 15799 };
test("no per-level timing ships: every level keeps the chart's own phases", () => {
  for (const level of [...kneeDifficulties, null]) assert.equal(kneePhasesFor(phases, level), phases);
});
test("a level's timing moves only that level and never the knee hit", () => {
  const custom = { ...tuning, timing: { ...tuning.timing, Hard: { prepMs: 2400, ringLeadMs: 1200 } } };
  assert.deepEqual(kneePhasesFor(phases, "Hard", custom), { ...phases, prepareStartMs: 12599, holdStartMs: 13799 });
  assert.equal(kneePhasesFor(phases, "Easy", custom), phases);
  assert.throws(() => kneePhasesFor(phases, "Hard", { ...custom, timing: { ...custom.timing, Hard: { prepMs: 1000, ringLeadMs: 1200 } } }), RangeError);
});
test("knees spawn and fly in with the song's ordinary notes unless a setting replaces it", () => {
  assert.deepEqual(kneeSpawnTiming(10000, { spawnDistanceWorldUnits: 6, flyInMs: 1000 }, tuning.look, .006), { normalSpawnMs: 9000, skyPreludeStartMs: 8000 });
  assert.deepEqual(kneeSpawnTiming(10000, { spawnDistanceWorldUnits: 6, flyInMs: 1000 }, { ...tuning.look, spawnDistanceWorldUnits: 12, speedScale: 2, flyInMs: 500 }, .006), { normalSpawnMs: 9000, skyPreludeStartMs: 8500 });
});
test("a knee is never projected as an ordinary note; only its result crosses for the feedback word", () => {
  const events = [{ eventId: "k", type: "knee_drop_right", centerTimestampMs: 5000 }], index = createSessionTargetIndex(events, { normalSpawnLeadMs: 1000 });
  const at = (now, judgements = []) => projectSessionTargets(events, { session: { purpose: "play" }, judgements }, now, index);
  for (let now = 3000; now < 7000; now += 50) assert.deepEqual(at(now), []);
  const hit = at(5100, [{ eventId: "k", result: "hit", tier: "great", committedTimelinePositionMs: 5000 }]);
  assert.equal(hit.length, 1); assert.deepEqual([hit[0].kind, hit[0].hand, hit[0].judgement, hit[0].tier], ["knee", "right", "hit", "great"]);
  assert.equal(at(5200, [{ eventId: "k", result: "miss", tier: "miss", committedTimelinePositionMs: 5101 }])[0].judgement, "miss");
  assert.deepEqual(at(5400, [{ eventId: "k", result: "hit", tier: "great", committedTimelinePositionMs: 5000 }]), []);
});
test("knee guide dots: start 1500 ms before the hit with a 1.5 easing unless the tuning page changes them", () => {
  assert.equal(tuning.look.guideStartMs, 1500); assert.equal(tuning.look.guideCurve, 1.5);
});
