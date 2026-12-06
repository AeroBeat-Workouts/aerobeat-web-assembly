// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The shared kit's calibrationPanel is host-driven (setProgress / setLocked). This fixture fills
// the ring over 3 s, reports the lock, and lets the ~0.8 s Locked! celebration play before the
// screen's own follow-up (first run: enable Next; Settings: return), as the approved flow shows.
import { calibrationPanel } from '@aerobeat/web-ui/menu-kit';

const FILL_MS = 3000;

export function mockCalibrationPanel(ctx, { onLock, ...options } = {}) {
  const calibration = calibrationPanel(ctx, { ...options, onLock: () => {
    // The kit has just started the Locked! burst in this same call. Restart it at once with a
    // completion callback (the kit exposes no celebration-finished hook), so the follow-up runs
    // only after the burst has actually finished and hidden.
    calibration.burst.play(() => { if (calibration.ring.alive && !calibration.ring.removing) onLock?.(); });
  } });
  const start = performance.now();
  const tick = setInterval(() => {
    const { ring } = calibration;
    if (!ring.alive || ring.removing) { clearInterval(tick); return; }
    const k = Math.min(1, (performance.now() - start) / FILL_MS);
    calibration.setProgress(k);
    if (k >= 1) { clearInterval(tick); calibration.setLocked(true); }
  }, 50);
  return calibration;
}
