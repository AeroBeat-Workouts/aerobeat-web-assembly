// @ts-check
// Interactable verbs for the shared menu: small toys in the scenery, outside the menu targets.
// The runtime owns the input and its rules; a theme registers a verb on its scenery and only draws
// the result (onPop, onStroke, onLaunch). Version 1 knows three verbs:
//   - pop: point at an ambient object (a bubble) and select it; it pops once and stays disabled
//     until the theme re-arms it. A click or tap on it, a webcam wrist passing over it, or a VR
//     trigger/pinch press aimed at it.
//   - draw: hold select and drag across a declared surface (snow on the ground). Mouse press and
//     drag, touch drag, VR trigger/pinch held while the ray moves; a webcam wrist held still over
//     the surface for DRAW_DWELL_MS starts a stroke, moving draws, leaving or resting ends it.
//   - launch: select open sky (fireworks). A click or tap, a VR trigger/pinch press, or one webcam
//     wrist raised into the sky and held for LAUNCH_HOLD_MS. Rate limited.
// Rules (every input):
//   1. Menu targets always win: a pointer on a menu target never reaches a verb, and nothing inside
//      the menu band (the area the menu targets span, plus a wrist radius) ever starts a verb.
//   2. A stroke ends as soon as its pointer enters the menu band.
//   3. Resting wrists never start a verb. A webcam wrist that is already over a draw surface or the
//      sky when it appears (or verbs turn on) must leave it once; a verb needs one wrist, so both
//      wrists on the same surface or sky (arms hanging down onto the ground) start nothing; and a
//      drawing wrist that stays still for WRIST_REST_MS ends its stroke and must leave before drawing again.
//   4. Off during gameplay: the runtime pauses verbs while the menu is hidden (setHidden(true)),
//      exactly as popping already was.
//   5. Reduced motion does not change verbs; themes shorten their own effects (ctx.reduced).
// This module only does geometry and state. runtime.js turns mouse, touch, webcam wrists and VR
// rays into pointer samples ({x, y, o, d, onTarget, inBand}) and calls it.

/** Verb name -> highest version this client supports (the theme kit's `clientVerbs`). */
export const VERB_VERSIONS = Object.freeze({ pop: 1, draw: 1, launch: 1 });
/** A webcam wrist held still this long (ms) over a draw surface starts a stroke. */
export const DRAW_DWELL_MS = 300;
/** A webcam wrist raised into the sky and held this long (ms) launches. */
export const LAUNCH_HOLD_MS = 400;
/** A wrist that moves less than this (canvas px) counts as still. */
export const WRIST_STILL_PX = 24;
/** A wrist still for this long (ms) is resting: its stroke ends. */
export const WRIST_REST_MS = 2000;

/** @typedef {import("playcanvas").Vec3} Vec3 */
/** @typedef {Vec3 | readonly [number, number, number]} VecLike */
/**
 * One pointer position, prepared by the runtime: x/y in the same pixels as hands.js (canvas CSS px
 * on screens, design px in VR), its world ray (o, unit d), and whether it is on a menu target or
 * inside the menu band.
 * @typedef {{x: number, y: number, o: Vec3, d: Vec3, onTarget: boolean, inBand: boolean}} VerbPointer
 */
/** @typedef {{point: Vec3 | null}} PopHit */
/** @typedef {{phase: "start" | "move" | "end", point: Vec3, uv: [number, number]}} StrokeEvent */
/** @typedef {{direction: Vec3, point: Vec3}} LaunchEvent */
/**
 * @typedef {Object} DrawSurfaceOptions
 * @property {{point?: VecLike, normal?: VecLike}} [plane] The surface plane (world). `point` defaults to
 *   the entity's live world position, `normal` to up (0, 1, 0).
 * @property {number} [radius] A disc of this radius (m) around the point, or
 * @property {readonly [number, number]} [extent] a width x height rectangle (m): width along u, height along v.
 * @property {(e: StrokeEvent) => void} onStroke Stroke start, move and end, with the world point and
 *   its uv on the surface (0..1; u points east or right, v points north on a floor and up on a wall).
 */
/**
 * @typedef {Object} SkyLaunchOptions
 * @property {number} [minElevationDeg] Lowest sky elevation above the horizon (degrees), default 15.
 * @property {boolean} [excludeMenuBand] Must be true (the default): the sky never includes the menu band.
 * @property {number} [rateLimitMs] Minimum time between launches (ms), default 400.
 * @property {number} [distance] How far along the ray `point` is placed (m), default 30.
 * @property {(e: LaunchEvent) => void} onLaunch Called once per launch with the unit direction and a point on it.
 */

/**
 * @param {{pc: typeof import("playcanvas"), now?: () => number, paused?: () => boolean}} options
 *   now: clock in ms (tests); paused: verbs are off while it returns true (the runtime: the menu is
 *   hidden, which is how gameplay runs in the same scene).
 */
export function createVerbs({ pc, now = () => performance.now(), paused = () => false }) {
  const active = () => !paused();

  /** @param {VecLike} v */
  const vec = (v) => (Array.isArray(v) ? new pc.Vec3(v[0], v[1], v[2]) : new pc.Vec3().copy(/** @type {Vec3} */ (v)));
  /** @param {{enabled: boolean, removed: boolean}} r @param {unknown[]} list */
  const handle = (r, list) => ({
    get enabled() { return r.enabled; },
    set enabled(v) { r.enabled = Boolean(v); },
    remove() { r.removed = true; const i = list.indexOf(r); if (i >= 0) list.splice(i, 1); }
  });

  // ---------------------------------------------------------------------------------------------
  // pop (was ctx.addPoppable; unchanged behaviour)
  // ---------------------------------------------------------------------------------------------
  /** @typedef {{entity: import("playcanvas").Entity, radius: number, onPop: (hit: PopHit) => void, enabled: boolean, removed: boolean}} Poppable */
  /** @type {Poppable[]} */
  const poppables = [];
  /**
   * @param {import("playcanvas").Entity} entity World position = the bubble's centre.
   * @param {{radius: number, onPop: (hit: PopHit) => void}} options radius in metres
   */
  function addPoppable(entity, { radius, onPop }) {
    /** @type {Poppable} */
    const p = { entity, radius, onPop, enabled: true, removed: false };
    poppables.push(p);
    return handle(p, poppables);
  }
  const popC = new pc.Vec3(), popT = new pc.Vec3();
  /**
   * The nearest enabled poppable a ray passes through, and how far along the ray.
   * @param {Vec3} o @param {Vec3} d unit direction
   */
  function poppableOnRay(o, d) {
    /** @type {{p: Poppable, t: number} | null} */
    let best = null;
    for (const p of poppables) {
      if (!p.enabled || !p.entity.enabled) continue;
      popC.sub2(p.entity.getPosition(), o);
      const t = popC.dot(d);
      if (t <= 0) continue;
      const miss2 = popC.lengthSq() - t * t, r = p.radius;
      if (miss2 > r * r) continue;
      const tHit = t - Math.sqrt(r * r - miss2);
      if (!best || tHit < best.t) best = { p, t: tHit };
    }
    return best;
  }
  /** Pops the nearest poppable along a ray. @param {Vec3} o @param {Vec3} d @returns {boolean} whether one popped */
  function popAlong(o, d) {
    if (!active()) return false;
    const hit = poppableOnRay(o, d);
    if (!hit) return false;
    hit.p.enabled = false;
    hit.p.onPop({ point: popT.copy(d).mulScalar(hit.t).add(o).clone() });
    return true;
  }

  // ---------------------------------------------------------------------------------------------
  // draw
  // ---------------------------------------------------------------------------------------------
  /**
   * @typedef {{entity: import("playcanvas").Entity, point: Vec3 | null, normal: Vec3, u: Vec3, v: Vec3,
   *   radius: number, width: number, height: number, onStroke: (e: StrokeEvent) => void, enabled: boolean, removed: boolean}} Surface
   */
  /** @type {Surface[]} */
  const surfaces = [];
  /**
   * @param {import("playcanvas").Entity} entity The surface's visual (drawing stops while it is disabled).
   * @param {DrawSurfaceOptions} options
   */
  function addDrawSurface(entity, { plane = {}, radius, extent, onStroke }) {
    if (typeof onStroke !== "function") throw new TypeError("addDrawSurface needs onStroke");
    const hasRadius = typeof radius === "number" && radius > 0;
    const hasExtent = Array.isArray(extent) && extent.length === 2 && extent[0] > 0 && extent[1] > 0;
    if (hasRadius === hasExtent) throw new TypeError("addDrawSurface needs either radius > 0 or extent [width, height] > 0 (metres)");
    const normal = vec(plane.normal ?? [0, 1, 0]).normalize();
    // u: east on a floor, right on a wall; v = normal x u: north on a floor, up on a wall
    const ref = Math.abs(normal.y) < 0.9 ? new pc.Vec3(0, 1, 0) : new pc.Vec3(0, 0, -1);
    const u = new pc.Vec3().cross(ref, normal).normalize();
    const v = new pc.Vec3().cross(normal, u).normalize();
    /** @type {Surface} */
    const s = {
      entity, point: plane.point ? vec(plane.point) : null, normal, u, v,
      radius: hasRadius ? /** @type {number} */ (radius) : 0,
      width: hasExtent ? /** @type {readonly [number, number]} */ (extent)[0] : 0,
      height: hasExtent ? /** @type {readonly [number, number]} */ (extent)[1] : 0,
      onStroke, enabled: true, removed: false
    };
    surfaces.push(s);
    const h = handle(s, surfaces);
    return {
      get enabled() { return h.enabled; },
      set enabled(on) { h.enabled = on; if (!on) endStrokesOn(s); },
      remove() { endStrokesOn(s); h.remove(); }
    };
  }
  const sC = new pc.Vec3(), sR = new pc.Vec3();
  /**
   * Where a ray meets a surface, or null.
   * @param {Surface} s @param {Vec3} o @param {Vec3} d
   * @returns {{s: Surface, t: number, point: Vec3, uv: [number, number]} | null}
   */
  function surfaceHit(s, o, d) {
    if (!s.enabled || s.removed || !s.entity.enabled) return null;
    const c = s.point ?? sC.copy(s.entity.getPosition());
    const dn = d.dot(s.normal);
    if (Math.abs(dn) < 1e-6) return null;
    const t = sR.sub2(c, o).dot(s.normal) / dn;
    if (t <= 0) return null;
    const point = new pc.Vec3().copy(d).mulScalar(t).add(o);
    sR.sub2(point, c);
    const a = sR.dot(s.u), b = sR.dot(s.v);
    if (s.radius) {
      if (a * a + b * b > s.radius * s.radius) return null;
      return { s, t, point, uv: [a / (2 * s.radius) + 0.5, b / (2 * s.radius) + 0.5] };
    }
    if (Math.abs(a) > s.width / 2 || Math.abs(b) > s.height / 2) return null;
    return { s, t, point, uv: [a / s.width + 0.5, b / s.height + 0.5] };
  }
  /** The nearest draw surface under a pointer that may use verbs, or null. @param {VerbPointer} p */
  function surfaceAt(p) {
    if (p.onTarget || p.inBand) return null;
    /** @type {ReturnType<typeof surfaceHit>} */
    let best = null;
    for (const s of surfaces) { const h = surfaceHit(s, p.o, p.d); if (h && (!best || h.t < best.t)) best = h; }
    return best;
  }
  /** @typedef {{s: Surface, point: Vec3, uv: [number, number]}} Stroke */
  /** @param {NonNullable<ReturnType<typeof surfaceHit>>} h @returns {Stroke} */
  function startStroke(h) {
    h.s.onStroke({ phase: "start", point: h.point, uv: h.uv });
    return { s: h.s, point: h.point, uv: h.uv };
  }
  /** @param {Stroke} k @param {NonNullable<ReturnType<typeof surfaceHit>>} h */
  function moveStroke(k, h) {
    k.point = h.point; k.uv = h.uv;
    k.s.onStroke({ phase: "move", point: h.point, uv: h.uv });
  }
  /** @param {Stroke} k */
  const endStroke = (k) => k.s.onStroke({ phase: "end", point: k.point, uv: k.uv });

  // ---------------------------------------------------------------------------------------------
  // launch
  // ---------------------------------------------------------------------------------------------
  /** @typedef {{minSin: number, rateLimitMs: number, distance: number, onLaunch: (e: LaunchEvent) => void, last: number, enabled: boolean, removed: boolean}} Sky */
  /** @type {Sky[]} */
  const skies = [];
  /** @param {SkyLaunchOptions} options */
  function addSkyLaunch({ minElevationDeg = 15, excludeMenuBand = true, rateLimitMs = 400, distance = 30, onLaunch }) {
    if (typeof onLaunch !== "function") throw new TypeError("addSkyLaunch needs onLaunch");
    if (excludeMenuBand !== true) throw new TypeError("addSkyLaunch: the sky never includes the menu band (excludeMenuBand must be true)");
    /** @type {Sky} */
    const k = { minSin: Math.sin(minElevationDeg * Math.PI / 180), rateLimitMs, distance, onLaunch, last: -Infinity, enabled: true, removed: false };
    skies.push(k);
    return handle(k, skies);
  }
  /** The first enabled sky region a pointer is on (open sky: high enough, off the menu band). @param {VerbPointer} p */
  function skyAt(p) {
    if (p.onTarget || p.inBand) return null;
    return skies.find((k) => k.enabled && p.d.y >= k.minSin) ?? null;
  }
  /** @param {Sky} k @param {VerbPointer} p @returns {boolean} whether it launched (false: rate limited) */
  function launch(k, p) {
    const t = now();
    if (t - k.last < k.rateLimitMs) return false;
    k.last = t;
    const direction = new pc.Vec3().copy(p.d).normalize();
    k.onLaunch({ direction, point: new pc.Vec3().copy(direction).mulScalar(k.distance).add(p.o) });
    return true;
  }

  /**
   * How far along a ray its nearest verb is: a poppable or draw surface (metres), Infinity for open
   * sky, null for none. The VR press compares it with a hovered menu target (the nearer one wins).
   * @param {Vec3} o @param {Vec3} d unit direction
   */
  function nearestOnRay(o, d) {
    let t = poppableOnRay(o, d)?.t ?? Infinity;
    for (const s of surfaces) { const h = surfaceHit(s, o, d); if (h && h.t < t) t = h.t; }
    if (t < Infinity) return t;
    return skies.some((k) => k.enabled && d.y >= k.minSin) ? Infinity : null;
  }

  // ---------------------------------------------------------------------------------------------
  // Pressed pointers: mouse, touch, VR rays
  // ---------------------------------------------------------------------------------------------
  /** @type {Map<unknown, {stroke: Stroke | null, stroked: boolean}>} */
  const presses = new Map();
  let lastStroked = false;     // the press that just ended drew: its click does not launch
  /**
   * A press starts (mouse or touch down, VR trigger or pinch). On a draw surface it starts a
   * stroke; in VR on open sky it launches (mouse and touch launch on click instead).
   * @param {unknown} id pointer id (a pointerId key, or a VR input source) @param {VerbPointer} p @param {{launch?: boolean}} [o] launch: VR press
   */
  function press(id, p, { launch: launchNow = false } = {}) {
    release(id);
    lastStroked = false;
    if (!active() || p.onTarget || p.inBand || poppableOnRay(p.o, p.d)) return;
    const h = surfaceAt(p);
    if (h) { presses.set(id, { stroke: startStroke(h), stroked: true }); return; }
    presses.set(id, { stroke: null, stroked: false });
    if (launchNow) { const k = skyAt(p); if (k) launch(k, p); }
  }
  /** A pressed pointer moved: the stroke follows; entering the menu band or leaving the surface ends it. @param {unknown} id @param {VerbPointer} p */
  function move(id, p) {
    const r = presses.get(id);
    if (!r?.stroke) return;
    const h = active() && !p.onTarget && !p.inBand ? surfaceHit(r.stroke.s, p.o, p.d) : null;
    if (h) moveStroke(r.stroke, h);
    else { endStroke(r.stroke); r.stroke = null; }
  }
  /** A press ended. @param {unknown} id */
  function release(id) {
    const r = presses.get(id);
    if (!r) return;
    presses.delete(id);
    if (r.stroke) endStroke(r.stroke);
    lastStroked = r.stroked;
  }
  /**
   * A click or tap (after a mouse or touch press): pops what is under it, else launches on open sky.
   * A click that ended a stroke does neither.
   * @param {VerbPointer} p @returns {boolean} whether a verb took it
   */
  function click(p) {
    const stroked = lastStroked;
    lastStroked = false;
    if (!active() || p.onTarget || stroked) return false;
    if (popAlong(p.o, p.d)) return true;
    const k = skyAt(p);
    return k ? launch(k, p) : false;
  }

  // ---------------------------------------------------------------------------------------------
  // Webcam wrists (per frame)
  // ---------------------------------------------------------------------------------------------
  /**
   * where: the surface or sky the wrist is on; blocked: one it must leave before it can use it
   * (it was already there when it appeared or verbs turned on, it rested there, or it just launched);
   * since/ax/ay: when and where it settled on `where`; stillSince/sx/sy: the same while drawing.
   * @typedef {{seen: boolean, where: Surface | Sky | null, blocked: Surface | Sky | null, since: number, ax: number, ay: number,
   *   stroke: Stroke | null, stillSince: number, sx: number, sy: number}} WristState
   */
  /** @returns {WristState} */
  const wristState = () => ({ seen: false, where: null, blocked: null, since: 0, ax: 0, ay: 0, stroke: null, stillSince: 0, sx: 0, sy: 0 });
  /** @type {WristState[]} */
  const wristStates = [wristState(), wristState()];
  /**
   * Feeds the webcam wrists for this frame, athlete's left first (call every frame; null when the
   * camera is off). Pops stay separate: the runtime pops what a wrist passes over, as before.
   * @param {readonly (VerbPointer | null)[] | null} list
   */
  function wrists(list) {
    const on = active();
    const t = now();
    const ps = wristStates.map((_, i) => (on && list ? list[i] ?? null : null));
    const hs = ps.map((p) => (p ? surfaceAt(p) : null));
    const wheres = ps.map((p, i) => (p ? hs[i]?.s ?? skyAt(p) : null));
    wristStates.forEach((w, i) => {
      const p = ps[i];
      if (!p) { if (w.stroke) endStroke(w.stroke); Object.assign(w, wristState()); return; }
      const h = hs[i], where = wheres[i];
      if (!w.seen) { w.seen = true; w.blocked = where; }        // appeared (or verbs turned on) already there: resting
      if (w.blocked && w.blocked !== where) w.blocked = null;    // left it once: free again
      if (where !== w.where) { w.where = where; w.since = t; w.ax = p.x; w.ay = p.y; }
      if (w.stroke) {
        // moving draws; leaving the surface (or entering the menu band) or resting ends the stroke
        if (Math.hypot(p.x - w.sx, p.y - w.sy) > WRIST_STILL_PX) { w.stillSince = t; w.sx = p.x; w.sy = p.y; }
        if (h && h.s === w.stroke.s && t - w.stillSince < WRIST_REST_MS) { moveStroke(w.stroke, h); return; }
        endStroke(w.stroke); w.stroke = null;
        if (h) w.blocked = h.s;                                   // rested on it: leave before drawing again
        return;
      }
      if (!where || where === w.blocked) return;
      // one wrist: both wrists on the same surface or sky is not a gesture (both arms down, or both up)
      if (wheres[1 - i] === where) { w.since = t; w.ax = p.x; w.ay = p.y; return; }
      if (h) {
        // held still over the surface for DRAW_DWELL_MS starts a stroke
        if (Math.hypot(p.x - w.ax, p.y - w.ay) > WRIST_STILL_PX) { w.since = t; w.ax = p.x; w.ay = p.y; }
        if (t - w.since >= DRAW_DWELL_MS) { w.stroke = startStroke(h); w.stillSince = t; w.sx = p.x; w.sy = p.y; }
        return;
      }
      // raised into the sky and held there for LAUNCH_HOLD_MS launches, once per raise
      if (t - w.since >= LAUNCH_HOLD_MS && launch(/** @type {Sky} */ (where), p)) w.blocked = where;
    });
  }

  /** Ends every stroke on a surface (it was disabled or removed). @param {Surface} s */
  function endStrokesOn(s) {
    for (const r of presses.values()) if (r.stroke?.s === s) { endStroke(r.stroke); r.stroke = null; }
    for (const w of wristStates) if (w.stroke?.s === s) { endStroke(w.stroke); w.stroke = null; }
  }
  /** Ends every stroke and forgets every press and wrist hold. */
  function stopAll() {
    for (const id of [...presses.keys()]) release(id);
    lastStroked = false;
    for (const w of wristStates) { if (w.stroke) endStroke(w.stroke); Object.assign(w, wristState()); }
  }

  return {
    /** Verb name -> supported version (frozen). */
    supported: VERB_VERSIONS,
    addPoppable, addDrawSurface, addSkyLaunch,
    poppableOnRay, popAlong, nearestOnRay,
    press, move, release, click, wrists,
    /** Whether pointer `id` is pressed. @param {unknown} id */
    pressed: (id) => presses.has(id),
    /** Whether verbs respond now (not paused: the menu is not hidden). */
    get active() { return active(); },
    /** Probe hooks. */
    get poppables() { return poppables.map((p) => ({ entity: p.entity, radius: p.radius, enabled: p.enabled })); },
    get surfaces() { return surfaces.map((s) => ({ entity: s.entity, enabled: s.enabled, drawing: [...presses.values(), ...wristStates].some((r) => r.stroke?.s === s) })); },
    get skies() { return skies.map((k) => ({ enabled: k.enabled, last: k.last })); },
    /** Call when the runtime pauses verbs (hidden) so strokes end at once. */
    stopAll,
    destroy() { stopAll(); poppables.length = 0; surfaces.length = 0; skies.length = 0; }
  };
}
