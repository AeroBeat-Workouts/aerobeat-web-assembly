// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { createGhostSession } from "../src/ghost-session.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { createPlayMovementRecorder } from "../src/play-movement-recording.js";
import { createUnitMovementStore } from "./movement-store-unit-fixture.js";
import { createXrCaptureRecorder, tapGameplayCoordinator } from "../src/xr-capture.js";
import { parseXrCapture } from "../src/xr-capture-replay.js";
import { createXrCalibration, xrModeCalibration, xrEquipmentFrame, xrPointToJudge, xrRenderEquipmentPoses, xrHalfShoulderWidthM, xrShoulderToEyeRatio } from "../src/xr-equipment-source.js";
import { ghostBestKey, interpolateGhost, createWebcamGhostSource, prepareWebcamGhostSource, createXrGhostSource } from "../src/ghost-playback.js";

const identity = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "a".repeat(64) };
const q = { x: 0, y: 0, z: 0, w: 1 };
const equipment = (offset = 0, mode = "flow", offsetY = 0) => ["left_wrist", "right_wrist"].map((role, i) => ({ role, mode, geometryIdentity: "aerobeat/saber_capsule_v1", configIdentity: identity, anchor: { x: (i ? 1 : -1) + offset, y: 1 + offsetY, z: -2 }, scale: 1 + offset, orientation: { ...q } }));
const endpoint = (time, offset = 0, extra = {}) => ({ time, binding: "same", frame: { mode: "flow", head: { x: offset, y: 2, z: 0, orientation: q }, equipmentPoses: equipment(offset) }, ...extra });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);

async function webcamFixture(samples) {
  const unit = createUnitMovementStore();
  const recorder = createPlayMovementRecorder({ store: unit.store });
  for (const [i, sample] of samples.entries()) {
    const { time, offset = 0, offsetY = 0, valid = true, confidence = .9, present = true, binding = "same", mode = "flow", wall = 10000 + i * 20, measurementTimestampMs, headMeasurementTimestampMs, rawPose } = sample;
    const head = { anchor: "nose", x: .25 + offset / 4, y: .2, valid, confidence, ...(headMeasurementTimestampMs === undefined ? {} : { measurementTimestampMs: headMeasurementTimestampMs }) };
    const input = { sourceIdentity: "camera", anchors: [head], ...(measurementTimestampMs === undefined ? {} : { latestEvidence: { measurementTimestampMs, provenance: measurementTimestampMs < wall ? "frozen" : "measured" } }) };
    assert.equal(recorder.record({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: time / 1000, playing: true }, renderTimelineMs: time, sessionState: "playing", input, rawPose, equipmentPoses: present ? equipment(offset, mode, offsetY) : [], modelKey: [binding], configurationKey: [binding], getCalibrationModel: () => ({ calibrationId: binding }), getConfiguration: () => ({ identity }) }), true);
  }
  recorder.finish("completed"); await recorder.flush();
  const reads = [];
  const capture = { getCounts: () => unit.store.getCounts(), readRows: async (table, start, count) => { reads.push({ table, start, count }); return recorder.readRows(table, start, count); }, get judgements() { throw Error("Ghost must never read/replay judgements"); }, get gameplay() { throw Error("Ghost must never call gameplay"); } };
  return { recorder, unit, reads, capture, source: createWebcamGhostSource(capture) };
}

test("selected camera raw-row load makes current gap/seek samples synchronous without changing evidence aging", async () => {
  const times = [0,213.333,224,426.667,629.333,640,864,1376,1536,3221.333,3562.667,3776,4181.333,4256,4565.333,5130.667,5141.333,5237.333,5397.333,6741.333,7274.667,8053.333,8608,8618.667,416,597.333,608,842.667,1504,3978.667,3989.333,4128,4320,5696,5952,6186.667,6922.667,6933.333,9994.667];
  for (const mode of ["flow", "boxing"]) {
    const f = await webcamFixture(Array.from({ length: 106 }, (_, i) => ({ time: i * 100, wall: 10000 + i * 100, mode, offset: i / 100,
      measurementTimestampMs: 10000 + i * 100 - (i === 41 ? 600 : 0) })));
    try {
      const before = structuredClone(f.unit.rows), prepared = await prepareWebcamGhostSource(f.capture), reads = f.reads.length;
      assert.deepEqual(Object.keys(prepared), ["sample"], "public sample-only source shape is unchanged");
      for (const ms of [...times, 1504, 1504, 9000, 224]) {
        const frame = prepared.sample(ms);
        assert.equal(frame instanceof Promise, false, "there is no asynchronous row/cache turn after source selection");
        if (ms >= 4100 && ms < 4200) assert.equal(frame, null, "genuinely old measured evidence must still disappear");
        else assert.ok(frame?.opacity > 0, `current pose at ${mode}:${ms}`);
      }
      assert.equal(f.reads.length, reads, "no disk reads on current-song render or either seek direction");
      assert.deepEqual(f.unit.rows, before, "original source rows and anchors are untouched");
      const pending = f.source.sample(1504);
      assert.ok(pending instanceof Promise, "non-preloaded callers retain an actual async load fallback");
      assert.deepEqual(await pending, prepared.sample(1504));
    } finally { await f.recorder.dispose(); }
  }
});

test("real async camera read fallback stays pending and retains the strict 150ms session cache boundary", async () => {
  const f = await webcamFixture([{ time: 1000 }, { time: 1100, offset: .2 }]);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const source = createWebcamGhostSource(Object.assign(Object.create(f.capture), { async readRows(...args) { await gate; return f.capture.readRows(...args); } }));
  // Explicitly exercise the old sample-only async adapter; the normal selected
  // source now preloads before ready instead of installing this fallback.
  const create = runInNewContext(`(${createGhostSession.toString()})`, {
    Promise, parsePlayMovementFile: async () => f.capture, prepareWebcamGhostSource: async () => source
  });
  const session = create({ store: { get: async () => ({ blob: {} }), close() {} } });
  try {
    session.setMode("personal_best"); await session.prepare("camera", "camera");
    assert.equal(session.render(1000), null); assert.equal(session.render(1300), null, "real row IO is still pending");
    assert.equal(f.reads.length, 0); release(); await new Promise(setImmediate);
    const original = await f.source.sample(1000);
    assert.deepEqual(session.render(1150), original, "inclusive original freshness bound");
    assert.equal(session.render(1150.001), null, "not a relaxed threshold or stale hold");
    await new Promise(setImmediate); session.setMode("off"); assert.equal(session.render(1150), null);
  } finally { release(); session.dispose(); await f.recorder.dispose(); }
});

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

const bladeForward = q => ({ x: 1 - 2 * (q.y*q.y + q.z*q.z), y: 2 * (q.x*q.y + q.w*q.z), z: 2 * (q.x*q.z - q.w*q.y) });

test("webcam Flow local blade +X follows all eight recorded calibrated wrist directions", async () => {
  for (const [dx, dy] of [[1,0], [1,1], [0,1], [-1,1], [-1,0], [-1,-1], [0,-1], [1,-1]]) {
    const f = await webcamFixture([{ time: 1000 }, { time: 1100, offset: dx, offsetY: dy }]);
    try {
      const frame = await f.source.sample(1100), length = Math.hypot(dx, dy);
      for (const pose of frame.equipmentPoses) {
        const direction = bladeForward(pose.orientation);
        near(direction.x, dx / length); near(direction.y, dy / length); near(direction.z, 0);
      }
      assert.deepEqual(frame.equipmentPoses.map(p => p.anchor), equipment(dx, "flow", dy).map(p => p.anchor));
      assert.deepEqual((await f.recorder.readRows("equipment", 0, 2)).map(row => row.slice(5,9)), [[0,0,0,1],[0,0,0,1]], "recorded quaternions stay byte-for-byte numeric originals");
    } finally { await f.recorder.dispose(); }
  }
});

test("calibrated mirrored camera mapping is not mirrored twice or read from raw shoulder angles", async () => {
  // Preview x decreases while already mirrored calibrated judge x increases;
  // preview y increases while judge y decreases (top-left to +Y-up mapping).
  const rawPose = (timestampMs, x, y) => ({ sourceId: "camera", timestampMs, mirrored: true, landmarks: [{ name: "left_wrist", x, y, confidence: .9 }] });
  const f = await webcamFixture([{ time: 1000, rawPose: rawPose(10000,.6,.3) }, { time: 1100, offset: .4, offsetY: -.3, rawPose: rawPose(10100,.5,.4) }]);
  try {
    const p = (await f.source.sample(1100)).equipmentPoses[0], direction = bladeForward(p.orientation);
    near(direction.x, .8); near(direction.y, -.6);
    near(p.anchor.x, -.6); near(p.anchor.y, .7);
  } finally { await f.recorder.dispose(); }
});

test("stationary orientation is stable and seeks rebuild only past contiguous motion", async () => {
  const samples = [{ time: 1000 }, { time: 1100, offsetY: -1 },
    ...[1200,1300,1400,1500,1600,1700,1800].map(time => ({ time, offsetY: -1 })),
    { time: 1900, offset: 1, offsetY: -1 },
    { time: 2300, offset: 1, offsetY: -1 }, { time: 2400, offset: 1, offsetY: -1, binding: "new" }];
  const f = await webcamFixture(samples), fresh = createWebcamGhostSource({ getCounts: () => f.unit.store.getCounts(), readRows: f.recorder.readRows });
  try {
    const neutral = (await f.source.sample(1000)).equipmentPoses[0].orientation;
    near(bladeForward(neutral).y, 1);
    const moving = (await f.source.sample(1100)).equipmentPoses[0].orientation;
    near(bladeForward(moving).y, -1);
    for (const time of [1200,1300,1400,1500,1600,1700,1800]) assert.deepEqual((await f.source.sample(time)).equipmentPoses[0].orientation, moving);
    assert.deepEqual((await fresh.sample(1800)).equipmentPoses[0].orientation, moving, "direct seek reconstructs stationary history even beyond endpoint cache");
    const later = await f.source.sample(1900); near(bladeForward(later.equipmentPoses[0].orientation).x, 1);
    assert.deepEqual(await f.source.sample(1800), await fresh.sample(1800), "backward seek never carries future horizontal motion");
    assert.deepEqual(await f.source.sample(1800), await f.source.sample(1800), "pause/repeat are exact");
    near(bladeForward((await f.source.sample(2300)).equipmentPoses[0].orientation).y, 1); // gap resets motion history
    near(bladeForward((await f.source.sample(2400)).equipmentPoses[0].orientation).y, 1); // new binding starts neutral
    const a = await f.source.sample(1050), b = await fresh.sample(1050);
    assert.deepEqual(a, b); near(Math.hypot(...Object.values(a.equipmentPoses[0].orientation)), 1);
  } finally { await f.recorder.dispose(); }
});

test("rig and stance metadata survive interpolation and never blend incompatible proportions", () => {
  const a = endpoint(1000), b = endpoint(1100, 1);
  a.frame.rig = { eyeHeight: 3, shoulderWidth: .7, armLength: 1.1 }; b.frame.rig = { ...a.frame.rig };
  a.frame.stance = b.frame.stance = "orthodox";
  const middle = interpolateGhost(a,b,1050);
  assert.deepEqual(middle.rig,a.frame.rig); assert.equal(middle.stance,"orthodox"); near(middle.head.x,.5);
  b.frame.rig.armLength = 2; near(interpolateGhost(a,b,1050).head.x,0);
  b.frame.rig = a.frame.rig; b.frame.stance = "southpaw"; near(interpolateGhost(a,b,1050).head.x,0);
});

test("XR rig dimensions use recorded per-mode cell metres without changing full tool poses", async () => {
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "ghost-rig", instanceId: "fixture" }));
  const recorder = createXrCaptureRecorder({ coordinator: gameplay, header: { inputKind: "xr", purpose: "play" } });
  const body = createXrCalibration({ shoulderHeightM: 1.5, armSpanM: 1.8 });
  const expected = [];
  for (const [i, mode] of ["flow", "boxing"].entries()) {
    const calibration = xrModeCalibration(body, mode);
    const options = { mode, calibration, depth: true, grips: { left: { position: { x: -.3, y: 1.4, z: -.5 }, orientation: q }, right: { position: { x: .3, y: 1.4, z: -.5 }, orientation: q } }, head: { position: { x: 0, y: 1.7, z: 0 }, orientation: q }, identity: { frameSequence: i+1, timestampMs: 10000+i*100, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: identity };
    const frame = xrEquipmentFrame(options);
    recorder.recordXrFrame(options, frame, { grips: options.grips }, { positionSeconds: 1+i*.1, playing: true }, body);
    expected.push({ calibration, poses: xrRenderEquipmentPoses(frame) });
  }
  recorder.finish();
  const source = createXrGhostSource(await parseXrCapture(await (await recorder.toBlob()).arrayBuffer()));
  const flow = await source.sample(1000), boxing = await source.sample(1100);
  for (const [i, frame] of [flow,boxing].entries()) {
    const cell = expected[i].calibration.cellMetres;
    near(frame.rig.eyeHeight*cell, body.shoulderHeightM/xrShoulderToEyeRatio);
    near(frame.rig.shoulderWidth*cell,2*xrHalfShoulderWidthM); near(frame.rig.armLength*cell,body.armSpanM/2-xrHalfShoulderWidthM);
    assert.deepEqual(frame.equipmentPoses,expected[i].poses);
  }
  assert.notEqual(flow.rig.eyeHeight,boxing.rig.eyeHeight);
  assert.equal(boxing.stance,"orthodox"); assert.equal(flow.stance,undefined);
  assert.deepEqual((await source.sample(1050)).rig,flow.rig,"no blending across mode/calibration binding");
});

test("XR ghost decodes real recorder/controller-hand choices without replaying coordinator calls", async () => {
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "ghost-xr", instanceId: "fixture" }));
  const recorder = createXrCaptureRecorder({ coordinator: gameplay, header: { build: { version: "test" }, map: { packageId: "song" }, purpose: "play", inputKind: "xr", coordinator: { sessionId: "ghost-xr", instanceId: "fixture" } } });
  const body = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6 }), calibration = xrModeCalibration(body, "flow");
  const expected = [];
  for (let i = 0; i < 2; i++) {
    const left = { position: { x: -.3 + i * .2, y: 1.4, z: -.5 }, orientation: { x: Math.sin(i * .4), y: 0, z: 0, w: Math.cos(i * .4) } }, right = { position: { x: .5 + i * .2, y: 1.2, z: -.8 }, orientation: { x: 0, y: Math.sin(i * .6), z: 0, w: Math.cos(i * .6) } };
    const options = { mode: "flow", grips: { left, right }, head: { position: { x: i * .2, y: 1.7 - i * .1, z: 0 }, orientation: q }, depth: true, calibration, identity: { frameSequence: i + 1, timestampMs: 10000 + i * 20, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: identity };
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
  assert.deepEqual(first.rig, { eyeHeight: calibration.shoulderHeightM / xrShoulderToEyeRatio / calibration.cellMetres, shoulderWidth: 2 * xrHalfShoulderWidthM / calibration.cellMetres, armLength: (calibration.armSpanM / 2 - xrHalfShoulderWidthM) / calibration.cellMetres });
  assert.deepEqual(middle.rig, first.rig);
  const bobbed = await source.sample(1100);
  assert.notEqual(bobbed.head.y, first.head.y);
  assert.deepEqual(bobbed.rig, first.rig, "head bob changes pose, never calibration-bound standing dimensions");
  assert.deepEqual(first.equipmentPoses, expected[0].equipmentPoses);
  assert.deepEqual((await source.sample(1100)).equipmentPoses, expected[1].equipmentPoses, "full recorded VR translation and quaternion remain authoritative");
  near(middle.head.x, (expected[0].head.x + expected[1].head.x) / 2);
  for (let i = 0; i < 2; i++) near(middle.equipmentPoses[i].anchor.x, (expected[0].equipmentPoses[i].anchor.x + expected[1].equipmentPoses[i].anchor.x) / 2);
  assert.deepEqual((await source.sample(1000)).equipmentPoses, first.equipmentPoses);
  assert.equal(await source.sample(1600), null);
  assert.deepEqual(gameplay.getSnapshot(), before, "visual sampling cannot advance or judge the gameplay session");
});
