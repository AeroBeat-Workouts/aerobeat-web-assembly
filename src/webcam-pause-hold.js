// @ts-check
// Read-only consumer of the production input checklist. Never measures, resets
// or commits calibration; the native protocol owns qualification and duration.
import { MENU_POSE_STALE_MS } from './menu/native-webcam.js';

export function createWebcamPauseHold() {
  let identity = null, producer = null, since = null, last = null, fired = false, progress = 0;
  return {
    get progress() { return progress; },
    suspend() { since = last = null; progress = 0; },
    advance({ enabled, sessionId, input, now, source }) {
      const check = input?.calibrationChecklist, calibration = input?.calibration;
      const key = enabled ? JSON.stringify([sessionId, input?.sourceIdentity, calibration?.calibrationId]) : null;
      if (key !== identity || source !== producer) { identity = key; producer = source; since = last = null; fired = false; }
      const measured = check?.measuredAt, duration = calibration?.holdDurationMs;
      if (!enabled || check?.qualified !== true || !Number.isFinite(measured) ||
          measured > now || now - measured > MENU_POSE_STALE_MS ||
          !Number.isFinite(duration) || duration <= 0 || !calibration?.calibrationId) {
        since = last = null; progress = 0;
        // A held pose must be released before a resumed run can pause again.
        if (check?.qualified === false) fired = false;
        return false;
      }
      if (last !== null && (measured < last || measured - last > MENU_POSE_STALE_MS)) since = null;
      last = measured;
      if (since === null) since = measured;
      progress = fired ? 0 : Math.min(1, (measured - since) / duration);
      if (progress < 1 || fired) return false;
      fired = true; return true;
    }
  };
}
