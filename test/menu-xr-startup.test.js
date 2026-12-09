// @ts-check
// Source-only: real PlayCanvas resolution setter and counted canvas writes, no XR/GPU timing claim.
import test from "node:test";
import assert from "node:assert/strict";
import { GraphicsDevice, NullGraphicsDevice } from "playcanvas";
import { prepareXrResolution } from "../src/menu/xr-startup.js";

function fixture(layer = { framebufferWidth: 2048, framebufferHeight: 1024 }) {
  let width = 640, height = 480;
  const writes = [], events = [];
  const canvas = {
    get width() { return width; }, set width(value) { writes.push(["width", value]); width = value; },
    get height() { return height; }, set height(value) { writes.push(["height", value]); height = value; }
  };
  const device = new NullGraphicsDevice(canvas);
  assert.equal(device.setResolution, GraphicsDevice.prototype.setResolution);
  device.on("resizecanvas", (w, h) => events.push([w, h]));
  const app = { graphicsDevice: device, xr: { session: { renderState: { baseLayer: null } }, xrBridge: { presentationLayer: layer } } };
  return { app, device, canvas, writes, events };
}

test("genuine layer dimensions allocated before first frame; manager duplicate performs no writes", () => {
  const f = fixture(), original = f.device.setResolution;
  const result = prepareXrResolution(f.app);
  assert.equal(result.prepared, true);
  assert.deepEqual(f.writes, [["width", 2048], ["height", 1024]]);
  assert.deepEqual(f.events, [[2048, 1024]]);
  // Model only manager's repeated public setter call, not an XR frame/pose.
  f.device.setResolution(2048, 1024);
  assert.equal(f.writes.length, 2);
  assert.deepEqual(f.events, [[2048, 1024], [2048, 1024]], "native resize notification preserved despite omitted canvas assignments");
  f.device.setResolution(2200, 1100);
  assert.deepEqual(f.writes.slice(2), [["width", 2200], ["height", 1100]]);
  assert.deepEqual(f.events[2], [2200, 1100]);
  result.cleanup(); result.cleanup();
  assert.equal(f.device.setResolution, original);
  assert.equal(Object.hasOwn(f.device, "setResolution"), false);
  f.device.setResolution(2200, 1100);
  assert.equal(f.writes.length, 6, "cleanup restores even duplicate native setter behavior");
});

test("uses real session baseLayer fallback or actual layer width/height without guessing", () => {
  for (const bridge of [null, { width: 1800, height: 900 }]) {
    const f = fixture(bridge);
    f.app.xr.session.renderState.baseLayer = { framebufferWidth: 1500, framebufferHeight: 750 };
    const result = prepareXrResolution(f.app);
    assert.equal(result.prepared, true);
    assert.deepEqual(f.writes, [["width", bridge ? 1800 : 1500], ["height", bridge ? 900 : 750]]);
    result.cleanup();
  }
});

test("absent session or invalid actual dimensions neither resize nor install an adapter", () => {
  for (const layer of [null, {}, { framebufferWidth: 0, framebufferHeight: 1 }, { width: -1, height: 1 }, { width: 1.5, height: 2 }, { width: Infinity, height: 2 }, { width: "1024", height: 2 }, { width: 1024 }]) {
    const f = fixture(layer), original = f.device.setResolution;
    const result = prepareXrResolution(f.app);
    assert.equal(result.prepared, false); result.cleanup();
    assert.deepEqual(f.writes, []); assert.equal(f.device.setResolution, original);
  }
  const f = fixture(); f.app.xr.session = null;
  assert.equal(prepareXrResolution(f.app).prepared, false);
  assert.deepEqual(f.writes, []);
});

test("cleanup preserves own descriptor and never clobbers a newer owner's setter", () => {
  const f = fixture();
  const original = function (w, h) { return GraphicsDevice.prototype.setResolution.call(this, w, h); };
  Object.defineProperty(f.device, "setResolution", { value: original, writable: true, configurable: true, enumerable: false });
  const descriptor = Object.getOwnPropertyDescriptor(f.device, "setResolution");
  const result = prepareXrResolution(f.app); result.cleanup();
  assert.deepEqual(Object.getOwnPropertyDescriptor(f.device, "setResolution"), descriptor);
  const second = prepareXrResolution(f.app), otherOwner = () => {};
  f.device.setResolution = otherOwner; second.cleanup();
  assert.equal(f.device.setResolution, otherOwner);
});

test("delegates other receivers and context-loss calls; failed preparation restores original setter", () => {
  const f = fixture(), other = fixture(), result = prepareXrResolution(f.app);
  f.device.setResolution.call(other.device, 640, 480);
  assert.equal(other.writes.length, 2, "another receiver keeps original behavior");
  f.device.contextLost = true;
  f.device.setResolution(2048, 1024);
  assert.equal(f.writes.length, 4, "context-lost native path is not suppressed");
  result.cleanup();
  const broken = fixture(), failure = new Error("resize listener failure");
  const original = broken.device.setResolution;
  broken.device.on("resizecanvas", () => { throw failure; });
  assert.throws(() => prepareXrResolution(broken.app), error => error === failure);
  assert.equal(broken.device.setResolution, original);
  assert.equal(Object.hasOwn(broken.device, "setResolution"), false);
});

test("identical calls preserve native resize listener order, receiver and bookkeeping without duplicate assignments", () => {
  const optimized = fixture(), native = fixture(), observed = [], expected = [];
  for (const [f, records] of [[optimized, observed], [native, expected]]) {
    f.device.on("resizecanvas", function (w, h) { records.push([w, h, this === f.device, this.canvas.width, this.canvas.height]); });
  }
  const result = prepareXrResolution(optimized.app);
  native.device.setResolution(2048, 1024);
  for (const [w, h] of [[2048, 1024], [2048, 1024], [2200, 1100], [2200, 1100]]) {
    optimized.device.setResolution(w, h); native.device.setResolution(w, h);
  }
  assert.deepEqual(observed, expected);
  assert.deepEqual(optimized.events, native.events, "same public resize event sequence and arguments as actual PC setter");
  assert.equal(optimized.writes.length, 4, "two real size changes only");
  assert.equal(native.writes.length, 10, "native identical calls otherwise reassign both canvas dimensions");
  result.cleanup();
});

test("an existing app-owned setter keeps all its bookkeeping rather than partial native replay", () => {
  const f = fixture(); let calls = 0;
  const owned = function (w, h) { calls++; return GraphicsDevice.prototype.setResolution.call(this, w, h); };
  f.device.setResolution = owned;
  const result = prepareXrResolution(f.app);
  f.device.setResolution(2048, 1024);
  assert.equal(calls, 2, "custom bookkeeping executes for both public calls");
  assert.equal(f.writes.length, 4, "unknown custom setters are deliberately not optimized");
  assert.deepEqual(f.events, [[2048, 1024], [2048, 1024]]);
  result.cleanup(); assert.equal(f.device.setResolution, owned);
});
