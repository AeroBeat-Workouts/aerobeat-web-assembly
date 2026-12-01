// @ts-check
// Interactable verbs (src/menu/verbs.js): pop (was ctx.addPoppable), draw and launch, with the
// runtime's rules: menu targets always win, the menu band never reaches a verb, a stroke ends when
// its pointer enters the band, resting wrists start nothing, and verbs are off while the menu is
// hidden (setHidden(true): gameplay plays in the same scene).
// The runtime (runtime.js) turns mouse, touch, webcam wrists and VR rays into the pointers used here.
import test from "node:test";
import assert from "node:assert/strict";
import { createVerbs, VERB_VERSIONS, DRAW_DWELL_MS, LAUNCH_HOLD_MS, WRIST_REST_MS } from "../src/menu/verbs.js";

/** The few PlayCanvas Vec3 methods verbs.js uses. */
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  /** @param {number} x @param {number} y @param {number} z */
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  /** @param {Vec3} v */
  copy(v) { return this.set(v.x, v.y, v.z); }
  clone() { return new Vec3(this.x, this.y, this.z); }
  /** @param {Vec3} v */
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
  /** @param {Vec3} a @param {Vec3} b */
  sub2(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  /** @param {number} k */
  mulScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); }
  /** @param {Vec3} v */
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lengthSq() { return this.dot(this); }
  normalize() { const l = Math.sqrt(this.lengthSq()) || 1; return this.mulScalar(1 / l); }
  /** @param {Vec3} a @param {Vec3} b */
  cross(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
}
const pc = /** @type {typeof import("playcanvas")} */ (/** @type {unknown} */ ({ Vec3 }));
/** @typedef {import("playcanvas").Entity} Entity */
/** @param {number} x @param {number} y @param {number} z @returns {Entity} */
const entity = (x, y, z) => /** @type {Entity} */ (/** @type {unknown} */ ({ enabled: true, getPosition: () => new Vec3(x, y, z) }));

const EYE = new Vec3(0, 1.6, 0);
/**
 * A pointer from the eye towards a world point, as the runtime builds it.
 * @param {[number, number, number]} at @param {{x?: number, y?: number, onTarget?: boolean, inBand?: boolean}} [o]
 */
function ptr(at, { x = 0, y = 0, onTarget = false, inBand = onTarget } = {}) {
  const d = new Vec3(...at).sub2(new Vec3(...at), EYE).normalize();
  return /** @type {import("../src/menu/verbs.js").VerbPointer} */ (/** @type {unknown} */ ({ x, y, o: EYE.clone(), d, onTarget, inBand }));
}
// Snow on the ground in front of the athlete: a 4 x 2 m patch centred 2.5 m ahead.
const SNOW = /** @type {[number, number, number]} */ ([0, 0, -2.5]);

function setup() {
  let t = 1000;
  let hidden = false;
  const verbs = createVerbs({ pc, now: () => t, paused: () => hidden });
  /** @type {{phase: string, uv: [number, number]}[]} */
  const strokes = [];
  /** @type {{direction: Vec3}[]} */
  const launches = [];
  const snow = verbs.addDrawSurface(entity(...SNOW), { extent: [4, 2], onStroke: (e) => strokes.push({ phase: e.phase, uv: e.uv }) });
  verbs.addSkyLaunch({ onLaunch: (e) => launches.push({ direction: /** @type {Vec3} */ (/** @type {unknown} */ (e.direction)) }) });
  return {
    verbs, strokes, launches, snow,
    phases: () => strokes.map((s) => s.phase),
    /** @param {number} ms */
    wait(ms) { t += ms; },
    /** @param {boolean} h */
    hide(h) { hidden = h; }
  };
}

test("supported is the frozen version map the theme kit reads as clientVerbs", () => {
  const { verbs } = setup();
  assert.deepEqual({ ...verbs.supported }, { pop: 1, draw: 1, launch: 1 });
  assert.equal(verbs.supported, VERB_VERSIONS);
  assert.ok(Object.isFrozen(verbs.supported));
});

test("mouse press and drag draws a stroke: start, move, end with surface uv", () => {
  const { verbs, phases, strokes, launches } = setup();
  verbs.press("p1", ptr([0, 0, -2.5]));
  verbs.move("p1", ptr([0.5, 0, -2.5]));
  verbs.move("p1", ptr([1, 0, -3]));
  verbs.release("p1");
  assert.deepEqual(phases(), ["start", "move", "move", "end"]);
  const [a, b, c] = strokes.map((s) => s.uv);
  assert.deepEqual(a.map((v) => +v.toFixed(3)), [0.5, 0.5], "the centre of the patch");
  assert.ok(b[0] > a[0] && Math.abs(b[1] - 0.5) < 1e-9, "east is +u");
  assert.ok(c[1] > b[1], "north (away from the athlete) is +v");
  assert.equal(verbs.click(ptr([1, 0, -3])), false, "the click that ends a drag does not launch or pop");
  assert.equal(launches.length, 0);
});

test("a stroke ends when its pointer leaves the surface; a radius surface works the same", () => {
  const { verbs, phases } = setup();
  verbs.press("p1", ptr([0, 0, -2.5]));
  verbs.move("p1", ptr([3, 0, -2.5]));               // off the 4 m wide patch
  verbs.move("p1", ptr([0, 0, -2.5]));               // back on: the stroke stays ended
  assert.deepEqual(phases(), ["start", "end"]);
  const disc = createVerbs({ pc });
  /** @type {string[]} */
  const log = [];
  disc.addDrawSurface(entity(0, 0, -2), { radius: 0.5, onStroke: (e) => log.push(e.phase) });
  disc.press("m", ptr([0.6, 0, -2]));                // outside the disc: nothing
  disc.press("m", ptr([0.2, 0, -2]));
  disc.release("m");
  assert.deepEqual(log, ["start", "end"]);
  assert.throws(() => disc.addDrawSurface(entity(0, 0, -2), { onStroke() {} }), /radius > 0 or extent/);
});

test("a stroke ends as soon as the pointer enters the menu band", () => {
  const { verbs, phases } = setup();
  verbs.press("p1", ptr([0, 0, -2.5]));
  verbs.move("p1", ptr([0.2, 0, -2.5]));
  verbs.move("p1", ptr([0.3, 0, -2.5], { inBand: true }));   // still over the snow, but on the menu band
  verbs.move("p1", ptr([0.4, 0, -2.5]));
  verbs.release("p1");
  assert.deepEqual(phases(), ["start", "move", "end"]);
});

test("a press inside the menu band or on a menu target never starts a stroke", () => {
  const { verbs, phases } = setup();
  verbs.press("p1", ptr([0, 0, -2.5], { inBand: true }));
  verbs.move("p1", ptr([0.5, 0, -2.5]));
  verbs.release("p1");
  verbs.press("p2", ptr([0, 0, -2.5], { onTarget: true }));
  verbs.release("p2");
  assert.deepEqual(phases(), []);
});

test("a click on open sky launches once, with a rate limit; low sky and the ground do not", () => {
  const { verbs, launches, wait } = setup();
  assert.equal(verbs.click(ptr([0, 10, -10])), true, "45 degrees up: open sky");
  assert.equal(launches.length, 1);
  const d = launches[0].direction;
  assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9 && d.y > 0, "a unit direction into the sky");
  assert.equal(verbs.click(ptr([1, 10, -10])), false, "rate limited (400 ms by default)");
  wait(400);
  assert.equal(verbs.click(ptr([1, 10, -10])), true);
  wait(400);
  assert.equal(verbs.click(ptr([0, 1.6 + 1, -10])), false, "about 6 degrees up: below minElevationDeg 15");
  assert.equal(verbs.click(ptr([0, 0, -10])), false, "the ground");
  assert.equal(launches.length, 2);
  assert.throws(() => verbs.addSkyLaunch({ excludeMenuBand: false, onLaunch() {} }), /never includes the menu band/);
});

test("a click on a menu target over open sky selects the target and does not launch (or pop)", () => {
  const { verbs, launches } = setup();
  /** @type {unknown[]} */
  const pops = [];
  verbs.addPoppable(entity(0, 11.6, -10), { radius: 1, onPop: (h) => pops.push(h) });
  assert.equal(verbs.click(ptr([0, 11.6, -10], { onTarget: true })), false);
  assert.equal(verbs.click(ptr([0, 20, -10], { inBand: true })), false, "the band around a target is not open sky either");
  assert.deepEqual([launches.length, pops.length], [0, 0]);
});

test("VR: a trigger or pinch press on open sky launches; held and moved over the surface it draws", () => {
  const { verbs, launches, phases } = setup();
  const right = {};
  verbs.press(right, ptr([0, 10, -10]), { launch: true });
  assert.equal(launches.length, 1, "press on open sky launches at once");
  verbs.release(right);
  verbs.press(right, ptr([0, 0, -2.5]), { launch: true });
  verbs.move(right, ptr([0.5, 0, -2.5]));
  verbs.release(right);
  assert.deepEqual(phases(), ["start", "move", "end"]);
  assert.equal(launches.length, 1);
});

test("addPoppable is unchanged: nearest along the ray pops once with its point, then stays disabled until re-armed", () => {
  const verbs = createVerbs({ pc });
  /** @type {string[]} */
  const log = [];
  /** @type {Vec3[]} */
  const points = [];
  const near = verbs.addPoppable(entity(0, 1.6, -3), { radius: 0.5, onPop: (h) => { log.push("near"); points.push(/** @type {Vec3} */ (/** @type {unknown} */ (h.point))); } });
  verbs.addPoppable(entity(0, 1.6, -6), { radius: 0.5, onPop: () => log.push("far") });
  const ahead = ptr([0, 1.6, -10]);
  assert.equal(verbs.poppableOnRay(ahead.o, ahead.d)?.t, 2.5, "distance to the near bubble's surface");
  assert.equal(verbs.click(ahead), true);
  assert.deepEqual(log, ["near"]);
  assert.ok(Math.abs(points[0].z + 2.5) < 1e-9, "onPop gets the point on the bubble");
  assert.equal(near.enabled, false);
  assert.equal(verbs.click(ahead), true, "the next one along the ray");
  assert.equal(verbs.click(ahead), false, "nothing left");
  near.enabled = true;
  assert.equal(verbs.click(ahead), true);
  assert.deepEqual(log, ["near", "far", "near"]);
  near.remove();
  assert.equal(verbs.poppables.length, 1);
  assert.equal(verbs.click(ptr([0, 1.6, -3], { onTarget: true })), false, "a menu target in front wins");
  const fake = createVerbs({ pc });
  fake.addPoppable(entity(0, 1.6, -3), { radius: 0.5, onPop: () => log.push("again") });
  assert.equal(fake.popAlong(ahead.o, ahead.d), true, "popAlong (webcam wrists and VR presses) pops too");
});

test("a bubble in front of the sky pops instead of launching; a press on a bubble starts no stroke", () => {
  const { verbs, launches, phases } = setup();
  /** @type {string[]} */
  const pops = [];
  verbs.addPoppable(entity(0, 6.6, -5), { radius: 1, onPop: () => pops.push("pop") });
  verbs.addPoppable(entity(0, 0, -2.5), { radius: 0.3, onPop: () => pops.push("snowball") });
  assert.equal(verbs.click(ptr([0, 6.6, -5])), true);
  verbs.press("p1", ptr([0, 0, -2.5]));
  verbs.release("p1");
  assert.equal(verbs.click(ptr([0, 0, -2.5])), true);
  assert.deepEqual([pops, launches.length, phases()], [["pop", "snowball"], 0, []]);
});

test("off during gameplay: while the menu is hidden no verb responds and strokes end; back on after", () => {
  const { verbs, launches, phases, wait, hide } = setup();
  /** @type {string[]} */
  const pops = [];
  verbs.addPoppable(entity(0, 1.6, -3), { radius: 0.5, onPop: () => pops.push("pop") });
  verbs.press("p1", ptr([0, 0, -2.5]));
  hide(true);                                          // setHidden(true): gameplay starts in the scene
  assert.equal(verbs.active, false);
  verbs.stopAll();                                     // the runtime does this each frame while paused
  assert.deepEqual(phases(), ["start", "end"], "the stroke in progress ends");
  verbs.move("p1", ptr([0.5, 0, -2.5]));
  verbs.press("p2", ptr([0, 0, -2.5]));
  verbs.press("vr", ptr([0, 10, -10]), { launch: true });
  assert.equal(verbs.click(ptr([0, 10, -10])), false, "no launch");
  assert.equal(verbs.click(ptr([0, 1.6, -10])), false, "no pop");
  assert.equal(verbs.popAlong(EYE, new Vec3(0, 0, -1)), false);
  for (let i = 0; i < 20; i++) { verbs.wrists([ptr([0, 10, -10], { x: 100, y: 100 }), null]); wait(50); }
  assert.deepEqual([phases().length, launches.length, pops.length], [2, 0, 0]);
  hide(false);
  assert.equal(verbs.active, true);
  assert.equal(verbs.click(ptr([0, 10, -10])), true, "back on after the song");
  assert.equal(verbs.click(ptr([0, 1.6, -10])), true);
  assert.equal("reduced" in verbs, false, "reduced motion is not a verb switch: themes shorten effects (ctx.reduced)");
});

test("VR press: nearestOnRay gives the nearest verb (bubble or surface), Infinity for open sky, null for none", () => {
  const { verbs } = setup();
  verbs.addPoppable(entity(0, 1.6, -3), { radius: 0.5, onPop() {} });
  const ahead = ptr([0, 1.6, -10]);
  assert.equal(verbs.nearestOnRay(ahead.o, ahead.d), 2.5, "the bubble 2.5 m away (a hovered target nearer than that wins)");
  const down = ptr([0, 0, -2.5]);
  assert.ok(Math.abs(/** @type {number} */ (verbs.nearestOnRay(down.o, down.d)) - Math.hypot(1.6, 2.5)) < 1e-9, "the snow");
  const up = ptr([0, 10, -10]);
  assert.equal(verbs.nearestOnRay(up.o, up.d), Infinity, "open sky: any hovered target is nearer");
  const low = ptr([5, 1.6, -10]);
  assert.equal(verbs.nearestOnRay(low.o, low.d), null, "nothing: the press is the menu's");
});

test("webcam: one wrist held still 300 ms over the surface starts a stroke, moving draws, leaving ends it", () => {
  const { verbs, phases, wait } = setup();
  const snowAt = (/** @type {number} */ dx) => ptr([dx, 0, -2.5], { x: 800 + dx * 200, y: 900 });
  verbs.wrists([null, null]);
  verbs.wrists([ptr([3, 0, -2.5], { x: 1400, y: 900 }), null]);      // off the snow
  wait(50);
  verbs.wrists([snowAt(0), null]);                                    // arrives over the snow
  wait(DRAW_DWELL_MS - 50);
  verbs.wrists([snowAt(0.05), null]);
  assert.deepEqual(phases(), [], "not yet held 300 ms");
  wait(60);
  verbs.wrists([snowAt(0.05), null]);
  assert.deepEqual(phases(), ["start"]);
  for (const dx of [0.3, 0.6, 0.9]) { wait(33); verbs.wrists([snowAt(dx), null]); }
  wait(33);
  verbs.wrists([ptr([3, 0, -2.5], { x: 1400, y: 900 }), null]);       // leaves the surface
  assert.deepEqual(phases(), ["start", "move", "move", "move", "end"]);
});

test("webcam: entering the menu band or resting ends a stroke; the wrist must leave before drawing again", () => {
  const { verbs, phases, wait } = setup();
  const snowAt = (/** @type {number} */ dx, inBand = false) => ptr([dx, 0, -2.5], { x: 800 + dx * 200, y: 900, inBand });
  verbs.wrists([ptr([3, 0, -2.5], { x: 1400, y: 900 }), null]);
  verbs.wrists([snowAt(0), null]); wait(DRAW_DWELL_MS); verbs.wrists([snowAt(0), null]);
  wait(33); verbs.wrists([snowAt(0.5, true), null]);                  // into the menu band
  assert.deepEqual(phases(), ["start", "end"]);
  // back on the snow: a fresh dwell, then resting (still for WRIST_REST_MS) ends it
  wait(33); verbs.wrists([snowAt(0.5), null]);
  wait(DRAW_DWELL_MS); verbs.wrists([snowAt(0.5), null]);
  assert.deepEqual(phases(), ["start", "end", "start"]);
  for (let ms = 0; ms <= WRIST_REST_MS; ms += 100) { wait(100); verbs.wrists([snowAt(0.5), null]); }
  assert.equal(phases().at(-1), "end", "resting ends the stroke");
  const n = phases().length;
  for (let ms = 0; ms < 1000; ms += 100) { wait(100); verbs.wrists([snowAt(0.6), null]); }
  assert.equal(phases().length, n, "a resting wrist never starts a verb until it leaves once");
});

test("webcam: resting wrists never start a verb", () => {
  const { verbs, phases, launches, wait } = setup();
  const snow = ptr([0, 0, -2.5], { x: 800, y: 900 });
  // a wrist that appears already over the snow (arms hanging down) does nothing however long it stays
  for (let ms = 0; ms < 2000; ms += 100) { verbs.wrists([snow, null]); wait(100); }
  // both wrists on the snow, after moving there, is not a one-wrist gesture
  verbs.wrists([null, null]);
  verbs.wrists([ptr([3, 0, -2.5], { x: 1400, y: 900 }), ptr([-3, 0, -2.5], { x: 200, y: 900 })]);
  for (let ms = 0; ms < 2000; ms += 100) { wait(100); verbs.wrists([snow, ptr([0.2, 0, -2.5], { x: 840, y: 900 })]); }
  // both wrists raised into the sky is not a launch either
  for (let ms = 0; ms < 2000; ms += 100) { wait(100); verbs.wrists([ptr([-1, 10, -10], { x: 600, y: 50 }), ptr([1, 10, -10], { x: 1000, y: 50 })]); }
  assert.deepEqual([phases(), launches.length], [[], 0]);
});

test("webcam: one wrist raised into the sky and held 400 ms launches once per raise", () => {
  const { verbs, launches, wait } = setup();
  const low = ptr([0.5, 1.6, -10], { x: 900, y: 500 });
  const sky = ptr([0.5, 10, -10], { x: 900, y: 60 });
  verbs.wrists([low, null]);
  wait(33); verbs.wrists([sky, null]);
  wait(LAUNCH_HOLD_MS - 50); verbs.wrists([sky, null]);
  assert.equal(launches.length, 0, "not held long enough");
  wait(60); verbs.wrists([sky, null]);
  assert.equal(launches.length, 1);
  for (let ms = 0; ms < 2000; ms += 100) { wait(100); verbs.wrists([sky, null]); }
  assert.equal(launches.length, 1, "held up there: once per raise");
  verbs.wrists([low, null]);
  wait(33); verbs.wrists([sky, null]); wait(LAUNCH_HOLD_MS); verbs.wrists([sky, null]);
  assert.equal(launches.length, 2, "lower and raise again to launch again");
  wait(33); verbs.wrists([low, null]); wait(33); verbs.wrists([ptr([0.5, 10, -10], { x: 900, y: 60, inBand: true }), null]);
  wait(LAUNCH_HOLD_MS * 2); verbs.wrists([ptr([0.5, 10, -10], { x: 900, y: 60, inBand: true }), null]);
  assert.equal(launches.length, 2, "never from the menu band");
});

test("disabling or removing a surface ends its stroke; destroy ends everything", () => {
  const { verbs, phases, snow } = setup();
  verbs.press("p1", ptr([0, 0, -2.5]));
  snow.enabled = false;
  assert.deepEqual(phases(), ["start", "end"]);
  verbs.move("p1", ptr([0.2, 0, -2.5]));
  verbs.press("p1", ptr([0, 0, -2.5]));
  assert.deepEqual(phases(), ["start", "end"], "a disabled surface does not draw");
  snow.enabled = true;
  verbs.press("p1", ptr([0, 0, -2.5]));
  snow.remove();
  verbs.press("p2", ptr([0, 0, -2.5]));
  assert.deepEqual(phases(), ["start", "end", "start", "end"]);
  verbs.destroy();
  assert.deepEqual([verbs.poppables.length, verbs.surfaces.length, verbs.skies.length], [0, 0, 0]);
});
