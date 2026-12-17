// Share one eased envelope across the HUD, field and scenery. Beat phase stays independent.
export function createFeverEnvelope() {
  let target = 0, from = 0, start = 0;
  return (playing, active, now = performance.now()) => {
    if (!playing) {
      target = from = 0;
      return 0;
    }
    const t = Math.min(1, Math.max(0, (now - start) / 320));
    const intensity = from + (target - from) * t * t * (3 - 2 * t);
    if (target !== Number(active)) {
      from = intensity;
      target = Number(active);
      start = now;
    }
    return intensity;
  };
}
