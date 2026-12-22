// @ts-check
import assert from "node:assert/strict";
import { test as check } from "node:test";
import { createKneeHandSequenceRuntimeConfig as create, createXrKneeHandSequenceRuntimeConfig as createXr, initialKneeHandSequenceTuning as tuning } from "../src/knee-hand-sequence-runtime.js";
import { xrTposeCalibration, xrModeCalibration, xrShoulderToEyeRatio, xrPointToJudge } from "../src/xr-equipment-source.js";

// Existing factory regression; native lifecycle checks run separately. Not device proof.
const model = () => ({
  schema: "aerobeat/calibration_model", version: 1, calibrationId: "qualified-generation-7",
  calibrationState: "calibrated", readiness: "countdown", invalidationReason: null,
  freshCalibrationRequired: false, retainedGeometryDimmed: false,
  normalizedNoseBaseline: { x: 0.5, y: 0.1 }, calibratedShoulderWorldY: 1.8,
  calibratedArmMetrics: { activeHand: null, shoulderWidthWorldUnits: 0.8, shoulderToWristWorldUnits: { left: 1.2, right: 1.1 } }
});
const event = (side = "left", hands = ["left", "right"]) => ({
  type: `knee_drop_${side}`, endpointSide: side, placement: { kind: "calibrated_upper_reach", side }, hands,
  phases: { prepareStartMs: 1800, holdStartMs: 3800, descentStartMs: 4400, contactMs: 5000, recoveryEndMs: 5800 }
});
const deepFreeze = object => {
  Object.values(object).forEach(value => { if (value && typeof value === "object") deepFreeze(value); });
  return Object.freeze(object);
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
function canonical(config, authored) {
  assert.ok(config);
  assert.deepEqual(Object.keys(config.trails).sort(), [...authored.hands].sort());
  for (const hand of authored.hands) {
    const x = hand === "left" ? 1 : 2;
    // Both hands finish on the one shown knee, a hand-width apart.
    const spread = authored.hands.length === 1 ? 0 : (hand === "left" ? -1 : 1) * tuning.handSpreadAtKnee;
    assert.deepEqual(config.trails[hand], [{ x, y: 2 }, { x: (authored.endpointSide === "left" ? 1 : 2) + spread, y: 0 }]);
    assert.equal(Object.isFrozen(config.trails[hand]), true);
    assert.equal(Object.isFrozen(config.trails[hand][0]), true);
  }
}

check("both hands use exact canonical inner top/bottom cells; runtime keys/phases/tolerances unchanged", () => {
  const m = deepFreeze(model()), e = deepFreeze(event()), before = JSON.stringify({ m, e });
  const config = create(e, m);
  canonical(config, e);
  assert.deepEqual(tuning, { holdDurationMs: 50, contactToleranceMs: 100, freshnessMs: 150, maxSampleGapMs: 150, minimumConfidence: 0.6, acquisitionRadius: 0.22, pathRadius: 0.22, terminalRadius: 0.22, maxProgressStep: 0.3, backtrackTolerance: 0.1, terminalProgress: 0.93, handSpreadAtKnee: 0.2 });
  assert.equal(Object.isFrozen(tuning), true);
  assert.deepEqual(Object.keys(config).sort(), ["trails", ...Object.keys(tuning).filter(key => key !== "handSpreadAtKnee")].sort());
  for (const key of Object.keys(tuning)) if (key !== "handSpreadAtKnee") assert.equal(config[key], tuning[key]);
  assert.equal(JSON.stringify({ m, e }), before);
});

check("explicit singleton uses only its own lane for either authored side, with unused arm absent", () => {
  for (const hand of ["left", "right"]) for (const side of ["left", "right"]) {
    const m = model(); m.calibratedArmMetrics.activeHand = hand;
    m.calibratedArmMetrics.shoulderToWristWorldUnits[hand === "left" ? "right" : "left"] = null;
    const e = event(side, [hand]); canonical(create(e, m), e);
  }
});

check("global hand mismatch never weakens the authored both-hand requirement", () => {
  const m = model(); m.calibratedArmMetrics.activeHand = "left";
  assert.equal(create(event(), m), null);
  assert.equal(create(event("right", ["right"]), m), null);
  assert.ok(create(event("left", ["left"]), m));
  m.calibratedArmMetrics.activeHand = "right";
  assert.equal(create(event("left", ["left"]), m), null);
  for (const activeHand of [undefined, "both", 1]) assert.equal(create(event(), { ...m, calibratedArmMetrics: { ...m.calibratedArmMetrics, activeHand } }), null);
});

check("retained numeric geometry cannot bypass stale or invalidated generation", () => {
  for (const patch of [
    { calibrationId: null }, { calibrationId: "" }, { freshCalibrationRequired: true },
    { retainedGeometryDimmed: true }, { invalidationReason: "source_changed" },
    { calibrationState: "invalidated" }, { calibrationState: "tracking_lost" },
    { calibrationState: "recalibrating" }, { calibrationState: "holding" },
    { readiness: "paused_tracking" }, { readiness: "calibration_required" }, { readiness: "destroyed" }
  ]) assert.equal(create(event(), { ...model(), ...patch }), null, JSON.stringify(patch));
  assert.ok(create(event(), { ...model(), calibrationState: "cooldown" }));
  assert.equal(create(event(), null), null);
});

check("actual required-arm metrics and committed calibration remain mandatory", () => {
  for (const value of [null, 0, -1, NaN, Infinity, "1.2"]) {
    const m = model(); m.calibratedArmMetrics.shoulderToWristWorldUnits.left = value;
    assert.equal(create(event(), m), null);
  }
  for (const patch of [{ calibratedArmMetrics: null }, { normalizedNoseBaseline: null }, { calibratedShoulderWorldY: null }]) assert.equal(create(event(), { ...model(), ...patch }), null);
  for (const value of [0, NaN, Infinity]) {
    const m = model(); m.calibratedArmMetrics.shoulderWidthWorldUnits = value;
    assert.equal(create(event(), m), null);
  }
});

check("qualified calibration no longer translates, rescales or clamps canonical lane placement", () => {
  const m = model(), expected = create(event(), m);
  const translated = { ...m, normalizedNoseBaseline: { x: 0.6, y: 0.1 }, calibratedShoulderWorldY: 2.1 };
  assert.deepEqual(create(event(), translated), expected);
  m.calibratedArmMetrics.shoulderWidthWorldUnits = 10;
  m.calibratedArmMetrics.shoulderToWristWorldUnits = { left: 0.1, right: 0.2 };
  assert.deepEqual(create(event(), m), expected, "superseded reach disks must not reject or relocate canonical cells");
});

check("authored side picks the one knee both hands finish on; rings never move", () => {
  const m = model();
  canonical(create(event("left"), m), event("left")); canonical(create(event("right"), m), event("right"));
  assert.deepEqual(create({ ...event(), mirror: true }, m), create(event(), m));
  for (const hand of ["left", "right"]) canonical(create(event("right", [hand]), m), event("right", [hand]));
});

check("Normal and Seated share exact cells; legs and legacy cell hints are irrelevant", () => {
  const m = model(), e = event(), expected = create(e, m);
  assert.deepEqual(create({ ...e, seated: true, profile: "seated", cell: 10, kneePose: { valid: false } }, { ...m, hips: null, knees: null, ankles: null }), expected);
  assert.deepEqual(create({ ...e, seated: false, profile: "normal", cell: 9 }, m), expected);
});

check("bad canonical action, hand, placement, timing or native tolerance rejects without rewriting", () => {
  for (const patch of [{ type: "knee_left" }, { endpointSide: "right" }, { placement: { kind: "cell", side: "left" } }, { hands: [] }, { hands: ["left", "left"] }, { hands: ["leg"] }, { phases: null }]) assert.equal(create({ ...event(), ...patch }, model()), null);
  for (const patch of [{ minimumConfidence: NaN }, { holdDurationMs: 700 }, { contactToleranceMs: 900 }, { terminalProgress: 2 }, { pathRadius: 0 }, { backtrackTolerance: -1 }]) assert.equal(create(event(), model(), { ...tuning, ...patch }), null);
  assert.equal(create(event(), model(), null), null);
});

// Use the owning actual controller T-pose and mode conversion, never a webcam substitute.
const xrHead = { position: { x: 0.2, y: 1.7, z: 0.1 } };
const xrGrip = (side, shoulderY = xrHead.position.y * xrShoulderToEyeRatio) => ({
  position: { x: xrHead.position.x + (side === "left" ? -0.8 : 0.8), y: shoulderY, z: xrHead.position.z + 0.08 },
  orientation: { x: 0, y: 0, z: 0, w: 1 }
});
function committedXr(activeHand = null, seated = false, shoulderY) {
  const grips = { left: activeHand === "right" ? null : xrGrip("left", shoulderY), right: activeHand === "left" ? null : xrGrip("right", shoulderY) };
  const body = xrTposeCalibration(grips, xrHead, { activeHand, seated });
  assert.ok(body, "actual selected-controller T-pose must qualify");
  return { calibrationId: `actual-xr-tpose-${activeHand ?? "both"}`, calibration: xrModeCalibration(body, "boxing"), activeHand };
}

check("actual XR T-pose and webcam provider return the same shared cells without phase edits", () => {
  const committed = deepFreeze(committedXr()), e = deepFreeze(event()), before = JSON.stringify({ committed, e });
  const config = createXr(e, committed);
  canonical(config, e);
  assert.deepEqual(config, create(e, model()));
  assert.equal(JSON.stringify({ committed, e }), before);
  close(xrPointToJudge(committed.calibration, { x: committed.calibration.bodyCentreM.x, y: committed.calibration.shoulderHeightM, z: committed.calibration.bodyCentreM.z }).y, 1);
});

check("actual singleton XR T-pose preserves missing inactive grip for either event side", () => {
  for (const hand of ["left", "right"]) for (const side of ["left", "right"]) {
    const committed = committedXr(hand), e = event(side, [hand]), config = createXr(e, committed);
    canonical(config, e);
    assert.equal(Object.hasOwn(config.trails, hand === "left" ? "right" : "left"), false);
  }
  assert.equal(xrTposeCalibration({ left: xrGrip("left"), right: null }, xrHead), null);
});

check("XR requires committed ID and complete valid calibration, never defaults", () => {
  const committed = committedXr();
  for (const patch of [{ calibrationId: null }, { calibrationId: "" }, { calibrationId: undefined }, { calibration: null }, { calibration: undefined }, { calibration: {} }]) assert.equal(createXr(event(), { ...committed, ...patch }), null);
  assert.equal(createXr(event(), null), null);
  assert.equal(createXr(event()), null);
  for (const patch of [{ cellMetres: 0 }, { cellMetres: NaN }, { armSpanM: Infinity }, { armSpanM: 0.2 }, { shoulderHeightM: null }, { facingYawRad: undefined }, { hitPlaneDistanceM: -1 }, { bodyCentreM: { x: 0, z: NaN } }]) assert.equal(createXr(event(), { ...committed, calibration: { ...committed.calibration, ...patch } }), null);
});

check("XR committed active hand must match explicit authored singleton; no both-hand downgrade", () => {
  for (const hand of ["left", "right"]) {
    const committed = committedXr(hand);
    assert.equal(createXr(event(), committed), null);
    assert.equal(createXr(event("left", [hand === "left" ? "right" : "left"]), committed), null);
  }
  for (const activeHand of [undefined, "both", 1]) assert.equal(createXr(event(), { ...committedXr(), activeHand }), null);
});

check("XR Normal/Seated preserve canonical cells and existing committed physical shoulder root", () => {
  const normal = committedXr(), seated = committedXr(null, true);
  assert.deepEqual(createXr(event(), normal), createXr({ ...event(), seated: true }, seated));
  for (const activeHand of [null, "left", "right"]) {
    const lowSeated = committedXr(activeHand, true, 1.15), e = event("right", activeHand ? [activeHand] : ["left", "right"]);
    const config = createXr(e, lowSeated);
    canonical(config, e);
    close(lowSeated.calibration.shoulderHeightM, 1.15);
    assert.deepEqual(config, createXr({ ...e, seated: false }, lowSeated));
  }
});
