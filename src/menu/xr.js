// @ts-check
// WebXR for the shared menu (PlayCanvas 2.21.x XR): entering and leaving VR, head tracking,
// and VR controllers or tracked hands as one more pointer on the same target rules.
//
// True scale (1 world unit = 1 m, the viewer is never scaled). The session asks for the
// "local-floor" reference space: its origin is the real floor under the head, so the camera's
// parent (the rig) stands on the ground/water plane y = 0 and the head starts at the athlete's
// real height, facing north (-Z). Where local-floor is refused it falls back to "local" (origin at
// the head) with the rig at the design eye, 1.6 m up. Head tracking moves the camera; targets,
// hit planes and the world stay put.
//
// Each frame the active controller or hand ray is turned into a point on the design frame
// (runtime.js `rayToDesign`; hit areas are measured from the design eye in VR, so target
// sizes stay the design sizes) and handed to hands.js as `setRay({x, y, pressed})`: the ray hovers
// like a wrist. Native selectstart (onPress) selects immediately through runtime.js;
// polling never creates an activation, including after tracking loss. The active ray is the
// one that last pressed (else the right hand, else any).
// Verbs get trigger/pinch presses (onPress) and squeeze/grip presses (onSqueeze) with their rays.
// No menu logic lives here or in themes.

import { prepareXrResolution } from "./xr-startup.js";
import { createXrStartupGuard } from "../integration/xr-startup-guard.js";
import { installXrDebug } from "./xr-debug.js";
import { batchXrHandPoses } from "./xr-hand-batch.js";
import { reuseEyeUploads } from "./xr-frame-cuts.js";
import { installOnePassVr } from "./xr-one-pass.js";

/**
 * @typedef {Object} XrPointerHit
 * @property {import("playcanvas").Vec3} point World point where the ray meets the menu band.
 * @property {number} x Position on the 1600x1000 design frame (design px, as seen from the design eye).
 * @property {number} y
 * @property {number} depth Camera depth of the menu plane it met (metres).
 * @property {boolean} overControl False for a fallback plane intersection.
 */

/**
 * @param {Object} o
 * @param {(origin: import('playcanvas').Vec3, point: import('playcanvas').Vec3, color: import('playcanvas').Color, active: boolean, source: import('playcanvas').XrInputSource) => void} o.drawRay
 * @param {(hand: string) => {x:number,y:number,z:number} | null} [o.equipmentRayOrigin]
 * @param {typeof import("playcanvas")} o.pc
 * @param {import("playcanvas").AppBase} o.app
 * @param {import("playcanvas").Entity} o.cam Camera entity (child of the rig).
 * @param {ReturnType<typeof import("./hands.js").createHands>} o.hands
 * @param {(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3) => XrPointerHit | null} o.rayToDesign
 * @param {import("playcanvas").Entity} o.rig The camera's parent (the athlete): reference space to world.
 * @param {(space: string) => void} o.onStart Called when a session starts, with its reference space type.
 * @param {() => (() => void)} [o.onEntry] Synchronously hold content work; returns release called when native startup settles.
 * @param {() => void} [o.onRecentre] The headset reset its reference space (WebXR "reset").
 * @param {() => void} [o.prepare] Submit genuine available host resources synchronously before native request.
 * @param {(restoreFlat: boolean) => void} o.onEnd Called when it ends; `restoreFlat` false when
 *   ended with `end({ restoreFlat: false })` (the host takes over, for example to start gameplay in VR).
 */
export function createXr({ pc, app, cam, rig, hands, rayToDesign, drawRay, equipmentRayOrigin, onStart, onEnd, onEntry, onRecentre, prepare }) {
  const xr = app.xr, device = app.graphicsDevice;
  const supported = Boolean(xr?.supported);
  let available = supported && xr.isAvailable(pc.XRTYPE_VR);
  let arAvailable = supported && xr.isAvailable(pc.XRTYPE_AR);
  /** @type {'vr' | 'ar' | null} Actual validated presentation, not requested intent. */
  let mode = null;
  /** @type {import("playcanvas").XrInputSource | null} */
  let primary = null;
  /** @type {XrPointerHit | null} */
  let hit = null;
  let selects = 0;
  let presenting = false;     // PlayCanvas fires "end" while xr.active is still true
  let destroyed = false;
  /** @type {{mode: 'vr' | 'ar', promise: Promise<void>, resolve: () => void, reject: (reason: Error) => void, release: () => void} | null} */
  let entry = null;
  /** @type {typeof entry} Request retained until its native callback/end, even if logically cancelled. */
  let nativeEntry = null;
  /** @type {XRSession | null} */
  let startupSession = null;
  /** @type {XRSession | null} */
  let renderedSession = null;
  let restoreResolution = () => {};
  let startupFrames = 0;
  // A native update must be followed by its render; XRFrame object identity may be reused.
  let startupFramePending = false;
  /** @param {Error} [error] */
  const settleEntry = (error) => { if (error) startup.cancel(); const current = entry; entry = null; current?.release(); if (error) current?.reject(error); else current?.resolve(); };
  const clearStartup = () => { onePass?.setEntering(false); restoreResolution(); restoreResolution = () => {}; startupSession = null; renderedSession = null; startupFrames = 0; startupFramePending = false; };
  const onDeviceLost = () => { renderedSession = null; startupFrames = 0; startupFramePending = false; };
  // Two genuine native updates and their real render separate heavy content from XR startup.
  const onPostRender = () => {
    if (device.contextLost || !presenting || !startupSession || xr.session !== startupSession || renderedSession !== startupSession || !startupFramePending) return;
    startupFramePending = false;
    startupFrames++;
    restoreResolution(); restoreResolution = () => {};
    if (startupFrames < 2) return;
    clearStartup(); nativeEntry = null; settleEntry();
  };
  /** @type {string} */
  let space = pc.XRSPACE_LOCALFLOOR;
  const listeners = new Set();
  let restoreFlat = true;     // false while ending with end({ restoreFlat: false })
  let flatPending = false;    // the flat view was not restored after such an end
  /** @type {(() => void)[]} */
  let afterSelect = [];
  /** @type {Set<(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => void>} */
  const pressListeners = new Set();       // called on each trigger or pinch press (see onPress)
  /** @type {Set<(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => void>} */
  const squeezeListeners = new Set();     // called on each squeeze (grip) press (see onSqueeze)
  /** @type {Set<(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => boolean>} */
  const grabListeners = new Set();        // asked first on each squeeze; true takes it (see onGrab)
  const emit = () => { for (const fn of listeners) fn(); };
  const startup = createXrStartupGuard(app, { onTimeout(error) {
    clearStartup(); settleEntry(error);
    // Retain nativeEntry until its callback/end: a browser request cannot be cancelled.
    if (xr.active) xr.end();
  } });

  /** @param {string} type @param {boolean} ok */
  const onAvailable = (type, ok) => {
    if (type === pc.XRTYPE_VR) { available = ok; emit(); }
    else if (type === pc.XRTYPE_AR) { arAvailable = ok; emit(); }
  };
  // PlayCanvas drops its input sources when a session ends, but the browser can still deliver a
  // select/selectend for them afterwards (for example after end({ restoreFlat: false }) inside a
  // select event). PlayCanvas's own session listener then looks the source up, gets null and throws.
  // Its listeners are registered before any of ours, so the lookup itself answers an unknown source
  // with an inert stand-in; our own handlers ignore it.
  const INERT = /** @type {import("playcanvas").XrInputSource} */ (/** @type {unknown} */ ({ update() {}, fire() {}, _selecting: false }));
  // (_addInputSource uses the same lookup to skip duplicates, so it keeps the plain one.)
  const input = /** @type {{_getByInputSource?: (s: unknown) => unknown, _addInputSource?: (s: unknown) => void}} */ (/** @type {unknown} */ (xr?.input));
  if (input && typeof input._getByInputSource === "function" && typeof input._addInputSource === "function") {
    const lookup = input._getByInputSource, add = input._addInputSource;
    input._getByInputSource = (s) => lookup.call(input, s) ?? INERT;
    input._addInputSource = (s) => { input._getByInputSource = lookup; try { add.call(input, s); } finally { input._getByInputSource = (x) => lookup.call(input, x) ?? INERT; } };
  }
  // PlayCanvas always asks AR sessions for optional hit-test and light-estimation. AeroBeat uses
  // neither, and on Quest Browser they raise a "use spatial data" prompt on the 2D panel: the session
  // waits behind it, so AR entry hit xr_first_view_timeout on Quest 2. Request only what is used.
  const UNUSED_AR = ["hit-test", "light-estimation"];
  const ready = /** @type {{_onStartOptionsReady?: (type: string, space: string, o: {optionalFeatures?: string[]}, cb: unknown) => void}} */ (/** @type {unknown} */ (xr));
  if (ready && typeof ready._onStartOptionsReady === "function") {
    const startReady = ready._onStartOptionsReady;
    ready._onStartOptionsReady = (type, spaceType, o, cb) => {
      if (type === pc.XRTYPE_AR && Array.isArray(o?.optionalFeatures)) o.optionalFeatures = o.optionalFeatures.filter((f) => !UNUSED_AR.includes(f));
      return startReady.call(xr, type, spaceType, o, cb);
    };
  }
  // PlayCanvas measures the canvas's page layout every frame. It cannot matter while presenting.
  const pauseLayoutReads = () => { device.updateClientRect = () => {}; };
  const resumeLayoutReads = () => { if (Object.hasOwn(device, "updateClientRect")) { delete device.updateClientRect; device.updateClientRect?.(); } };
  /** @type {(() => void)[]} Undo the per-frame savings that only hold while presenting. */
  let frameCuts = [];
  const startFrameCuts = () => { stopFrameCuts(); frameCuts = [reuseEyeUploads(app.renderer)]; };
  const stopFrameCuts = () => { for (const stop of frameCuts.splice(0).reverse()) stop(); };
  const onXrStart = () => {
    if (destroyed || nativeEntry && entry !== nativeEntry) return;
    const actual = xr.type === pc.XRTYPE_VR ? 'vr'
      : xr.type === pc.XRTYPE_AR && xr.session?.environmentBlendMode === 'alpha-blend' ? 'ar' : null;
    if (!actual || entry && entry.mode !== actual) {
      clearStartup(); settleEntry(new Error(xr.type === pc.XRTYPE_AR && !actual ? 'xr_ar_blend_unsupported' : 'xr_mode_mismatch'));
      xr.end(); return;
    }
    presenting = true; mode = actual; primary = null; clearStartup(); pauseLayoutReads(); startFrameCuts();
    try {
      // Exact dimensions exist only now, from the real presentation layer.
      restoreResolution = prepareXrResolution(app).cleanup;
      startupSession = xr.session;
      onStart(space); emit();
    } catch (error) {
      clearStartup(); settleEntry(error instanceof Error ? error : new Error(String(error))); xr.end();
    }
  };
  const onXrEnd = () => {
    clearStartup(); nativeEntry = null; settleEntry(new Error("XR entry ended before its first rendered frame"));
    mode = null;
    if (!presenting) return;
    presenting = false; resumeLayoutReads(); stopFrameCuts(); rays.clear(); cancelDrags(); primary = null; hit = null; hands.setRay(null); afterSelect = [];
    flatPending = !restoreFlat; onEnd(restoreFlat); restoreFlat = true; emit();
  };
  // WebXR "select" (trigger or pinch released) is a user activation on Quest: work queued with
  // runAfterSelect runs here, so it may start another XR session or play audio.
  const drags = new Map();
  function cancelDrag(src) {
    const drag = drags.get(src);
    drags.delete(src);
    if (drag?.moved) drag.region.cancelDrag();
  }
  function cancelDrags() {
    for (const src of drags.keys()) cancelDrag(src);
  }
  function moveDrag(src, ray) {
    const drag = drags.get(src);
    if (!drag) return;
    const { region } = drag;
    const p = ray && getScrollRegions?.().includes(region) &&
      region.rayToDesign({ origin: ray.o, direction: ray.d });
    if (!p) { cancelDrag(src); return; }
    // Capture continues outside the viewport, even when scrolling is clamped.
    const delta = drag.last - p[region.axis];
    if (!drag.moved) {
      if (Math.abs(delta) < 6) return;
      // Keep taps out of SDK motion, but time the first sample from press.
      if (!region.beginDrag(drag.started)) return cancelDrag(src);
      drag.moved = true;
    }
    drag.last = p[region.axis];
    if (delta) region.dragBy(delta);
  }
  const onSelect = (/** @type {import("playcanvas").XrInputSource} */ src) => {
    if (src === INERT || !presenting || !xr.input.inputSources.includes(src)) return;
    const fns = afterSelect; afterSelect = []; for (const fn of fns) fn();
  };
  /** @param {import("playcanvas").XrInputSource} src */
  const onSelectStart = (src) => {
    if (src === INERT || !presenting || !xr.input.inputSources.includes(src)) return;
    primary = src; selects++;
    const ray = rays.get(src);
    if (ray) for (const fn of pressListeners) fn(ray.o, ray.d, src);
  };
  // Only a completed grip tosses the list. A grip tap never activates a row.
  const onSqueeze = (src) => {
    if (!drags.has(src)) return;
    moveDrag(src, rays.get(src));
    const drag = drags.get(src);
    drags.delete(src);
    if (drag?.moved && !drag.region.endDrag()) drag.region.cancelDrag();
  };
  /** @param {import("playcanvas").XrInputSource} src */
  const onSqueezeStart = (src) => {
    if (src === INERT || !presenting || !xr.input.inputSources.includes(src)) return;
    const ray = rays.get(src);
    cancelDrag(src);
    if (!ray) return;
    for (const fn of grabListeners) if (fn(ray.o, ray.d, src)) { primary = src; return; }
    if (!src.hand && src.targetRayMode === 'tracked-pointer' && getScrollRegions) {
      for (const region of getScrollRegions()) {
        const p = region.rayToDesign({ origin: ray.o, direction: ray.d });
        if (!p || !region.contains(p.x, p.y)) continue;
        for (const capture of drags.values()) if (capture.region === region) return;
        primary = src;
        drags.set(src, { region, started: performance.now(), last: p[region.axis], moved: false });
        return;
      }
    }
    for (const fn of squeezeListeners) fn(ray.o, ray.d, src);
  };
  // Tracked hands: one batched joint read per frame instead of PlayCanvas's 25 (see xr-hand-batch.js).
  /** @param {import("playcanvas").XrInputSource} src */
  const onAdd = (src) => batchXrHandPoses(pc, src.hand);
  /** @param {import("playcanvas").XrInputSource} src */
  const onRemove = (src) => { rays.delete(src); cancelDrag(src); if (primary === src) primary = null; };
  // Each source's ray comes from its WebXR target-ray pose: the browser's own pointer for a
  // controller, and for a tracked hand the steadied pinch ray (PlayCanvas's hand ray follows the
  // fingers, so it swings away from the target as the pinch closes).
  /** @type {Map<unknown, {o: import("playcanvas").Vec3, d: import("playcanvas").Vec3, alpha: number}>} */
  const rays = new Map();
  const lp = new pc.Vec3(), lq = new pc.Quat();
  /** @type {XRReferenceSpace | null} */
  let watchedSpace = null;
  const recentred = () => { if (!destroyed && presenting) onRecentre?.(); };
  /** @param {XRFrame} frame */
  const onXrUpdate = (frame) => {
    if (!device.contextLost && presenting && frame.session === startupSession && xr.views.list.length > 0) {
      renderedSession = frame.session; startupFramePending = true;
    }
    const space = /** @type {{_referenceSpace?: XRReferenceSpace}} */ (/** @type {unknown} */ (xr))._referenceSpace;
    if (!space) return;
    if (space !== watchedSpace) {
      watchedSpace?.removeEventListener?.("reset", recentred);
      watchedSpace = space; space.addEventListener?.("reset", recentred);
    }
    const m = rig.getWorldTransform();
    for (const s of xr.input.inputSources) {
      const pose = frame.getPose(s.inputSource.targetRaySpace, space);
      if (!pose) { rays.delete(s); cancelDrag(s); continue; }
      const r = rays.get(s) ?? { o: new pc.Vec3(), d: new pc.Vec3(), alpha: 0 };
      const { position: p, orientation: q } = pose.transform;
      m.transformPoint(lp.set(p.x, p.y, p.z), r.o);
      lq.set(q.x, q.y, q.z, q.w).transformVector(r.d.set(0, 0, -1), r.d);
      m.transformVector(r.d, r.d).normalize();
      rays.set(s, r);
    }
  };
  // Debug-only GPU probes (?xrscale, ?xrfov, ?xrhide); inert without those URL flags.
  const xrDebug = supported ? installXrDebug(app) : null;
  // Both eyes in one draw where the headset can; must be in place before a session starts.
  const onePass = supported ? installOnePassVr({ pc, app }) : null;
  if (supported) {
    device.on("devicelost", onDeviceLost);
    app.on("postrender", onPostRender);
    xr.on("update", onXrUpdate);
    xr.on("available", onAvailable);
    xr.on("start", onXrStart);
    xr.on("end", onXrEnd);
    xr.input.on("selectstart", onSelectStart);
    xr.input.on("select", onSelect);
    xr.input.on("squeeze", onSqueeze);
    xr.input.on("squeezeend", cancelDrag);
    xr.input.on("squeezestart", onSqueezeStart);
    xr.input.on("add", onAdd);
    xr.input.on("remove", onRemove);
  }

  // Project and draw from the same tip. Keep native poses intact for world verbs and grip.
  const equipment = new pc.Vec3(), freeEnd = new pc.Vec3();
  /** @param {import('playcanvas').Vec3} origin @param {import('playcanvas').Vec3} d */
  const beamTip = (origin, d) => freeEnd.copy(d).mulScalar(1.75).add(origin);
  function menuOrigin(source, nativeOrigin) {
    const tip = equipmentRayOrigin?.(source.handedness);
    return tip ? equipment.set(tip.x, tip.y, tip.z) : nativeOrigin;
  }
  const ON = new pc.Color(1, 1, 1), OFF = new pc.Color(0.75, 0.82, 0.88);

  let getScrollRegions = null;
  function scrollStick(source, origin, direction, dt) {
    if (!getScrollRegions || !(dt > 0) || source.selecting || source.squeezing || source.hand) return;
    const axes = (source.gamepad ?? source.inputSource?.gamepad)?.axes;
    // xr-standard reserves 0/1 for the touchpad and 2/3 for the thumbstick.
    const x = axes?.[2], y = axes?.[3];
    if (!(Math.abs(x) > .2 || Math.abs(y) > .2)) return;
    for (const region of getScrollRegions()) {
      const p = region.rayToDesign({ origin, direction });
      if (!p || !region.contains(p.x, p.y)) continue;
      const axis = region.axis === 'x' ? x : y;
      if (Number.isFinite(axis) && Math.abs(axis) > .2)
        region.scrollBy(Math.sign(axis) * 720 * Math.min(dt, .05));
      return; // Innermost owns even an orthogonal stick or a clamped end.
    }
  }

  /** Per frame while presenting: pick the active ray, map it onto the design frame, draw the rays. */
  function update(dt = 0) {
    hit = null;
    if (!presenting) return;
    const sources = xr.input.inputSources.filter((s) => s.targetRayMode === "tracked-pointer");
    const src = primary && sources.includes(primary) ? primary
      : (sources.find((s) => s.handedness === "right") ?? sources[0] ?? null);
    for (const s of sources) {
      const ray = rays.get(s);
      if (!ray) {
        // Missing tracking is not a release, and must not retain the old hover.
        if (s === src) hands.setRay({ x: -1e5, y: -1e5, pressed: s.selecting });
        continue;
      }
      if (s.squeezing) moveDrag(s, ray);
      else cancelDrag(s);
      const { o, d } = ray;
      if (s === src) scrollStick(s, o, d, dt);
      const origin = menuOrigin(s, o);
      const aim = rayToDesign(origin, d);
      if (s === src) {
        // A fallback projection is useful for world verbs, not a control cursor or hover.
        hit = aim?.overControl ? aim : null;
        hands.setRay(hit ? { x: hit.x, y: hit.y, pressed: s.selecting } : { x: -1e5, y: -1e5, pressed: s.selecting });
      }
      // Keep a finite menu beam even when pointing parallel to or away from the panel.
      const end = aim?.overControl ? aim.point : beamTip(origin, d);
      const color = s === src ? ON : OFF;
      color.a = ray.alpha = Math.min(1, ray.alpha + dt / 0.12);
      drawRay(origin, end, color, s === src, s);
    }
    // Stay in empty native-ray input while presenting; source loss must not
    // fall back to a resting desktop pointer or camera wrists.
    if (!src) hands.setRay({ x: -1e5, y: -1e5, pressed: false });
  }

  return {
    menuOrigin, beamTip,
    /** Whether WebXR is present at all (secure context and a WebXR browser). */
    get supported() { return supported; },
    /** Legacy VR availability; AR support is independent. */
    get available() { return available; },
    get arAvailable() { return arAvailable; },
    /** @param {'vr' | 'ar'} [wanted] */
    isAvailable(wanted = 'vr') {
      if (wanted !== 'vr' && wanted !== 'ar') throw new TypeError('xr_mode_invalid');
      return wanted === 'ar' ? arAvailable : available;
    },
    /** Validated native mode, null when not presenting. */
    get mode() { return presenting ? mode : null; },
    /** Includes the two-native-update/postrender content hold. */
    get starting() { return entry !== null; },
    /** The reference space type of the running (or last) session: "local-floor" or "local". */
    get space() { return space; },
    /** Whether a VR session is presenting. */
    get active() { return presenting; },
    /** Where the active ray meets the menu band this frame, or null. */
    get hit() { return hit; },
    /** How many trigger or pinch presses started (probe hook). */
    get selects() { return selects; },
    setScrollRegions(provider) { cancelDrags(); getScrollRegions = provider; },
    update,
    /**
     * Enters the chosen native mode from a fresh user gesture. Resolves after two
     * genuine XR updates and their renders, not merely requestSession success.
     * End the previous mode before entry. The browser may require a fresh gesture.
     * @param {'vr' | 'ar'} [wanted]
     * @returns {Promise<void>}
     */
    enter(wanted = 'vr') {
      if (wanted !== 'vr' && wanted !== 'ar') return Promise.reject(new TypeError('xr_mode_invalid'));
      if (destroyed || !(wanted === 'ar' ? arAvailable : available)) return Promise.reject(new Error(`immersive ${wanted.toUpperCase()} is not available here`));
      if (entry) return entry.mode === wanted ? entry.promise : Promise.reject(new Error('xr_mode_mismatch'));
      if (nativeEntry) return Promise.reject(new Error("Previous XR entry is still ending; try again"));
      if (presenting) return mode === wanted ? Promise.resolve() : Promise.reject(new Error('xr_mode_mismatch'));
      let resolve = () => {};
      /** @type {(reason: Error) => void} */
      let reject = () => {};
      /** @type {Promise<void>} */
      const promise = new Promise((ok, fail) => { resolve = () => ok(); reject = fail; });
      const request = { mode: wanted, promise, resolve, reject, release: () => {} };
      entry = request; nativeEntry = request;
      const camera = /** @type {import("playcanvas").CameraComponent} */ (cam.camera);
      const fail = (error) => {
        if (entry !== request) return;
        nativeEntry = null; clearStartup(); settleEntry(error instanceof Error ? error : new Error(String(error)));
      };
      /** @param {string} type @param {(err: Error) => void} onErr */
      const start = (type, onErr) => {
        space = type;
        camera.startXr(wanted === 'ar' ? pc.XRTYPE_AR : pc.XRTYPE_VR, type, { ...xrDebug?.startOptions, ...(wanted === 'vr' && onePass?.enabled ? { optionalFeatures: ['layers'] } : {}), callback: (/** @type {Error | null} */ err) => {
          if (entry !== request) {
            if (!err && xr.active) xr.end();
            else if (nativeEntry === request) nativeEntry = null;
            return;
          }
          if (err) onErr(err);
          // Native mode is validated at the public start event, before onStart.
          // Success still needs two genuine XR updates followed by postrender.
        } });
      };
      try {
        request.release = onEntry?.() ?? (() => {});
        if (entry !== request) { request.release(); if (nativeEntry === request) nativeEntry = null; return promise; }
        onePass?.setEntering(wanted === 'vr');
        prepare?.();
        if (entry !== request) { if (nativeEntry === request) nativeEntry = null; return promise; }
        // Legitimate flat prewarm stays before suppression on the gesture stack.
        app.render(); onePass?.setEntering(false);
        if (entry !== request) { if (nativeEntry === request) nativeEntry = null; return promise; }
        // Guard only the native entry, not the flat prewarm. No activation-losing await.
        startup.run(() => start(pc.XRSPACE_LOCALFLOOR, (error) => {
          if (wanted === 'ar') { fail(error); return; }
          // Preserve the existing VR-only local reference-space fallback.
          try { start(pc.XRSPACE_LOCAL, fail); } catch (error) { fail(error); }
        })).catch(fail);
      } catch (error) { fail(error); }
      return promise;
    },
    /** Leaves VR and returns to the flat design view. @returns {Promise<void>} */
    exit() { return this.end(); },
    /**
     * Ends the VR session. With `restoreFlat: false` the camera is not switched back to the flat
     * design view (the host takes over, for example gameplay starting its own VR session); a later
     * `end()` (or `exit()`) restores it. Calling it while not presenting with restoreFlat true
     * restores a view left unrestored.
     * @param {{restoreFlat?: boolean}} [options]
     * @returns {Promise<void>}
     */
    end({ restoreFlat: restore = true } = {}) {
      clearStartup(); settleEntry(new Error("VR entry cancelled"));
      return new Promise((ok) => {
        if (!presenting) {
          if (restore && flatPending) { flatPending = false; onEnd(true); emit(); }
          ok(); return;
        }
        restoreFlat = restore;
        xr.end(() => ok());
      });
    },
    /**
     * Runs fn inside the next WebXR "select" event while presenting (the trigger or pinch is
     * released: a user activation, so fn may request a new XR session), else right away.
     * Pending calls are dropped if the session ends first.
     * @param {() => void} fn
     */
    runAfterSelect(fn) { if (presenting) afterSelect.push(fn); else fn(); },
    /**
     * Calls fn with the world ray of a controller or hand when its trigger or pinch is pressed, and
     * the input source (pass it to `ray` to follow that ray while it stays pressed).
     * @param {(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => void} fn
     */
    onPress(fn) { pressListeners.add(fn); return () => pressListeners.delete(fn); },
    /**
     * Calls fn with the world ray of a controller when its squeeze (grip) button is pressed (a
     * tracked hand squeezes by closing its fist), and the input source (see `ray`).
     * @param {(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => void} fn
     */
    onSqueeze(fn) { squeezeListeners.add(fn); return () => squeezeListeners.delete(fn); },
    /**
     * Like onSqueeze, but asked before list scrolling and verbs: fn returns true when it takes the
     * grab (for example the VR keyboard grabbed by its slab), and then nothing else sees that squeeze.
     * @param {(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3, source: unknown) => boolean} fn
     */
    onGrab(fn) { grabListeners.add(fn); return () => grabListeners.delete(fn); },
    /**
     * The current world ray of an input source from onPress or onSqueeze, and whether its trigger
     * or pinch (selecting) and its squeeze (squeezing) are still held; null once the source or its
     * pose is gone, or VR ended.
     * @param {unknown} source
     * @returns {{o: import("playcanvas").Vec3, d: import("playcanvas").Vec3, selecting: boolean, squeezing: boolean} | null}
     */
    ray(source) {
      const r = presenting ? rays.get(source) : null;
      const s = /** @type {{selecting?: boolean, squeezing?: boolean}} */ (source);
      return r ? { o: r.o, d: r.d, selecting: Boolean(s.selecting), squeezing: Boolean(s.squeezing) } : null;
    },
    /** @param {() => void} fn Called when availability or presenting changes. */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    destroy() {
      cancelDrags();
      destroyed = true; clearStartup(); settleEntry(new Error("XR host destroyed during entry")); startup.destroy();
      afterSelect = [];
      if (presenting) xr.end();
      resumeLayoutReads(); stopFrameCuts();
      if (supported) {
        device.off("devicelost", onDeviceLost);
        app.off("postrender", onPostRender);
        xr.off("update", onXrUpdate);
        xr.off("available", onAvailable);
        xr.off("start", onXrStart);
        xrDebug?.destroy(); onePass?.destroy();
        xr.off("end", onXrEnd);
        xr.input.off("selectstart", onSelectStart);
        xr.input.off("select", onSelect);
        xr.input.off("squeeze", onSqueeze);
        xr.input.off("squeezeend", cancelDrag);
        xr.input.off("squeezestart", onSqueezeStart);
        xr.input.off("add", onAdd);
        xr.input.off("remove", onRemove);
      }
      listeners.clear();
      pressListeners.clear();
      squeezeListeners.clear(); grabListeners.clear();
    }
  };
}

/**
 * An "Enter VR" DOM button for a menu. Shown only where immersive VR is available; it toggles
 * to "Exit VR" while presenting. Removed by `menu.destroy()`.
 * @param {{xr: ReturnType<typeof createXr>, onDestroy: (fn: () => void) => void}} menu
 * @param {HTMLElement} [parent]
 * @returns {HTMLButtonElement}
 */
export function mountVrButton(menu, parent = document.body) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "aerobeat-vr-button";
  Object.assign(button.style, {
    position: "fixed", right: "16px", bottom: "16px", zIndex: "10", padding: "12px 20px",
    font: "600 16px system-ui, sans-serif", color: "#0B4566", background: "rgba(255,255,255,0.9)",
    border: "2px solid #0B4566", borderRadius: "24px", cursor: "pointer"
  });
  const sync = () => {
    button.hidden = !menu.xr.available && !menu.xr.active;
    button.textContent = menu.xr.active ? "Exit VR" : "Enter VR";
  };
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch((err) => console.warn("VR:", err.message));
  });
  const off = menu.xr.onChange(sync);
  sync();
  parent.appendChild(button);
  menu.onDestroy(() => { off(); button.remove(); });
  return button;
}
