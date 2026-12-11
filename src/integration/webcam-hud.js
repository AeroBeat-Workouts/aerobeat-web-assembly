// @ts-check
// Keep flat HUD plates screen-stable under the native camera's nose parallax.
// Only the UI moves; gameplay, equipment, feedback world anchors and XR do not.
export function lockWebcamHud(kit, parts) {
  const camera = kit.ctx.camera, eye = kit.ctx.cameraPosition;
  if (!camera?.getPosition || !eye || kit.menu.xr.active) return () => {};
  const anchors = parts.map(part => ({ part, base: part.base.clone() }));
  const update = () => {
    if (kit.menu.xr.active) return;
    const position = camera.getPosition();
    for (const { part, base } of anchors) {
      part.base.set(base.x + position.x - eye.x, base.y + position.y - eye.y, base.z + position.z - eye.z);
      part.root.setPosition(part.base);
    }
  };
  // Renderer camera parallax runs during update. Correct after all update owners,
  // before render, and keep base current for the public kit's next animation pass.
  kit.menu.app.on('postupdate', update); update();
  const off = () => kit.menu.app.off('postupdate', update);
  kit.onDispose?.(off);
  return off;
}
