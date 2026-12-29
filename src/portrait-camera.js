import { createCamTune, mountCamTunePanel } from './portrait-cam-tune.js';
import { portraitHudLabel, portraitHudVariant, setTunedPortraitHudScale } from './portrait-hud.js';

const presets = new Map([
  ['current', {}],
  ['fill', { y: 1, pitch: 0, halfWidth: 2.05 }],
  ['tight', { y: 1, pitch: 0, halfWidth: 1.95 }],
  ['low', { y: .5, pitch: -20 }],
  ['high', { y: 3, pitch: -22 }],
]);

// Portrait defaults Derrick tuned on his phone (12-29). FOV is vertical and fixed.
const DEFAULTS = Object.freeze({
  flow: Object.freeze({ y: 1, z: 5, pitch: 0, fov: 85 }),
  boxing: Object.freeze({ y: 2, z: 3, pitch: -5, fov: 95 }),
});

// Explicit comparison presets still apply to both sports. `current` selects the
// old downward tilt. With no override, each sport uses its DEFAULTS pose.
// `basePose(sport)` is the configured desktop pose; camTune starts from the portrait default built on it.
export function attachPortraitCamera(renderer, search = globalThis.location?.search, basePose = null) {
  const params = new URLSearchParams(search);
  const name = params.get('portraitCam'), lanes = params.get('portraitLanes');
  const k = lanes === 'narrow' ? .85 : lanes === 'narrower' ? .70 : 1;
  const preset = presets.get(name);
  const fit = renderer.responsiveCameraFovDegrees;
  let enabled = false, mode = 'flow';
  const active = () => enabled && renderer.hosted?.flat && !renderer.hosted.parked && !renderer.xr?.presenting &&
    renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx;
  const choice = sport => preset ?? DEFAULTS[sport === 'flow' ? 'flow' : 'boxing'];
  // Portrait FOV before any tuning, for the camera pose of `sport`.
  const autoFov = (sport, camera) => {
    const { halfWidth, fov: fixed } = choice(sport);
    if (fixed) return k === 1 ? fixed : 360 / Math.PI * Math.atan(k * Math.tan(fixed * Math.PI / 360));
    if (halfWidth) return 360 / Math.PI * Math.atan(halfWidth * k * renderer.heightCssPx / (5 * renderer.widthCssPx));
    const fov = fit.call(renderer, camera ?? basePose?.(sport));
    return k === 1 ? fov : 360 / Math.PI * Math.atan(k * Math.tan(fov * Math.PI / 360));
  };
  const tuneName = params.get('camTune');
  const tune = tuneName !== null && basePose ? createCamTune({
    preset: tuneName, hudDefault: portraitHudVariant(search), onHudScale: setTunedPortraitHudScale,
    viewport: () => ({ width: renderer.widthCssPx, height: renderer.heightCssPx }),
    autoFov: sport => autoFov(sport),
    defaults: sport => {
      const base = basePose(sport), v = choice(sport);
      return v?.y !== undefined ? { y: v.y, z: v.z ?? 5, pitch: v.pitch, fov: v.fov ? autoFov(sport) : null }
        : { y: base.position.y, z: base.position.z,
          pitch: v ? Math.max(-77.349303, base.rotationEulerDegrees.xPitch - (sport === 'flow' ? 16 : 11)) : base.rotationEulerDegrees.xPitch };
    },
  }) : null;
  // Apply a named preset once, then keep later edits across reloads of the same tab.
  if (tune && tuneName !== '1' && globalThis.history?.replaceState && globalThis.location) {
    const url = new URL(globalThis.location.href);
    url.searchParams.set('camTune', '1');
    globalThis.history.replaceState(globalThis.history.state, '', url);
  }
  const panel = tune ? mountCamTunePanel(tune) : null;
  renderer.responsiveCameraFovDegrees = camera => {
    if (!active()) return fit.call(renderer, camera);
    return tune?.values(mode).fov ?? autoFov(mode, camera);
  };
  const hudTag = portraitHudLabel(search);
  const label = preset || k !== 1 || hudTag ? document.createElement('div') : null;
  if (label) {
    label.textContent = [preset && `Cam: ${name}`, k !== 1 && `Lanes: ${lanes}`, hudTag].filter(Boolean).join('\n');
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
      panel?.update(mode, Boolean(active()), `${renderer.widthCssPx}x${renderer.heightCssPx}`);
    },
    variant(sport) {
      if (!active()) return null;
      if (!tune) return choice(sport);
      const { y, z, pitch } = tune.values(sport);
      return { y, z, pitch, tuned: true };
    },
    dispose() {
      enabled = false;
      panel?.dispose();
      if (tune) setTunedPortraitHudScale(null);
      if (k !== 1) renderer.setHostedFlatLanePitch(1);
      label?.remove();
      renderer.responsiveCameraFovDegrees = fit;
    },
  };
}
