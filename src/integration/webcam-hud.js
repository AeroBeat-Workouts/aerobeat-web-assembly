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
  // Renderer camera parallax runs during update. Correct after all update owners,
  // before render, without feeding nose-derived translation into public layout.
  kit.menu.app.on('postupdate', update); update();
  const off = () => kit.menu.app.off('postupdate', update);
  kit.onDispose?.(off);
  return off;
}
