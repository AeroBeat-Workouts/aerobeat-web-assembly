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
  const params = new URLSearchParams(search);
  const name = params.get('portraitCam'), lanes = params.get('portraitLanes');
  const k = lanes === 'narrow' ? .85 : lanes === 'narrower' ? .70 : 1;
  const preset = presets.get(name);
  const fit = renderer.responsiveCameraFovDegrees;
  let enabled = false, mode = 'flow';
  const active = () => enabled && renderer.hosted?.flat && !renderer.hosted.parked && !renderer.xr?.presenting &&
    renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx;
  const choice = sport => preset ?? (sport === 'flow' ? presets.get('fill') : null);
  renderer.responsiveCameraFovDegrees = camera => {
    if (!active()) return fit.call(renderer, camera);
    const halfWidth = choice(mode)?.halfWidth;
    if (halfWidth) return 360 / Math.PI * Math.atan(halfWidth * k * renderer.heightCssPx / (5 * renderer.widthCssPx));
    const fov = fit.call(renderer, camera);
    return k === 1 ? fov : 360 / Math.PI * Math.atan(k * Math.tan(fov * Math.PI / 360));
  };
  const label = preset || k !== 1 ? document.createElement('div') : null;
  if (label) {
    label.textContent = [preset && `Cam: ${name}`, k !== 1 && `Lanes: ${lanes}`].filter(Boolean).join('\n');
    label.style.cssText = 'white-space:pre-line;position:fixed;bottom:max(6px,env(safe-area-inset-bottom));left:6px;z-index:9999;pointer-events:none;color:white;background:#000b;padding:3px 6px;font:12px sans-serif;border-radius:4px';
    label.hidden = true;
    document.body.append(label);
  }
  return {
    get lanePitch() { return active() ? k : 1; },
    update(portrait, sport = mode) {
      enabled = portrait;
      mode = sport;
      if (k !== 1) renderer.setHostedFlatLanePitch(this.lanePitch);
      if (label && label.hidden === active()) label.hidden = !active();
    },
    variant(sport) { return active() ? choice(sport) : null; },
    dispose() {
      enabled = false;
      if (k !== 1) renderer.setHostedFlatLanePitch(1);
      label?.remove();
      renderer.responsiveCameraFovDegrees = fit;
    },
  };
}
