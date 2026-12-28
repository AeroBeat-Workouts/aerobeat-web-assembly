const presets = new Map([
  ['current', {}],
  ['fill', { y: 1, pitch: 0, halfWidth: 2.05 }],
  ['tight', { y: 1, pitch: 0, halfWidth: 1.95 }],
  ['low', { y: .5, pitch: -20 }],
  ['high', { y: 3, pitch: -22 }],
]);

export function portraitChoice(search) {
  const name = new URLSearchParams(search).get('portraitCam');
  return presets.has(name) ? name : null;
}

// The pinned renderer resolves the fit and floor internally after receiving a pose.
// Scope these two overrides to the opted-in flat session, never the prototype.
export function attachPortraitCamera(renderer, search = globalThis.location?.search) {
  const name = portraitChoice(search);
  if (!name) return null;
  const preset = presets.get(name);
  const fit = renderer.responsiveCameraFovDegrees;
  const join = renderer.currentXrTrackJoin;
  const active = () => renderer.hosted?.flat && !renderer.xr?.presenting &&
    renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx;
  if (preset.halfWidth) renderer.responsiveCameraFovDegrees = camera => active()
    ? 360 / Math.PI * Math.atan(preset.halfWidth * renderer.heightCssPx / (5 * renderer.widthCssPx))
    : fit.call(renderer, camera);
  renderer.currentXrTrackJoin = () => {
    const flat = renderer.hosted?.flat, floor = renderer.xrFloor;
    if (!active() || !flat.lane || !floor) return join.call(renderer);
    // Like xrTrackJoinGeometry, but retain the flat hit plane and far endpoint.
    const nearZ = flat.anchor.z, scale = 1 / flat.scale;
    const base = flat.anchor.y - flat.rigY * scale;
    return { nearZ, edgeZ: nearZ - floor.radius * scale,
      floorTopY: base + floor.topHeight * scale,
      trackY: base + Math.min(.001, floor.topHeight - .001) * scale,
      joinWidthWU: flat.lane.widthWU, depthWU: nearZ + flat.lane.farWU };
  };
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
      renderer.currentXrTrackJoin = join;
    },
  };
}
