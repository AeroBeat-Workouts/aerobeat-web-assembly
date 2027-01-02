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
test("knee guide dots: the rings drop at Slam time with a 1.5 easing unless the tuning page changes it; Guide start is gone (Derrick Jan 1)", () => {
  assert.equal(tuning.look.guideCurve, 1.5); assert.equal("guideStartMs" in tuning.look, false);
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
    // Guide dots (Derrick 12:52 PM ET Jan 1): the whole path from the ring centre to the knee, the whole time.
    const line = (now, look) => { const parts = buildGameplaySceneModel({ presentation: "boxing_collider", nowMs: now, targets: [], kneeEnabled: true, timingWindowAfterMs: 200, kneeHandSequences: [sequence], ...(look ? { kneePresentation: { sizeScale: 1, speedScale: 1, flyInHeightWorldUnits: null, ...look } } : {}) }).objects.filter((o) => o.targetId === "k");
      const knee = parts.find((o) => o.assetId === "knee-strike/target-v1").position, ring = parts.find((o) => o.id.endsWith("left-cue")).position, dots = parts.find((o) => o.id.endsWith("left-trail"));
      const start = { x: dots.position.x + dots.kneeTrailPoints[0].x, y: dots.position.y + dots.kneeTrailPoints[0].y, z: dots.position.z + dots.kneeTrailPoints[0].z };
      const end = { x: dots.position.x + dots.kneeTrailPoints[1].x, y: dots.position.y + dots.kneeTrailPoints[1].y, z: dots.position.z + dots.kneeTrailPoints[1].z };
      const reach = Math.hypot(knee.x - ring.x, knee.y - ring.y, knee.z - ring.z), got = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
      assert.ok(Math.hypot(start.x - ring.x, start.y - ring.y, start.z - ring.z) < 1e-9, "dots start at the ring centre");
      return reach === 0 ? 1 : got / reach; };
    for (let now = appear; now <= p.contactMs; now += Math.max(10, Math.round((p.contactMs - appear) / 20))) for (const look of [null, { guideCurve: 1 }, { guideCurve: 3 }]) assert.ok(Math.abs(line(now, look) - 1) < 1e-9, `dots span ring to knee at ${now} ${JSON.stringify(look)}`);
  }
});
test("the tuning page's perfect hands slam the rings down the guide dots from Slam time, eased by Guide curve (Derrick 12:52 PM ET Jan 1)", async () => {
  const { kneeGuideProgress } = await import("@aerobeat/web-renderer");
  const { createSimulatedAthlete } = await import("../src/knee-tuning/hands.js");
  const trails = { left: [{ x: 1, y: 2.8 }, { x: 1, y: .4 }], right: [{ x: 2, y: 2.8 }, { x: 2, y: .4 }] };
  for (const slamMs of [200, 600]) for (const look of [{ guideCurve: 1.5 }, { guideCurve: 1 }, { guideCurve: 3 }, { guideCurve: 4 }, { guideCurve: .3 }]) {
    const phases = { prepareStartMs: 1000, holdStartMs: 2000, descentStartMs: 4000 - slamMs, contactMs: 4000, recoveryEndMs: 4800 };
    let now = 0; const box = { left: 0, right: 1, top: 0, bottom: 1 };
    const athlete = createSimulatedAthlete({ mode: () => "boxing", auto: () => "perfect", look: () => look, nowMs: () => now, bounds: () => box, strikes: () => [{ phases, trails }], notes: () => [] });
    await athlete.cv.start();
    let clock = 0; const realNow = performance.now; performance.now = () => (clock += 100); // fresh pose each read
    try {
    const y = (t) => { now = t; const w = athlete.cv.getLatestPoseFrame().landmarks.find((l) => l.name === "left_wrist"); return 2.5 - 3 * w.y; };
    // One pose frame every 30 ms through the slam: the hands sit on the dots, never ahead, never stepping more
    // than the judge allows, and reach the knee within the hit window.
    let prev = 0;
    for (let t = phases.descentStartMs - 30; t <= phases.contactMs + 90; t += 30) {
      const dots = kneeGuideProgress(phases, t, look), got = (2.8 - y(t)) / 2.4;
      assert.ok(got <= dots + 1e-9, `slam ${slamMs} curve ${look.guideCurve} at ${t}: never ahead of the dots`);
      assert.ok(got - prev <= .3 - .05 + 1e-9, `slam ${slamMs} curve ${look.guideCurve} at ${t}: step ${got - prev} within the judge's 0.3`);
      if (dots - prev <= .25) assert.ok(Math.abs(got - dots) < 1e-9, `slam ${slamMs} curve ${look.guideCurve} at ${t}: on the dots`);
      if (t < phases.descentStartMs) assert.ok(Math.abs(got) < 1e-9, "the drop never starts before Slam time");
      prev = got;
    }
    assert.ok(prev >= .93, `slam ${slamMs} curve ${look.guideCurve}: reaches the knee within the hit window`);
    if (look.guideCurve === 1) { now = 0; y(0); }
    } finally { performance.now = realNow; }
  }
});

test("VR rumble has its own settings, separate from the guide dot look (Derrick 7:19 PM ET Dec 31)", async () => {
  const { pulseXrKneeGuide } = await import("../src/xr-hit-haptics.js");
  assert.deepEqual(Object.keys(tuning.rumble).sort(), ["gapMs", "pulseMs", "range", "strength"]);
  for (const key of Object.keys(tuning.rumble)) assert.ok(!(key in tuning.look), `${key} is not a dot look setting`);
  const calls = [], renderer = { pulseXrHaptics: (hand, intensity, durationMs) => { calls.push([hand, intensity, durationMs]); return true; } };
  let last = pulseXrKneeGuide(renderer, new Set(["left"]), 1000, { left: -Infinity, right: -Infinity }, { intensity: .6, durationMs: 90, everyMs: 200 });
  last = pulseXrKneeGuide(renderer, new Set(["left"]), 1100, last, { intensity: .6, durationMs: 90, everyMs: 200 });
  last = pulseXrKneeGuide(renderer, new Set(["left"]), 1200, last, { intensity: .6, durationMs: 90, everyMs: 200 });
  assert.deepEqual(calls, [["left", .6, 90], ["left", .6, 90]], "strength, pulse and gap come from the rumble settings");
  pulseXrKneeGuide(renderer, new Set(["left", "right"]), 5000, { left: -Infinity, right: -Infinity }, { intensity: 0, durationMs: 90, everyMs: 200 });
  assert.equal(calls.length, 2, "strength 0 turns rumble off");
});
