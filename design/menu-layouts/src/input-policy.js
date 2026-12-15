export const inputReady = ({ input, calibrated }) => input === 'mouse' || Boolean(input && calibrated);

export function rememberedInput(mode, storage, legacyKeys) {
  if (mode === '') return null;
  if (['webcam', 'vr', 'mouse'].includes(mode)) return mode;
  for (const key of legacyKeys) {
    const old = JSON.parse(storage.getItem(key) ?? 'null');
    if (['webcam', 'vr'].includes(old?.input)) return old.input;
  }
  return null;
}

// Gate direct routes as well as Preview, Play again and Demo shortcuts.
export function mouseRoute(input, route) {
  if (input !== 'mouse') return route;
  if (['play', 'pause', 'pause-calibration', 'between', 'settings-form-recording'].includes(route)) return 'mouse-notice';
  if (['setup-webcam', 'setup-tracking', 'setup-vr', 'tpose'].includes(route)) return 'setup';
  return route;
}
