// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The shared kit's calibrationPanel is host-driven (setProgress / setLocked). This fixture fills
// the ring over 3 s and reports the lock; the kit then plays the ~0.8 s Locked! celebration and
// calls onCelebrated, where the screen runs its follow-up (first run: enable Next; Settings: return).
import { calibrationPanel } from '@aerobeat/web-ui/menu-kit';

const FILL_MS = 3000;

export function mockCalibrationPanel(ctx, options = {}) {
  const calibration = calibrationPanel(ctx, options);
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
