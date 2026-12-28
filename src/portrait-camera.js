const presets = new Map([
  ['current', {}],
  ['fill', { y: 1, pitch: 0, halfWidth: 2.05 }],
  ['tight', { y: 1, pitch: 0, halfWidth: 1.95 }],
  ['low', { y: .5, pitch: -20 }],
  ['high', { y: 3, pitch: -22 }],
]);

// Explicit comparison presets still apply to both sports. `current` selects the
// old downward tilt. With no override, Boxing keeps its desktop pose and fit.
export function attachPortraitCamera(renderer, search = globalThis.location?.search) {
  const name = new URLSearchParams(search).get('portraitCam');
  const preset = presets.get(name);
  const fit = renderer.responsiveCameraFovDegrees;
  let enabled = false, mode = 'flow';
  const active = () => enabled && renderer.hosted?.flat && !renderer.hosted.parked && !renderer.xr?.presenting &&
    renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx;
  const choice = sport => preset ?? (sport === 'flow' ? presets.get('fill') : null);
  renderer.responsiveCameraFovDegrees = camera => {
    const halfWidth = active() && choice(mode)?.halfWidth;
    return halfWidth ? 360 / Math.PI * Math.atan(halfWidth * renderer.heightCssPx / (5 * renderer.widthCssPx))
      : fit.call(renderer, camera);
  };
  const label = preset ? document.createElement('div') : null;
  if (label) {
    label.textContent = `Cam: ${name}`;
    label.style.cssText = 'position:fixed;bottom:max(6px,env(safe-area-inset-bottom));left:6px;z-index:9999;pointer-events:none;color:white;background:#000b;padding:3px 6px;font:12px sans-serif;border-radius:4px';
    label.hidden = true;
    document.body.append(label);
  }
  return {
    update(portrait, sport = mode) {
      enabled = portrait;
      mode = sport;
      if (label && label.hidden === active()) label.hidden = !active();
    },
    variant(sport) { return active() ? choice(sport) : null; },
    dispose() {
      label?.remove();
      renderer.responsiveCameraFovDegrees = fit;
    },
  };
}
