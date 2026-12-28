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
// Inputs share target geometry; only tracked webcam selection is configurable:
//   - tracked wrists (webcam pose, see webcam.js): setWrists([left, right]) gives two independent
//     wrist discs, each null when unseen. Default: existing both-wrist 520ms hold.
//     Optional modes: stable point then rapid downward on-target swipe, or either-wrist 780ms hold.
//     Either-wrist modes reject conflicting targets and never transfer time between hands.
//     While set, tracked wrists take precedence over pointer hover.
//   - mouse: hover only highlights; a click selects directly.
//   - touch: a tap selects (click); touch never hovers or arms.
//   - ray (VR controller or hand): setRay({x, y, pressed}) puts one wrist-sized disc where the
//     ray meets the menu band. It hovers like a wrist; a fresh trigger or pinch press
//     selects immediately without arming. Holding or moving while pressed never repeats;
//     another genuine press is required. Webcam wrist hold rules are independent.
// Positions are canvas CSS pixels as seen from the design camera (`project`), which is the
// rendering camera on screens; in VR the runtime maps the ray onto the same pixels.

export const HOLD_MS = 520;
export const ONE_HAND_HOLD_MS = 780;
export const WEBCAM_CONTROL_MODES = Object.freeze(['mouse-only', 'two-hand-hold', 'point-swipe', 'one-hand-hold', 'wrist-confirm-left', 'wrist-confirm-right']);
// Swipe thresholds use CSS canvas height (600 px fallback). Acquire a target first;
// only a continuous rapid downward stroke on that same target can confirm it.
export const SWIPE_POINT_MS = 120;
export const SWIPE_POINT_RADIUS_RATIO = 0.01; // stable point before the stroke
export const SWIPE_MIN_POINT_RADIUS_PX = 4;
export const SWIPE_MAX_MS = 180;
export const SWIPE_DISTANCE_RATIO = 0.045;
export const SWIPE_VELOCITY_RATIO = 0.45; // canvas heights per second
export const SWIPE_MIN_DISTANCE_PX = 18;
export const SWIPE_MIN_VELOCITY_PX = 180; // CSS px per second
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
    trackedTimestampMs: null, // genuine measurement time, not the render tick
    wrists: [null, null],     // [{x, y}, {x, y}] or nulls
    hover: [null, null],      // target per wrist
    arming: null,             // { target, startedAt }
    consumed: null,
    webcamControlMode: 'two-hand-hold',
    activeHand: null,
    gesture: null,
  };
  const listeners = new Set();

  const corner = new pc.Vec3();
  const screen = new pc.Vec3();

  const aabb = new pc.BoundingBox();
  function screenRect(target) {
    let any = false;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    const renders = target.entity.findComponents('render');
    for (const render of renders) {
      if (!render.enabled || !render.entity.enabled) continue;
      for (const mi of render.meshInstances) {
        // Project the mesh's own box through its node, not the world-axis box: a tilted
        // quad (the world-space keyboard) would otherwise swell into its neighbours.
        const local = mi.mesh?.aabb, world = local && mi.node?.getWorldTransform?.();
        aabb.copy(world ? local : mi.aabb); const box = aabb;
        const min = box.getMin(), max = box.getMax();
        for (let i = 0; i < 8; i += 1) {
          corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z);
          if (world) world.transformPoint(corner, corner);
          toScreen(corner, screen);
          if (screen.z < 0) return null; // behind the camera
          left = Math.min(left, screen.x); right = Math.max(right, screen.x);
          top = Math.min(top, screen.y); bottom = Math.max(bottom, screen.y);
        }
        any = true;
      }
    }
    if (!any) return null;
    // Optional inset so a target's hit area can be tighter than its visual bounds
    // (for example a bubble with a large glow halo).
    const inset = target.inset ?? 0;
    return { left: left + inset, top: top + inset, right: right - inset, bottom: bottom - inset };
  }

  // Direct pointers have a precise location. A wrist-sized area can let a
  // large adjacent button steal a click on a smaller control.
  function pointerTarget({ x, y }, rects) {
    for (const [target, rect] of rects) {
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return target;
    }
    return null;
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

  function update(freshRayPress = false) {
    const now = performance.now();
    const rects = [];
    for (const target of targets) {
      if (target.disabled) continue;
      const rect = screenRect(target);
      if (rect) rects.push([target, rect]);
    }
    state.rects = rects;

    if (state.enabled && state.ray) { updateRay(now, rects, freshRayPress === true); return; }
    let left = null, right = null;
    if (state.tracked) [left, right] = state.tracked;
    else if (state.enabled && state.pointer) {
      // Desktop browsing never arms a webcam gesture, even before input selection.
      const target = pointerTarget(state.pointer, rects);
      state.wrists = [null, null];
      state.hover = [target, null];
      for (const t of targets) setHover(t, t === target);
      resetSelection();
      emit();
      return;
    }
    if (!state.enabled || (!left && !right)) {
      state.wrists = [null, null];
      state.hover = [null, null];
      for (const t of targets) setHover(t, false);
      resetSelection();
      emit();
      return;
    }
    state.wrists = [left, right];

    if (state.tracked && state.webcamControlMode.startsWith('wrist-confirm-')) {
      const hand = state.webcamControlMode === 'wrist-confirm-left' ? 0 : 1;
      const target = best(overlapped(state.wrists[hand], rects));
      state.hover = hand === 0 ? [target, null] : [null, target];
      for (const t of targets) setHover(t, t === target);
      updateConfirm(hand, target);
      emit();
      return;
    }
    const leftHits = overlapped(left, rects);
    const rightHits = overlapped(right, rects);
    state.hover = [best(leftHits), best(rightHits)];
    const agree = agreement(leftHits, rightHits);

    for (const t of targets) setHover(t, t === state.hover[0] || t === state.hover[1] || t === agree);

    if (state.tracked && state.webcamControlMode !== 'two-hand-hold') {
      updateEitherWrist(now);
      emit();
      return;
    }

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

  function resetSelection() {
    cancelArming();
    state.consumed = null;
    state.activeHand = null;
    state.gesture = null;
  }

  let wristConfirm = null;
  function updateConfirm(hand, target) {
    const other = state.wrists[1 - hand];
    if (target !== state.consumed) state.consumed = null;
    if (!target || !other || state.consumed || !wristConfirm) { cancelArming(); return; }
    const now = state.trackedTimestampMs;
    if (state.arming?.target !== target || now < state.arming.startedAt) {
      cancelArming();
      state.arming = { target, startedAt: now };
    }
    const arm = state.arming;
    if (now <= arm.lastSample) return;
    arm.lastSample = now;
    const progress = Math.min(1, (now - arm.startedAt) / HOLD_MS);
    target.onArm?.(progress);
    if (progress < 1 || state.arming !== arm) return;
    // A wrist resting in the corner before the pill appears is not a press.
    const inside = wristConfirm(hand === 0 ? 'left' : 'right', other);
    if (inside !== true || arm.inside !== false) { arm.inside = inside; return; }
    state.consumed = target;
    cancelArming();
    target.onSelect?.('dwell');
  }

  function updateEitherWrist(now) {
    if (state.webcamControlMode === 'point-swipe') now = state.trackedTimestampMs;
    const [left, right] = state.hover;
    // Two different best targets are ambiguous, not permission to pick either.
    const target = left && right && left !== right ? null : left ?? right;
    if (state.consumed && !state.hover.includes(state.consumed)) state.consumed = null;
    if (!target || state.consumed) {
      cancelArming(); state.activeHand = null; state.gesture = null;
      return;
    }
    // Keep the current hand while it remains on target; left wins initial ties.
    const hand = state.activeHand !== null && state.hover[state.activeHand] === target
      ? state.activeHand : left === target ? 0 : 1;
    if (hand !== state.activeHand || state.arming?.target !== target) {
      cancelArming();
      state.activeHand = hand;
      state.arming = { target, startedAt: now };
      state.gesture = null;
    }
    if (state.webcamControlMode === 'one-hand-hold') {
      const progress = Math.min(1, (now - state.arming.startedAt) / ONE_HAND_HOLD_MS);
      target.onArm?.(progress);
      if (progress < 1) return;
    } else {
      const wrist = state.wrists[hand];
      const previous = state.gesture;
      // The native adapter can resend a 15fps measurement on every 60fps render.
      // Process each genuine timestamp once, including stationary fresh samples.
      if (previous && now <= previous.at) return;
      const height = canvas.getBoundingClientRect().height || canvas.clientHeight || 600;
      const distance = Math.max(SWIPE_MIN_DISTANCE_PX, height * SWIPE_DISTANCE_RATIO);
      const velocity = Math.max(SWIPE_MIN_VELOCITY_PX, height * SWIPE_VELOCITY_RATIO);
      const dt = previous ? now - previous.at : 0;
      const rapid = previous && dt > 0 && dt <= SWIPE_MAX_MS
        && (wrist.y - previous.y) / dt >= velocity / 1000;
      let anchorX = previous?.anchorX ?? wrist.x, anchorY = previous?.anchorY ?? wrist.y;
      if (!previous?.ready && Math.hypot(wrist.x - anchorX, wrist.y - anchorY)
        > Math.max(SWIPE_MIN_POINT_RADIUS_PX, height * SWIPE_POINT_RADIUS_RATIO)) {
        state.arming.startedAt = now;
        anchorX = wrist.x; anchorY = wrist.y;
      }
      const acquired = previous?.ready || now - state.arming.startedAt >= SWIPE_POINT_MS;
      // Idle, slow/upward movement, sample gaps and partial strokes restart the stroke.
      const stroke = acquired && rapid && previous.ready && now - previous.startedAt <= SWIPE_MAX_MS
        ? previous : { startY: previous?.ready && rapid ? previous.y : wrist.y, startedAt: previous?.ready && rapid ? previous.at : now };
      state.gesture = { ...stroke, anchorX, anchorY, y: wrist.y, at: now, ready: acquired };
      if (!acquired || !rapid || wrist.y - stroke.startY < distance) return;
    }
    state.consumed = target;
    state.arming = null;
    state.gesture = null;
    target.onArm?.(0);
    target.onSelect?.('dwell');
  }

  // One ray disc hovers; only a genuine fresh trigger/pinch edge selects.
  // A held trigger never arms or transfers activation to a different target.
  function updateRay(now, rects, freshPress = false) {
    const { x, y, pressed } = state.ray;
    state.wrists = [{ x, y }, null];
    // A large control behind a floating keyboard can cover more of the ray
    // disc than the key under its centre. Resolve the foreground layer first.
    const hits = overlapped({ x, y }, rects);
    const hit = best(hits.filter(h => h.target.entity.tags?.has('ray-overlay'))) ?? best(hits);
    state.hover = [hit, null];
    for (const t of targets) setHover(t, t === hit);
    cancelArming();
    if (!pressed) state.consumed = null;
    if (freshPress && pressed && hit) {
      state.consumed = hit;
      hit.onSelect?.('ray');
    }
    emit();
  }

  function cancelArming() {
    if (!state.arming) return;
    const arm = state.arming;
    state.arming = null;
    if (arm.lastSample !== undefined) wristConfirm?.(null, null);
    arm.target.onArm?.(0);
  }

  function emit() {
    for (const fn of listeners) fn(state);
  }

  function pointerFromEvent(event) {
    const r = canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  // Touch has no hover. Mouse and pen highlight the target under the pointer.
  const onMove = (e) => { if (e.pointerType !== 'touch') state.pointer = pointerFromEvent(e); };
  const onLeave = () => { state.pointer = null; };
  // Mouse and touch stay a parallel path: a real click selects the target under it.
  const onClick = (e) => {
    const p = pointerFromEvent(e);
    const hit = pointerTarget(p, state.rects ?? []);
    if (!hit?.onSelect) return;
    // A click also consumes any concurrent tracked-camera hold on this target.
    state.consumed = hit;
    cancelArming();
    hit.onSelect('click');
    emit();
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
      let disabled = false;
      const target = { name, entity, hovered: false, ...handlers,
        get disabled() { return disabled; },
        set disabled(value) {
          disabled = Boolean(value);
          if (!disabled) return;
          // Eligibility loss ends native hover ownership, including runtime
          // resting-entry guards. Never clear hovered without its off transition.
          setHover(target, false);
          if (state.arming?.target === target) cancelArming();
        },
      };
      targets.push(target);
      return target;
    },
    /** Subscribe to state each frame: { wrists, hover, arming, rects }. Use it to draw wrist markers. */
    onState(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setEnabled(value) { state.enabled = value; if (!value && state.arming?.lastSample !== undefined) cancelArming(); },
    /** Host maps the secondary CSS point to the display-only Confirm region. */
    setWristConfirm(handler) {
      if (state.arming?.lastSample !== undefined) cancelArming();
      wristConfirm = handler;
    },
    /** Drive the simulated wrists programmatically (used by the capture script). */
    setPointer(x, y) { state.pointer = x === null ? null : { x, y }; },
    /**
     * Drive two independent tracked wrists (webcam pose): canvas CSS px, each null when unseen.
     * Uses the selected webcam mode and the same 56 px discs. null returns input to the mouse.
     * The native host must send [null, null] for missing/stale frames.
     * @param {[{x:number,y:number}|null, {x:number,y:number}|null] | null} wrists
     * @param {number} [timestampMs] genuine measurement time; omitted/invalid uses performance.now()
     */
    setWrists(wrists, timestampMs) {
      if (state.webcamControlMode === 'mouse-only') wrists = null;
      const copy = (w) => (w && Number.isFinite(w.x) && Number.isFinite(w.y) ? { x: w.x, y: w.y } : null);
      const next = wrists ? [copy(wrists[0]), copy(wrists[1])] : null;
      if (Boolean(next) !== Boolean(state.tracked)
        || !next?.some(Boolean)
        || state.tracked?.some((w, i) => w && !next?.[i])) {
        if (!state.ray && (state.tracked || next)) resetSelection();
        else { state.activeHand = null; state.gesture = null; }
      }
      state.tracked = next;
      state.trackedTimestampMs = next ? (Number.isFinite(timestampMs) ? timestampMs : performance.now()) : null;
    },
    /**
     * Webcam only; invalid/missing values restore the default. Returns the effective mode.
     * Changing modes resets active webcam selection only; mouse/ray holds and latches are unchanged.
     * @param {'mouse-only'|'two-hand-hold'|'point-swipe'|'one-hand-hold'|'wrist-confirm-left'|'wrist-confirm-right'} [mode]
     */
    setWebcamControlMode(mode) {
      const next = WEBCAM_CONTROL_MODES.includes(mode) ? mode : 'two-hand-hold';
      if (next !== state.webcamControlMode) {
        if (state.tracked && !state.ray) resetSelection();
        else { state.activeHand = null; state.gesture = null; }
      }
      state.webcamControlMode = next;
      if (next === 'mouse-only') api.setWrists(null);
      return next;
    },
    /** Effective webcam preference; observe activeHand/gesture through the existing onState callback. */
    get webcamControlMode() { return state.webcamControlMode; },
    /** Drive the native ray. A true second argument is an actual selectstart event
     * from the existing XR adapter, preserving a brief press between frame ticks.
     * @param {{x:number,y:number,pressed:boolean}|null} ray @param {boolean} [freshPress]
     */
    setRay(ray, freshPress = false) {
      // Polls cannot distinguish reacquisition from a physical press. Only the
      // existing native selectstart event may dispatch, including sub-frame taps.
      if (ray && state.arming?.lastSample !== undefined) cancelArming();
      const pressed = Boolean(ray?.pressed), edge = pressed && freshPress;
      state.ray = ray ? { x: ray.x, y: ray.y, pressed } : null;
      if (edge && state.enabled) update(true);
    },
    /** Screen rectangles of every registered target, keyed by name. */
    targetsOnScreen() {
      return Object.fromEntries((state.rects ?? []).map(([t, r]) => [t.name, r]));
    },
    get targets() { return targets; },
    /** Whether wrists come from a camera (setWrists) rather than the mouse. */
    get tracking() { return Boolean(state.tracked); },
    // Read-only help hit: never contributes to wrist agreement, arming or XR input.
    get pointerTargetName() {
      if (!state.enabled || state.ray || !state.pointer) return null;
      return pointerTarget(state.pointer, state.rects ?? [])?.name ?? null;
    },
    /** Removes every listener this module added (canvas events, the app update, state subscribers). */
    destroy() {
      if (state.arming?.lastSample !== undefined) cancelArming();
      wristConfirm = null;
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
