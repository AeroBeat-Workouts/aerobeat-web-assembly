const presets = new Map([
  ['current', {}],
  ['fill', { y: 1, pitch: 0, halfWidth: 2.05 }],
  ['tight', { y: 1, pitch: 0, halfWidth: 1.95 }],
  ['low', { y: .5, pitch: -20 }],
  ['high', { y: 3, pitch: -22 }],
]);

export function attachPortraitCamera(renderer, search = globalThis.location?.search) {
  const name = new URLSearchParams(search).get('portraitCam');
  const preset = presets.get(name);
  if (!preset) return null;
  const fit = renderer.responsiveCameraFovDegrees;
  const active = () => renderer.hosted?.flat && !renderer.xr?.presenting &&
    renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx;
  // Fit the requested horizontal span at the five-unit camera distance.
  if (preset.halfWidth) renderer.responsiveCameraFovDegrees = camera => active()
    ? 360 / Math.PI * Math.atan(preset.halfWidth * renderer.heightCssPx / (5 * renderer.widthCssPx))
    : fit.call(renderer, camera);
  const label = document.createElement('div');
  label.textContent = `Cam: ${name}`;
  label.style.cssText = 'position:fixed;bottom:max(6px,env(safe-area-inset-bottom));left:6px;z-index:9999;pointer-events:none;color:white;background:#000b;padding:3px 6px;font:12px sans-serif;border-radius:4px';
  label.hidden = true;
  document.body.append(label);
  return {
    update(portrait) {
      const visible = portrait && active();
      if (label.hidden === Boolean(visible)) label.hidden = !visible;
      return visible && preset.y !== undefined ? preset : null;
    },
    dispose() {
      label.remove();
      if (preset.halfWidth) renderer.responsiveCameraFovDegrees = fit;
    },
  };
}
