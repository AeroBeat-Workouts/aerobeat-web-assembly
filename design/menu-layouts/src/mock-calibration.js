// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The body is the kit's shared Calibration presenter (@aerobeat/web-ui/screens createCalibrationScreen), mounted
// through the route's ctx.adopt. It is host-driven: this fixture owns the progress/lock facts and the status copy
// ("Hold your arms out" → "Calibrated!"), fills the ring over 3 s and reports the lock (onLock); the presenter plays the
// ~0.8 s lock celebration (no text in the ring) and reports celebrationComplete, where the screen runs its follow-up
// (first run: enable Next; Settings/Pause: return).
//
// VR (Derrick Quest 3 review, Dec 7 12:22): the T-pose never starts on its own. It fills only while
// the athlete HOLDS the grip (squeeze) on BOTH controllers; releasing either resets it. After the
// lock, releasing and re-holding both grips recalibrates on the same screen. Grips are read from
// each WebXR input source's gamepad button 1 (squeeze) plus 'squeezestart'/'squeezeend', so IWER's
// controllers.left/right.updateButtonValue('squeeze', v) drives it in tests. Flat/webcam is unchanged.
import { createCalibrationScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';

const FILL_MS = 3000;
/** VR calibration instruction. One constant so the wording can switch to "triggers" if Derrick decides. */
export const CALIBRATION_VR_COPY = 'Arms out to the sides and hold the grips on your controllers.';
/** Large status under the ring (Derrick Dec 7 18:46): the instruction, then the result on the lock. */
export const CALIBRATION_HOLD_COPY = 'Hold your arms out';
export const CALIBRATION_DONE_COPY = 'Calibrated!';

// Returning athletes skip the preshell (Derrick Dec 7 12:22, item 7). A guest's calibration is a flag in
// this device's localStorage; a signed-in athlete's travels with their profile. The review has no account
// service, so the mock profile record is kept in localStorage under its own key, standing in for the server.
export const SAVED_CALIBRATION_KEY = 'aerobeat.calibration';
export const PROFILE_CALIBRATION_KEY = 'aerobeat.profile.calibration';
const keyFor = (state) => state.account === 'guest' ? SAVED_CALIBRATION_KEY : PROFILE_CALIBRATION_KEY;
/** Remembers a finished calibration: guests on this device, accounts on their (mock) profile. */
export function saveCalibration(state) {
  if (!['webcam', 'vr'].includes(state.input) || !state.calibrated) return;
  try { localStorage.setItem(keyFor(state), JSON.stringify({ input: state.input })); } catch { /* storage blocked: first run again */ }
}
/** The saved calibration for this athlete ({ input }), or null. */
export function savedCalibration(state) {
  try { const v = JSON.parse(localStorage.getItem(keyFor(state)) ?? 'null'); return ['webcam', 'vr'].includes(v?.input) ? v : null; } catch { return null; }
}
/** Forgets the device flag and the mock profile copy (Demo → Start first-run setup). */
export function clearSavedCalibration() {
  for (const key of [SAVED_CALIBRATION_KEY, PROFILE_CALIBRATION_KEY]) try { localStorage.removeItem(key); } catch { /* nothing saved */ }
}

/** Whether both controllers' grips are held: gamepad button 1 (squeeze) or an open squeeze event. */
function gripReader(menu) {
  const input = menu.app?.xr?.input, squeezing = new Set();
  const start = (source) => squeezing.add(source), end = (source) => squeezing.delete(source);
  input?.on('squeezestart', start); input?.on('squeezeend', end);
  const held = (hand) => (input?.inputSources ?? []).some(s => s.handedness === hand
    && (s.gamepad?.buttons?.[1]?.pressed || squeezing.has(s)));
  return {
    both: () => held('left') && held('right'),
    dispose() { input?.off('squeezestart', start); input?.off('squeezeend', end); squeezing.clear(); },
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
  const menu = ctx.menu, vr = () => Boolean(menu?.xr?.active);
  const grips = menu ? gripReader(menu) : null;
  const autoStart = performance.now();
  // VR hold state: when the current two-grip hold began, and whether the grips must be released
  // after a lock before another hold counts (so the hold that locked does not recalibrate at once).
  let holdStart = null, mustRelease = false, wasVr = false;
  const tick = setInterval(() => {
    if (!ringOf()) { clearInterval(tick); grips?.dispose(); return; }
    const now = performance.now();
    if (vr() !== wasVr) {
      // Entering VR never carries a flat fill over: the ring waits for both grips.
      wasVr = vr(); holdStart = null; mustRelease = false;
      if (!locked) set({ progress: 0 });
    }
    if (!wasVr) {
      if (locked) return;
      const k = Math.min(1, (now - autoStart) / FILL_MS);
      set({ progress: k, locked: k >= 1 });
      return;
    }
    if (!grips.both()) {
      // Releasing either grip resets an unfinished hold; a lock stays until the next full hold.
      if (holdStart !== null && !locked) set({ progress: 0 });
      holdStart = null; mustRelease = false;
      return;
    }
    if (mustRelease) return;
    if (holdStart === null) {
      holdStart = now;
      if (locked) { set({ locked: false, progress: 0 }); onRestart?.(); }
    }
    const k = Math.min(1, (now - holdStart) / FILL_MS);
    set({ progress: k, locked: k >= 1 });
    if (k >= 1) { holdStart = null; mustRelease = true; }
  }, 50);
  return { screen, get parts() { return screen.parts; }, get ring() { return ringOf() ?? { done: false }; },
    gripsHeld: () => Boolean(vr() && grips?.both()) };
}
