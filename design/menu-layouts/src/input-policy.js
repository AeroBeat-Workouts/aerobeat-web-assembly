export const inputReady = ({ input, calibrated }) => input === 'mouse' || Boolean(input && calibrated);

// Gate direct routes as well as Preview, Play again and Demo shortcuts.
export function mouseRoute(input, route) {
  if (input !== 'mouse') return route;
  if (['play', 'pause', 'pause-calibration', 'between', 'settings-form-recording'].includes(route)) return 'mouse-notice';
  if (['setup-webcam', 'setup-tracking', 'setup-vr', 'tpose'].includes(route)) return 'setup';
  return route;
}
