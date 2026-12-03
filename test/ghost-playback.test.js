// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { createPlayMovementRecorder } from "../src/play-movement-recording.js";
import { createUnitMovementStore } from "./movement-store-unit-fixture.js";
import { createXrCaptureRecorder, tapGameplayCoordinator } from "../src/xr-capture.js";
import { parseXrCapture } from "../src/xr-capture-replay.js";
import { createXrCalibration, xrModeCalibration, xrEquipmentFrame, xrPointToJudge, xrRenderEquipmentPoses } from "../src/xr-equipment-source.js";
import { ghostBestKey, interpolateGhost, createWebcamGhostSource, createXrGhostSource } from "../src/ghost-playback.js";

const identity = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "a".repeat(64) };
const q = { x: 0, y: 0, z: 0, w: 1 };
const equipment = (offset = 0, mode = "flow") => ["left_wrist", "right_wrist"].map((role, i) => ({ role, mode, geometryIdentity: "aerobeat/saber_capsule_v1", configIdentity: identity, anchor: { x: (i ? 1 : -1) + offset, y: 1, z: -2 }, scale: 1 + offset, orientation: { ...q } }));
const endpoint = (time, offset = 0, extra = {}) => ({ time, binding: "same", frame: { mode: "flow", head: { x: offset, y: 2, z: 0, orientation: q }, equipmentPoses: equipment(offset) }, ...extra });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);

async function webcamFixture(samples) {
  const unit = createUnitMovementStore();
  const recorder = createPlayMovementRecorder({ store: unit.store });
  for (const [i, sample] of samples.entries()) {
    const { time, offset = 0, valid = true, confidence = .9, present = true, binding = "same", mode = "flow", wall = 10000 + i * 20, measurementTimestampMs, headMeasurementTimestampMs } = sample;
    const head = { anchor: "nose", x: .25 + offset / 4, y: .2, valid, confidence, ...(headMeasurementTimestampMs === undefined ? {} : { measurementTimestampMs: headMeasurementTimestampMs }) };
    const input = { sourceIdentity: "camera", anchors: [head], ...(measurementTimestampMs === undefined ? {} : { latestEvidence: { measurementTimestampMs, provenance: measurementTimestampMs < wall ? "frozen" : "measured" } }) };
    assert.equal(recorder.record({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: time / 1000, playing: true }, renderTimelineMs: time, sessionState: "playing", input, equipmentPoses: present ? equipment(offset, mode) : [], modelKey: [binding], configurationKey: [binding], getCalibrationModel: () => ({ calibrationId: binding }), getConfiguration: () => ({ identity }) }), true);
  }
  recorder.finish("completed"); await recorder.flush();
  const reads = [];
  const capture = { getCounts: () => unit.store.getCounts(), readRows: async (table, start, count) => { reads.push({ table, start, count }); return recorder.readRows(table, start, count); }, get judgements() { throw Error("Ghost must never read/replay judgements"); }, get gameplay() { throw Error("Ghost must never call gameplay"); } };
  return { recorder, unit, reads, source: createWebcamGhostSource(capture) };
}

test("strict best keys distinguish chart/mode/input/rules/modifiers without modifier order noise", () => {
  const content = { packageId: "song", selectedVariant: { variantId: "v", chartId: "c", mode: "flow", rulesetId: "r", recipeId: "recipe", mapHash: { value: "m" }, scoreIdentityHash: { value: "s" }, modifierIds: ["b", "a"] } };
  const key = ghostBestKey(content, "camera", { scale: 1 });
  assert.equal(key, ghostBestKey({ ...content, selectedVariant: { ...content.selectedVariant, modifierIds: ["a", "b"] } }, "camera", { scale: 1 }));
  for (const field of ["variantId", "chartId", "mode", "rulesetId", "recipeId"]) assert.notEqual(key, ghostBestKey({ ...content, selectedVariant: { ...content.selectedVariant, [field]: "other" } }, "camera", { scale: 1 }));
  assert.notEqual(key, ghostBestKey({ ...content, packageId: "other" }, "camera", { scale: 1 }));
  assert.notEqual(key, ghostBestKey(content, "xr", { scale: 1 }));
  assert.notEqual(key, ghostBestKey(content, "camera", { scale: 2 }));
  assert.notEqual(key, ghostBestKey({ ...content, selectedVariant: { ...content.selectedVariant, modifierIds: [] } }, "camera", { scale: 1 }));
  assert.equal(ghostBestKey(content, "friend", {}), null);
  assert.equal(ghostBestKey({}, "camera", {}), null);
});

test("pure interpolation retains left/right roles and uses normalized shortest quaternion arc", () => {
  const a = endpoint(1000), b = endpoint(1200, 2);
  b.frame.head.orientation = { x: 0, y: 0, z: 0, w: -1 };
  for (const pose of b.frame.equipmentPoses) pose.orientation = { x: 0, y: 0, z: 0, w: -1 };
  const before = structuredClone([a, b]), result = interpolateGhost(a, b, 1100);
  assert.equal(result.opacity, .65); assert.equal(result.head.x, 1);
  assert.deepEqual(result.head.orientation, q);
  assert.deepEqual(result.equipmentPoses.map(pose => [pose.role, pose.anchor.x, pose.scale]), [["left_wrist", 0, 2], ["right_wrist", 2, 2]]);
  for (const pose of result.equipmentPoses) near(Math.hypot(...Object.values(pose.orientation)), 1);
  assert.deepEqual([a, b], before, "sampling must not mutate source samples");
});

test("gaps, invalid frames and changed calibration/mode hold briefly then disappear", () => {
  const a = endpoint(1000), b = endpoint(1300, 99);
  assert.equal(interpolateGhost(a, b, 1150).head.x, 0, "never synthesize motion over >250ms gap");
  near(interpolateGhost(a, b, 1375).opacity, .325);
  assert.equal(interpolateGhost(a, b, 1500), null);
  assert.equal(interpolateGhost(a, b, 999), null);
  assert.equal(interpolateGhost(a, b, NaN), null);
  assert.equal(interpolateGhost({ time: 1000, frame: null }, b, 1100), null);
  for (const next of [endpoint(1200, 9, { binding: "changed" }), { time: 1200, frame: null }, endpoint(1000, 9)]) assert.equal(interpolateGhost(a, next, 1100).head.x, 0);
  const otherMode = endpoint(1200, 9); otherMode.frame.mode = "boxing";
  assert.equal(interpolateGhost(a, otherMode, 1100).head.x, 0);
});

test("actual webcam recorder rows sample by song clock, seek both ways and never touch judgements", async () => {
  const f = await webcamFixture([{ time: 1000 }, { time: 1100, offset: 1 }, { time: 2000, offset: 4 }]);
  try {
    assert.deepEqual(Object.keys(f.source), ["sample"]);
    assert.equal(await f.source.sample(999), null);
    const midpoint = await f.source.sample(1050);
    near(midpoint.head.x, 1); near(midpoint.head.y, 1.9);
    assert.deepEqual(midpoint.equipmentPoses.map(pose => [pose.role, pose.anchor.x]), [["left_wrist", -.5], ["right_wrist", 1.5]]);
    const end = await f.source.sample(2000); near(end.head.x, 4.5);
    const backward = await f.source.sample(1000); near(backward.head.x, .5);
    assert.deepEqual(await f.source.sample(1050), midpoint, "paused song clock repeats the same visual sample");
    const gap = await f.source.sample(1450); near(gap.head.x, 1.5); near(gap.opacity, .39);
    assert.equal(await f.source.sample(1750), null);
    assert.equal(await f.source.sample(2500), null);
    assert.equal(await f.source.sample(Infinity), null);
    assert.ok(f.reads.every(read => ["ticks", "inputs", "equipment", "equipmentHeaders"].includes(read.table) && read.count <= 32));
    assert.equal(f.recorder.getStatus().status, "completed", "source has not changed recorder state");
  } finally { await f.recorder.dispose(); }
});

test("webcam source suppresses missing equipment, invalid/low-confidence heads and interpolating bindings", async () => {
  for (const changes of [{ present: false }, { valid: false }, { confidence: .49 }]) {
    const f = await webcamFixture([{ time: 1000, ...changes }]);
    try { assert.equal(await f.source.sample(1000), null); } finally { await f.recorder.dispose(); }
  }
  const f = await webcamFixture([{ time: 1000 }, { time: 1100, offset: 10, binding: "new" }]);
  try { near((await f.source.sample(1050)).head.x, .5); near((await f.source.sample(1100)).head.x, 10.5); } finally { await f.recorder.dispose(); }
});

test("sequential missing frames fade the last observed pose, recover fresh, and never carry a future pose backward", async () => {
  const f = await webcamFixture([
    { time: 1000, wall: 10000 },
    ...[1100, 1250, 1375, 1500].map(time => ({ time, wall: 10000 + time - 1000, present: false })),
    { time: 1600, wall: 10600, offset: 4 }
  ]);
  try {
    near((await f.source.sample(1000)).head.x, .5);
    near((await f.source.sample(1100)).opacity, .65);
    near((await f.source.sample(1250)).opacity, .65);
    const fading = await f.source.sample(1375);
    near(fading.opacity, .325); near(fading.head.x, .5);
    assert.deepEqual(fading.equipmentPoses.map(pose => pose.anchor.x), [-1, 1], "missing rows cannot fabricate endpoint motion");
    assert.equal(await f.source.sample(1500), null, "last observation is hidden at age500ms");
    const fresh = await f.source.sample(1600); near(fresh.opacity, .65); near(fresh.head.x, 4.5);
    assert.equal(await f.source.sample(1375), null, "backward seek into missing rows cannot retain the future fresh pose or old sequential history");
    assert.equal(await f.source.sample(1250), null);
    near((await f.source.sample(1000)).head.x, .5, "seeking to a recorded valid frame restores that frame");
  } finally { await f.recorder.dispose(); }
});

test("frozen webcam measurements age by measurement time despite fresh recording ticks", async () => {
  // Wall and song clocks advance together; only the actual evidence stamp stays
  // frozen. Exercise latestEvidence, head fallback, and latestEvidence precedence.
  for (const stamp of ["evidence", "head", "both"]) {
    const f = await webcamFixture([1000, 1250, 1375, 1499, 1500, 1550, 1600].map(time => {
      const wall = 10000 + time - 1000, measuredAt = time === 1600 ? wall : 10000;
      return { time, wall, offset: time === 1600 ? 4 : 0,
        ...(stamp === "head" ? {} : { measurementTimestampMs: measuredAt }),
        ...(stamp === "evidence" ? {} : { headMeasurementTimestampMs: stamp === "both" ? wall : measuredAt }) };
    }));
    try {
      near((await f.source.sample(1000)).opacity, .65);
      near((await f.source.sample(1250)).opacity, .65);
      const fading = await f.source.sample(1375); near(fading.opacity, .325); near(fading.head.x, .5);
      near((await f.source.sample(1499)).opacity, .0026);
      assert.equal(await f.source.sample(1500), null, `${stamp}: fresh ticks cannot refresh500ms-old evidence`);
      assert.equal(await f.source.sample(1550), null, `${stamp}: source remains hidden until a new observation`);
      const fresh = await f.source.sample(1600); near(fresh.opacity, .65); near(fresh.head.x, 4.5);
      const backward = await f.source.sample(1375); near(backward.opacity, .325); near(backward.head.x, .5);
      assert.notEqual(backward.head.x, fresh.head.x, "backward seek uses the old measured sample, never a future pose");
    } finally { await f.recorder.dispose(); }
  }
});

test("XR ghost decodes real recorder/controller-hand choices without replaying coordinator calls", async () => {
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "ghost-xr", instanceId: "fixture" }));
  const recorder = createXrCaptureRecorder({ coordinator: gameplay, header: { build: { version: "test" }, map: { packageId: "song" }, purpose: "play", inputKind: "xr", coordinator: { sessionId: "ghost-xr", instanceId: "fixture" } } });
  const body = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6 }), calibration = xrModeCalibration(body, "flow");
  const expected = [];
  for (let i = 0; i < 2; i++) {
    const left = { position: { x: -.3 + i * .2, y: 1.4, z: -.5 }, orientation: q }, right = { position: { x: .5 + i * .2, y: 1.2, z: -.8 }, orientation: q };
    const options = { mode: "flow", grips: { left, right }, head: { position: { x: i * .2, y: 1.7, z: 0 }, orientation: q }, depth: true, calibration, identity: { frameSequence: i + 1, timestampMs: 10000 + i * 20, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: identity };
    const frame = xrEquipmentFrame(options); assert.ok(frame);
    // Left comes from hand tracking, right from the controller, as actually recorded.
    recorder.recordXrFrame(options, frame, { grips: { left: null, right }, hands: { left, right: null } }, { positionSeconds: 1 + i * .1, playing: true }, body);
    expected.push({ head: xrPointToJudge(calibration, options.head.position), equipmentPoses: xrRenderEquipmentPoses(frame) });
  }
  recorder.finish(); const before = gameplay.getSnapshot();
  const capture = await parseXrCapture(await (await recorder.toBlob()).arrayBuffer());
  Object.defineProperty(capture.header, "calls", { get() { throw Error("Ghost must not replay captured coordinator calls"); } });
  const source = createXrGhostSource(capture), first = await source.sample(1000), middle = await source.sample(1050);
  near(first.head.x, expected[0].head.x);
  assert.deepEqual(first.equipmentPoses, expected[0].equipmentPoses);
  near(middle.head.x, (expected[0].head.x + expected[1].head.x) / 2);
  for (let i = 0; i < 2; i++) near(middle.equipmentPoses[i].anchor.x, (expected[0].equipmentPoses[i].anchor.x + expected[1].equipmentPoses[i].anchor.x) / 2);
  assert.deepEqual((await source.sample(1000)).equipmentPoses, first.equipmentPoses);
  assert.equal(await source.sample(1600), null);
  assert.deepEqual(gameplay.getSnapshot(), before, "visual sampling cannot advance or judge the gameplay session");
});
