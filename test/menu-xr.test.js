// @ts-check
// Menu VR handoff hooks (src/menu/xr.js): end({ restoreFlat: false }) leaves the camera where it is
// for a host that takes over, and runAfterSelect runs work inside the next WebXR "select" event
// (a user activation on Quest), so the host can start its own VR session from it.
import test from "node:test";
import assert from "node:assert/strict";
import { NullGraphicsDevice } from "playcanvas";
import { createXr } from "../src/menu/xr.js";
import { createXrContentWorkGate } from "../src/xr-content-work-gate.js";
import './menu-xr-trigger-edge.test.js';
import './menu-xr-hand-batch.test.js';
import './menu-xr-exit-forward.test.js';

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

/** @param {() => (() => void)} [onEntry] @param {() => void} [prepare] */
function fakeXr(onEntry, prepare) {
  /** @type {{inputSource: unknown}[]} */
  const sources = [];
  const input = Object.assign(emitter(), { inputSources: sources, _getByInputSource: (/** @type {unknown} */ s) => sources.find((x) => x.inputSource === s) ?? null,
    _addInputSource(/** @type {unknown} */ s) { if (!input._getByInputSource(s)) sources.push({ inputSource: s }); } });
  const session = new EventTarget();
  const xr = Object.assign(emitter(), {
    supported: true, input, session, active: false, type: 'immersive-vr',
    views: { list: [] }, xrBridge: { presentationLayer: { framebufferWidth: 2048, framebufferHeight: 1024 } },
    isAvailable: () => true,
    end(/** @type {(() => void) | undefined} */ cb) { xr.fire("end"); cb?.(); }
  });
  /** @type {string[]} */
  const ends = [];
  const pc = /** @type {typeof import("playcanvas")} */ (/** @type {unknown} */ ({ XRTYPE_VR: "immersive-vr", XRTYPE_AR: "immersive-ar", XRSPACE_LOCALFLOOR: "local-floor", XRSPACE_LOCAL: "local", Vec3: class { set() { return this; } }, Quat: class {}, Color: class {} }));
  const hands = /** @type {ReturnType<typeof import("../src/menu/hands.js").createHands>} */ (/** @type {unknown} */ ({ setRay() {} }));
  // Source-order fixture only: no browser, XR pose, GPU readiness or timing is simulated as proof.
  const log = [], requests = [];
  const device = new NullGraphicsDevice({ width: 640, height: 480 });
  const app = Object.assign(emitter(), { xr, graphicsDevice: device, drawLine() {}, render() { log.push("flat-render"); app.fire("postrender"); } });
  const camera = { startXr(type, space, { callback }) { log.push("request"); requests.push({ type, space, callback }); } };
  const api = createXr({
    pc, app: /** @type {import("playcanvas").AppBase} */ (/** @type {unknown} */ (app)),
    cam: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({ camera })), rig: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({})),

    hands, rayToDesign: () => null, onEntry, prepare,
    onStart: () => {}, onEnd: (restoreFlat) => { ends.push(restoreFlat ? "flat" : "kept"); }
  });
  return { xr, api, ends, session, app, device, log, requests };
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
  assert.deepEqual(log, ["flat"], "unknown source cannot consume pending work");
  const src = { inputSource: {} };
  xr.input.inputSources.push(src);
  xr.input.fire("select", src, {});
  assert.deepEqual(log, ["flat", "vr"]);
  xr.input.fire("select", src, {});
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

function startRequested(f) {
  f.xr.active = true;
  f.requests.at(-1).callback(null); // PC invokes callback before its public start event.
  f.xr.fire("start");
}
function renderRequested(f, frames = 2) {
  if (!f.xr.views.list.length) f.xr.views.list.push({});
  for (let i = 0; i < frames; i++) {
    f.xr.fire("update", { session: f.session });
    f.app.fire("postrender");
  }
}

test("real host render stays before request on the gesture stack; entry waits matching XR update plus render", async () => {
  const f = fakeXr(), original = f.device.setResolution;
  const entering = f.api.enter();
  assert.deepEqual(f.log, ["flat-render", "request"], "no await before native request");
  assert.equal(f.api.enter(), entering, "one in-flight entry, not another native request");
  let ready = false;
  entering.then(() => { ready = true; });
  startRequested(f);
  assert.deepEqual([f.device.canvas.width, f.device.canvas.height], [2048, 1024], "actual size prepared before any XR frame");
  assert.notEqual(f.device.setResolution, original);
  await Promise.resolve(); assert.equal(ready, false, "native session callback is not render readiness");
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "a stale flat render is not an XR render");
  f.xr.fire("update", { session: f.session }); // No real view yet.
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "an update without views is not ready");
  f.xr.views.list.push({});
  f.xr.fire("update", { session: new EventTarget() });
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "another session's update cannot satisfy entry");
  f.xr.fire("update", { session: f.session });
  await Promise.resolve(); assert.equal(ready, false, "native view acquisition alone is not a completed draw");
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "first real frame still protects startup from content");
  assert.equal(f.device.setResolution, original, "temporary setter restored at first genuine render");
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "extra renders cannot replace a second native update");
  f.xr.fire("update", { session: f.session });
  await Promise.resolve(); assert.equal(ready, false, "second update still needs its real render");
  f.app.fire("postrender");
  await entering; assert.equal(ready, true);
  f.api.destroy();
});

test("floor fallback preserves native request ordering and still waits for its real first render", async () => {
  const f = fakeXr(), entering = f.api.enter();
  assert.equal(f.requests[0].space, "local-floor");
  f.requests[0].callback(new Error("floor unavailable"));
  assert.equal(f.requests[1].space, "local");
  assert.deepEqual(f.log, ["flat-render", "request", "request"]);
  startRequested(f); renderRequested(f); await entering;
  assert.equal(f.api.space, "local"); f.api.destroy();
});

for (const action of ["end", "destroy", "native-end"]) test(`entry ${action} before first render rejects and restores native resolution setter`, async () => {
  const f = fakeXr(), original = f.device.setResolution, entering = f.api.enter();
  const rejected = assert.rejects(entering, /cancelled|destroyed|ended/);
  startRequested(f);
  assert.notEqual(f.device.setResolution, original);
  if (action === "end") await f.api.end();
  else if (action === "destroy") f.api.destroy();
  else f.xr.fire("end");
  await rejected;
  assert.equal(f.device.setResolution, original);
  f.app.fire("postrender"); assert.equal(f.api.active, false);
  f.api.destroy();
});

test("render preparation failure does not request XR or silently mark readiness", async () => {
  const f = fakeXr();
  f.app.render = () => { throw new Error("host draw failed"); };
  await assert.rejects(f.api.enter(), /host draw failed/);
  assert.equal(f.requests.length, 0);
  f.api.destroy();
});

test("cancelled request ignores late success and ends only that newly started session", async () => {
  const f = fakeXr(), entering = f.api.enter();
  const rejected = assert.rejects(entering, /cancelled/);
  await f.api.end(); await rejected;
  const original = f.device.setResolution;
  await assert.rejects(f.api.enter(), /still ending/, "do not overlap a cancelled but unsettled native request");
  let ended = 0;
  f.xr.end = () => { ended++; };
  f.xr.active = true; f.requests[0].callback(null);
  assert.equal(ended, 1);
  f.xr.fire("start"); // PC still fires start synchronously after callback, before async native end.
  assert.equal(f.api.active, false, "late cancelled success cannot re-enter the host");
  assert.equal(f.device.setResolution, original, "cancelled native start installs no adapter");
  f.xr.fire("end");
  const retry = f.api.enter();
  assert.equal(f.requests.length, 2, "fresh gesture may retry after genuine native cleanup");
  const rejectedRetry = assert.rejects(retry, /destroyed/);
  f.api.destroy(); await rejectedRetry;
});

test("context loss invalidates startup view; restoration still needs a fresh native update and real render", async () => {
  const f = fakeXr(), original = f.device.setResolution, entering = f.api.enter();
  let ready = false;
  entering.then(() => { ready = true; });
  startRequested(f);
  f.xr.views.list.push({}); f.xr.fire("update", { session: f.session });
  // Source-only device event sequence, not an actual GPU context-loss claim.
  f.device.contextLost = true; f.device.fire("devicelost");
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false);
  assert.notEqual(f.device.setResolution, original, "startup adapter retained until a valid restored draw");
  f.device.contextLost = false; f.device.fire("devicerestored");
  f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "pre-loss view cannot establish post-restore readiness");
  f.xr.fire("update", { session: f.session }); f.app.fire("postrender");
  await Promise.resolve(); assert.equal(ready, false, "restoration needs two fresh native frames");
  renderRequested(f, 1);
  await entering; assert.equal(ready, true);
  assert.equal(f.device.setResolution, original);
  f.api.destroy();
  assert.equal(f.device.hasEvent("devicelost"), false, "owned device listener removed on host disposal");
});

test("trusted entry holds content until two rendered native updates, including a reused XRFrame object", async () => {
  const gate = createXrContentWorkGate(); let releases = 0;
  const f = fakeXr(() => { f.log.push("hold"); const release = gate.hold(); return () => { releases++; release(); }; }, () => { f.log.push("available-prewarm"); });
  const entering = f.api.enter(); let contentRan = false;
  const content = gate.wait().then(() => { contentRan = true; });
  assert.deepEqual(f.log, ["hold", "available-prewarm", "flat-render", "request"]);
  assert.equal(f.api.enter(), entering, "duplicate entry does not acquire another hold");
  startRequested(f); f.xr.views.list.push({});
  const first = { session: f.session };
  f.xr.fire("update", first); f.app.fire("postrender");
  await Promise.resolve(); assert.equal(contentRan, false); assert.equal(releases, 0);
  f.app.fire("postrender"); f.app.fire("postrender");
  await Promise.resolve(); assert.equal(contentRan, false, "renders without a new native update cannot count twice");
  f.xr.fire("update", first);
  await Promise.resolve(); assert.equal(contentRan, false, "a reused frame's second native update still needs its render");
  f.app.fire("postrender");
  await Promise.all([entering, content]); assert.equal(contentRan, true); assert.equal(releases, 1);
  f.api.destroy(); assert.equal(releases, 1, "settled hold is not released twice");
});

for (const action of ["denial", "end", "destroy", "native-end", "render-failure", "prepare-failure"]) test(`content hold releases on entry ${action}`, async () => {
  const gate = createXrContentWorkGate(); let releases = 0;
  const f = fakeXr(() => { const release = gate.hold(); return () => { releases++; release(); }; }, () => { if (action === "prepare-failure") throw new Error("available prewarm failed"); });
  if (action === "render-failure") f.app.render = () => { throw new Error("draw failed"); };
  const entering = f.api.enter(), rejected = assert.rejects(entering);
  const waiting = gate.wait();
  if (action === "denial") {
    f.requests[0].callback(new Error("floor denied"));
    f.requests[1].callback(new Error("local denied"));
  } else if (action === "end") await f.api.end();
  else if (action === "destroy") f.api.destroy();
  else if (action === "native-end") { startRequested(f); f.xr.fire("end"); }
  await Promise.all([rejected, waiting]); assert.equal(releases, 1);
  f.api.destroy(); assert.equal(releases, 1);
});

// Native event/request fixtures below remain source-only; no real headset or GPU proof.
test('strict modes and independent AR availability never request a VR substitute', async () => {
  const f = fakeXr();
  assert.equal(f.api.available, true);
  assert.equal(f.api.isAvailable(), true);
  f.xr.fire('available', 'immersive-ar', false);
  assert.equal(f.api.arAvailable, false);
  assert.equal(f.api.isAvailable('ar'), false);
  assert.equal(f.api.available, true);
  await assert.rejects(f.api.enter('ar'), /AR is not available/);
  await assert.rejects(f.api.enter('immersive-ar'), /xr_mode_invalid/);
  assert.throws(() => f.api.isAvailable('invalid'), /xr_mode_invalid/);
  assert.equal(f.requests.length, 0);
  f.xr.fire('available', 'immersive-ar', true);
  f.xr.fire('available', 'immersive-vr', false);
  assert.equal(f.api.available, false);
  const entering = f.api.enter('ar');
  assert.equal(f.requests[0].type, 'immersive-ar');
  assert.equal(f.api.mode, null, 'request intent is not active mode');
  await assert.rejects(f.api.enter(), /xr_mode_mismatch|not available/);
  f.xr.type = 'immersive-ar'; f.session.environmentBlendMode = 'alpha-blend';
  startRequested(f); renderRequested(f); await entering;
  assert.equal(f.api.mode, 'ar');
  f.api.destroy(); assert.equal(f.api.mode, null);
});

test('the same trigger cannot start AR while native VR is still ending', async () => {
  const f = fakeXr();
  const vr = f.api.enter();
  startRequested(f); renderRequested(f); await vr;
  let finish;
  const end = f.xr.end.bind(f.xr);
  f.xr.end = callback => { finish = () => end(callback); };
  const exiting = f.api.exit();
  await assert.rejects(f.api.enter('ar'), /xr_mode_mismatch/);
  assert.equal(f.requests.length, 1, 'no overlapping camera.startXr');
  finish(); await exiting; f.api.destroy();
});

for (const auto of [false, true]) for (const next of [false, true]) {
  test(`AR suppresses only post-prewarm draws and restores exact flags ${auto}/${next}`, async () => {
    const f = fakeXr();
    f.app.autoRender = auto; f.app.renderNextFrame = next;
    const render = f.app.render;
    const entering = f.api.enter('ar');
    assert.deepEqual(f.log, ['flat-render', 'request']);
    assert.equal(f.app.autoRender, false); assert.equal(f.app.renderNextFrame, false);
    f.app.render(); assert.equal(f.log.length, 2, 'direct startup draws withheld');
    f.xr.type = 'immersive-ar'; f.session.environmentBlendMode = 'alpha-blend';
    startRequested(f);
    f.xr.views.list.push({});
    f.xr.fire('update', { session: {} });
    assert.notEqual(f.app.render, render, 'wrong-session update cannot lift draw guard');
    f.xr.fire('update', { session: f.session });
    assert.equal(f.app.render, render);
    assert.equal(f.app.autoRender, auto); assert.equal(f.app.renderNextFrame, next);
    assert.equal(f.api.starting, true, 'first views do not release content');
    f.app.fire('postrender');
    renderRequested(f, 1); await entering;
    assert.equal(f.api.starting, false);
    await f.api.end(); assert.equal(f.api.mode, null);
    // A new actual gesture, not an automatic AR-to-VR request chain.
    f.xr.views.list = []; f.xr.type = 'immersive-vr';
    const vr = f.api.enter();
    assert.equal(f.requests.at(-1).type, 'immersive-vr');
    assert.notEqual(f.app.render, render, 'reentry reinstalls guard despite prior views');
    startRequested(f); renderRequested(f); await vr;
    assert.equal(f.api.mode, 'vr');
    await assert.rejects(f.api.enter('ar'), /xr_mode_mismatch/);
    assert.equal(f.requests.length, 2);
    f.api.destroy();
  });
}

for (const [type, blend, error] of [
  ['immersive-vr', 'opaque', /xr_mode_mismatch/],
  ['immersive-ar', 'opaque', /xr_ar_blend_unsupported/],
  ['immersive-ar', undefined, /xr_ar_blend_unsupported/]
]) test(`AR rejects native ${type}/${blend} before publishing active state`, async () => {
  const f = fakeXr(), render = f.app.render;
  f.app.autoRender = false; f.app.renderNextFrame = true;
  const entering = f.api.enter('ar'), rejected = assert.rejects(entering, error);
  f.xr.type = type; f.session.environmentBlendMode = blend;
  let ended = 0;
  f.xr.end = () => { ended++; f.xr.fire('end'); };
  startRequested(f); await rejected;
  assert.equal(ended, 1); assert.equal(f.api.active, false); assert.equal(f.api.mode, null);
  assert.equal(f.app.render, render);
  assert.equal(f.app.autoRender, false); assert.equal(f.app.renderNextFrame, true);
  assert.equal(f.requests.length, 1);
  f.api.destroy();
});

for (const phase of ['hold', 'prepare', 'render']) test(`cancellation during synchronous ${phase} never issues a native AR request`, async () => {
  let releases = 0;
  const f = fakeXr(() => {
    if (phase === 'hold') f.api.end();
    return () => { releases++; };
  }, () => { if (phase === 'prepare') f.api.end(); });
  if (phase === 'render') f.app.render = () => { f.api.end(); };
  await assert.rejects(f.api.enter('ar'), /cancelled/);
  assert.equal(f.requests.length, 0); assert.equal(releases, 1);
  const retry = f.api.enter('ar'), rejected = assert.rejects(retry, /cancelled|destroyed/);
  f.api.destroy(); await rejected;
});

test('AR cancellation after first real render retains the two-frame gate and restores resolution', async () => {
  let releases = 0;
  const f = fakeXr(() => () => { releases++; }), original = f.device.setResolution;
  const entering = f.api.enter('ar'), rejected = assert.rejects(entering, /cancelled/);
  f.xr.type = 'immersive-ar'; f.session.environmentBlendMode = 'alpha-blend';
  startRequested(f); renderRequested(f, 1);
  assert.equal(f.api.starting, true); assert.equal(releases, 0);
  assert.equal(f.device.setResolution, original);
  await f.api.end(); await rejected;
  assert.equal(releases, 1); assert.equal(f.api.mode, null);
  f.api.destroy();
});

test('AR permission refusal is exact and never retries local space or VR', async () => {
  let releases = 0;
  const f = fakeXr(() => () => { releases++; }), render = f.app.render;
  const entering = f.api.enter('ar');
  const denied = new DOMException('user refused AR', 'NotAllowedError');
  f.requests[0].callback(denied);
  await assert.rejects(entering, error => error === denied);
  assert.equal(f.requests.length, 1); assert.equal(releases, 1);
  assert.equal(f.api.mode, null); assert.equal(f.app.render, render);
  f.api.destroy();
});

for (const stop of ['end', 'destroy', 'timeout']) test(`AR ${stop} before native callback restores guard and closes late success`, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let releases = 0;
  const f = fakeXr(() => () => { releases++; }), render = f.app.render;
  f.app.autoRender = true; f.app.renderNextFrame = true;
  const entering = f.api.enter('ar'), rejected = assert.rejects(entering, /cancelled|destroyed|timeout/);
  if (stop === 'end') await f.api.end();
  else if (stop === 'destroy') f.api.destroy();
  else t.mock.timers.tick(15000);
  await rejected;
  assert.equal(releases, 1); assert.equal(f.app.render, render);
  assert.equal(f.app.autoRender, true); assert.equal(f.app.renderNextFrame, true);
  if (stop !== 'destroy') await assert.rejects(f.api.enter('ar'), /still ending/);
  let ends = 0; f.xr.end = () => { ends++; };
  f.xr.type = 'immersive-ar'; f.session.environmentBlendMode = 'alpha-blend';
  startRequested(f);
  assert.equal(ends, 1); assert.equal(f.api.mode, null); assert.equal(f.api.active, false);
  f.xr.fire('end'); f.api.destroy();
});

test('AR timeout while awaiting first views ends native session and releases content once', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let releases = 0;
  const f = fakeXr(() => () => { releases++; }), render = f.app.render;
  const entering = f.api.enter('ar'), rejected = assert.rejects(entering, /timeout/);
  f.xr.type = 'immersive-ar'; f.session.environmentBlendMode = 'alpha-blend';
  startRequested(f);
  let ends = 0; f.xr.end = () => { ends++; f.xr.fire('end'); };
  t.mock.timers.tick(15000); await rejected;
  assert.equal(ends, 1); assert.equal(releases, 1);
  assert.equal(f.app.render, render); assert.equal(f.api.mode, null);
  f.api.destroy();
});

test("AR entry asks only for features AeroBeat uses (no hit-test/light-estimation spatial-data prompt)", () => {
  // PlayCanvas-shaped manager: createXr wraps its _onStartOptionsReady (where XrManager.start hands off the options).
  const calls = [];
  const xr = Object.assign(emitter(), { supported: true, isAvailable: () => true, input: emitter(), views: { list: [] },
    _onStartOptionsReady(type, space, o) { calls.push({ type, opt: [...o.optionalFeatures] }); } });
  const pc = /** @type {any} */ ({ XRTYPE_VR: "immersive-vr", XRTYPE_AR: "immersive-ar", XRSPACE_LOCALFLOOR: "local-floor", XRSPACE_LOCAL: "local", Vec3: class { set() { return this; } }, Quat: class {}, Color: class {} });
  const app = Object.assign(emitter(), { xr, graphicsDevice: new NullGraphicsDevice({ width: 64, height: 64 }), drawLine() {}, render() {} });
  createXr({ pc, app: /** @type {any} */ (app), cam: /** @type {any} */ ({ camera: {} }), rig: /** @type {any} */ ({}),
    hands: /** @type {any} */ ({ setRay() {} }), rayToDesign: () => null, drawRay() {}, onStart: () => {}, onEnd: () => {} });
  xr._onStartOptionsReady("immersive-ar", "local-floor", { requiredFeatures: ["local-floor"], optionalFeatures: ["light-estimation", "hit-test", "hand-tracking"] }, null);
  xr._onStartOptionsReady("immersive-vr", "local-floor", { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking"] }, null);
  assert.deepEqual(calls, [{ type: "immersive-ar", opt: ["hand-tracking"] }, { type: "immersive-vr", opt: ["hand-tracking"] }]);
});

test("the PlayCanvas hook the AR feature filter wraps still exists (fails loudly on an engine upgrade)", async () => {
  const pc = await import("playcanvas");
  assert.equal(typeof pc.XrManager.prototype._onStartOptionsReady, "function");
  assert.match(String(pc.XrManager.prototype.start), /_onStartOptionsReady/);
});

test("page layout is not measured while presenting, and is measured again on exit or destroy", async () => {
  for (const leave of ["exit", "destroy"]) {
    const { xr, api, device } = fakeXr();
    let reads = 0;
    device.canvas.getBoundingClientRect = () => { reads++; return { width: 320, height: 200 }; };
    device.updateClientRect();
    assert.equal(reads, 1);
    xr.fire("start");
    device.updateClientRect();
    assert.equal(reads, 1, "no layout read while presenting");
    // A real session ends after destroy() has removed the end listener.
    if (leave === "destroy") xr.end = () => {};
    if (leave === "exit") await api.exit(); else api.destroy();
    assert.ok(reads > 1, `${leave} refreshes the size`);
    const before = reads;
    device.updateClientRect();
    assert.equal(reads, before + 1, `${leave} restores the engine's own method`);
    assert.equal(device.clientRect.width, 320);
  }
});
