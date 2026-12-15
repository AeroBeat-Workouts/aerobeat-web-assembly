// @ts-check
// Menu VR handoff hooks (src/menu/xr.js): end({ restoreFlat: false }) leaves the camera where it is
// for a host that takes over, and runAfterSelect runs work inside the next WebXR "select" event
// (a user activation on Quest), so the host can start its own VR session from it.
import test from "node:test";
import assert from "node:assert/strict";
import { createXr } from "../src/menu/xr.js";
import { createXr as createDemoXr } from "../design/theme-demo/frutiger-aqua/lib/menu/xr.js";

/** A tiny event emitter like PlayCanvas's. */
function emitter() {
  /** @type {Map<string, Set<Function>>} */
  const map = new Map();
  return {
    on(/** @type {string} */ n, /** @type {Function} */ fn) { (map.get(n) ?? map.set(n, new Set()).get(n))?.add(fn); },
    off(/** @type {string} */ n, /** @type {Function} */ fn) { map.get(n)?.delete(fn); },
    fire(/** @type {string} */ n, /** @type {unknown[]} */ ...a) { for (const fn of [...(map.get(n) ?? [])]) fn(...a); }
  };
}

function fakeXr() {
  /** @type {{inputSource: unknown}[]} */
  const sources = [];
  const input = Object.assign(emitter(), { inputSources: sources, _getByInputSource: (/** @type {unknown} */ s) => sources.find((x) => x.inputSource === s) ?? null,
    _addInputSource(/** @type {unknown} */ s) { if (!input._getByInputSource(s)) sources.push({ inputSource: s }); } });
  const session = new EventTarget();
  const xr = Object.assign(emitter(), {
    supported: true, input, session,
    isAvailable: () => true,
    end(/** @type {(() => void) | undefined} */ cb) { xr.fire("end"); cb?.(); }
  });
  /** @type {string[]} */
  const ends = [];
  const pc = /** @type {typeof import("playcanvas")} */ (/** @type {unknown} */ ({ XRTYPE_VR: "immersive-vr", XRSPACE_LOCALFLOOR: "local-floor", XRSPACE_LOCAL: "local", Vec3: class { set() { return this; } }, Quat: class {}, Color: class {} }));
  const hands = /** @type {ReturnType<typeof import("../src/menu/hands.js").createHands>} */ (/** @type {unknown} */ ({ setRay() {} }));
  const api = createXr({
    pc, app: /** @type {import("playcanvas").AppBase} */ (/** @type {unknown} */ ({ xr, drawLine() {} })),
    cam: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({})), rig: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({})),
    hands, rayToDesign: () => null,
    onStart: () => {}, onEnd: (restoreFlat) => { ends.push(restoreFlat ? "flat" : "kept"); }
  });
  return { xr, api, ends, session };
}

test("end({ restoreFlat: false }) ends VR without restoring the flat view; a later end() restores it", async () => {
  const { xr, api, ends } = fakeXr();
  xr.fire("start");
  assert.equal(api.active, true);
  await api.end({ restoreFlat: false });
  assert.equal(api.active, false);
  assert.deepEqual(ends, ["kept"]);
  await api.end();
  assert.deepEqual(ends, ["kept", "flat"], "the flat view is restored once, on request");
  await api.end();
  assert.deepEqual(ends, ["kept", "flat"], "nothing left to restore");
  xr.fire("start");
  await api.exit();
  assert.deepEqual(ends, ["kept", "flat", "flat"], "exit() still returns to the flat view");
});

test("runAfterSelect runs inside the next XR select event while presenting, else at once", () => {
  const { xr, api } = fakeXr();
  /** @type {string[]} */
  const log = [];
  api.runAfterSelect(() => log.push("flat"));
  assert.deepEqual(log, ["flat"], "not presenting: runs right away");
  xr.fire("start");
  api.runAfterSelect(() => log.push("vr"));
  assert.deepEqual(log, ["flat"], "waits for the select event");
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"]);
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"], "runs once");
  api.runAfterSelect(() => log.push("dropped"));
  xr.fire("end");
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"], "dropped when the session ends first");
});

test("a select or selectend for a source PlayCanvas no longer knows does not throw", () => {
  const { xr, api } = fakeXr();
  xr.fire("start");
  // PlayCanvas's own session handler: look the source up, update it, fire it on xr.input
  const lookup = /** @type {{_getByInputSource: (s: unknown) => {update: (f: unknown) => void, fire: (n: string) => void}}} */ (/** @type {unknown} */ (xr.input))._getByInputSource;
  const pcHandler = (/** @type {unknown} */ src) => { const s = lookup(src); s.update({}); s.fire("selectend"); xr.input.fire("select", s, {}); };
  /** @type {string[]} */
  const log = [];
  api.runAfterSelect(() => log.push("ran"));
  api.end({ restoreFlat: false });
  assert.doesNotThrow(() => pcHandler({}), "an unknown source after the session ended is inert");
  assert.deepEqual(log, [], "and runs nothing");
  xr.input._addInputSource({});
  assert.equal(xr.input.inputSources.length, 1, "new input sources are still added");
});

// Identity-pose math only: enough to exercise createXr's native pose cache and
// actual update/selection paths without starting a browser or renderer.
class RayVec3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
  mulScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
  distance(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  normalize() { return this.mulScalar(1 / (Math.hypot(this.x, this.y, this.z) || 1)); }
}
class IdentityQuat {
  set(x, y, z, w) { assert.deepEqual([x, y, z, w], [0, 0, 0, 1]); return this; }
  transformVector(v, out) { return out.copy(v); }
}
function nativeSelectXr(t, factory = createXr) {
  const sources = ["left", "right"].map((handedness, i) => ({
    handedness, targetRayMode: "tracked-pointer", selecting: false,
    inputSource: { targetRaySpace: {} }, position: new RayVec3(i + 1, 2, 3), poseAvailable: true
  }));
  const input = Object.assign(emitter(), { inputSources: sources });
  const xr = Object.assign(emitter(), {
    supported: true, input, _referenceSpace: {}, isAvailable: () => true,
    end(cb) { xr.fire("end"); cb?.(); }
  });
  const handRays = [], activations = [], presses = [], lines = [];
  let wasPressed = false;
  const hands = { setRay(ray) {
    handRays.push(ray);
    if (ray?.pressed && !wasPressed) activations.push([ray.x, ray.y]);
    wasPressed = Boolean(ray?.pressed);
  } };
  const identity = { transformPoint: (v, out) => out.copy(v), transformVector: (v, out) => out.copy(v) };
  const pc = { Vec3: RayVec3, Quat: IdentityQuat, Color: class {}, XRTYPE_VR: "immersive-vr", XRSPACE_LOCALFLOOR: "local-floor", XRSPACE_LOCAL: "local" };
  const api = factory({
    pc, app: { xr, drawLine(o, end, color) { lines.push([o.x, end.z, color.a]); } }, hands,
    cam: { getPosition: () => new RayVec3(0, 1.6, 0) }, rig: { getWorldTransform: () => identity },
    rayToDesign: o => ({ overControl: o.x > 2, x: o.x * 10, y: o.y * 10, depth: 1, point: new RayVec3(o.x, o.y, o.z - 1) }),
    onStart() {}, onEnd() {}
  });
  api.onPress((o, d, source) => presses.push(source));
  const pose = () => xr.fire("update", { getPose(space) {
    const source = sources.find(s => s.inputSource.targetRaySpace === space);
    return source?.poseAvailable ? { transform: { position: source.position, orientation: { x: 0, y: 0, z: 0, w: 1 } } } : null;
  } });
  const frame = () => { pose(); api.update(); };
  const start = source => { source.selecting = true; input.fire("selectstart", source); };
  t.after(() => api.destroy());
  xr.fire("start"); frame();
  return { api, xr, input, sources, frame, pose, start, handRays, activations, presses, lines };
}

for (const [name, factory] of Object.entries({ menu: createXr, demo: createDemoXr }))
test(`${name} XR lines fade independently on controls, never on the fallback plane`, t => {
  const { api, sources: [left, right], pose, lines, handRays } = nativeSelectXr(t, factory);
  assert.deepEqual(lines, []);
  left.position.x = 3; pose(); api.update(.06);
  assert.equal(handRays.at(-1).x, 20, "secondary aim leaves primary input alone");
  right.position.x = 4; pose(); api.update(.06);
  assert.deepEqual(lines, [[3, 2, .5], [3, 2, 1], [4, 2, .5]]);
  left.position.x = 1; right.position.x = 2; pose(); api.update(.06);
  assert.equal(lines.length, 3);
  left.position.x = 3; pose(); api.update(.06);
  assert.deepEqual(lines.at(-1), [3, 2, .5]);
});

test("native interceptSelect reserves before hands/verbs and moves both held controller sources", t => {
  const f = nativeSelectXr(t), events = [];
  f.api.interceptSelect({
    press(o, d, s) { assert.equal(f.presses.length, 0); events.push(["press", s, o.x]); return true; },
    move(o, d, s) { events.push(["move", s, o.x]); }, release() {}, cancel() {}
  });
  for (const source of f.sources) f.start(source);
  f.sources[0].position.x = 4; f.sources[1].position.x = 5; f.frame();
  assert.deepEqual(events, [["press", f.sources[0], 1], ["press", f.sources[1], 2], ["move", f.sources[0], 4], ["move", f.sources[1], 5]]);
  assert.deepEqual(f.presses, []); assert.deepEqual(f.activations, []);
  assert.equal(f.handRays.at(-1).pressed, false);
  assert.equal(f.api.ray(f.sources[0]).o.x, 4, "native frame refreshed the source ray cache");
});

test("reserved release runs in native select before queued callbacks, including callbacks queued by release", t => {
  const f = nativeSelectXr(t), events = []; let inSelect = false;
  const source = f.sources[0];
  f.api.interceptSelect({ press: () => true, move() {}, cancel() {}, release(o, d, s) {
    assert.ok(inSelect); assert.equal(s, source); assert.equal(o.x, 1); assert.equal(d.z, -1);
    events.push("release"); f.api.runAfterSelect(() => { assert.ok(inSelect); events.push("release-queued"); });
  } });
  f.start(source); f.api.runAfterSelect(() => { assert.ok(inSelect); events.push("already-queued"); });
  source.selecting = false; inSelect = true; f.input.fire("select", source); inSelect = false;
  assert.deepEqual(events, ["release", "already-queued", "release-queued"]);
  f.frame(); f.input.fire("select", source);
  assert.deepEqual(events, ["release", "already-queued", "release-queued"], "release and queued work run once");
  assert.deepEqual(f.activations, []); assert.deepEqual(f.presses, []);
});

test("outside false interception preserves native rising-edge hands selection and verb onPress", t => {
  const f = nativeSelectXr(t), events = [], source = f.sources[1];
  f.api.onPress(() => events.push("verb"));
  f.api.interceptSelect({ press() { events.push("intercept"); return false; }, move() { assert.fail("outside move intercepted"); }, release() { assert.fail("outside release intercepted"); }, cancel() {} });
  f.start(source); f.frame(); f.frame();
  assert.deepEqual(events, ["intercept", "verb"]);
  assert.deepEqual(f.presses, [source]); assert.deepEqual(f.activations, [[20, 20]]);
  assert.equal(f.handRays.at(-1).pressed, true);
  source.selecting = false; f.input.fire("select", source); f.frame();
  f.start(source); f.frame(); assert.equal(f.activations.length, 2);
});

test("disposing a held reservation cancels once and blocks native activation until physical release", t => {
  const f = nativeSelectXr(t), cancelled = [], source = f.sources[1];
  const off = f.api.interceptSelect({ press: () => true, move() {}, release() { assert.fail("disposed release"); }, cancel(s) { cancelled.push(s); } });
  f.start(source); f.frame(); off(); off(); f.frame(); f.frame();
  assert.deepEqual(cancelled, [source]); assert.equal(f.handRays.at(-1).pressed, false);
  assert.deepEqual(f.activations, []); assert.deepEqual(f.presses, []);
  source.selecting = false; f.input.fire("select", source); f.frame();
  f.start(source); f.frame();
  assert.deepEqual(f.presses, [source]); assert.deepEqual(f.activations, [[20, 20]]);
});

test("native pose loss, source removal and XR end cancel reserved gestures without release", t => {
  for (const reason of ["pose", "remove", "end"]) {
    const f = nativeSelectXr(t), cancelled = [], source = f.sources[1];
    f.api.interceptSelect({ press: () => true, move() {}, release() { assert.fail(`${reason} released a cancelled gesture`); }, cancel(s) { cancelled.push(s); } });
    f.start(source); f.frame();
    if (reason === "pose") { source.poseAvailable = false; f.frame(); source.poseAvailable = true; f.frame(); }
    if (reason === "remove") { f.sources.splice(f.sources.indexOf(source), 1); f.input.fire("remove", source); f.frame(); }
    if (reason === "end") f.xr.fire("end");
    assert.deepEqual(cancelled, [source], reason);
    f.input.fire("select", source); assert.deepEqual(cancelled, [source]);
    assert.deepEqual(f.activations, [], reason); assert.deepEqual(f.presses, [], reason);
    if (reason === "pose") assert.equal(f.handRays.at(-1).pressed, false, "returning pose while still held stays blocked");
  }
});

test("selectend without select is cancellation on selecting=false update, never a click", t => {
  const f = nativeSelectXr(t), cancelled = [], source = f.sources[1];
  f.api.interceptSelect({ press: () => true, move() {}, release() { assert.fail("selectend synthesized a click"); }, cancel(s) { cancelled.push(s); } });
  f.start(source); f.frame();
  source.selecting = false; f.input.fire("selectend", source); f.frame();
  assert.deepEqual(cancelled, [source]); assert.deepEqual(f.activations, []);
  f.input.fire("select", source); assert.deepEqual(cancelled, [source]);
});
