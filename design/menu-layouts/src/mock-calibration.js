// Review-only stand-in for the real calibration service (no camera or pose tracking).
// The shared kit's calibrationPanel is host-driven (setProgress / setLocked). This fixture fills
// the ring over 3 s and reports the lock; the kit then plays the ~0.8 s Locked! celebration and
// calls onCelebrated, where the screen runs its follow-up (first run: enable Next; Settings: return).
import { calibrationPanel, C, T, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';

const FILL_MS = 3000;

export function mockCalibrationPanel(ctx, options = {}) {
  const calibration = calibrationPanel(ctx, options);
  // Kit gap: calibrationPanel clips "Hold a T-pose" (max = 68% of the ring plate). Same art, a
  // wider caption room that still sits inside the white disc (kit round-box check).
  const { ring } = calibration;
  ring.draw = (g, W, H, it) => {
    const r = W / 2;
    g.save(); g.translate(r, r - 28); g.scale(0.82, 0.82); g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -82, 20, 0, 7); g.fillStyle = C.ink; g.fill();
    g.beginPath(); g.moveTo(-105, -45); g.lineTo(105, -45); g.moveTo(0, -58); g.lineTo(0, 25); g.stroke(); g.restore();
    T(g, it.done ? 'Calibrated' : 'Hold a T-pose', r, W - 60, { size: TEXT_MIN, align: 'center', max: W * 0.8 });
  };
  ring.redraw();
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
