// @ts-check
// Shared two-wrist selection for the world-space PlayCanvas menu.
//
// Moved from design/style-comps/_shared/hands.mjs (the design comps keep their copy).
// Every menu theme uses this module unchanged, so themes differ only in look.
// It ports the rule proven in design/hand-ui/assets/app.js to world space:
//   - each wrist is a disc; a wrist is "on" a target when its disc overlaps the
//     target's projected screen rectangle at all;
//   - either wrist alone hovers;
//   - both wrists overlapping the same target arm it, and it selects after HOLD_MS;
//   - after selecting, both wrists must leave before that target can fire again.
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
//   - mouse: the pointer is the midpoint between two simulated wrists WRIST_SPREAD apart
//     (hover, then hold); a click selects directly.
//   - touch: a tap selects (click); touch never hovers or arms.
//   - ray (VR controller or hand): setRay({x, y, pressed}) puts one wrist-sized disc where the
//     ray meets the menu band. It hovers like a wrist; holding the trigger or pinch arms the
//     target under it, and it selects after HOLD_MS. After selecting, the trigger must be
//     released (or the ray leave) before that target can fire again.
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
    arming: null,             // { target, startedAt }
    consumed: null,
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
    target.onHover?.(value);
  }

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
    if (state.tracked) [left, right] = state.tracked;
    else if (state.pointer) {
      const { x, y } = state.pointer;
      left = { x: x - WRIST_SPREAD / 2, y };
      right = { x: x + WRIST_SPREAD / 2, y };
    }
    if (!state.enabled || (!left && !right)) {
      state.wrists = [null, null];
      state.hover = [null, null];
      for (const t of targets) setHover(t, false);
      cancelArming();
      emit();
      return;
    }
    state.wrists = [left, right];

    const leftHits = overlapped(left, rects);
    const rightHits = overlapped(right, rects);
    state.hover = [best(leftHits), best(rightHits)];
    const agree = agreement(leftHits, rightHits);

    for (const t of targets) setHover(t, t === state.hover[0] || t === state.hover[1] || t === agree);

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
    agree.onArm?.(progress);
    if (progress >= 1) {
      const fired = agree;
      state.consumed = fired;
      state.arming = null;
      fired.onArm?.(0);
      fired.onSelect?.('dwell');
    }
    emit();
  }

  // One ray disc: hover like a wrist; the trigger or pinch held arms the target under it.
  function updateRay(now, rects) {
    const { x, y, pressed } = state.ray;
    state.wrists = [{ x, y }, null];
    const hit = best(overlapped({ x, y }, rects));
    state.hover = [hit, null];
    for (const t of targets) setHover(t, t === hit);
    const agree = pressed ? hit : null;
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
    agree.onArm?.(progress);
    if (progress >= 1) {
      state.consumed = agree;
      state.arming = null;
      agree.onArm?.(0);
      agree.onSelect?.('ray');
    }
    emit();
  }

  function cancelArming() {
    if (!state.arming) return;
    state.arming.target.onArm?.(0);
    state.arming = null;
  }

  function emit() {
    for (const fn of listeners) fn(state);
  }

  function pointerFromEvent(event) {
    const r = canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  // Touch has no hover: a finger only taps (click). Mouse and pen move the simulated wrists.
  const onMove = (e) => { if (e.pointerType !== 'touch') state.pointer = pointerFromEvent(e); };
  const onLeave = () => { state.pointer = null; };
  // Mouse and touch stay a parallel path: a real click selects the target under it.
  const onClick = (e) => {
    const p = pointerFromEvent(e);
    const hit = best(overlapped(p, state.rects ?? []));
    if (!hit?.onSelect) return;
    // Direct selection also consumes the resting hold on this target. Otherwise
    // the same pointer's emulated wrists can select it again after HOLD_MS.
    state.consumed = hit;
    cancelArming();
    hit.onSelect('click');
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
     * @param {{onHover?:(on:boolean)=>void, onArm?:(progress:number)=>void, onSelect?:(input:'dwell'|'ray'|'click')=>void, inset?:number}} handlers
     */
    register(name, entity, handlers = {}) {
      const target = { name, entity, hovered: false, ...handlers };
      targets.push(target);
      return target;
    },
    /** Subscribe to state each frame: { wrists, hover, arming, rects }. Use it to draw wrist markers. */
    onState(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setEnabled(value) { state.enabled = value; },
    /** Drive the simulated wrists programmatically (used by the capture script). */
    setPointer(x, y) { state.pointer = x === null ? null : { x, y }; },
    /**
     * Drive two independent tracked wrists (webcam pose): canvas CSS px, each null when unseen.
     * Same 56 px discs and two-wrist hold as the mouse wrists. null hands input back to the mouse.
     * @param {[{x:number,y:number}|null, {x:number,y:number}|null] | null} wrists
     */
    setWrists(wrists) {
      const copy = (w) => (w && Number.isFinite(w.x) && Number.isFinite(w.y) ? { x: w.x, y: w.y } : null);
      state.tracked = wrists ? [copy(wrists[0]), copy(wrists[1])] : null;
    },
    /** Drive the ray pointer (VR controller or hand): canvas CSS px on the design frame, and whether the trigger or pinch is held. null hands input back to the pointer. */
    setRay(ray) { state.ray = ray ? { x: ray.x, y: ray.y, pressed: Boolean(ray.pressed) } : null; },
    /** Screen rectangles of every registered target, keyed by name. */
    targetsOnScreen() {
      return Object.fromEntries((state.rects ?? []).map(([t, r]) => [t.name, r]));
    },
    get targets() { return targets; },
    /** Whether wrists come from a camera (setWrists) rather than the mouse. */
    get tracking() { return Boolean(state.tracked); },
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
