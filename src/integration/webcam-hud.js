// @ts-check
// Keep flat HUD plates screen-stable under the native camera's nose parallax.
// Only the UI moves; gameplay, equipment, feedback world anchors and XR do not.
export function lockWebcamHud(kit, parts) {
  const camera = kit.ctx.camera, eye = kit.ctx.cameraPosition;
  if (!camera?.getPosition || !eye || kit.menu.xr.active) return () => {};
  const update = () => {
    if (kit.menu.xr.active) return;
    const position = camera.getPosition();
    for (const part of parts) {
      const base = part.base;
      // Public layout/scroll owns base. Camera compensation belongs only to the rendered root.
      part.root.setPosition(base.x + position.x - eye.x, base.y + position.y - eye.y, base.z + position.z - eye.z);
    }
  };
  // PlayCanvas fires prerender after the kit resets roots and the camera moves.
  // The systems postUpdate event runs too early and isn't an application event.
  kit.menu.app.on('prerender', update); update();
  const off = () => kit.menu.app.off('prerender', update);
  kit.onDispose?.(off);
  return off;
}
