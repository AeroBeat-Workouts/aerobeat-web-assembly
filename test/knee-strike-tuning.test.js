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
test("the knee strike editor's Ring lead sets the gap between the ring beat and the knee beat; rings, dots and knee still appear together (Derrick 6:05 PM ET Dec 31)", async () => {
  const { buildGameplaySceneModel, timestampToWorldZ, defaultRendererTuning } = await import("@aerobeat/web-renderer");
  const trails = { left: [{ x: 1, y: 2.8 }, { x: 1, y: .4 }], right: [{ x: 2, y: 2.8 }, { x: 2, y: .4 }] };
  const hand = (p) => ({ cuePosition: p, actualPosition: null, actualProgress: null });
  for (const slamMs of [200, 600]) for (const ringLeadMs of [1200, 2000, 3000]) {
    const editor = { ...tuning, slamMs, timing: { ...tuning.timing, Hard: { prepMs: ringLeadMs + 1600, ringLeadMs } } };
    const p = kneePhasesFor(phases, "Hard", editor);
    assert.equal(p.contactMs - p.holdStartMs, ringLeadMs, "phases carry the editor's ring lead");
    const view = { cuePhase: "hold", sequencePhase: "wait", active: true, expectedProgress: 0, contactTimeMs: null, hands: { left: hand(trails.left[0]), right: hand(trails.right[0]) } };
    const sequence = { eventId: "k", beatCenterMs: p.contactMs, normalSpawnMs: p.contactMs - 1000, skyPreludeStartMs: p.contactMs - 2000, endpointSide: "left", phases: p, trails, view };
    const at = (nowMs) => buildGameplaySceneModel({ presentation: "boxing_collider", nowMs, targets: [], kneeEnabled: true, timingWindowAfterMs: 200, kneeHandSequences: [sequence] }).objects.filter((o) => o.targetId === "k");
    let appear = p.holdStartMs - 3000; while (at(appear).length === 0 && appear < p.holdStartMs) appear += 1;
    const first = at(appear);
    assert.equal(at(appear - 1).length, 0); assert.equal(first.length, 5, "rings, dots and knee appear together");
    const ringZ = first.find((o) => o.id.endsWith("left-cue")).position.z, kneeZ = first.find((o) => o.id.endsWith("left-endpoint")).position.z;
    assert.notEqual(ringZ, kneeZ, "ring beat and knee beat are not collapsed");
    assert.equal(ringZ, timestampToWorldZ(p.holdStartMs, appear)); assert.equal(kneeZ, timestampToWorldZ(p.contactMs, appear));
    assert.ok(Math.abs((ringZ - kneeZ) - ringLeadMs * defaultRendererTuning.worldUnitsPerMs) < 1e-9, "gap on the lane equals the editor's ring lead");
    assert.equal(p.contactMs - p.descentStartMs, slamMs, "phases carry the editor's slam time");
    // Guide dots: one line from each ring to the knee at every sampled moment (Derrick 6:33 PM ET Dec 31).
    for (let now = appear; now < p.contactMs; now += Math.max(10, Math.round((p.contactMs - appear) / 30))) {
      const parts = at(now), knee = parts.find((o) => o.assetId === "knee-strike/target-v1");
      for (const side of ["left", "right"]) {
        const ring = parts.find((o) => o.id.endsWith(`${side}-cue`)), dots = parts.find((o) => o.id.endsWith(`${side}-trail`)), [a, b] = dots.kneeTrailPoints;
        for (const k of ["x", "y", "z"]) {
          assert.ok(Math.abs(dots.position[k] + a[k] - ring.position[k]) < 1e-9, `first dot on the ring (${k}) at ${now}`);
          assert.ok(Math.abs(dots.position[k] + b[k] - knee.position[k]) < 1e-9, `last dot on the knee (${k}) at ${now}`);
        }
      }
    }
  }
});
