// @ts-check
import assert from "node:assert/strict";
import { createKneeHandSequenceRuntimeConfig as create, createXrKneeHandSequenceRuntimeConfig as createXr, initialKneeHandSequenceTuning as tuning } from "../src/knee-hand-sequence-runtime.js";
import { xrTposeCalibration, xrModeCalibration, xrHalfShoulderWidthM, xrShoulderToEyeRatio, xrPointToJudge } from "../src/xr-equipment-source.js";

// Factory-only source regression. No SDK loader, browser or device acceptance.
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
let checks = 0;
const check = (name, run) => { run(); checks++; console.log(`PASS ${name}`); };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
function withinReach(config, calibration, authored) {
  assert.ok(config);
  assert.deepEqual(Object.keys(config.trails).sort(), [...authored.hands].sort());
  const centerX = 4 * calibration.normalizedNoseBaseline.x - 0.5;
  const shoulderY = calibration.calibratedShoulderWorldY;
  const metrics = calibration.calibratedArmMetrics;
  for (const hand of authored.hands) {
    const shoulderX = centerX + (hand === "left" ? -1 : 1) * metrics.shoulderWidthWorldUnits / 2;
    const trail = config.trails[hand];
    assert.equal(trail.length, 2);
    assert.ok(trail[0].y > shoulderY && trail[1].y < shoulderY);
    assert.ok(Math.hypot(trail[1].x - trail[0].x, trail[1].y - trail[0].y) > 0);
    for (let step = 0; step <= 100; step++) {
      const t = step / 100;
      const x = trail[0].x + (trail[1].x - trail[0].x) * t;
      const y = trail[0].y + (trail[1].y - trail[0].y) * t;
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(Math.hypot(x - shoulderX, y - shoulderY) <= metrics.shoulderToWristWorldUnits[hand] * tuning.reachFraction + 1e-9);
    }
  }
  const endCenter = authored.hands.reduce((sum, hand) => sum + config.trails[hand].at(-1).x, 0) / authored.hands.length;
  assert.ok((endCenter - centerX) * (authored.endpointSide === "left" ? -1 : 1) > 0);
}

check("fresh both-hand geometry, exact runtime keys and unchanged canonical phases", () => {
  const m = deepFreeze(model()); const e = deepFreeze(event());
  const before = JSON.stringify({ m, e });
  const config = create(e, m);
  withinReach(config, m, e);
  assert.equal(Object.isFrozen(tuning), true);
  assert.equal(Object.isFrozen(config.trails.left[0]), true);
  assert.deepEqual(Object.keys(config).sort(), ["trails", "holdDurationMs", "contactToleranceMs", "freshnessMs", "maxSampleGapMs", "minimumConfidence", "acquisitionRadius", "pathRadius", "terminalRadius", "maxProgressStep", "backtrackTolerance", "terminalProgress"].sort());
  for (const key of Object.keys(config).filter(key => key !== "trails")) assert.equal(config[key], tuning[key]);
  close(config.trails.right[0].x - config.trails.left[0].x, tuning.gripSeparationWU);
  close(config.trails.right[0].y, config.trails.left[0].y);
  assert.equal(JSON.stringify({ m, e }), before);
});

check("authored left/right singleton permits null unused arm and follows either endpoint side", () => {
  for (const hand of ["left", "right"]) for (const side of ["left", "right"]) {
    const m = model(); m.calibratedArmMetrics.activeHand = hand;
    m.calibratedArmMetrics.shoulderToWristWorldUnits[hand === "left" ? "right" : "left"] = null;
    const e = event(side, [hand]); const config = create(e, m);
    withinReach(config, m, e);
    close(config.trails[hand][0].x, 1.5 + (hand === "left" ? -0.4 : 0.4));
  }
});

check("global hand mismatch never weakens the authored both-hand requirement", () => {
  const m = model(); m.calibratedArmMetrics.activeHand = "left";
  // Even a visible unused arm cannot override the committed requirement.
  assert.equal(create(event(), m), null);
  assert.equal(create(event("right", ["right"]), m), null);
  assert.ok(create(event("left", ["left"]), m));
  m.calibratedArmMetrics.activeHand = "right";
  assert.equal(create(event("left", ["left"]), m), null);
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

check("required real metrics are mandatory; impossible reach has no fallback", () => {
  for (const value of [null, 0, -1, NaN, Infinity, "1.2"]) {
    const m = model(); m.calibratedArmMetrics.shoulderToWristWorldUnits.left = value;
    assert.equal(create(event(), m), null);
  }
  for (const patch of [{ calibratedArmMetrics: null }, { normalizedNoseBaseline: null }, { calibratedShoulderWorldY: null }]) assert.equal(create(event(), { ...model(), ...patch }), null);
  const m = model(); m.calibratedArmMetrics.shoulderWidthWorldUnits = 10;
  assert.equal(create(event(), m), null);
  const single = model(); single.calibratedArmMetrics.activeHand = "left";
  single.calibratedArmMetrics.shoulderToWristWorldUnits = { left: 0.1, right: null };
  assert.equal(create(event("right", ["left"]), single), null);
});

check("canonical reflected sides and hands reflect exactly once", () => {
  const m = model(); m.calibratedArmMetrics.shoulderToWristWorldUnits = { left: 1.2, right: 1.2 };
  const left = create(event("left"), m); const right = create(event("right"), m);
  for (const hand of ["left", "right"]) for (let point = 0; point < 2; point++) {
    const other = hand === "left" ? "right" : "left";
    close(left.trails[hand][point].x + right.trails[other][point].x, 3);
    close(left.trails[hand][point].y, right.trails[other][point].y);
  }
  assert.deepEqual(create({ ...event(), mirror: true }, m), create(event(), m));
});

check("nose center/shoulder height and actual arm spans drive geometry", () => {
  const m = model(); const original = create(event(), m);
  const translated = create(event(), { ...m, normalizedNoseBaseline: { x: 0.6, y: 0.1 }, calibratedShoulderWorldY: 2.1 });
  for (const hand of ["left", "right"]) for (let i = 0; i < 2; i++) {
    close(translated.trails[hand][i].x - original.trails[hand][i].x, 0.4);
    close(translated.trails[hand][i].y - original.trails[hand][i].y, 0.3);
  }
  m.calibratedArmMetrics.shoulderToWristWorldUnits = { left: 0.7, right: 0.75 };
  const shorter = create(event(), m); withinReach(shorter, m, event());
  assert.ok(shorter.trails.left[0].y < original.trails.left[0].y);
});

check("large side/drop requests clamp conservatively within projected disks", () => {
  const m = model(); const e = event("right");
  const config = create(e, m, { ...tuning, endpointSideFraction: 100, terminalDropFraction: 100 });
  withinReach(config, m, e);
});

check("Normal and Seated share one formula; legs and legacy cells are irrelevant", () => {
  const m = model(); const e = event(); const expected = create(e, m);
  assert.deepEqual(create({ ...e, seated: true, profile: "seated", cell: 10, kneePose: { valid: false } }, { ...m, hips: null, knees: null, ankles: null }), expected);
  assert.deepEqual(create({ ...e, seated: false, profile: "normal", cell: 9 }, m), expected);
});

check("bad action, hand, placement, timing or tuning returns null, never rewritten phases", () => {
  for (const patch of [{ type: "knee_left" }, { endpointSide: "right" }, { placement: { kind: "cell", side: "left" } }, { hands: [] }, { hands: ["left", "left"] }, { hands: ["leg"] }, { phases: null }]) assert.equal(create({ ...event(), ...patch }, model()), null);
  for (const patch of [{ reachFraction: 0 }, { reachFraction: 2 }, { minimumConfidence: NaN }, { holdDurationMs: 700 }, { contactToleranceMs: 900 }, { terminalProgress: 2 }]) assert.equal(create(event(), model(), { ...tuning, ...patch }), null);
});

// Use the owning real XR T-pose and mode conversion, not a fabricated webcam model.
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
function xrWithinReach(config, committed, authored) {
  assert.ok(config);
  assert.deepEqual(Object.keys(config.trails).sort(), [...authored.hands].sort());
  const calibration = committed.calibration;
  const halfWidth = xrHalfShoulderWidthM / calibration.cellMetres;
  const radius = (calibration.armSpanM / 2 - xrHalfShoulderWidthM) / calibration.cellMetres * tuning.reachFraction;
  for (const hand of authored.hands) {
    const trail = config.trails[hand];
    assert.ok(trail[0].y > 1 && trail[1].y < 1);
    assert.ok(Math.hypot(trail[1].x - trail[0].x, trail[1].y - trail[0].y) > 0);
    const shoulderX = 1.5 + (hand === "left" ? -halfWidth : halfWidth);
    for (let step = 0; step <= 100; step++) {
      const t = step / 100;
      const x = trail[0].x + (trail[1].x - trail[0].x) * t;
      const y = trail[0].y + (trail[1].y - trail[0].y) * t;
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(Math.hypot(x - shoulderX, y - 1) <= radius + 1e-9);
    }
  }
}

check("XR actual two-controller T-pose gives strict shared reachable geometry without phase edits", () => {
  const committed = deepFreeze(committedXr()); const e = deepFreeze(event());
  const before = JSON.stringify({ committed, e });
  const config = createXr(e, committed);
  xrWithinReach(config, committed, e);
  // Actual .70-WU approved rings must not collapse into the old .24-WU pair.
  close(config.trails.left[0].x, 1);
  close(config.trails.right[0].x, 2);
  assert.ok(config.trails.right[0].x - config.trails.left[0].x > 0.70);
  assert.deepEqual(Object.keys(config).sort(), Object.keys(create(e, model())).sort());
  for (const key of Object.keys(config).filter(key => key !== "trails")) assert.equal(config[key], tuning[key]);
  assert.equal(Object.isFrozen(config.trails.left[0]), true);
  assert.equal(JSON.stringify({ committed, e }), before);
  // The unchanged XR physical mapping anchors judge Y=1 at committed shoulder height.
  close(xrPointToJudge(committed.calibration, { x: committed.calibration.bodyCentreM.x, y: committed.calibration.shoulderHeightM, z: committed.calibration.bodyCentreM.z }).y, 1);
});

check("XR actual singleton T-pose accepts absent inactive grip for both authored endpoint sides", () => {
  for (const hand of ["left", "right"]) for (const side of ["left", "right"]) {
    const committed = committedXr(hand); const e = event(side, [hand]);
    const config = createXr(e, committed);
    xrWithinReach(config, committed, e);
    close(config.trails[hand][0].x, 1.5 + (hand === "left" ? -1 : 1) * xrHalfShoulderWidthM / committed.calibration.cellMetres);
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

check("XR active global hand must match explicit authored singleton; no both-hand downgrade", () => {
  for (const hand of ["left", "right"]) {
    const committed = committedXr(hand);
    assert.equal(createXr(event(), committed), null);
    assert.equal(createXr(event("left", [hand === "left" ? "right" : "left"]), committed), null);
  }
  for (const activeHand of [undefined, "both", 1]) assert.equal(createXr(event(), { ...committedXr(), activeHand }), null);
});

check("XR Normal and Seated use identical math with actual committed shoulder root", () => {
  const normal = committedXr(); const seated = committedXr(null, true);
  assert.deepEqual(createXr(event(), normal), createXr({ ...event(), seated: true }, seated));
  for (const activeHand of [null, "left", "right"]) {
    const lowSeated = committedXr(activeHand, true, 1.15);
    const e = event("right", activeHand ? [activeHand] : ["left", "right"]);
    const config = createXr(e, lowSeated);
    xrWithinReach(config, lowSeated, e);
    close(lowSeated.calibration.shoulderHeightM, 1.15);
    assert.deepEqual(config, createXr({ ...e, seated: false }, lowSeated));
  }
});

console.log(`${checks}/${checks} knee hand sequence runtime factory checks passed (source-only).`);
