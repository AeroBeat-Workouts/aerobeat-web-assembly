// @ts-check
// SOURCE ONLY: actual native coordinator, XR conversion, Root dispatch, renderer
// and PlayCanvas input wrapper. Only reference-space movement/actuators are ports.
// No injected judgement/score and no claim about physical controller feel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { XrInputSource } from "playcanvas";
import { AeroPlayCanvasRenderer } from "@aerobeat/web-renderer";
import { createAeroGameplaySessionCoordinator, defaultBoxingColliderSettings, defaultFlowColliderSettings } from "@aerobeat/web-gameplay";
import { createXrCalibration, xrEquipmentFrame, xrIdentityEquipmentProjector, xrModeCalibration, xrTposeCalibration } from "../src/xr-equipment-source.js";
import { createXrKneeHandSequenceRuntimeConfig } from "../src/knee-hand-sequence-runtime.js";
import { kneeGuideHandsInRange, pulseXrBombContacts, pulseXrJudgement, pulseXrKneeGuide, XR_ALMOST_PULSE, XR_KNEE_GUIDE_PULSE } from "../src/xr-hit-haptics.js";
import { kneeGuideProgress } from "@aerobeat/web-renderer";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const start = source.indexOf("  pulseXrHits(");
assert.ok(start > 0);
const stop = source.indexOf("\n  }\n", start) + 5;
const Native = Function("pulseXrJudgement", "pulseXrBombContacts", `return class Native { ${source.slice(start, stop)} }`)(pulseXrJudgement, pulseXrBombContacts);
const HASH = "a".repeat(64), FRAME_MS = 1000 / 90;
const CONFIG = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const LEASE = Object.freeze({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "haptics-native", generation: 1, state: "owned", resources: ["audio"] });
const calibration = createXrCalibration(), IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
const metres = (x, y, forward) => ({ x: (x - 1.5) * calibration.cellMetres, y: calibration.shoulderHeightM + (y - 1) * calibration.cellMetres, z: -forward });
const lerp = (a, b, p) => a + (b - a) * Math.max(0, Math.min(1, p));
const pitch = degrees => ({ x: Math.sin(degrees * Math.PI / 360), y: 0, z: 0, w: Math.cos(degrees * Math.PI / 360) });

function controllerPorts() {
  const renderer = new AeroPlayCanvasRenderer(), calls = [], requests = [], pending = [];
  const inputSources = [];
  renderer.xr = { presenting: true };
  renderer.app = { xr: { input: { inputSources } } };
  const original = renderer.pulseXrHaptics;
  renderer.pulseXrHaptics = function (hand, intensity, durationMs) {
    requests.push({ hand, intensity, durationMs });
    return original.call(this, hand, intensity, durationMs);
  };
  function controller(hand, id = hand) {
    return new XrInputSource({}, { handedness: hand, gamepad: { hapticActuators: [{ pulse(intensity, durationMs) {
      calls.push({ hand, id, intensity, durationMs });
      return new Promise(resolve => pending.push(resolve));
    } }] } });
  }
  inputSources.push(controller("left"), controller("right"));
  return { renderer, calls, requests, inputSources, controller, finish() { pending.splice(0).forEach(resolve => resolve(true)); } };
}
function event(mode, hand, id = `${mode}-${hand}`, centerTimestampMs = 1000, authored = false) {
  const beat = mode === "flow" ? { type: "note", hand, placement: hand === "left" ? 5 : 6, direction: "down" } :
    { type: `straight_${hand}`, spatialTarget: { targetCell: hand === "left" ? 5 : 6, acceptedSubcells: [], sourceCell: -1 } };
  return { eventId: id, centerTimestampMs, ...beat, ...(authored ? { authoredBeat: beat } : {}) };
}
function grips(mode, hands, songMs, reverse = false) {
  const sample = reverse ? 1880 - songMs : songMs;
  const result = {};
  for (const hand of ["left", "right"]) {
    const x = hand === "left" ? 1 : 2;
    if (!hands.includes(hand)) result[hand] = { position: metres(mode === "flow" ? (hand === "left" ? -0.4 : 3.4) : x, -0.4, 0.2), orientation: pitch(-60) };
    else if (mode === "flow") {
      const p = (sample - 880) / 200;
      result[hand] = { position: metres(x, lerp(2.25, -0.75, p), 0.45), orientation: pitch(lerp(110, 30, p)) };
    } else {
      const out = sample < 990 ? (sample - 900) / 90 : sample < 1060 ? 1 : 1 - (sample - 1060) / 90;
      result[hand] = { position: metres(lerp(hand === "left" ? 1.9 : 1.1, x, out), lerp(0.2, 1, out), lerp(0.2, 0.6, out)), orientation: IDENTITY };
    }
  }
  return result;
}
function run(t, { mode = "flow", hands = ["left"], events = hands.map(hand => event(mode, hand)), reverse = false, onJudgement = () => {}, endMs = 2100, motion = songMs => grips(mode, hands, songMs, reverse), depth = mode === "boxing" } = {}) {
  const ports = controllerPorts(), game = new Native();
  const selectedVariant = { variantId: `native-${mode}`, chartId: `native-${mode}`, mode, rulesetId: mode === "flow" ? "flow_colliders_v1" : "boxing_collider_vr_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
  const resolved = events.map(e => ({ schema: "aerobeat/resolved_content_event", version: 3, variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: [`source-${e.eventId}`], ...e }));
  const gameplay = createAeroGameplaySessionCoordinator({ sessionId: "native-haptic", instanceId: "haptics-native", countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
  t.after(() => { gameplay.destroy(); ports.finish(); });
  gameplay.configureContent({ packageId: "native-haptic", selectedVariant, resolvedEvents: resolved, profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "native-haptic", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, ...(mode === "flow" ? { flowColliderSettings: defaultFlowColliderSettings } : { boxingColliderSettings: defaultBoxingColliderSettings }) });
  gameplay.setLeaseSnapshot(LEASE);
  game.renderEventSource = resolved;
  const graph = { gameplay, renderer: ports.renderer };
  let sequence = 0, wall = 12345;
  function step(songMs, playing) {
    wall += FRAME_MS;
    const frame = xrEquipmentFrame({ mode, depth, grips: motion(songMs), calibration, configIdentity: CONFIG, identity: { frameSequence: ++sequence, timestampMs: wall, sourceIdentity: "native-controllers", calibrationId: "native-calibration" } });
    assert.ok(frame);
    const before = gameplay.getJudgements().length;
    gameplay.advance({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: songMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: LEASE });
    game.pulseXrHits(graph, before);
    if (gameplay.getJudgements().length > before) onJudgement(ports, gameplay.getJudgements());
  }
  step(0, false);
  assert.equal(gameplay.requestStart(wall + 1, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" }).accepted, true);
  for (let count = 0; count < 20 && gameplay.getSnapshot().session.state !== "playing"; count++) step(0, false);
  assert.equal(gameplay.getSnapshot().session.state, "playing");
  for (let songMs = 500; songMs <= endMs; songMs += FRAME_MS) step(songMs, true);
  return { ...ports, game, graph, gameplay, step };
}

for (const mode of ["flow", "boxing"]) for (const hand of ["left", "right"]) {
  test(`every native ${mode} ${hand} Great reaches only its actual controller at full intended strength`, t => {
    const f = run(t, { mode, hands: [hand], events: [event(mode, hand, undefined, undefined, mode === "boxing")] });
    const judgements = f.gameplay.getJudgements();
    assert.equal(judgements.length, 1);
    assert.equal(judgements[0].result, "hit");
    assert.equal(judgements[0].tier, "great");
    assert.deepEqual(f.requests, [{ hand, intensity: 1, durationMs: 60 }]);
    assert.deepEqual(f.calls, [{ hand, id: hand, intensity: 1, durationMs: 60 }]);
    assert.equal(f.gameplay.getScorePartitions()[0].hits, 1);
    f.step(2200, true);
    assert.equal(f.calls.length, 1, "later genuine advances cannot re-pulse an already judged event");
  });
}
test("native Flow chord pulses every judged hand even while earlier actuator promises are pending", t => {
  const f = run(t, { hands: ["left", "right"] });
  assert.equal(f.gameplay.getJudgements().filter(j => j.result === "hit").length, 2);
  assert.deepEqual(f.calls.map(c => c.hand).sort(), ["left", "right"]);
  assert.ok(f.calls.every(c => c.intensity === 1 && c.durationMs === 60));
});
test("same-hand native chord does not drop the second genuine judgement behind an in-flight pulse", t => {
  const f = run(t, { events: [event("flow", "left", "first"), event("flow", "left", "second")] });
  assert.equal(f.gameplay.getJudgements().filter(j => j.result === "hit").length, 2);
  assert.deepEqual(f.calls.map(c => c.hand), ["left", "left"]);
});
test("native Flow wrong-direction miss remains completely silent", t => {
  const f = run(t, { reverse: true });
  assert.equal(f.gameplay.getJudgements().length, 1);
  assert.equal(f.gameplay.getJudgements()[0].result, "miss");
  assert.deepEqual(f.requests, []);
  assert.deepEqual(f.calls, []);
});
test("later native hit resolves the replacement controller from the current renderer input source list", t => {
  let replaced = false;
  const f = run(t, { events: [event("flow", "left", "first"), event("flow", "left", "later", 3000)], endMs: 4100,
    motion: songMs => grips("flow", ["left"], songMs > 2000 ? songMs - 2000 : songMs),
    onJudgement(ports) {
      if (replaced) return;
      replaced = true;
      ports.inputSources.splice(0, 1, ports.controller("left", "replacement"));
    } });
  assert.equal(f.gameplay.getJudgements().filter(j => j.result === "hit").length, 2);
  assert.deepEqual(f.calls.map(c => c.id), ["left", "replacement"]);
});

// Reuse the canonical frame-to-factory sequence from xr-equipment-source.test;
// all haptic observations still follow a real newly committed native judgement.
for (const [mode, chosen, lateMs] of [["flow", "right", 0], ["boxing", null, 0], ["boxing", "right", 10]]) {
  test(`native canonical ${mode} ${chosen ?? "both"} hit uses required hands, not endpoint suffix; late=${lateMs}`, t => {
    const hands = chosen ? [chosen] : ["left", "right"], modifierIds = ["knee_drop_upper_body_v1", ...(chosen ? [`one_handed_${chosen}`] : [])].sort();
    const head = { position: { x: 0, y: 1.7, z: 0 } };
    const tpose = { left: null, right: null, ...Object.fromEntries(hands.map(hand => [hand, { position: { x: hand === "left" ? -0.8 : 0.8, y: 1.4, z: 0 }, orientation: IDENTITY }])) };
    const body = xrTposeCalibration(tpose, head, { activeHand: chosen });
    assert.ok(body);
    const measured = xrModeCalibration(body, mode), calibrationId = "canonical-haptic";
    const selectedVariant = { variantId: "canonical-haptic", chartId: "canonical-haptic", mode, rulesetId: mode === "flow" ? "flow_colliders_v1" : "boxing_collider_vr_v1", recipeId: null, modifierIds, ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
    const action = { schema: "aerobeat/resolved_content_event", version: 3, eventId: "canonical-drop", variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: ["canonical-drop"], authoredBeat: null, type: "knee_drop_left", endpointSide: "left", placement: { kind: "calibrated_upper_reach", side: "left" }, hands, centerTimestampMs: 5000, phases: { prepareStartMs: 1800, holdStartMs: 3800, descentStartMs: 4400, contactMs: 5000, recoveryEndMs: 5800 } };
    const runtime = createXrKneeHandSequenceRuntimeConfig(action, { calibrationId, calibration: measured, activeHand: chosen });
    assert.ok(runtime);
    const gameplay = createAeroGameplaySessionCoordinator({ sessionId: "canonical-haptic", instanceId: "haptics-native", countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
    const ports = controllerPorts(), game = new Native();
    t.after(() => { gameplay.destroy(); ports.finish(); });
    gameplay.configureContent({ packageId: "canonical-haptic", selectedVariant, resolvedEvents: [{ ...action, kneeHandSequence: runtime }] });
    gameplay.setLeaseSnapshot(LEASE);
    game.renderEventSource = [action];
    let sequence = 0;
    function advance(songMs, timestampMs, playing) {
      const progress = Math.max(0, Math.min(1, (songMs - 4400) / (600 + lateMs)));
      const currentGrips = { left: null, right: null, ...Object.fromEntries(hands.map(hand => {
        const trail = runtime.trails[hand], a = trail[0], b = trail.at(-1);
        const x = a.x + (b.x - a.x) * progress, y = a.y + (b.y - a.y) * progress;
        return [hand, { position: { x: measured.bodyCentreM.x + (x - 1.5) * measured.cellMetres, y: measured.shoulderHeightM + (y - 1) * measured.cellMetres, z: measured.bodyCentreM.z - measured.hitPlaneDistanceM }, orientation: IDENTITY }];
      })) };
      const frame = xrEquipmentFrame({ mode, grips: currentGrips, head, activeHand: chosen, depth: true, calibration: measured, configIdentity: CONFIG, identity: { frameSequence: ++sequence, timestampMs, sourceIdentity: "canonical-controller", calibrationId } });
      assert.ok(frame);
      assert.equal(frame.equipmentPoses.length, hands.length, "inactive hand is never synthesized");
      const before = gameplay.getJudgements().length;
      gameplay.advance({ timestampMs, clock: { positionSeconds: songMs / 1000, contextTimeSeconds: timestampMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: LEASE });
      game.pulseXrHits({ gameplay, renderer: ports.renderer }, before);
    }
    advance(0, 12345, false);
    assert.equal(gameplay.requestStart(12345, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" }).accepted, true);
    for (const offset of [1, 2, 3]) advance(0, 12345 + offset, false);
    for (let songMs = 1800; songMs <= 4950; songMs += 50) advance(songMs, 12345 + songMs + 10, true);
    advance(5000 + lateMs, 17355 + lateMs, true);
    const judgement = gameplay.getJudgements()[0];
    assert.equal(judgement?.result, "hit");
    assert.equal(judgement.tier, lateMs ? "good" : "great");
    assert.deepEqual(ports.requests, hands.map(hand => ({ hand, intensity: lateMs ? 0.7 : 1, durationMs: 60 })));
    assert.deepEqual(ports.calls.map(c => c.hand), hands);
    advance(5040 + lateMs, 17395 + lateMs, true);
    assert.equal(gameplay.getJudgements().length, 1);
    assert.equal(ports.calls.length, hands.length, "native dedup also prevents repeat haptics");
  });
}

// 5ovqk: a Flow Almost (finalized near_timing miss: the swing reached the note's cell but missed
// its collider) keeps the combo, so it gets a light pulse; it stays a miss and a plain miss stays silent.
test("Flow Almost gives a light pulse on its hand; plain and wrong-direction misses stay silent", () => {
  const requests = [];
  const renderer = { pulseXrHaptics(hand, intensity, durationMs) { requests.push({ hand, intensity, durationMs }); return true; } };
  const note = event("flow", "right");
  const judgement = (tier, diagnostics) => ({ result: "miss", tier, diagnostics, shadow: false });
  pulseXrJudgement(renderer, judgement("almost", ["near_timing"]), note);
  assert.deepEqual(requests, [{ hand: "right", intensity: 0.3, durationMs: 40 }]);
  assert.ok(XR_ALMOST_PULSE.intensity < 0.7 && XR_ALMOST_PULSE.durationMs < 60, "lighter than a Good hit");
  pulseXrJudgement(renderer, judgement("miss", ["wrong_collider"]), note);
  pulseXrJudgement(renderer, judgement("miss", ["wrong_direction"]), note);
  pulseXrJudgement(renderer, { ...judgement("almost", ["near_timing"]), shadow: true }, note);
  assert.equal(requests.length, 1);
});
const shifted = (dx, forwardM) => songMs => { const g = grips("flow", ["left"], songMs); return { ...g, left: { ...g.left, position: { ...g.left.position, x: g.left.position.x + dx * calibration.cellMetres, z: g.left.position.z - forwardM } } }; };
test("native Flow Almost: swing through the note's own cell but past its hit box gives one light pulse and keeps the combo", t => {
  // Derrick (5ovqk): Almost = same cell, collider miss. With real depth, the Great swing pushed 2 m
  // forward crosses the note's cell in the grid plane but stays beyond the note's hit box.
  const f = run(t, { depth: true, motion: shifted(0, 2) });
  const judgements = f.gameplay.getJudgements();
  assert.equal(judgements.length, 1);
  assert.equal(judgements[0].result, "miss");
  assert.equal(judgements[0].tier, "almost");
  assert.deepEqual(f.requests, [{ hand: "left", intensity: 0.3, durationMs: 40 }]);
  assert.equal(f.gameplay.getScorePartitions()[0].combo, 1, "Almost keeps the combo climbing");
});
test("native Flow swing outside the note's cell and hit box is a plain silent miss, not an Almost", t => {
  // 0.8 cell sideways: the blade passes 0.3 cell beside the cell edge and beyond the Beat Saber
  // hit box face (half-width 0.4 m = 0.667 cell, plus blade radius), so it never enters the cell.
  const f = run(t, { motion: shifted(0.8, 0) });
  const judgements = f.gameplay.getJudgements();
  assert.equal(judgements.length, 1);
  assert.equal(judgements[0].result, "miss");
  assert.notEqual(judgements[0].tier, "almost");
  assert.deepEqual(f.requests, []);
});
test("native Flow swing 0.6 cell sideways is a full hit: the Beat Saber hit box is wider than the cell", t => {
  // 5ovqk reach step: the note face is 0.8 m wide on 0.6 m lanes (half-width 0.667 cell), so a
  // swing 0.6 cell off centre still cuts the note, with the normal hit pulse.
  const f = run(t, { motion: shifted(0.6, 0) });
  const judgements = f.gameplay.getJudgements();
  assert.equal(judgements.length, 1);
  assert.equal(judgements[0].result, "hit");
  assert.equal(f.requests.length, 1);
  assert.ok(f.requests[0].intensity >= 0.7 && f.requests[0].durationMs === 60, "normal hit pulse, not the Almost pulse");
});

test("knee guide dots rumble each caught hand only while it is within Closeness of its own dots (ffqhu)", () => {
  const phases = { prepareStartMs: 0, holdStartMs: 2000, descentStartMs: 3000, contactMs: 3600, recoveryEndMs: 4400 };
  const trails = { left: [{ x: 1, y: 2 }, { x: 0.8, y: 0 }], right: [{ x: 2, y: 2 }, { x: 2.2, y: 0 }] };
  const look = { guideStartMs: 1500, guideCurve: 1.5 };
  const guide = (p, now) => kneeGuideProgress(p, now, look), radius = () => 0.22;
  const strike = (sequencePhase, left, right) => ({ eventId: "k", phases, trails, view: { sequencePhase, hands: { left: { actualPosition: left }, right: { actualPosition: right } } } });
  const dot = (hand, now) => { const [a, b] = trails[hand], p = guide(phases, now); return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p }; };
  // Caught and waiting at the ring start: both hands are on their dots.
  assert.deepEqual([...kneeGuideHandsInRange([strike("wait", trails.left[0], trails.right[0])], 2500, guide, radius)].sort(), ["left", "right"]);
  // Not caught (prepare / null hands) or already judged: no rumble.
  for (const phase of ["prepare", "failed", "recovery", "complete", "cancelled"]) assert.equal(kneeGuideHandsInRange([strike(phase, trails.left[0], trails.right[0])], 2500, guide, radius).size, 0, phase);
  assert.deepEqual([...kneeGuideHandsInRange([strike("hold", null, trails.right[0])], 2500, guide, radius)], ["right"]);
  // Mid-slam: the dots are on the eased clock, below the steady cue's 50%.
  const mid = 3300, p = guide(phases, mid);
  assert.ok(Math.abs(p - 0.5 ** 1.5) < 1e-12 && p < 0.5);
  const onLeft = dot("left", mid), linear = { x: 0.9, y: 1 };
  assert.deepEqual([...kneeGuideHandsInRange([strike("descent", onLeft, linear)], mid, guide, radius)], ["left"], "right hand at the linear cue is too far below the eased dots");
  // Edge of Closeness.
  assert.equal(kneeGuideHandsInRange([strike("descent", { x: onLeft.x + 0.2199, y: onLeft.y }, null)], mid, guide, radius).size, 1);
  assert.equal(kneeGuideHandsInRange([strike("descent", { x: onLeft.x + 0.2201, y: onLeft.y }, null)], mid, guide, radius).size, 0);
  assert.equal(kneeGuideHandsInRange([strike("descent", onLeft, null)], mid, guide, () => 0.1).size, 1, "per-strike radius");
  assert.equal(kneeGuideHandsInRange(null, mid, guide, radius).size, 0);
  // Rate limit per hand, like the saber clash rumble.
  const calls = [], renderer = { pulseXrHaptics: (hand, intensity, durationMs) => { calls.push({ hand, intensity, durationMs }); return true; } };
  let last = { left: -Infinity, right: -Infinity };
  last = pulseXrKneeGuide(renderer, new Set(["left"]), 1000, last);
  last = pulseXrKneeGuide(renderer, new Set(["left", "right"]), 1030, last);
  last = pulseXrKneeGuide(renderer, new Set(["left", "right"]), 1050, last);
  assert.deepEqual(calls, [
    { hand: "left", intensity: XR_KNEE_GUIDE_PULSE.intensity, durationMs: 60 },
    { hand: "right", intensity: 0.25, durationMs: 60 },
    { hand: "left", intensity: 0.25, durationMs: 60 }]);
  assert.deepEqual(last, { left: 1050, right: 1030 });
});
test("Root rumbles the guide dots from the published knee view, next to pulseXrHits (ffqhu)", () => {
  assert.match(source, /if \(this\.xrPresentation\) this\.pulseXrHits\(graph, judgementsBefore, hazardOutcomesBefore\);\n\s*if \(this\.xrPresentation\) this\.pulseXrKneeGuide\(graph\);/u);
  assert.match(source, /kneeGuideHandsInRange\(snapshot\.kneeHandSequences, Number\(snapshot\.session\.timelinePositionMs\)/u);
});
