// @ts-check
// Shared two-wrist selection for the world-space PlayCanvas menu.
//
// Moved from design/style-comps/_shared/hands.mjs (the design comps keep their copy).
// Every menu theme uses this module unchanged, so themes differ only in look.
// It ports the rule proven in design/hand-ui/assets/app.js to world space:
//   - each wrist is a disc; a wrist is "on" a target when its disc overlaps the
//     target's projected screen rectangle at all;
//   - either wrist alone hovers;
//   - webcam wrists only: both overlapping the same target arm it, and it selects after HOLD_MS;
//   - after selecting, both wrists must leave before that target can fire again.
// Hold-to-activate is for the webcam only (Quest 3 review rule 6). Mouse, touch and VR rays select
// on an ordinary click, tap or trigger/pinch press.
//
// Targets are 3D entities. Their screen rectangle is recomputed every frame from
// the world bounds of their render components, so animated or bobbing targets work.
//
// This module draws nothing. The menu runtime places the wrist markers and each
// theme renders them and the target feedback, using the state passed to its callbacks.
//
// Inputs, all on the same targets and rules:
//   - tracked wrists (webcam pose, see webcam.js): setWrists([left, right]) gives two independent
//     wrist discs, each null when that wrist is not seen. While set, they replace the mouse wrists.
//   - mouse and pen: one wrist-sized disc at the pointer. It hovers only (never arms); a click
//     selects directly. (WRIST_SPREAD is the spacing a host can use to simulate two webcam wrists.)
//   - touch: a tap selects (click); touch never hovers or arms.
//   - ray (VR controller or hand): setRay({x, y, pressed}) puts one wrist-sized disc where the
//     ray meets the menu band. It hovers like a wrist; pressing the trigger or pinch selects the
//     target under it at once, once per press.
// Every target callback receives the input origin: 'pointer' (mouse, pen or touch), 'xr' (VR
// controller or hand ray) or 'webcam' (tracked wrists): onHover(on, input), onArm(progress, input)
// (webcam only) and onSelect(input).
// Positions are canvas CSS pixels as seen from the design camera (`project`), which is the
// rendering camera on screens; in VR the runtime maps the ray onto the same pixels.

export const HOLD_MS = 520;
export const WRIST_SPREAD = 48;
export const WRIST_DIAMETER = 56;

function overlapArea(a, b) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

function discRect(x, y) {
  const r = WRIST_DIAMETER / 2;
  return { left: x - r, right: x + r, top: y - r, bottom: y + r };
}

/**
 * @param {typeof import("playcanvas")} pc PlayCanvas module (2.21.x)
 * @param {import("playcanvas").AppBase} app
 * @param {import("playcanvas").Entity} cameraEntity entity with a camera component
 * @param {{project?: (world: import("playcanvas").Vec3, out: import("playcanvas").Vec3) => import("playcanvas").Vec3}} [options]
 *   project: world point to canvas CSS px (x, y) and camera depth (z, negative behind); defaults to the camera's worldToScreen.
 */
export function createHands(pc, app, cameraEntity, { project } = {}) {
  const toScreen = project ?? ((p, out) => cameraEntity.camera.worldToScreen(p, out));
  const canvas = app.graphicsDevice.canvas;
  const targets = [];
  const state = {
    enabled: true,
    pointer: null,            // {x, y} in canvas CSS pixels, or null when off-canvas
    ray: null,                // {x, y, pressed} from a VR controller or hand, or null
    tracked: null,            // [{x, y} | null, {x, y} | null] from a camera, or null (mouse wrists)
    wrists: [null, null],     // [{x, y}, {x, y}] or nulls
    hover: [null, null],      // target per wrist
    arming: null,             // { target, startedAt } (webcam wrists only)
    consumed: null,
    rayPressed: false,        // the ray's trigger/pinch state last frame (a press selects on its rising edge)
    /** @type {'pointer' | 'xr' | 'webcam'} */
    input: 'pointer',         // origin of the current hover/arm state
  };
  const listeners = new Set();

  const corner = new pc.Vec3();
  const screen = new pc.Vec3();

  function screenRect(target) {
    const aabb = new pc.BoundingBox();
    let first = true;
    const renders = target.entity.findComponents('render');
    for (const render of renders) {
      if (!render.enabled || !render.entity.enabled) continue;
      for (const mi of render.meshInstances) {
        if (first) { aabb.copy(mi.aabb); first = false; } else aabb.add(mi.aabb);
      }
    }
    if (first) return null;
    const min = aabb.getMin();
    const max = aabb.getMax();
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let i = 0; i < 8; i += 1) {
      corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z);
      toScreen(corner, screen);
      if (screen.z < 0) return null; // behind the camera
      left = Math.min(left, screen.x); right = Math.max(right, screen.x);
      top = Math.min(top, screen.y); bottom = Math.max(bottom, screen.y);
    }
    // Optional inset so a target's hit area can be tighter than its visual bounds
    // (for example a bubble with a large glow halo).
    const inset = target.inset ?? 0;
    return { left: left + inset, top: top + inset, right: right - inset, bottom: bottom - inset };
  }

  function overlapped(wrist, rects) {
    if (!wrist) return [];
    const disc = discRect(wrist.x, wrist.y);
    const hits = [];
    for (const [target, rect] of rects) {
      const area = overlapArea(disc, rect);
      if (area > 0) hits.push({ target, area });
    }
    return hits;
  }

  function best(hits) {
    let top = null, area = 0;
    for (const hit of hits) if (hit.area > area) { area = hit.area; top = hit.target; }
    return top;
  }

  function agreement(leftHits, rightHits) {
    const rightArea = new Map(rightHits.map(({ target, area }) => [target, area]));
    let top = null, share = 0;
    for (const { target, area } of leftHits) {
      const other = rightArea.get(target);
      if (other === undefined) continue;
      const s = Math.min(area, other);
      if (s > share) { share = s; top = target; }
    }
    return top;
  }

  function setHover(target, value) {
    if (target.hovered === value) return;
    target.hovered = value;
    target.onHover?.(value, state.input);
  }

  let confirmWrist = null;
  function update() {
    const now = performance.now();
    const rects = [];
    for (const target of targets) {
      if (target.disabled) continue;
      const rect = screenRect(target);
      if (rect) rects.push([target, rect]);
    }
    state.rects = rects;

    if (state.enabled && state.ray) { updateRay(now, rects); return; }
    let left = null, right = null;
    const tracked = Boolean(state.tracked);
    state.input = tracked ? 'webcam' : 'pointer';
    if (tracked) [left, right] = state.tracked;
    else if (state.pointer) left = { x: state.pointer.x, y: state.pointer.y };
    if (!state.enabled || (!left && !right)) {
      state.wrists = [null, null];
      state.hover = [null, null];
      for (const t of targets) setHover(t, false);
      // No wrists is "moved off": release the consumed hold too. Otherwise a target that survives navigation
      // (a persistent shared bar button keeps its registration) stays consumed and never arms for the next hold.
      state.consumed = null;
      cancelArming();
      emit();
      return;
    }
    state.wrists = [left, right];

    const leftHits = overlapped(left, rects);
    const rightHits = overlapped(right, rects);
    state.hover = [best(leftHits), best(rightHits)];
    const primary = tracked ? confirmWrist?.primary() : null;
    const agree = primary == null ? agreement(leftHits, rightHits) : state.hover[primary];
    if (primary != null) state.hover[1 - primary] = null;

    for (const t of targets) setHover(t, t === state.hover[0] || t === state.hover[1] || t === agree);

    // The mouse or pen disc only hovers; a click selects (onClick). Only webcam wrists dwell.
    if (!tracked) { state.consumed = null; cancelArming(); emit(); return; }
    if (state.consumed) {
      if (agree !== state.consumed) state.consumed = null;
      else { cancelArming(); emit(); return; }
    }
    if (!agree) { cancelArming(); emit(); return; }
    if (!state.arming || state.arming.target !== agree) {
      cancelArming();
      state.arming = { target: agree, startedAt: now };
    }
    const progress = Math.min(1, (now - state.arming.startedAt) / HOLD_MS);
    agree.onArm?.(progress, 'webcam');
    if (progress >= 1) {
      if (primary != null) {
        const arm = state.arming;
        const inside = confirmWrist.show(primary, state.wrists);
        const entered = inside && arm.inside === false;
        arm.inside = inside;
        if (!entered) { emit(); return; }
        confirmWrist.clear();
      }
      const fired = agree;
      state.consumed = fired;
      state.arming = null;
      fired.onArm?.(0, 'webcam');
      fired.onSelect?.('webcam');
    }
    emit();
  }

  // One ray disc: hover like a wrist; a trigger or pinch press selects the target under it at once.
  function updateRay(now, rects) {
    const { x, y, pressed } = state.ray;
    const press = pressed && !state.rayPressed;
    state.rayPressed = pressed;
    state.input = 'xr';
    state.consumed = null;
    state.wrists = [{ x, y }, null];
    const hit = best(overlapped({ x, y }, rects));
    state.hover = [hit, null];
    for (const t of targets) setHover(t, t === hit);
    cancelArming();
    if (press && hit) hit.onSelect?.('xr');
    emit();
  }

  function cancelArming() {
    if (!state.arming) return;
    confirmWrist?.clear();
    state.arming.target.onArm?.(0, 'webcam');
    state.arming = null;
  }

  function emit() {
    for (const fn of listeners) fn(state);
  }

  function pointerFromEvent(event) {
    const r = canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  // Touch has no hover: a finger only taps (click). Mouse and pen move the hover disc.
  const onMove = (e) => { if (e.pointerType !== 'touch') state.pointer = pointerFromEvent(e); };
  const onLeave = () => { state.pointer = null; };
  // Mouse and touch stay a parallel path: a real click selects the target under it.
  const onClick = (e) => {
    const p = pointerFromEvent(e);
    const hit = best(overlapped(p, state.rects ?? []));
    if (!hit?.onSelect) return;
    // A click while webcam wrists rest on this target also consumes their hold, so they cannot
    // select it again after HOLD_MS.
    if (state.tracked) { state.consumed = hit; cancelArming(); }
    hit.onSelect('pointer');
  };
  canvas.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);

  app.on('update', update);

  const api = {
    /**
     * Register a world-space target.
     * @param {string} name stable name, used by the capture script ("hero" is required)
     * @param {import("playcanvas").Entity} entity root entity; all render components under it form the hit area
     * @param {{onHover?:(on:boolean, input:'pointer'|'xr'|'webcam')=>void, onArm?:(progress:number, input:'webcam')=>void, onSelect?:(input:'pointer'|'xr'|'webcam')=>void, inset?:number}} handlers
     *   input: the origin. onArm fires only for webcam wrists (hold-to-activate); mouse, touch and
     *   VR select at once.
     */
    register(name, entity, handlers = {}) {
      const target = { name, entity, hovered: false, ...handlers };
      targets.push(target);
      return target;
    },
    /** Subscribe to state each frame: { wrists, hover, arming, rects, input }. Use it to draw wrist markers. */
    onState(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setEnabled(value) { state.enabled = value; },
    setWristConfirm(handler) { cancelArming(); confirmWrist = handler; },
    /** Drive the mouse hover disc programmatically (used by the capture script). */
    setPointer(x, y) { state.pointer = x === null ? null : { x, y }; },
    /**
     * Drive two independent tracked wrists (webcam pose): canvas CSS px, each null when unseen.
     * 56 px discs like the mouse disc, plus the two-wrist HOLD_MS dwell. null hands input back to the mouse.
     * @param {[{x:number,y:number}|null, {x:number,y:number}|null] | null} wrists
     */
    setWrists(wrists) {
      const copy = (w) => (w && Number.isFinite(w.x) && Number.isFinite(w.y) ? { x: w.x, y: w.y } : null);
      state.tracked = wrists ? [copy(wrists[0]), copy(wrists[1])] : null;
    },
    /** Drive the ray pointer (VR controller or hand): canvas CSS px on the design frame, and whether the trigger or pinch is held. null hands input back to the pointer. */
    setRay(ray) {
      state.ray = ray ? { x: ray.x, y: ray.y, pressed: Boolean(ray.pressed) } : null;
      if (!ray) state.rayPressed = false;
    },
    /** Deliberate XR click deferred by a host gesture until native select release.
     * Uses the same hit-disc rule as updateRay; never starts webcam dwell.
     * @param {number} x @param {number} y */
    selectRay(x, y) {
      if (!state.enabled) return false;
      const hit = best(overlapped({ x, y }, (state.rects ?? []).filter(([t]) => !t.disabled)));
      if (!hit?.onSelect) return false;
      state.input = 'xr'; hit.onSelect('xr'); return true;
    },
    /** Screen rectangles of every registered target, keyed by name. */
    targetsOnScreen() {
      return Object.fromEntries((state.rects ?? []).map(([t, r]) => [t.name, r]));
    },
    get targets() { return targets; },
    /** Whether wrists come from a camera (setWrists) rather than the mouse. */
    get tracking() { return Boolean(state.tracked); },
    /** Origin of the current hover/arm state: 'pointer', 'xr' or 'webcam'. */
    get input() { return state.input; },
    /** Removes every listener this module added (canvas events, the app update, state subscribers). */
    destroy() {
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      app.off('update', update);
      listeners.clear();
      targets.length = 0;
      state.rects = [];
    },
  };
  return api;
}
