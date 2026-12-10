// Source-only input contracts; no browser, renderer or kit motion is simulated.
import test from "node:test";
import assert from "node:assert/strict";
import { mountScrollInput } from "../src/menu/scroll-input.js";

// Node's EventTarget does not model DOM capture ordering. This fake dispatches
// capture listeners before native/bubble listeners, even when registered later.
class FakeEventTarget extends EventTarget {
  listeners = [];
  addEventListener(type, fn, options = false) {
    const capture = typeof options === "boolean" ? options : Boolean(options.capture);
    if (!this.listeners.some(l => l.type === type && l.fn === fn && l.capture === capture)) {
      this.listeners.push({ type, fn, capture, options });
    }
  }
  removeEventListener(type, fn, options = false) {
    const capture = typeof options === "boolean" ? options : Boolean(options.capture);
    this.listeners = this.listeners.filter(l => l.type !== type || l.fn !== fn || l.capture !== capture);
  }
  dispatchEvent(event) {
    let stopped = false;
    event.stopImmediatePropagation = () => { stopped = true; };
    for (const l of this.listeners.filter(l => l.type === event.type).sort((a, b) => Number(b.capture) - Number(a.capture))) {
      l.fn(event);
      if (stopped) break;
    }
    return !event.defaultPrevented;
  }
}

function emit(target, type, values = {}) {
  const event = new Event(type, { cancelable: true });
  Object.assign(event, {
    clientX: 60, clientY: 70, deltaX: 0, deltaY: 0, deltaMode: 0,
    shiftKey: false, ctrlKey: false, pointerId: 1, pointerType: "mouse", button: 0, isPrimary: true,
    ...values
  });
  target.dispatchEvent(event);
  return event;
}

function setup(t) {
  const win = new FakeEventTarget(), canvas = new FakeEventTarget();
  const captures = new Set(), updates = new Set(), changes = new Set(), destroys = [];
  const pointerValues = [], projections = [], rayCalls = [], rayProjections = [], calls = [];
  const interceptors = new Set(), selections = [];
  let regions = [];
  Object.assign(canvas, {
    ownerDocument: { defaultView: win }, style: { touchAction: "pan-y" }, clientHeight: 400,
    getBoundingClientRect: () => ({ left: 10, top: 20 }),
    setPointerCapture: id => captures.add(id), hasPointerCapture: id => captures.has(id),
    releasePointerCapture: id => captures.delete(id)
  });
  const menu = {
    hidden: false, destroyed: false,
    app: {
      graphicsDevice: { canvas }, xr: { input: { inputSources: [] } },
      on(name, fn) { assert.equal(name, "update"); updates.add(fn); },
      off(name, fn) { assert.equal(name, "update"); updates.delete(fn); }
    },
    xr: {
      active: false,
      onChange(fn) { changes.add(fn); return () => changes.delete(fn); },
      interceptSelect(handlers) { interceptors.add(handlers); return () => interceptors.delete(handlers); },
      ray(source) { rayCalls.push(source); return source.ray ?? null; }
    },
    hands: {
      setPointer(value) { pointerValues.push(value); },
      selectRay(x, y) { selections.push([x, y]); }
    },
    screenToDesign(x, y, depth) {
      projections.push({ x, y, depth });
      return { x: x * depth, y: y * depth };
    },
    rayToDesign(o, d, depth = 1) {
      rayProjections.push({ o, d, depth });
      return o.point ? { x: o.point.x * depth, y: o.point.y * depth } : null;
    },
    onDestroy(fn) { destroys.push(fn); }
  };
  const getRegions = received => { assert.equal(received, menu); return regions; };
  const mount = () => mountScrollInput(menu, getRegions);
  function region(name, axis = "y", viewports = [{ x: 0, y: 0, w: 200, h: 200 }], depth = 1, accepts = true) {
    return {
      name, axis, viewports, depth, owner: {},
      contains: (x, y) => viewports.some(v => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h),
      scrollBy(delta) { calls.push([name, delta]); return accepts; }
    };
  }
  t.after(() => { for (const fn of destroys) fn(); });
  return {
    menu, canvas, win, captures, updates, changes, destroys, pointerValues, projections, rayCalls, rayProjections, calls,
    interceptors, selections,
    selectHandlers() { assert.equal(interceptors.size, 1, "one native select interceptor is mounted"); return [...interceptors][0]; },
    region, mount, setRegions(value) { regions = value; },
    tick(dt) { for (const fn of updates) fn(dt); },
    changeXr() { for (const fn of changes) fn(); }
  };
}

function near(actual, expected) { assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`); }

// Native select interceptors receive the PlayCanvas source identity and world ray.
function selectRay(x = 50, y = 50) { return [{ point: { x, y } }, { z: -1 }]; }

test("Quest sticks prefer each live producer face inverse and never fall back on null", t => {
  const f = setup(t); f.menu.xr.active = true;
  const source = { gamepad: { mapping: "xr-standard", axes: [0, 0, 0, 1] }, ray: { o: { point: { x: 550, y: 50 } }, d: { z: -1 } } };
  const region = f.region("exact", "y", [{ x: 40, y: 40, w: 20, h: 20 }], 99);
  const inverseCalls = [];
  Object.defineProperty(region.owner, "root", { get() { assert.fail("host must not reconstruct the owner face"); } });
  region.rayToDesign = function(ray) {
    assert.equal(this, region); inverseCalls.push(ray);
    return { x: ray.origin.point.x - 500, y: ray.origin.point.y };
  };
  f.setRegions([region]); f.menu.app.xr.input.inputSources = [source]; f.mount(); f.tick(0.1);
  assert.deepEqual(f.calls, [["exact", 70]]);
  assert.equal(inverseCalls[0].origin, source.ray.o); assert.equal(inverseCalls[0].direction, source.ray.d);
  assert.deepEqual(f.rayProjections, [], "no depth-plane hit when producer method exists");
  region.rayToDesign = () => null; f.calls.length = 0; f.tick(0.1);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.rayProjections, [], "null inverse is authoritative");
  region.rayToDesign = () => ({ x: 50, y: 50 }); f.tick(0.1);
  assert.deepEqual(f.calls, [["exact", 70]], "do not cache the old inverse or its hit");
});

test("Quest trigger maps captured movement through the producer face even outside viewport bounds", t => {
  const f = setup(t); f.menu.xr.active = true;
  const region = f.region("exact", "y", [{ x: 40, y: 40, w: 20, h: 20 }], 99);
  let containsCalls = 0; const contains = region.contains;
  region.contains = (x, y) => { containsCalls++; return contains(x, y); };
  region.rayToDesign = ({ origin }) => ({ x: origin.point.x - 500, y: 100 - origin.point.y });
  f.setRegions([region]); f.mount(); const h = f.selectHandlers(), source = {};
  assert.equal(h.press(...selectRay(600, 50), source), false, "producer-mapped point must pass contains initially");
  assert.equal(h.press(...selectRay(550, 50), source), true);
  const initialContainsCalls = containsCalls;
  h.move(...selectRay(550, 56), source); h.move(...selectRay(550, 150), source);
  h.release(...selectRay(550, 150), source);
  assert.deepEqual(f.calls, [["exact", 6], ["exact", 94]], "use producer coordinates as-is; do not flip or reconstruct yaw");
  assert.equal(containsCalls, initialContainsCalls, "captured movement must not re-hit-test viewport bounds");
  assert.deepEqual(f.selections, []);
  assert.deepEqual(f.rayProjections.map(p => p.depth), [1], "native target mapping is separate and used only to preserve a possible click");
});

test("a null producer face hit rejects presses and cancels captured clicks without depth fallback", t => {
  const f = setup(t); f.menu.xr.active = true;
  const region = f.region("exact"); let hit = null;
  region.rayToDesign = () => hit;
  f.setRegions([region]); f.mount(); const h = f.selectHandlers(), source = {};
  assert.equal(h.press(...selectRay(), source), false); assert.deepEqual(f.rayProjections, []);
  hit = { x: 50, y: 50 }; assert.equal(h.press(...selectRay(), source), true);
  hit = null; h.move(...selectRay(), source);
  hit = { x: 50, y: 50 }; h.release(...selectRay(), source);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.selections, [], "reappearing plane cannot revive cancelled click");
  assert.equal(h.press(...selectRay(), source), true); hit = null; h.release(...selectRay(), source);
  assert.deepEqual(f.selections, [], "null on release is not a click");
  assert.deepEqual(f.rayProjections.map(p => p.depth), [1, 1], "only initial native-click mapping, never fallback region hits");
});

test("Quest trigger reserves only in-region presses and defers a no-drag click until release", t => {
  const f = setup(t); f.menu.xr.active = true;
  f.setRegions([f.region("y")]); f.mount();
  const h = f.selectHandlers(), source = { handedness: "left", inputSource: {} };
  assert.equal(h.press(...selectRay(500, 500), source), false, "ordinary outside selection remains native");
  h.move(...selectRay(50, 60), source); h.release(...selectRay(), source);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.selections, []);
  assert.equal(h.press(...selectRay(), source), true);
  assert.deepEqual(f.selections, [], "press cannot activate a button before drag recognition");
  h.move(...selectRay(90, 55), source);
  assert.deepEqual(f.calls, [], "off-axis motion and <6 design pixels do not drag");
  h.release(...selectRay(90, 55), source);
  assert.deepEqual(f.selections, [[50, 50]], "release activates the initial native ray hit, not the moved viewport coordinates");
  h.release(...selectRay(), source); assert.equal(f.selections.length, 1);
});

test("both Quest trigger drags track independent source starts and recognize six DESIGN pixels at depth", t => {
  const f = setup(t); f.menu.xr.active = true;
  const left = { handedness: "left", inputSource: {} }, right = { handedness: "right", inputSource: {} };
  f.setRegions([
    f.region("left-y", "y", [{ x: 0, y: 0, w: 100, h: 100 }]),
    f.region("right-x", "x", [{ x: 200, y: 0, w: 100, h: 100 }], 2)
  ]); f.mount(); const h = f.selectHandlers();
  assert.equal(h.press(...selectRay(50, 50), left), true);
  assert.equal(h.press(...selectRay(125, 25), right), true);
  h.move(...selectRay(127.5, 50), right);
  h.move(...selectRay(90, 55), left);
  assert.deepEqual(f.calls, []);
  h.move(...selectRay(128, 25), right); // 3 world-projection units = 6 design pixels.
  h.move(...selectRay(50, 56), left);
  h.move(...selectRay(130, 25), right);
  assert.deepEqual(f.calls, [["right-x", -6], ["left-y", -6], ["right-x", -4]]);
  h.release(...selectRay(130, 25), right); h.release(...selectRay(50, 56), left);
  assert.deepEqual(f.selections, [], "neither recognized drag activates a button");
});

test("Quest trigger drag bubbles a false boundary but suppresses activation even when all boundaries reject", t => {
  const f = setup(t); f.menu.xr.active = true;
  const source = { handedness: "right" };
  const inner = f.region("inner", "y", [{ x: 40, y: 40, w: 20, h: 20 }], 1, false);
  const outer = f.region("outer");
  f.setRegions([outer, inner]); f.mount(); const h = f.selectHandlers();
  assert.equal(h.press(...selectRay(), source), true);
  h.move(...selectRay(50, 60), source);
  assert.deepEqual(f.calls, [["inner", -10], ["outer", -10]]);
  h.release(...selectRay(50, 60), source); assert.deepEqual(f.selections, []);
  f.calls.length = 0; f.setRegions([inner]);
  assert.equal(h.press(...selectRay(), source), true);
  h.move(...selectRay(50, 56), source); h.release(...selectRay(50, 56), source);
  assert.deepEqual(f.calls, [["inner", -6]]);
  assert.deepEqual(f.selections, [], "recognized drag at a clamped boundary is not a click");
});

test("Quest trigger region removal and native cancellation never create a deferred click", t => {
  const f = setup(t); f.menu.xr.active = true;
  const source = { handedness: "left" }, region = f.region("old");
  f.setRegions([region]); f.mount(); const h = f.selectHandlers();
  assert.equal(h.press(...selectRay(), source), true);
  f.setRegions([f.region("replacement")]);
  h.release(...selectRay(), source);
  assert.deepEqual(f.selections, [], "same geometry on a new screen is not the original region");
  f.setRegions([region]); h.press(...selectRay(), source);
  f.setRegions([]); h.move(...selectRay(50, 70), source); h.release(...selectRay(), source);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.selections, []);
  f.setRegions([region]); h.press(...selectRay(), source); h.cancel(source);
  h.move(...selectRay(50, 70), source); h.release(...selectRay(), source);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.selections, []);
});

test("Quest XR changes clear both pending gestures and dispose unregisters the native interceptor", t => {
  const f = setup(t); f.menu.xr.active = true; f.setRegions([f.region("y")]);
  const handle = f.mount(), h = f.selectHandlers();
  const left = { handedness: "left" }, right = { handedness: "right" };
  h.press(...selectRay(), left); h.press(...selectRay(), right);
  f.menu.xr.active = false; f.changeXr(); f.menu.xr.active = true;
  for (const source of [left, right]) {
    h.move(...selectRay(50, 70), source); h.release(...selectRay(), source);
  }
  assert.deepEqual(f.calls, []); assert.deepEqual(f.selections, []);
  h.press(...selectRay(), left); handle.dispose();
  assert.equal(f.interceptors.size, 0);
  h.release(...selectRay(), left); assert.deepEqual(f.selections, [], "disposed pending click is cancelled");
  const replacement = f.mount(); assert.equal(f.interceptors.size, 1);
  handle.dispose(); assert.equal(f.interceptors.size, 1);
  replacement.dispose(); assert.equal(f.interceptors.size, 0);
});

test("live regions: smallest containing viewport wins; false bubbles and true consumes an axis once", t => {
  const f = setup(t);
  const outer = f.region("outer", "y", [{ x: 0, y: 0, w: 100, h: 100 }]);
  // A tiny viewport elsewhere must not make this large containing region win.
  const multi = f.region("multi", "y", [{ x: 0, y: 0, w: 300, h: 300 }, { x: 500, y: 500, w: 1, h: 1 }]);
  const inner = f.region("inner", "y", [{ x: 40, y: 40, w: 20, h: 20 }], 1, false);
  const rejected = f.region("contains-false", "y", [{ x: 49, y: 49, w: 2, h: 2 }]);
  rejected.contains = () => false;
  f.setRegions([multi, outer, inner, rejected]); f.mount();
  assert.equal(emit(f.canvas, "wheel", { deltaY: 10 }).defaultPrevented, true);
  assert.deepEqual(f.calls, [["inner", 10], ["outer", 10]]);
  f.calls.length = 0;
  f.setRegions([f.region("new-screen")]);
  emit(f.canvas, "wheel", { deltaY: 7 });
  assert.deepEqual(f.calls, [["new-screen", 7]], "screen changes are queried live");
  f.calls.length = 0;
  f.setRegions([]);
  assert.equal(emit(f.canvas, "wheel", { deltaY: 7 }).defaultPrevented, false);
  assert.deepEqual(f.calls, []);
});

test("wheel converts canvas-local CSS pixels at each region depth and preserves axis intent", t => {
  const f = setup(t);
  f.setRegions([f.region("x", "x", undefined, 2), f.region("y", "y", undefined, 3)]); f.mount();
  emit(f.canvas, "wheel", { deltaY: 4 });
  assert.deepEqual(f.calls, [["y", 12]], "ordinary vertical wheel never falls back to x");
  assert.deepEqual(f.projections[0], { x: 50, y: 50, depth: 2 });
  f.calls.length = 0;
  emit(f.canvas, "wheel", { deltaY: 4, shiftKey: true });
  assert.deepEqual(f.calls, [["x", 8]], "shift + vertical wheel routes only x");
  f.calls.length = 0;
  emit(f.canvas, "wheel", { deltaX: -2, deltaY: 5, shiftKey: true });
  assert.deepEqual(f.calls, [["x", -4], ["y", 15]], "explicit diagonal wheel keeps both axes");
});

test("wheel deltaMode converts lines to 16 CSS pixels and pages to canvas height", t => {
  const f = setup(t);
  f.setRegions([f.region("y", "y", undefined, 2)]); f.mount();
  emit(f.canvas, "wheel", { deltaY: -2, deltaMode: 1 });
  emit(f.canvas, "wheel", { deltaY: 0.5, deltaMode: 2 });
  assert.deepEqual(f.calls, [["y", -64], ["y", 400]]);
});

test("wheel leaves unconsumed input and browser pinch zoom alone", t => {
  const f = setup(t);
  f.setRegions([f.region("boundary", "y", undefined, 1, false)]); f.mount();
  assert.equal(emit(f.canvas, "wheel", { deltaY: 4 }).defaultPrevented, false);
  f.calls.length = 0;
  for (const values of [{ deltaY: 4, ctrlKey: true }, { deltaY: 0 }, { deltaY: NaN }, { deltaX: 5 }]) {
    assert.equal(emit(f.canvas, "wheel", values).defaultPrevented, false);
  }
  assert.deepEqual(f.calls, []);
});

test("drag recognizes six pixels on a scroll axis and capture suppresses click before native activation", t => {
  const f = setup(t); let activations = 0, sceneryDown = 0;
  // Register native activation first: insertion order alone cannot protect it.
  f.canvas.addEventListener("click", () => activations++);
  f.canvas.addEventListener("pointerdown", () => sceneryDown++);
  f.setRegions([f.region("y", "y", undefined, 2)]); f.mount();
  assert.equal(emit(f.canvas, "pointerdown").defaultPrevented, false);
  assert.equal(sceneryDown, 0);
  emit(f.canvas, "pointermove", { clientX: 90, clientY: 75 });
  assert.deepEqual(f.calls, []); assert.equal(f.captures.size, 0);
  const move = emit(f.canvas, "pointermove", { clientY: 76 });
  assert.equal(move.defaultPrevented, true);
  assert.deepEqual(f.calls, [["y", -12]]);
  assert.deepEqual(f.pointerValues, [null]); assert.ok(f.captures.has(1));
  emit(f.canvas, "pointermove", { clientY: 79 });
  assert.deepEqual(f.calls, [["y", -12], ["y", -6]], "subsequent movement is incremental");
  emit(f.win, "pointerup"); assert.equal(f.captures.size, 0);
  assert.equal(emit(f.canvas, "click").defaultPrevented, true);
  assert.equal(activations, 0);
  assert.equal(emit(f.canvas, "click").defaultPrevented, false);
  assert.equal(activations, 1, "suppression is one-shot");
});

test("no-drag click remains allowed; horizontal touch drag uses x threshold and pointer identity", t => {
  const f = setup(t); let activations = 0;
  f.canvas.addEventListener("click", () => activations++);
  f.setRegions([f.region("x", "x")]); f.mount();
  emit(f.canvas, "pointerdown"); emit(f.canvas, "pointermove", { clientX: 65, clientY: 95 });
  emit(f.win, "pointerup"); emit(f.canvas, "click");
  assert.equal(activations, 1); assert.deepEqual(f.calls, []);
  emit(f.canvas, "pointerdown", { pointerType: "touch", button: -1 });
  emit(f.canvas, "pointermove", { clientX: 70, pointerId: 2 });
  assert.deepEqual(f.calls, []);
  emit(f.canvas, "pointermove", { clientX: 66 });
  assert.deepEqual(f.calls, [["x", -6]]);
  emit(f.win, "pointerup", { pointerId: 2 }); assert.ok(f.captures.has(1));
  emit(f.win, "pointercancel"); assert.equal(f.captures.size, 0);
});

test("drag drops removed live regions and ignores secondary/nonprimary presses", t => {
  const f = setup(t);
  f.setRegions([f.region("old")]); f.mount();
  for (const values of [{ button: 2 }, { isPrimary: false }]) {
    emit(f.canvas, "pointerdown", values); emit(f.canvas, "pointermove", { clientY: 90 });
  }
  assert.deepEqual(f.calls, []);
  emit(f.canvas, "pointerdown");
  f.setRegions([f.region("replacement")]);
  emit(f.canvas, "pointermove", { clientY: 90 });
  assert.deepEqual(f.calls, [], "a removed region cannot scroll after its screen disappears");
  assert.equal(f.captures.size, 0);
});

test("hidden, destroyed and XR menus do not handle flat input", t => {
  const f = setup(t); f.setRegions([f.region("y")]); f.mount();
  for (const state of ["hidden", "destroyed", "xr"]) {
    f.menu.hidden = state === "hidden"; f.menu.destroyed = state === "destroyed"; f.menu.xr.active = state === "xr";
    assert.equal(emit(f.canvas, "wheel", { deltaY: 5 }).defaultPrevented, false);
    emit(f.canvas, "pointerdown"); emit(f.canvas, "pointermove", { clientY: 90 });
  }
  assert.deepEqual(f.calls, []);
});

test("blur, XR change and lost capture end gestures; dispose/remount restores listeners and touch action", t => {
  const f = setup(t); f.setRegions([f.region("y")]);
  const first = f.mount();
  assert.equal(f.canvas.style.touchAction, "none");
  assert.equal(f.updates.size, 1); assert.equal(f.changes.size, 1);
  for (const end of [() => emit(f.win, "blur"), () => f.changeXr(), () => emit(f.canvas, "lostpointercapture")]) {
    emit(f.canvas, "pointerdown"); emit(f.canvas, "pointermove", { clientY: 80 });
    end(); assert.equal(f.captures.size, 0);
    const count = f.calls.length;
    emit(f.canvas, "pointermove", { clientY: 90 }); assert.equal(f.calls.length, count);
  }
  const second = f.mount();
  assert.equal(f.updates.size, 1); assert.equal(f.changes.size, 1);
  first.dispose(); assert.equal(f.updates.size, 1, "stale dispose cannot remove replacement");
  emit(f.canvas, "pointerdown"); emit(f.canvas, "pointermove", { clientY: 80 });
  second.dispose(); second.dispose();
  assert.equal(f.captures.size, 0); assert.equal(f.updates.size, 0); assert.equal(f.changes.size, 0);
  assert.equal(f.canvas.listeners.length, 0); assert.equal(f.win.listeners.length, 0);
  assert.equal(f.canvas.style.touchAction, "pan-y");
  const count = f.calls.length;
  emit(f.canvas, "wheel", { deltaY: 10 }); f.tick(0.1);
  assert.equal(f.calls.length, count);
  f.mount(); f.menu.destroyed = true;
  for (const destroy of f.destroys) destroy();
  assert.equal(f.updates.size, 0); assert.equal(f.canvas.style.touchAction, "pan-y");
});

test("both Quest controllers use xr-standard axes 2/3 and their own native mapped rays", t => {
  const f = setup(t); f.menu.xr.active = true;
  const left = { handedness: "left", inputSource: {}, gamepad: { mapping: "xr-standard", axes: [1, -1, 0.6, -1] }, ray: { o: { point: { x: 25, y: 25 } }, d: { z: -1 } } };
  const right = { handedness: "right", inputSource: {}, gamepad: { mapping: "xr-standard", axes: [-1, 1, -1, 0.6] }, ray: { o: { point: { x: 125, y: 25 } }, d: { z: -1 } } };
  f.menu.app.xr.input.inputSources = [left, right];
  f.setRegions([
    f.region("left-x", "x", [{ x: 0, y: 0, w: 100, h: 100 }]),
    f.region("left-y", "y", [{ x: 0, y: 0, w: 100, h: 100 }]),
    f.region("right-x", "x", [{ x: 200, y: 0, w: 100, h: 100 }], 2),
    f.region("right-y", "y", [{ x: 200, y: 0, w: 100, h: 100 }], 2)
  ]); f.mount(); f.tick(0.1);
  assert.deepEqual(f.rayCalls, [left, right], "pass PlayCanvas sources, not raw inputSource identities");
  assert.deepEqual(f.calls.map(c => c[0]), ["left-x", "left-y", "right-x", "right-y"]);
  f.calls.forEach((c, i) => near(c[1], [35, -70, -70, 35][i]));
  assert.ok(f.rayProjections.some(p => p.o === left.ray.o && p.d === left.ray.d && p.depth === 1));
  assert.ok(f.rayProjections.some(p => p.o === right.ray.o && p.d === right.ray.d && p.depth === 2));
  assert.deepEqual(f.projections, [], "XR uses ray projection, not flat screen coordinates");
});

test("Quest deadzone, invalid mappings/poses and frame step clamp leave inactive input inert", t => {
  const f = setup(t); f.menu.xr.active = true; f.setRegions([f.region("y")]); f.mount();
  const source = axes => ({ gamepad: { mapping: "xr-standard", axes }, ray: { o: { point: { x: 50, y: 50 } }, d: {} } });
  f.menu.app.xr.input.inputSources = [
    source([1, 1, 0.2, -0.2]), source([1, 1, NaN, Infinity]), source([0, 1]),
    { ...source([0, 0, 0, 1]), gamepad: { mapping: "standard", axes: [0, 0, 0, 1] } },
    { gamepad: null }, { ...source([0, 0, 0, 1]), ray: null }
  ];
  f.tick(0.1); assert.deepEqual(f.calls, []);
  const live = source([0, 0, 0, 0.6]);
  f.menu.app.xr.input.inputSources = [live];
  f.tick(-1); assert.deepEqual(f.calls, []);
  f.tick(10); near(f.calls[0][1], 35);
  f.calls.length = 0; f.tick(0.02); near(f.calls[0][1], 7);
  for (const state of ["hidden", "destroyed", "flat"]) {
    f.calls.length = 0; f.menu.hidden = state === "hidden"; f.menu.destroyed = state === "destroyed"; f.menu.xr.active = state !== "flat";
    f.tick(0.1); assert.deepEqual(f.calls, []);
  }
});
