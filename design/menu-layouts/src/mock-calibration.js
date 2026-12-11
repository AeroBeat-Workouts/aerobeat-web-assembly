// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The body is the kit's shared Calibration presenter (@aerobeat/web-ui/screens createCalibrationScreen), mounted
// through the route's ctx.adopt. It is host-driven: this fixture owns the progress/lock facts and the status copy
// ("Hold your arms out" → "Calibrated!"), and reports the host lock (onLock). Readiness does not wait for
// the presenter's ~0.8 s visual celebration. Webcam retains its existing 3 s fixture fill.
//
// VR (Derrick/C4, Dec 11): each controller's trigger OR grip must be held. Fill takes 1 s; releasing
// either hand drains the ring in 0.25 s without undoing a completed calibration. A new two-hand hold
// can redo the visual capture; the prior completed result remains valid. Genuine WebXR gamepad and
// select/squeeze events are used, including IWER's updateButtonValue('trigger'/'squeeze', v).
import { createCalibrationScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';

const FILL_MS = 3000, VR_FILL_MS = 1000, VR_DRAIN_MS = 250;
/** Each controller may use either its trigger or its grip. */
export const CALIBRATION_VR_COPY = 'Arms out to the sides and hold the trigger or grip on each controller.';
/** Large status under the ring (Derrick Dec 7 18:46): the instruction, then the result on the lock. */
export const CALIBRATION_HOLD_COPY = 'Hold your arms out';
export const CALIBRATION_DONE_COPY = 'Calibrated!';

// Browser-local, per-input-mode fixture results (Derrick/C4 Dec 11). No account/server persistence.
// Real game calibration validity/data remain owned by its calibration service, not these mock flags.
export const SAVED_CALIBRATION_KEY = 'aerobeat.calibration';
export const PROFILE_CALIBRATION_KEY = 'aerobeat.profile.calibration'; // legacy local key, read/cleared for migration only
function savedByMode() {
  const modes = {};
  for (const key of [PROFILE_CALIBRATION_KEY, SAVED_CALIBRATION_KEY]) {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? 'null');
      // Keep existing completed local results when upgrading the old one-mode format.
      if (['webcam', 'vr'].includes(value?.input)) modes[value.input] = { input: value.input };
      for (const input of ['webcam', 'vr']) if (value?.[input]?.input === input) modes[input] = { input };
    } catch { /* unavailable or malformed local storage supplies no result */ }
  }
  return modes;
}
/** Save the current completed mode without replacing the other mode's valid result. */
export function saveCalibration(state) {
  if (!['webcam', 'vr'].includes(state.input) || !state.calibrated) return;
  const modes = savedByMode(); modes[state.input] = { input: state.input };
  try { localStorage.setItem(SAVED_CALIBRATION_KEY, JSON.stringify(modes)); } catch { /* storage blocked: calibrate next time */ }
}
/** Only the current input mode's browser-local result ({ input }), or null. */
export function savedCalibration(state) {
  return ['webcam', 'vr'].includes(state.input) ? savedByMode()[state.input] ?? null : null;
}
/** Forgets the device flag and the mock profile copy (Demo → Start first-run setup). */
export function clearSavedCalibration() {
  for (const key of [SAVED_CALIBRATION_KEY, PROFILE_CALIBRATION_KEY]) try { localStorage.removeItem(key); } catch { /* nothing saved */ }
}

/** Both hands must hold a trigger or grip; one held hand can never advance the ring. */
function gripReader(menu) {
  const input = menu.app?.xr?.input, squeezing = new Set(), selecting = new Set();
  const startGrip = source => squeezing.add(source), endGrip = source => squeezing.delete(source);
  const startTrigger = source => selecting.add(source), endTrigger = source => selecting.delete(source);
  input?.on('squeezestart', startGrip); input?.on('squeezeend', endGrip);
  input?.on('selectstart', startTrigger); input?.on('selectend', endTrigger);
  const held = hand => (input?.inputSources ?? []).some(s => s.handedness === hand
    && (s.gamepad?.buttons?.[0]?.pressed || s.gamepad?.buttons?.[1]?.pressed || selecting.has(s) || squeezing.has(s)));
  return {
    both: () => held('left') && held('right'),
    dispose() {
      input?.off('squeezestart', startGrip); input?.off('squeezeend', endGrip);
      input?.off('selectstart', startTrigger); input?.off('selectend', endTrigger);
      squeezing.clear(); selecting.clear();
    },
  };
}

/** options: { title, subtitle, onLock, onCelebrated, onRestart (VR re-grip after a lock) }. Returns { parts, ring, screen }
 * where ring is the presenter's live tpose-ring (its done flag mirrors the host lock). */
export function mockCalibrationPanel(ctx, options = {}) {
  const { onRestart, onLock, onCelebrated, title = 'Calibrate' } = options;
  // Webcam calibration has no subtitle (Derrick Dec 7 18:46); VR keeps its grip instruction (CALIBRATION_VR_COPY).
  const subtitle = options.subtitle ?? (ctx.state?.input === 'vr' ? CALIBRATION_VR_COPY : '');
  let progress = 0, locked = false;
  const model = () => ({ view: 'calibration', title, subtitle: subtitle || null, notice: null, noticeAction: null,
    status: locked ? CALIBRATION_DONE_COPY : CALIBRATION_HOLD_COPY, progress, locked, busy: false, disabled: false });
  const screen = mountScreen(ctx, createCalibrationScreen, { model: model(), actions: { celebrationComplete: () => { if (locked) onCelebrated?.(); } } });
  const ringOf = () => screen.parts.find(it => it.key === 'tpose-ring' && it.alive && !it.removing);
  const set = (patch) => {
    const was = locked;
    ({ progress = progress, locked = locked } = patch);
    screen.update(model());
    if (locked && !was) { onLock?.(); if (ctx.state) saveCalibration(ctx.state); }
  };
  const menu = ctx.menu, vr = () => ctx.state?.input === 'vr' || Boolean(menu?.xr?.active);
  const grips = menu ? gripReader(menu) : null;
  const autoStart = performance.now();
  // A completed result survives release. Only the visible ring drains; a deliberate new two-hand
  // hold starts another capture without revoking the previous completed result or Continue.
  let wasHeld = false, wasVr = false, lastTick = autoStart;
  const tick = setInterval(() => {
    if (!ringOf()) { clearInterval(tick); grips?.dispose(); return; }
    const now = performance.now(), elapsed = now - lastTick; lastTick = now;
    if (vr() !== wasVr) {
      // Entering VR never carries an unfinished flat fill over.
      wasVr = vr(); wasHeld = false;
      if (!locked) set({ progress: 0 });
    }
    if (!wasVr) {
      if (locked) return;
      const k = Math.min(1, (now - autoStart) / FILL_MS);
      set({ progress: k, locked: k >= 1 });
      return;
    }
    if (!menu?.xr?.active || !grips.both()) {
      if (progress > 0) set({ progress: Math.max(0, progress - elapsed / VR_DRAIN_MS) });
      wasHeld = false;
      return;
    }
    if (locked && wasHeld) return;
    if (locked) { set({ locked: false, progress: 0 }); onRestart?.(); }
    const k = Math.min(1, progress + elapsed / VR_FILL_MS);
    set({ progress: k, locked: k >= 1 });
    wasHeld = true;
  }, 50);
  return { screen, get parts() { return screen.parts; }, get ring() { return ringOf() ?? { done: false }; },
    gripsHeld: () => Boolean(menu?.xr?.active && grips?.both()) };
}
