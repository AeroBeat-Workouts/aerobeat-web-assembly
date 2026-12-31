// @ts-check
// Interactable verbs for the shared menu: small toys in the scenery, outside the menu targets.
// The runtime owns the input and its rules; a theme registers a verb on its scenery and only draws
// the result (onPop, onStroke, onLaunch, onSpin). Version 1 knows four verbs:
//   - pop: point at an ambient object (a bubble) and select it; it pops once and stays disabled
//     until the theme re-arms it. A click or tap on it, a webcam wrist passing over it, or a VR
//     trigger/pinch press aimed at it.
//   - draw: hold select and drag across a declared surface (snow on the ground). Mouse press and
//     drag, touch drag, VR trigger/pinch held while the ray moves; a webcam wrist held still over
//     the surface for DRAW_DWELL_MS starts a stroke, moving draws, leaving or resting ends it.
//   - launch: select open sky (fireworks). A click or tap, a VR trigger/pinch press, or one webcam
//     wrist raised into the sky and held for LAUNCH_HOLD_MS. Rate limited.
//   - spin: grab a floating object (a sphere of `radius` around the entity) and flick it; the
//     runtime turns the entity itself and it keeps spinning, slowing with `friction`. Mouse or touch
//     press on it, drag, let go (the flick is the last SPIN_FLICK_MS of motion); a webcam wrist
//     swiping across it; a VR squeeze (grip) on it, move, let go. onRelease fires when the grab ends.
// Rules (every input):
//   1. Menu targets always win: a pointer on a menu target never reaches a verb, and nothing inside
//      the menu band (the area the menu targets span, plus a wrist radius) ever starts a verb.
//   2. A stroke ends as soon as its pointer enters the menu band.
//   3. Resting wrists never start a verb. A webcam wrist that is already over a draw surface, the
//      sky or a spinnable when it appears (or verbs turn on) must leave it once; a verb needs one wrist, so both
//      wrists on the same surface or sky (arms hanging down onto the ground) start nothing; and a
//      drawing (or spinning) wrist that stays still for WRIST_REST_MS ends its stroke (or grab) and
//      must leave before using it again.
//   4. Off during gameplay: the runtime pauses verbs while the menu is hidden (setHidden(true)),
//      exactly as popping already was, or while the host's song is playing in a visible menu
//      (createMenu verbsPaused); strokes and grabs in progress end.
//   5. Reduced motion does not change verbs; themes shorten their own effects (ctx.reduced).
// This module only does geometry and state. runtime.js turns mouse, touch, webcam wrists and VR
// rays into pointer samples ({x, y, o, d, onTarget, inBand}) and calls it.

/** Verb name -> highest version this client supports (the theme kit's `clientVerbs`). */
export const VERB_VERSIONS = Object.freeze({ pop: 1, draw: 2, launch: 1, spin: 1 });
/** A webcam wrist held still this long (ms) over a draw surface starts a stroke. */
export const DRAW_DWELL_MS = 300;
/** A webcam wrist raised into the sky and held this long (ms) launches. */
export const LAUNCH_HOLD_MS = 400;
/** A wrist that moves less than this (canvas px) counts as still. */
export const WRIST_STILL_PX = 24;
/** A wrist still for this long (ms) is resting: its stroke ends. */
export const WRIST_REST_MS = 2000;
/** A spin's angular velocity comes from this much (ms) of the latest pointer motion. */
export const SPIN_FLICK_MS = 80;
/** The fastest spin (rad/s): a wild flick is clamped to this. */
export const SPIN_MAX_RAD_S = 12;

/** @typedef {import("playcanvas").Vec3} Vec3 */
/** @typedef {Vec3 | readonly [number, number, number]} VecLike */
/**
 * One pointer position, prepared by the runtime: x/y in the same pixels as hands.js (canvas CSS px
 * on screens, design px in VR), its world ray (o, unit d), and whether it is on a menu target or
 * inside the menu band; t: when it was there (ms, the `now` clock; a pointer event's timeStamp), else now.
 * @typedef {{x: number, y: number, o: Vec3, d: Vec3, onTarget: boolean, inBand: boolean, endpoint?: Vec3, grip?: Vec3, t?: number}} VerbPointer
 */
/** @typedef {{point: Vec3 | null}} PopHit */
/** @typedef {{phase: "start" | "move" | "end", point: Vec3, uv: [number, number], grip?: Vec3}} StrokeEvent */
/** @typedef {{direction: Vec3, point: Vec3}} LaunchEvent */
/** @typedef {{angularVelocity: Vec3}} SpinEvent angular velocity in rad/s about world axes (a copy) */
/**
 * @typedef {Object} SpinOptions
 * @property {number} radius The grab sphere around the entity's world position (m).
 * @property {"y" | "free"} [axis] "y" (default): it turns about the world up axis only; "free": any axis.
 * @property {number} [friction] Exponential slow-down per second after release, default 2 (0: spins forever).
 * @property {(e: SpinEvent) => void} [onSpin] Each time input sets the spin: while grabbed and on release.
 * @property {(e: SpinEvent) => void} [onRelease] Once when a grab ends, with the spin it leaves.
 */
/**
 * @typedef {Object} DrawSurfaceOptions
 * @property {{point?: VecLike, normal?: VecLike}} [plane] The surface plane (world). `point` defaults to
 *   the entity's live world position, `normal` to up (0, 1, 0).
 * @property {'ray-endpoint'} [vr] Use grip at the beam tip instead of trigger on the plane.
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
    const sp = spinnableOnRay(o, d);
    if (sp && sp.t < hit.t) return false;      // a spinnable in front hides it
    hit.p.enabled = false;
    hit.p.onPop({ point: popT.copy(d).mulScalar(hit.t).add(o).clone() });
    return true;
  }

  // ---------------------------------------------------------------------------------------------
  // draw
  // ---------------------------------------------------------------------------------------------
  /**
   * @typedef {{entity: import("playcanvas").Entity, point: Vec3 | null, normal: Vec3, u: Vec3, v: Vec3,
   *   endpoint: boolean, radius: number, width: number, height: number, onStroke: (e: StrokeEvent) => void, enabled: boolean, removed: boolean}} Surface
   */
  /** @type {Surface[]} */
  const surfaces = [];
  /**
   * @param {import("playcanvas").Entity} entity The surface's visual (drawing stops while it is disabled).
   * @param {DrawSurfaceOptions} options
   */
  function addDrawSurface(entity, { plane = {}, radius, extent, vr, onStroke }) {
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
      entity, endpoint: vr === 'ray-endpoint', point: plane.point ? vec(plane.point) : null, normal, u, v,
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
  function surfaceAt(p, trigger = false) {
    if (p.onTarget || p.inBand) return null;
    /** @type {ReturnType<typeof surfaceHit>} */
    let best = null;
    for (const s of surfaces) { if (trigger && s.endpoint) continue; const h = surfaceHit(s, p.o, p.d); if (h && (!best || h.t < best.t)) best = h; }
    return best;
  }
  /** @typedef {{s: Surface, point: Vec3, uv: [number, number]}} Stroke */
  /** @param {NonNullable<ReturnType<typeof surfaceHit>>} h @param {Vec3} [grip] @returns {Stroke} */
  function startStroke(h, grip) {
    h.s.onStroke({ phase: "start", point: h.point, uv: h.uv, grip });
    return { s: h.s, point: h.point, uv: h.uv };
  }
  /** @param {Stroke} k @param {NonNullable<ReturnType<typeof surfaceHit>>} h @param {Vec3} [grip] */
  function moveStroke(k, h, grip) {
    k.point = h.point; k.uv = h.uv;
    k.s.onStroke({ phase: "move", point: h.point, uv: h.uv, grip });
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

  // ---------------------------------------------------------------------------------------------
  // spin
  // ---------------------------------------------------------------------------------------------
  /**
   * w: angular velocity (rad/s, world axes); grab: the grab holding it, or null.
   * @typedef {{entity: import("playcanvas").Entity, radius: number, free: boolean, friction: number,
   *   onSpin?: (e: SpinEvent) => void, onRelease?: (e: SpinEvent) => void, w: Vec3, grab: Grab | null, enabled: boolean, removed: boolean}} Spinnable
   */
  /**
   * A grab: the point on the sphere it took (r, from the centre), how far along the pointer's ray
   * (t0), and recent positions of that point as the pointer moves (world, with time in ms).
   * @typedef {{s: Spinnable, r: Vec3, t0: number, samples: {t: number, p: Vec3}[]}} Grab
   */
  /** @type {Spinnable[]} */
  const spinnables = [];
  /**
   * @param {import("playcanvas").Entity} entity It turns this entity (world rotation) about its position.
   * @param {SpinOptions} options
   */
  function addSpinnable(entity, { radius, axis = "y", friction = 2, onSpin, onRelease }) {
    if (!(typeof radius === "number" && radius > 0)) throw new TypeError("addSpinnable needs radius > 0 (metres)");
    if (axis !== "y" && axis !== "free") throw new TypeError('addSpinnable: axis is "y" or "free"');
    if (!(typeof friction === "number" && friction >= 0)) throw new TypeError("addSpinnable: friction >= 0 (per second)");
    /** @type {Spinnable} */
    const s = { entity, radius, free: axis === "free", friction, onSpin, onRelease, w: new pc.Vec3(), grab: null, enabled: true, removed: false };
    spinnables.push(s);
    const h = handle(s, spinnables);
    const stop = () => { if (s.grab) endGrab(s.grab); s.w.set(0, 0, 0); };
    return {
      get enabled() { return h.enabled; },
      set enabled(on) { h.enabled = on; if (!on) stop(); },
      remove() { stop(); h.remove(); }
    };
  }
  const spC = new pc.Vec3(), spV = new pc.Vec3();
  /**
   * The nearest enabled spinnable a ray passes through, and how far along the ray its surface is.
   * @param {Vec3} o @param {Vec3} d unit direction @returns {{s: Spinnable, t: number} | null}
   */
  function spinnableOnRay(o, d) {
    /** @type {{s: Spinnable, t: number} | null} */
    let best = null;
    for (const s of spinnables) {
      if (!s.enabled || !s.entity.enabled) continue;
      spC.sub2(s.entity.getPosition(), o);
      const t = spC.dot(d);
      if (t <= 0) continue;
      const miss2 = spC.lengthSq() - t * t, r = s.radius;
      if (miss2 > r * r) continue;
      const tHit = t - Math.sqrt(r * r - miss2);
      if (!best || tHit < best.t) best = { s, t: tHit };
    }
    return best;
  }
  /** The nearest spinnable under a pointer that may use verbs, or null. @param {VerbPointer} p */
  const spinnableAt = (p) => (p.onTarget || p.inBand ? null : spinnableOnRay(p.o, p.d));
  /** @param {Spinnable} s */
  const spinEvent = (s) => ({ angularVelocity: s.w.clone() });
  /**
   * Takes hold of a spinnable where a pointer's ray meets it (null when another pointer holds it).
   * @param {{s: Spinnable, t: number}} hit @param {VerbPointer} p @returns {Grab | null}
   */
  function startGrab(hit, p) {
    const { s, t } = hit;
    if (s.grab) return null;
    const point = new pc.Vec3().copy(p.d).mulScalar(t).add(p.o);
    /** @type {Grab} */
    const g = { s, r: point.sub(s.entity.getPosition()), t0: t, samples: [] };
    s.grab = g;
    s.w.set(0, 0, 0);
    g.samples.push({ t: p.t ?? now(), p: grabPoint(g, p) });
    return g;
  }
  /** Where the grabbed point is now: along the pointer's ray at the grab distance. @param {Grab} g @param {VerbPointer} p */
  const grabPoint = (g, p) => new pc.Vec3().copy(p.d).mulScalar(g.t0).add(p.o);
  /**
   * Sets the spin from the latest SPIN_FLICK_MS of the grabbed point's motion: the sphere turns so
   * its grabbed point follows (w = r x v / radius^2; only the up component for axis "y"). A pointer
   * that has not moved for SPIN_FLICK_MS gives no spin; sparse samples (webcam frames) use the
   * last two.
   * @param {Grab} g @param {number} t now (ms)
   */
  function setSpin(g, t) {
    const s = g.s, xs = g.samples, b = xs.at(-1);
    if (!b || t - b.t > SPIN_FLICK_MS) { s.w.set(0, 0, 0); return; }
    // (event times can trail the frame clock by a frame or two; t - b.t < 0 is fine)
    let i = xs.length - 1;
    while (i > 0 && xs[i - 1].t >= b.t - SPIN_FLICK_MS) i--;
    if (i === xs.length - 1 && i > 0) i--;
    if (i > 0) { xs.splice(0, i); i = 0; }
    const a = xs[i];
    if (b.t - a.t <= 0) { s.w.set(0, 0, 0); return; }
    spV.sub2(b.p, a.p).mulScalar(1000 / (b.t - a.t));
    s.w.cross(g.r, spV).mulScalar(1 / (s.radius * s.radius));
    if (!s.free) s.w.set(0, s.w.y, 0);
    const k = Math.sqrt(s.w.lengthSq());
    if (k > SPIN_MAX_RAD_S) s.w.mulScalar(SPIN_MAX_RAD_S / k);
  }
  /** The grabbing pointer moved. @param {Grab} g @param {VerbPointer} p */
  function moveGrab(g, p) {
    if (g.s.grab !== g) return;
    const t = p.t ?? now();
    g.samples.push({ t, p: grabPoint(g, p) });
    setSpin(g, t);
    g.s.onSpin?.(spinEvent(g.s));
  }
  /** Lets go: it keeps the flick's spin. @param {Grab} g @param {number} [t] when (ms; a pointerup's timeStamp) */
  function endGrab(g, t = now()) {
    const s = g.s;
    if (s.grab !== g) return;
    setSpin(g, t);
    s.grab = null;
    s.onSpin?.(spinEvent(s));
    s.onRelease?.(spinEvent(s));
  }
  const spA = new pc.Vec3();
  /** @type {import("playcanvas").Quat | null} */
  let spQ = null, spQ2 = null;
  /**
   * Per frame: turns every spinning entity; a held one follows its pointer (it stops when the
   * pointer stops), a free one slows by exp(-friction * dt).
   * @param {number} dt seconds
   */
  function update(dt) {
    if (!(dt > 0)) return;
    const t = now();
    for (const s of spinnables) {
      if (s.grab) setSpin(s.grab, t);
      else if (s.friction > 0) s.w.mulScalar(Math.exp(-s.friction * dt));
      const k = Math.sqrt(s.w.lengthSq());
      if (k < 1e-3) { s.w.set(0, 0, 0); continue; }
      if (!s.enabled) continue;
      spQ ??= new pc.Quat(); spQ2 ??= new pc.Quat();
      spQ.setFromAxisAngle(spA.copy(s.w).mulScalar(1 / k), k * dt * 180 / Math.PI);
      s.entity.setRotation(spQ2.mul2(spQ, s.entity.getRotation()));
    }
  }

  /**
   * How far along a ray its nearest verb is: a poppable, spinnable or draw surface (metres), Infinity
   * for open sky, null for none. The VR press compares it with a hovered menu target (the nearer one wins).
   * @param {Vec3} o @param {Vec3} d unit direction
   */
  function nearestOnRay(o, d) {
    let t = Math.min(poppableOnRay(o, d)?.t ?? Infinity, spinnableOnRay(o, d)?.t ?? Infinity);
    for (const s of surfaces) { if (s.endpoint) continue; const h = surfaceHit(s, o, d); if (h && h.t < t) t = h.t; }
    if (t < Infinity) return t;
    return skies.some((k) => k.enabled && d.y >= k.minSin) ? Infinity : null;
  }

  // ---------------------------------------------------------------------------------------------
  // Pressed pointers: mouse, touch, VR rays
  // ---------------------------------------------------------------------------------------------
  /** stroke or spin: what the press holds; stroked: it drew or grabbed (its click does nothing). */
  /** @type {Map<unknown, {stroke: Stroke | null, spin: Grab | null, stroked: boolean}>} */
  const presses = new Map();
  let lastStroked = false;     // the press that just ended drew or grabbed: its click does not launch
  /**
   * A press starts (mouse or touch down, VR trigger or pinch). On a spinnable it grabs it (mouse and
   * touch; VR grabs with squeeze, see grab), on a draw surface it starts a stroke, the nearer one
   * winning; in VR on open sky it launches (mouse and touch launch on click instead).
   * @param {unknown} id pointer id (a pointerId key, or a VR input source) @param {VerbPointer} p @param {{launch?: boolean}} [o] launch: VR trigger press
   */
  function press(id, p, { launch: launchNow = false } = {}) {
    release(id);
    lastStroked = false;
    if (!active() || p.onTarget || p.inBand) return;
    const sp = spinnableOnRay(p.o, p.d), pop = poppableOnRay(p.o, p.d), h = surfaceAt(p, launchNow);
    if (sp && (!pop || sp.t < pop.t) && (!h || sp.t < h.t)) {
      // VR trigger on a spinnable does nothing (it spins with squeeze)
      if (!launchNow) presses.set(id, { stroke: null, spin: startGrab(sp, p), stroked: true });
      return;
    }
    if (pop) return;
    if (h) { presses.set(id, { stroke: startStroke(h), spin: null, stroked: true }); return; }
    presses.set(id, { stroke: null, spin: null, stroked: false });
    if (launchNow) { const k = skyAt(p); if (k) launch(k, p); }
  }
  /**
   * A VR squeeze grabs a spinnable or draws at the free beam endpoint.
   * @param {unknown} id @param {VerbPointer} p @returns {boolean} whether it grabbed
   */
  function grab(id, p) {
    release(id);
    if (!active() || p.onTarget || p.inBand) return false;
    const sp = spinnableAt(p);
    if (!sp && p.endpoint) {
      const s = surfaces.find((s) => s.endpoint && s.enabled && s.entity.enabled);
      if (!s || [...presses.values()].some((r) => r.stroke?.s === s)) return false;
      const stroke = startStroke({ s, point: p.endpoint, uv: [0.5, 0.5], t: 0 }, p.grip);
      presses.set(id, { stroke, spin: null, stroked: true });
      return true;
    }
    const g = sp ? startGrab(sp, p) : null;
    if (g) presses.set(id, { stroke: null, spin: g, stroked: true });
    return Boolean(g);
  }
  /**
   * A pressed pointer moved: the stroke or grab follows. Entering the menu band ends either; leaving
   * the surface ends a stroke (a grab holds on anywhere else).
   * @param {unknown} id @param {VerbPointer} p
   */
  function move(id, p) {
    const r = presses.get(id);
    const ok = active() && !p.onTarget && !p.inBand;
    if (r?.spin) {
      if (ok) moveGrab(r.spin, p);
      else { endGrab(r.spin); r.spin = null; }
    }
    if (!r?.stroke) return;
    const { s } = r.stroke;
    const h = !ok ? null : p.endpoint && s.endpoint && s.entity.enabled
      ? { s, point: p.endpoint, uv: r.stroke.uv, t: 0 } : surfaceHit(s, p.o, p.d);
    if (h) moveStroke(r.stroke, h, p.grip);
    else { endStroke(r.stroke); r.stroke = null; }
  }
  /** A press ended: a stroke ends, a grab lets go with its flick. @param {unknown} id @param {number} [t] when (ms) */
  function release(id, t) {
    const r = presses.get(id);
    if (!r) return;
    presses.delete(id);
    if (r.stroke) endStroke(r.stroke);
    if (r.spin) endGrab(r.spin, t);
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
   * since/ax/ay: when and where it settled on `where`; stillSince/sx/sy: the same while drawing or
   * spinning. spin: its grab on a spinnable; spinBlocked: a spinnable it must leave first.
   * @typedef {{seen: boolean, where: Surface | Sky | null, blocked: Surface | Sky | null, since: number, ax: number, ay: number,
   *   stroke: Stroke | null, stillSince: number, sx: number, sy: number, spin: Grab | null, spinBlocked: Spinnable | null}} WristState
   */
  /** @returns {WristState} */
  const wristState = () => ({ seen: false, where: null, blocked: null, since: 0, ax: 0, ay: 0, stroke: null, stillSince: 0, sx: 0, sy: 0, spin: null, spinBlocked: null });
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
    const sps = ps.map((p) => (p ? spinnableAt(p) : null));
    // a spinnable in front of a surface (or the sky) hides it from that wrist
    const hs = ps.map((p, i) => { const h = p ? surfaceAt(p) : null; return h && !(sps[i] && sps[i].t < h.t) ? h : null; });
    const wheres = ps.map((p, i) => (p ? hs[i]?.s ?? (sps[i] ? null : skyAt(p)) : null));
    wristStates.forEach((w, i) => {
      const p = ps[i];
      if (!p) { if (w.stroke) endStroke(w.stroke); if (w.spin) endGrab(w.spin); Object.assign(w, wristState()); return; }
      const h = hs[i], where = wheres[i];
      // spin: a wrist swiping across a spinnable grabs it on the way in and lets go (with the swipe's
      // spin) on the way out; resting on it lets go too, and it must leave before spinning it again
      const sp = sps[i]?.s ?? null;
      if (!w.seen) w.spinBlocked = sp;
      if (w.spinBlocked && w.spinBlocked !== sp) w.spinBlocked = null;
      if (w.spin && (p.onTarget || p.inBand)) { endGrab(w.spin); w.spin = null; }   // into the menu band: let go
      else if (w.spin) {
        if (Math.hypot(p.x - w.sx, p.y - w.sy) > WRIST_STILL_PX) { w.stillSince = t; w.sx = p.x; w.sy = p.y; }
        moveGrab(w.spin, p);
        if (w.spin.s.grab !== w.spin) w.spin = null;
        else if (sp !== w.spin.s || t - w.stillSince >= WRIST_REST_MS) {
          if (sp === w.spin.s) w.spinBlocked = sp;               // rested on it: leave before spinning again
          endGrab(w.spin); w.spin = null;
        }
      } else if (sp && sp !== w.spinBlocked && sps[1 - i]?.s !== sp) {
        w.spin = startGrab(/** @type {{s: Spinnable, t: number}} */ (sps[i]), p);
        w.stillSince = t; w.sx = p.x; w.sy = p.y;
      }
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
  /** Ends every stroke, lets go of every grab and forgets every press and wrist hold. */
  function stopAll() {
    for (const id of [...presses.keys()]) release(id);
    lastStroked = false;
    for (const w of wristStates) { if (w.stroke) endStroke(w.stroke); if (w.spin) endGrab(w.spin); Object.assign(w, wristState()); }
  }

  return {
    /** Verb name -> supported version (frozen). */
    supported: VERB_VERSIONS,
    addPoppable, addDrawSurface, addSkyLaunch, addSpinnable,
    poppableOnRay, popAlong, spinnableOnRay, nearestOnRay,
    press, grab, move, release, click, wrists, update,
    /** Whether pointer `id` is pressed. @param {unknown} id */
    pressed: (id) => presses.has(id),
    /** @param {unknown} id */
    drawing: (id) => Boolean(presses.get(id)?.stroke),
    /** Whether verbs respond now (not paused: the menu is not hidden). */
    get active() { return active(); },
    /** Probe hooks. */
    get poppables() { return poppables.map((p) => ({ entity: p.entity, radius: p.radius, enabled: p.enabled })); },
    get surfaces() { return surfaces.map((s) => ({ entity: s.entity, enabled: s.enabled, drawing: [...presses.values(), ...wristStates].some((r) => r.stroke?.s === s) })); },
    get skies() { return skies.map((k) => ({ enabled: k.enabled, last: k.last })); },
    get spinnables() { return spinnables.map((s) => ({ entity: s.entity, radius: s.radius, enabled: s.enabled, grabbed: Boolean(s.grab), angularVelocity: [s.w.x, s.w.y, s.w.z] })); },
    /** Call when the runtime pauses verbs (hidden) so strokes end at once. */
    stopAll,
    destroy() { stopAll(); poppables.length = 0; surfaces.length = 0; skies.length = 0; spinnables.length = 0; }
  };
}
