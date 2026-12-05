// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { captureXrBodyMetrics, isXrBodyMetrics, restoreXrBodyMetrics } from "@aerobeat/web-assembly/xr-body-metrics";
import { createXrCalibration, xrEquipmentFrame, xrEyesAheadOfShouldersM, xrModeCalibration, xrPointToJudge, xrRendererRig, xrSaberScale, xrTposeCalibration } from "../src/xr-equipment-source.js";
import { isGameplayEvidenceSnapshot } from "@aerobeat/web-contracts";

const Q = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
const pose = (x, y, z, orientation = Q) => ({ position: { x, y, z }, orientation });
const head = pose(0.1, 1.7, 0.2);
const grips = { left: pose(-0.7, 1.45, 0.2), right: pose(0.9, 1.45, 0.2) };
const CONFIG = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
function commit(options = {}) {
  const input = { head, grips, activeHand: null, seated: false, ...options };
  const calibration = xrTposeCalibration(input.grips, input.head, input);
  assert.ok(calibration);
  return { ...input, calibration, calibrationId: "genuine-native-commit:1", committed: true };
}
const saved = () => captureXrBodyMetrics(commit());
const relaxed = () => ({ head: pose(3, 1.7, -2), grips: { left: pose(2.8, 1.0, -2.2), right: pose(3.2, 1.0, -2.2) } });

// These are source-level native API fixtures, not physical/freshness acceptance.
test("real native committed T-pose captures a closed JSON-portable body profile", () => {
  const input = commit();
  const profile = captureXrBodyMetrics(input);
  assert.ok(profile && isXrBodyMetrics(profile));
  assert.deepEqual(Object.keys(profile).sort(), ["version", "units", "armSpanM", "shoulderHeightM", "eyeToShoulderM", "spanMeasurement"].sort());
  assert.equal(profile.version, 1);
  assert.equal(profile.units, "metres");
  assert.equal(profile.armSpanM, input.calibration.armSpanM);
  assert.equal(profile.shoulderHeightM, input.calibration.shoulderHeightM);
  assert.equal(profile.eyeToShoulderM, head.position.y - input.calibration.shoulderHeightM);
  assert.equal(profile.spanMeasurement, "both");
  assert.deepEqual(JSON.parse(JSON.stringify(profile)), profile);
  assert.equal(Object.isFrozen(profile), true);
});

test("capture requires explicit genuine commit and its same-commit native poses", () => {
  const input = commit();
  for (const patch of [{ committed: false }, { committed: undefined }, { calibrationId: "" }, { calibrationId: "  " }, { calibration: createXrCalibration() }, { head: null }, { grips: { left: null, right: grips.right } }, { activeHand: "other" }, { head: pose(0.1, 1.8, 0.2) }, { grips: relaxed().grips }]) {
    assert.equal(captureXrBodyMetrics({ ...input, ...patch }), null);
  }
  assert.equal(captureXrBodyMetrics({ ...input, calibration: { ...input.calibration, armSpanM: NaN } }), null);
  assert.equal(captureXrBodyMetrics({ ...input, head: { ...head, orientation: { x: 0, y: 0, z: 0, w: 0 } } }), null);
  assert.equal(captureXrBodyMetrics({ ...input, grips: { left: pose(-Number.MAX_VALUE, 1.45, 0), right: pose(Number.MAX_VALUE, 1.45, 0) } }), null, "overflowing derived calibration fails atomically");
  // Mode projection is not a new body measurement and remains capturable.
  assert.deepEqual(captureXrBodyMetrics({ ...input, calibration: xrModeCalibration(input.calibration, "flow") }), saved());
});

test("capture -> JSON -> restore needs no T-pose and emits geometry only", () => {
  const profile = JSON.parse(JSON.stringify(saved()));
  const current = relaxed();
  assert.equal(xrTposeCalibration(current.grips, current.head), null);
  const restored = restoreXrBodyMetrics(profile, current);
  assert.ok(restored);
  assert.deepEqual(Object.keys(restored), ["calibration", "modeCalibrations"]);
  assert.deepEqual(Object.keys(restored.modeCalibrations), ["flow", "boxing"]);
  assert.equal(restored.calibration.armSpanM, profile.armSpanM);
  near(restored.calibration.shoulderHeightM, profile.shoulderHeightM);
  const serial = JSON.stringify(restored);
  for (const forbidden of ["calibrationId", "readiness", "evidence", "score", "activeHand", "spanMeasurement"]) assert.equal(serial.includes(forbidden), false);
});

test("restore reanchors shifted and yawed current head placement through native geometry", () => {
  const yaw = 0.83;
  const current = { ...relaxed(), head: pose(4, 1.7, -3, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }) };
  const result = restoreXrBodyMetrics(saved(), current);
  assert.ok(result);
  const cal = result.calibration;
  near(cal.facingYawRad, yaw);
  near(cal.bodyCentreM.x, 4 + Math.sin(yaw) * xrEyesAheadOfShouldersM);
  near(cal.bodyCentreM.z, -3 + Math.cos(yaw) * xrEyesAheadOfShouldersM);
  for (const mode of ["flow", "boxing"]) {
    const mapped = result.modeCalibrations[mode];
    assert.deepEqual(mapped, xrModeCalibration(cal, mode));
    const point = { x: mapped.bodyCentreM.x - Math.sin(yaw) * mapped.hitPlaneDistanceM, y: cal.shoulderHeightM, z: mapped.bodyCentreM.z - Math.cos(yaw) * mapped.hitPlaneDistanceM };
    const judge = xrPointToJudge(mapped, point);
    near(judge.x, 1.5); near(judge.y, 1); near(judge.z, 0);
    assert.ok(Number.isFinite(xrRendererRig(mapped).scale));
  }
});

test("standing save -> seated/new-floor head uses saved offset, not original height or adult clamp", () => {
  const profile = saved();
  for (const eyeHeight of [1.12, 0.5]) {
    const result = restoreXrBodyMetrics(profile, { ...relaxed(), head: pose(2, eyeHeight, 4) });
    assert.ok(result);
    near(result.calibration.shoulderHeightM, eyeHeight - profile.eyeToShoulderM);
    assert.equal(result.calibration.armSpanM, profile.armSpanM);
  }
  assert.equal(restoreXrBodyMetrics(profile, { ...relaxed(), head: pose(0, profile.eyeToShoulderM, 0) }), null);
});

for (const hand of ["left", "right"]) {
  test(`${hand}-derived tag is honest; CURRENT global selected hand alone controls required poses`, () => {
    const one = { left: hand === "left" ? pose(-0.65, 0.9, 0) : null, right: hand === "right" ? pose(0.65, 0.9, 0) : null };
    const input = commit({ grips: one, head: pose(0, 1.12, 0), activeHand: hand, seated: true });
    const profile = captureXrBodyMetrics(input);
    assert.ok(profile);
    assert.equal(profile.spanMeasurement, `${hand}-derived`);
    near(profile.eyeToShoulderM, 0.22);
    const current = { head: pose(2, 1.1, 3), grips: one, activeHand: hand };
    assert.ok(restoreXrBodyMetrics(profile, current));
    assert.ok(restoreXrBodyMetrics(saved(), current), "both-measured profile permits missing unused controller");
    assert.equal(restoreXrBodyMetrics(profile, { ...current, activeHand: null }), null, "derived profile never silently selects a hand");
    assert.equal(restoreXrBodyMetrics(profile, { ...current, activeHand: undefined }), null);
    assert.equal(restoreXrBodyMetrics(profile, { ...current, grips: { left: null, right: null } }), null);
    const other = hand === "left" ? "right" : "left";
    assert.ok(restoreXrBodyMetrics(profile, { ...current, activeHand: other, grips: { [other]: pose(0.2, 0.6, 0) } }), "save-time hand does not override current hand");
  });
}

test("unknown/nonfinite/invalid profiles fail atomically without defaults or input mutations", () => {
  const valid = saved();
  const current = relaxed();
  const before = structuredClone(current);
  const invalid = [null, [], {}, { ...valid, version: 2 }, { ...valid, units: "projected" }, { ...valid, spanMeasurement: "one" }, { ...valid, activeHand: "left" }, { ...valid, bodyCentreM: { x: 0, z: 0 } }];
  for (const key of ["armSpanM", "shoulderHeightM", "eyeToShoulderM"]) {
    for (const value of [undefined, null, "1.4", NaN, Infinity, -Infinity, 0, -0.1]) invalid.push({ ...valid, [key]: value });
    const missing = { ...valid }; delete missing[key]; invalid.push(missing);
  }
  invalid.push({ ...valid, [Symbol("unknown")]: 1 });
  for (const profile of invalid) {
    assert.equal(isXrBodyMetrics(profile), false);
    assert.equal(restoreXrBodyMetrics(profile, current), null);
  }
  assert.deepEqual(current, before);
  assert.ok(restoreXrBodyMetrics(valid, current), "failures retain no poisoned state");
});

test("restore refuses invalid/missing head and required real controller poses", () => {
  const current = relaxed();
  for (const patch of [{ head: null }, { head: { position: current.head.position } }, { head: pose(NaN, 1.7, 0) }, { head: pose(0, 1.7, Infinity) }, { head: pose(0, 1.7, 0, { x: 0, y: 0, z: 0, w: 0 }) }, { activeHand: "both" }, { grips: {} }, { grips: { left: pose(0, 1, 0), right: null } }, { grips: { ...current.grips, left: pose(0, Infinity, 0) } }]) {
    assert.equal(restoreXrBodyMetrics(saved(), { ...current, ...patch }), null);
  }
  assert.equal(restoreXrBodyMetrics(saved(), null), null);
});

test("profile and returned nested native calibrations are immutable independent values", () => {
  const profile = saved(); const current = relaxed();
  const result = restoreXrBodyMetrics(profile, current);
  assert.ok(result);
  for (const value of [profile, result, result.calibration, result.calibration.bodyCentreM, result.modeCalibrations, result.modeCalibrations.flow, result.modeCalibrations.boxing.bodyCentreM]) assert.equal(Object.isFrozen(value), true);
  assert.throws(() => { result.calibration.bodyCentreM.x = 42; }, TypeError);
  assert.throws(() => { profile.armSpanM = 3; }, TypeError);
  const before = structuredClone(result);
  current.head.position.x = 99;
  assert.deepEqual(result, before);
});

test("restored geometry builds valid native frames with caller-owned fresh commit identity", () => {
  const current = relaxed();
  const restored = restoreXrBodyMetrics(saved(), current);
  assert.ok(restored);
  for (const mode of ["flow", "boxing"]) {
    const calibration = restored.modeCalibrations[mode];
    const frame = xrEquipmentFrame({ mode, ...current, calibration, depth: true, configIdentity: CONFIG, identity: { sourceIdentity: "current-native-source", frameSequence: 8, timestampMs: 100, calibrationId: "caller-fresh-restored-commit:2" } });
    assert.ok(frame);
    assert.equal(isGameplayEvidenceSnapshot(frame.input.latestEvidence), true);
    assert.equal(frame.input.calibration.calibrationId, "caller-fresh-restored-commit:2");
    assert.equal(frame.equipmentPoses.length, 2);
    if (mode === "flow") {
      near(calibration.cellMetres, 0.6);
      near(frame.equipmentPoses[0].scale, xrSaberScale(calibration));
    } else near(calibration.cellMetres, saved().armSpanM / 4);
    assert.equal(xrEquipmentFrame({ mode, ...current, grips: { left: null, right: current.grips.right }, calibration, configIdentity: CONFIG, identity: { sourceIdentity: "current-native-source", frameSequence: 9, timestampMs: 101, calibrationId: "caller-fresh-restored-commit:2" } }), null);
  }
});
