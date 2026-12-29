/** Every native play countdown uses the same lane sign. */
export function playCountdown(snapshot, prior) {
  const countdown = snapshot?.countdown, value = countdown?.value;
  if (snapshot?.session?.state !== 'countdown' || !['initial_start', 'manual_resume', 'tracking_resume'].includes(countdown?.reason) || ![3, 2, 1].includes(value)) return null;
  const label = String(value);
  const stepAt = prior?.label === label ? prior.stepAt : countdown.timestampMs;
  const fraction = Math.max(0, Math.min(1, (countdown.timestampMs - stepAt) / 1000 || 0));
  return { label, stepAt, progress: (3 - value + fraction) / 3 };
}
