import { liveOnboardingGeometry } from './tokens.js';
// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The shared kit's calibrationPanel is host-driven (setProgress / setLocked). This fixture fills
// the ring over 3 s and reports the lock; the kit then plays the ~0.8 s lock celebration (no text: caption off, kit 041f466) and
// calls onCelebrated, where the screen runs its follow-up (first run: enable Next; Settings: return).
//
// VR (Derrick Quest 3 review, Dec 7 12:22): the T-pose never starts on its own. It fills only while
// the athlete HOLDS the grip (squeeze) on BOTH controllers; releasing either resets it. After the
// lock, releasing and re-holding both grips recalibrates on the same screen. Grips are read from
// each WebXR input source's gamepad button 1 (squeeze) plus 'squeezestart'/'squeezeend', so IWER's
// controllers.left/right.updateButtonValue('squeeze', v) drives it in tests. Flat/webcam is unchanged.
import { calibrationPanel, onboardingGeometry, palette, T } from '@aerobeat/web-ui/menu-kit';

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

/** options: the kit's calibrationPanel options, plus onRestart (VR re-grip after a lock). */
export function mockCalibrationPanel(ctx, options = {}) {
  const { onRestart, onLock, ...panelOptions } = options;
  panelOptions.onLock = () => { onLock?.(); if (ctx.state) saveCalibration(ctx.state); };
  // Webcam calibration has no subtitle (Derrick Dec 7 18:46); '' stops the kit's default upper-body copy.
  // VR keeps its grip instruction (CALIBRATION_VR_COPY).
  panelOptions.subtitle ??= ctx.state?.input === 'vr' ? CALIBRATION_VR_COPY : '';
  // The large status under the ring is host-owned; the kit's in-ring caption is off.
  const calibration = calibrationPanel(ctx, { caption: false, ...panelOptions });
  const status = calibrationStatus(ctx.kit, calibration.ring);
  calibration.parts.push(status);
  const setLocked = calibration.setLocked;
  calibration.setLocked = (value) => { setLocked(value); if (status.alive && !status.removing && status.done !== Boolean(value)) status.set({ done: Boolean(value) }); };
  const menu = ctx.menu, vr = () => Boolean(menu?.xr?.active);
  const grips = menu ? gripReader(menu) : null;
  const autoStart = performance.now();
  // VR hold state: when the current two-grip hold began, and whether the grips must be released
  // after a lock before another hold counts (so the hold that locked does not recalibrate at once).
  let holdStart = null, mustRelease = false, locked = false, wasVr = false;
  const lock = () => { locked = true; calibration.setLocked(true); };
  const tick = setInterval(() => {
    const { ring } = calibration;
    if (!ring.alive || ring.removing) { clearInterval(tick); grips?.dispose(); return; }
    const now = performance.now();
    if (vr() !== wasVr) {
      // Entering VR never carries a flat fill over: the ring waits for both grips.
      wasVr = vr(); holdStart = null; mustRelease = false;
      if (!locked) calibration.setProgress(0);
    }
    if (!wasVr) {
      if (locked) return;
      const k = Math.min(1, (now - autoStart) / FILL_MS);
      calibration.setProgress(k);
      if (k >= 1) lock();
      return;
    }
    if (!grips.both()) {
      // Releasing either grip resets an unfinished hold; a lock stays until the next full hold.
      if (holdStart !== null && !locked) calibration.setProgress(0);
      holdStart = null; mustRelease = false;
      return;
    }
    if (mustRelease) return;
    if (holdStart === null) {
      holdStart = now;
      if (locked) { locked = false; calibration.setLocked(false); calibration.setProgress(0); onRestart?.(); }
    }
    const k = Math.min(1, (now - holdStart) / FILL_MS);
    calibration.setProgress(k);
    if (k >= 1) { lock(); holdStart = null; mustRelease = true; }
  }, 50);
  return Object.assign(calibration, { status, gripsHeld: () => Boolean(vr() && grips?.both()) });
}

/** H1 status line centred under the ring, inside the panel's 24px inner edge. */
function calibrationStatus(kit, ring) {
  const geo = liveOnboardingGeometry(), H1 = kit.metrics.H1;
  const ringBottom = ring.y + ring.w / 2, panelBottom = geo.panelY + geo.panelH / 2 - 24;
  const h = Math.round(H1 * 1.5), y = Math.min(ringBottom + 12 + h / 2, panelBottom - h / 2);
  return kit.add({ kind: 'plate', noMat: true, name: 'calibration-status', x: 800, y, w: geo.w - 80, h, depth: 1.7, done: false,
    draw: (g, W, H, it) => T(g, it.done ? CALIBRATION_DONE_COPY : CALIBRATION_HOLD_COPY, W / 2, H / 2 + H1 * 0.36,
      { size: H1, align: 'center', color: palette.text, max: W }) });
}
