// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { calibrationMetrics, createCalibrationProfile, DEVICE_INPUT_KEY, GUEST_CALIBRATION_KEY } from "../src/integration/calibration-profile.js";

// Actual native validators. Numeric fixtures prove source persistence, not live readiness.
const webcamNative = await import(process.env.AEROBEAT_CALIBRATION_WEBCAM_MODULE ?? "@aerobeat/web-input");
const xrNative = await import(process.env.AEROBEAT_CALIBRATION_XR_MODULE ?? "../src/xr-body-metrics.js");
assert.equal(typeof webcamNative.isBodyMetricsProfile, "function");
assert.equal(typeof xrNative.isXrBodyMetrics, "function");
const native = { webcam: webcamNative.isBodyMetricsProfile, xr: xrNative.isXrBodyMetrics };
const webcam = { version: 1, units: "projected_world", shoulderWidthWorldUnits: 1.1, shoulderToWristWorldUnits: { left: 1.4, right: 1.5 }, padding: { left: 0, right: 0.1, top: 0.2, bottom: 0 } };
const xr = { version: 1, units: "metres", armSpanM: 1.7, shoulderHeightM: 1.45, eyeToShoulderM: 0.3, spanMeasurement: "both" };
const envelope = (profiles) => ({ schemaVersion: 1, profiles });
const measured = envelope({ webcam });
const both = envelope({ webcam, xr });
const source = { calibrationMethod: "measured_t_pose" };
function storage() {
  const data = new Map(), writes = [], reads = [];
  return { data, writes, reads, getItem: (k) => { reads.push(k); return data.get(k) ?? null; },
    setItem: (k, v) => { writes.push(k); data.set(k, v); }, removeItem: (k) => { data.delete(k); } };
}
const controller = (s = storage()) => createCalibrationProfile({ storage: s, native });

test("calibration arm defaults to two-handed and remembers only the selected choice", () => {
  const s = storage(), c = controller(s);
  assert.equal(c.activeHand(), null);
  for (const hand of ["left", "right", null]) {
    c.setActiveHand(hand);
    assert.equal(controller(s).activeHand(), hand);
    assert.equal(c.metrics(), null);
    assert.equal(c.setup().needsCalibration, true);
  }
  assert.throws(() => c.setActiveHand("both"), /calibration_hand_invalid/);
  c.setActiveHand("left"); c.deleteLocal();
  assert.equal(controller(s).activeHand(), null);
});

test("first use has no fabricated metrics or ready flag", () => {
  const c = controller();
  assert.deepEqual(c.setup(), { inputMode: null, metrics: null, needsCalibration: true });
  assert.equal("ready" in c.setup(), false);
});

test("exact mode-specific DTO delegates closed profile validation to native", () => {
  assert.deepEqual(calibrationMetrics(both, native), both);
  const bad = [
    { height: 1.8, reach: 0.8, shoulderWidth: 0.4, unit: "m" },
    envelope({}), { ...both, schemaVersion: 2 }, { ...both, inputMode: "vr" },
    envelope({ webcam: { ...webcam, units: "metres" } }),
    envelope({ webcam: { ...webcam, shoulderWidthWorldUnits: 0 } }),
    envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: null, right: null } } }),
    envelope({ webcam: { ...webcam, padding: { ...webcam.padding, top: -1 } } }),
    envelope({ webcam: { ...webcam, video: "x".repeat(8193) } }),
    envelope({ xr: { ...xr, units: "projected_world" } }),
    envelope({ xr: { ...xr, armSpanM: NaN } }), envelope({ xr: { ...xr, eyeToShoulderM: 0 } }),
    envelope({ xr: { ...xr, spanMeasurement: "unknown" } }),
    envelope({ xr: { ...xr, calibrationId: "not portable" } }),
    envelope({ webcam: undefined }), envelope({ vr: xr }), Object.create(both)
  ];
  for (const value of bad) assert.equal(calibrationMetrics(value, native), null);
});

test("native-compatible envelope is detached, frozen and bounded", () => {
  const input = structuredClone(both), saved = calibrationMetrics(input, native);
  input.profiles.webcam.padding.left = 10;
  assert.equal(saved?.profiles.webcam?.padding.left, 0);
  assert.ok(Object.isFrozen(saved?.profiles.webcam?.shoulderToWristWorldUnits));
  assert.ok(Object.isFrozen(saved?.profiles.xr));
  assert.ok(new TextEncoder().encode(JSON.stringify(saved)).byteLength <= 8192);
});

test("two local modes survive controller recreation without changing storage schema", async () => {
  const s = storage(), c = controller(s);
  c.setInputMode("webcam"); await c.saveMeasured(measured, source);
  const returned = controller(s);
  assert.deepEqual(returned.setup(), { inputMode: "webcam", metrics: measured, needsCalibration: false });
  assert.deepEqual(JSON.parse(s.data.get(GUEST_CALIBRATION_KEY)), measured);
  assert.equal(JSON.parse(s.data.get(DEVICE_INPUT_KEY)), "webcam");
  returned.setInputMode("vr");
  assert.equal(returned.setup().needsCalibration, true, "webcam must not convert to XR");
  await returned.saveMeasured(envelope({ xr }), source);
  assert.deepEqual(returned.metrics(), both);
  assert.equal(returned.setup().needsCalibration, false);
});

test("existing valid browser profiles need no migration or account identity", () => {
  const s = storage();
  s.data.set(GUEST_CALIBRATION_KEY, JSON.stringify(both)); s.data.set(DEVICE_INPUT_KEY, JSON.stringify("vr"));
  for (let identityChange = 0; identityChange < 3; identityChange++) {
    const c = controller(s);
    assert.equal("setAccount" in c, false, "no account lifecycle hook, not a no-op shim");
    assert.deepEqual(c.metrics(), both);
    assert.equal(c.setup().needsCalibration, false);
  }
  assert.deepEqual(s.writes, [], "reading local profiles never migrates or promotes them");
});

test("only browser keys are read/written and other browsers cannot inherit calibration", async () => {
  const s = storage(), c = controller(s);
  c.setInputMode("vr"); await c.saveMeasured(both, source);
  assert.deepEqual(c.exportLocal(), { bodyMetrics: both });
  assert.ok(s.reads.every(k => k === GUEST_CALIBRATION_KEY || k === DEVICE_INPUT_KEY));
  assert.deepEqual(s.writes, [DEVICE_INPUT_KEY, GUEST_CALIBRATION_KEY]);
  const otherBrowser = controller(); otherBrowser.setInputMode("vr");
  assert.equal(otherBrowser.metrics(), null); assert.equal(otherBrowser.setup().needsCalibration, true);
});

test("missing or incompatible chosen-hand webcam profile needs real calibration", async () => {
  const c = controller(); c.setInputMode("webcam");
  await c.saveMeasured(envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: 1.4, right: null } } }), source);
  assert.equal(c.setup().needsCalibration, true);
  assert.equal(c.setup({ activeHand: "left" }).needsCalibration, false);
  assert.equal(c.setup({ activeHand: "right" }).needsCalibration, true);
  c.setInputMode("vr"); assert.equal(c.setup().needsCalibration, true);
});

test("corrupt, flat legacy or unknown-version storage requires real calibration", () => {
  const s = storage();
  for (const value of ["broken", JSON.stringify({ version: 1, metrics: { height: 1.8 } }), JSON.stringify({ ...both, schemaVersion: 5 })]) {
    s.data.set(GUEST_CALIBRATION_KEY, value);
    assert.equal(controller(s).setup().needsCalibration, true);
  }
});

test("persistence rejects restored, missing or other provenance and invalid native profiles", async () => {
  const s = storage(), c = controller(s);
  for (const method of ["restored_profile", "", undefined, "predicted"]) {
    await assert.rejects(c.saveMeasured(both, { calibrationMethod: method }), /not_measured_t_pose/u);
  }
  await assert.rejects(c.saveMeasured(both, null), /not_measured_t_pose/u);
  await assert.rejects(c.saveMeasured({ height: 1.8 }, source), /metrics_invalid/u);
  await assert.rejects(c.saveMeasured(envelope({ xr: { ...xr, armSpanM: 0 } }), source), /metrics_invalid/u);
  assert.equal(s.data.has(GUEST_CALIBRATION_KEY), false);
});

test("a new opposite-arm measurement replaces a single arm without mixing geometries", async () => {
  const c = controller(); c.setInputMode("webcam");
  const left = envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: 1.6, right: null } } });
  const right = envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: null, right: 1.7 } } });
  await c.saveMeasured(left, source);
  await c.saveMeasured(right, source);
  assert.deepEqual(c.metrics(), right);
  assert.equal(c.setup({ activeHand: "right" }).needsCalibration, false);
  assert.equal(c.setup().needsCalibration, true);
});

test("chosen-hand captures cannot replace broader measurements in either mode", async () => {
  const c = controller(); await c.saveMeasured(both, source);
  const narrow = envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: 1.6, right: null } }, xr: { ...xr, armSpanM: 1.6, spanMeasurement: "left-derived" } });
  assert.deepEqual(await c.saveMeasured(narrow, source), both);
  assert.deepEqual(c.metrics(), both);
  await c.saveMeasured(envelope({ webcam: { ...webcam, shoulderWidthWorldUnits: 1.2 } }), source);
  assert.equal(c.metrics()?.profiles.webcam?.shoulderWidthWorldUnits, 1.2);
  assert.deepEqual(c.metrics()?.profiles.xr, xr);
});

for (const mode of ["webcam", "xr"]) test(`clearMode(${mode}) removes only that profile and preserves input preference`, async () => {
  const s = storage(), c = controller(s); s.data.set("unrelated", "keep");
  c.setInputMode(mode === "xr" ? "vr" : "webcam"); await c.saveMeasured(both, source);
  c.clearMode(mode);
  const other = mode === "xr" ? "webcam" : "xr";
  assert.deepEqual(c.metrics(), envelope({ [other]: both.profiles[other] }));
  assert.equal(c.setup().needsCalibration, true);
  assert.equal(c.inputMode(), mode === "xr" ? "vr" : "webcam");
  c.setInputMode(other === "xr" ? "vr" : "webcam");
  assert.equal(c.setup().needsCalibration, false, "other mode's saved measurement remains valid");
  assert.equal(s.data.get("unrelated"), "keep");
  c.clearMode(other);
  assert.equal(c.metrics(), null); assert.equal(s.data.has(GUEST_CALIBRATION_KEY), false);
  assert.equal(c.inputMode(), other === "xr" ? "vr" : "webcam");
});

test("clear is idempotent and invalid modes do not delete anything", async () => {
  const c = controller(); await c.saveMeasured(both, source);
  for (const mode of ["vr", "unknown", null]) assert.throws(() => c.clearMode(mode), /profile_mode_invalid/u);
  assert.deepEqual(c.metrics(), both);
  c.clearMode("xr"); c.clearMode("xr"); assert.deepEqual(c.metrics(), measured);
});

test("back-to-back local saves and clear do not resurrect deleted calibration", async () => {
  const c = controller();
  const a = c.saveMeasured(measured, source), b = c.saveMeasured(envelope({ xr }), source);
  c.clearMode("webcam"); await a; await b;
  assert.deepEqual(c.metrics(), envelope({ xr }));
  const replacement = c.saveMeasured(envelope({ xr: { ...xr, armSpanM: 1.9 } }), source);
  c.deleteLocal(); await replacement;
  assert.equal(c.metrics(), null);
});

test("local export/delete clears both source profiles and choice without unrelated keys", async () => {
  const s = storage(), c = controller(s); s.data.set("unrelated", "keep");
  c.setInputMode("webcam"); await c.saveMeasured(both, source);
  assert.deepEqual(c.exportLocal(), { bodyMetrics: both }); c.deleteLocal();
  assert.deepEqual(c.exportLocal(), { bodyMetrics: null });
  assert.equal(c.inputMode(), null); assert.equal(s.data.get("unrelated"), "keep");
});

test("storage failure never reports a durable save or clears other measurements", async () => {
  const c = controller(null);
  assert.throws(() => c.setInputMode("webcam"), /storage_unavailable/u);
  assert.throws(() => c.clearMode("xr"), /storage_unavailable/u);
  await assert.rejects(c.saveMeasured(both, source), /storage_unavailable/u);
  const s = storage(), saved = controller(s); await saved.saveMeasured(both, source);
  s.setItem = () => { throw new Error("quota"); };
  await assert.rejects(saved.saveMeasured(envelope({ xr: { ...xr, armSpanM: 1.9 } }), source), /quota/u);
  assert.throws(() => saved.clearMode("xr"), /quota/u);
  assert.deepEqual(saved.metrics(), both);
});
