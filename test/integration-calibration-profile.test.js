// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { calibrationMetrics, createCalibrationProfile, DEVICE_INPUT_KEY, GUEST_CALIBRATION_KEY } from "../src/integration/calibration-profile.js";

// Use actual native closed validators, never a copied client validator. Temporary
// source-module overrides allow the focused check before Parent's normal pin intake.
const webcamNative = await import(process.env.AEROBEAT_CALIBRATION_WEBCAM_MODULE ?? "@aerobeat/web-input");
const xrNative = await import(process.env.AEROBEAT_CALIBRATION_XR_MODULE ?? "../src/xr-body-metrics.js");
assert.equal(typeof webcamNative.isBodyMetricsProfile, "function", "normal native webcam metrics supplier must be present");
assert.equal(typeof xrNative.isXrBodyMetrics, "function", "normal native XR metrics supplier must be present");
const native = { webcam: webcamNative.isBodyMetricsProfile, xr: xrNative.isXrBodyMetrics };
// Numerical SOURCE fixtures only, not a real calibration/return/cross-device proof.
const webcam = { version: 1, units: "projected_world", shoulderWidthWorldUnits: 1.1, shoulderToWristWorldUnits: { left: 1.4, right: 1.5 }, padding: { left: 0, right: 0.1, top: 0.2, bottom: 0 } };
const xr = { version: 1, units: "metres", armSpanM: 1.7, shoulderHeightM: 1.45, eyeToShoulderM: 0.3, spanMeasurement: "both" };
const envelope = (profiles) => ({ schemaVersion: 1, profiles });
const measured = envelope({ webcam });
const both = envelope({ webcam, xr });
const source = { calibrationMethod: "measured_t_pose" };
function storage() {
  const data = new Map();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); }, removeItem: (k) => { data.delete(k); } };
}
const controller = (s = storage()) => createCalibrationProfile({ storage: s, native });
function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve: (value) => resolve(value) };
}
const profileAdapter = (initial = null) => {
  let remote = initial;
  const writes = [];
  return { writes, load: async () => remote, save: async (patch) => {
    writes.push(patch);
    remote = envelope({ ...remote?.profiles, ...patch.profiles });
    return remote;
  } };
};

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

test("native-compatible envelope is detached, frozen and <=8KiB", () => {
  const input = structuredClone(both);
  const saved = calibrationMetrics(input, native);
  input.profiles.webcam.padding.left = 10;
  assert.equal(saved?.profiles.webcam?.padding.left, 0);
  assert.ok(Object.isFrozen(saved?.profiles.webcam?.shoulderToWristWorldUnits));
  assert.ok(Object.isFrozen(saved?.profiles.xr));
  assert.ok(new TextEncoder().encode(JSON.stringify(saved)).byteLength <= 8192);
});

test("device choice and guest envelope persist separately across controllers", async () => {
  const s = storage(), c = controller(s);
  c.setInputMode("webcam");
  await c.saveMeasured(measured, source);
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

test("missing or incompatible chosen-hand webcam profile needs real calibration", async () => {
  const c = controller();
  c.setInputMode("webcam");
  const left = { ...webcam, shoulderToWristWorldUnits: { left: 1.4, right: null } };
  await c.saveMeasured(envelope({ webcam: left }), source);
  assert.equal(c.setup().needsCalibration, true);
  assert.equal(c.setup({ activeHand: "left" }).needsCalibration, false);
  assert.equal(c.setup({ activeHand: "right" }).needsCalibration, true);
  c.setInputMode("vr");
  assert.equal(c.setup().needsCalibration, true);
});

test("corrupt, flat legacy or unknown-version storage requires real calibration", () => {
  const s = storage();
  for (const value of ["broken", JSON.stringify({ version: 1, metrics: { height: 1.8 } }), JSON.stringify({ ...both, schemaVersion: 5 })]) {
    s.data.set(GUEST_CALIBRATION_KEY, value);
    assert.equal(controller(s).setup().needsCalibration, true);
  }
});

test("capture persistence explicitly rejects restored, missing or other provenance", async () => {
  const s = storage(), c = controller(s);
  for (const method of ["restored_profile", "", undefined, "predicted"]) {
    await assert.rejects(c.saveMeasured(both, { calibrationMethod: method }), /not_measured_t_pose/u);
  }
  assert.equal(s.data.has(GUEST_CALIBRATION_KEY), false);
  await assert.rejects(c.saveMeasured({ height: 1.8 }, source), /metrics_invalid/u);
});

test("chosen-hand capture cannot overwrite a broader measured mode profile", async () => {
  const c = controller();
  await c.saveMeasured(both, source);
  const narrow = envelope({ webcam: { ...webcam, shoulderToWristWorldUnits: { left: 1.6, right: null } }, xr: { ...xr, armSpanM: 1.6, spanMeasurement: "left-derived" } });
  assert.deepEqual(await c.saveMeasured(narrow, source), both);
  assert.deepEqual(c.metrics(), both);
  await c.saveMeasured(envelope({ webcam: { ...webcam, shoulderWidthWorldUnits: 1.2 } }), source);
  assert.equal(c.metrics()?.profiles.webcam?.shoulderWidthWorldUnits, 1.2);
  assert.deepEqual(c.metrics()?.profiles.xr, xr);
});

test("sign-in loads genuine adapter data without promoting the guest profile", async () => {
  const c = controller(), profile = profileAdapter(envelope({ xr }));
  await c.saveMeasured(measured, source); c.setInputMode("vr");
  await c.setAccount({ signedIn: true, profile });
  assert.deepEqual(c.metrics(), envelope({ xr }));
  assert.deepEqual(profile.writes, []);
  assert.equal(c.inputMode(), "vr");
  await c.setAccount({ signedIn: false });
  assert.deepEqual(c.metrics(), measured);
});

test("account save sends only measured mode patch and adopts merged server response", async () => {
  const c = controller(), profile = profileAdapter(envelope({ xr }));
  await c.setAccount({ signedIn: true, profile });
  await c.saveMeasured(measured, source);
  assert.deepEqual(profile.writes, [measured]);
  assert.deepEqual(c.metrics(), both);
  const secondDevice = controller(); secondDevice.setInputMode("vr");
  await secondDevice.setAccount({ signedIn: true, profile });
  assert.deepEqual(secondDevice.metrics(), both);
  assert.equal(secondDevice.inputMode(), "vr");
  assert.equal(secondDevice.setup().needsCalibration, false);
});

test("a merged server response retains a second mode added by another device", async () => {
  const c = controller(), writes = [];
  await c.setAccount({ signedIn: true, profile: { load: async () => measured, save: async (patch) => {
    writes.push(patch); return envelope({ webcam: patch.profiles.webcam, xr });
  } } });
  const patch = envelope({ webcam: { ...webcam, shoulderWidthWorldUnits: 1.2 } });
  await c.saveMeasured(patch, source);
  assert.deepEqual(writes, [patch]);
  assert.deepEqual(c.metrics()?.profiles.xr, xr);
});

test("narrow account projection and restored capture perform no remote write", async () => {
  const c = controller(), profile = profileAdapter(both);
  await c.setAccount({ signedIn: true, profile });
  await c.saveMeasured(envelope({ xr: { ...xr, spanMeasurement: "right-derived" } }), source);
  await assert.rejects(c.saveMeasured(both, { calibrationMethod: "restored_profile" }), /not_measured_t_pose/u);
  assert.deepEqual(profile.writes, []);
  assert.deepEqual(c.metrics(), both);
});

test("Settings replacement keeps prior metrics on HTTP failure or invalid merged response", async () => {
  const c = controller(); let response = "fail";
  await c.setAccount({ signedIn: true, profile: { load: async () => both, save: async () => {
    if (response === "fail") throw new Error("offline");
    return response === "invalid" ? { height: 1.8 } : envelope({ ...both.profiles, xr: { ...xr, armSpanM: 1.8 } });
  } } });
  const patch = envelope({ xr: { ...xr, armSpanM: 1.8 } });
  await assert.rejects(c.saveMeasured(patch, source), /offline/u);
  assert.deepEqual(c.metrics(), both);
  response = "invalid";
  await assert.rejects(c.saveMeasured(patch, source), /response_invalid/u);
  assert.deepEqual(c.metrics(), both);
  response = "valid";
  await c.saveMeasured(patch, source);
  assert.equal(c.metrics()?.profiles.xr?.armSpanM, 1.8);
});

test("under13 with stale signedIn never calls profile load/save", async () => {
  const c = controller(); let requests = 0;
  await c.setAccount({ signedIn: true, under13: true, profile: { load: async () => { requests++; return both; }, save: async () => { requests++; return both; } } });
  await c.saveMeasured(both, source);
  assert.equal(requests, 0);
  assert.deepEqual(c.exportLocal(), { bodyMetrics: both });
});

test("missing profile adapter never falls back to guest metrics for account sync", async () => {
  const c = controller(); await c.saveMeasured(both, source);
  await assert.rejects(c.setAccount({ signedIn: true }), /profile_unavailable/u);
  assert.equal(c.metrics(), null);
  await assert.rejects(c.saveMeasured(both, source), /profile_unavailable/u);
});

test("late account load cannot cross signout/account switch", async () => {
  const c = controller(), old = deferred();
  const loading = c.setAccount({ signedIn: true, profile: { load: () => old.promise, save: async () => both } });
  await c.setAccount({ signedIn: true, profile: profileAdapter(envelope({ xr })) });
  old.resolve(both);
  assert.equal(await loading, null);
  assert.deepEqual(c.metrics(), envelope({ xr }));
});

test("late account save cannot overwrite a new account or guest", async () => {
  const c = controller(), old = deferred();
  await c.setAccount({ signedIn: true, profile: { load: async () => measured, save: () => old.promise } });
  const saving = c.saveMeasured(both, source);
  await Promise.resolve(); // let the first request enter its adapter
  await c.setAccount({ signedIn: false });
  old.resolve(both);
  assert.equal(await saving, null);
  assert.equal(c.metrics(), null);
});

test("save waits for initial account read before preserving broader metrics", async () => {
  const c = controller(), old = deferred(), writes = [];
  const loading = c.setAccount({ signedIn: true, profile: { load: () => old.promise, save: async (patch) => { writes.push(patch); return patch; } } });
  const saving = c.saveMeasured(envelope({ xr: { ...xr, spanMeasurement: "left-derived" } }), source);
  old.resolve(both);
  await loading; await saving;
  assert.deepEqual(writes, []);
  assert.deepEqual(c.metrics(), both);
});

test("failed initial account read cannot overwrite an unknown broader remote profile", async () => {
  const c = controller(); let writes = 0;
  await assert.rejects(c.setAccount({ signedIn: true, profile: { load: async () => { throw new Error("offline"); }, save: async () => { writes++; return both; } } }), /offline/u);
  for (let attempt = 0; attempt < 2; attempt++) {
    await assert.rejects(c.saveMeasured(envelope({ xr: { ...xr, spanMeasurement: "left-derived" } }), source), /profile_not_loaded/u);
  }
  assert.equal(writes, 0);
});

test("serialized recalibration writes retain latest replacement", async () => {
  const c = controller(), first = deferred(), writes = [];
  await c.setAccount({ signedIn: true, profile: { load: async () => both, save: async (patch) => {
    writes.push(patch); if (writes.length === 1) await first.promise;
    return envelope({ webcam, ...patch.profiles });
  } } });
  const a = c.saveMeasured(envelope({ xr: { ...xr, armSpanM: 1.8 } }), source);
  const b = c.saveMeasured(envelope({ xr: { ...xr, armSpanM: 1.9 } }), source);
  await Promise.resolve(); assert.equal(writes.length, 1);
  first.resolve(null); await a; await b;
  assert.equal(writes.length, 2);
  assert.equal(c.metrics()?.profiles.xr?.armSpanM, 1.9);
});

test("local export/delete clears both source profiles and choice without touching unrelated keys", async () => {
  const s = storage(), c = controller(s); s.data.set("unrelated", "keep");
  c.setInputMode("webcam"); await c.saveMeasured(both, source);
  assert.deepEqual(c.exportLocal(), { bodyMetrics: both });
  c.deleteLocal();
  assert.deepEqual(c.exportLocal(), { bodyMetrics: null });
  assert.equal(c.inputMode(), null); assert.equal(s.data.get("unrelated"), "keep");
});

test("storage failure never reports a durable save", async () => {
  const c = controller(null);
  assert.throws(() => c.setInputMode("webcam"), /storage_unavailable/u);
  await assert.rejects(c.saveMeasured(both, source), /storage_unavailable/u);
});
