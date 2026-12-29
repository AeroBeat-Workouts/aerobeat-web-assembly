// @ts-check
/**
 * Draw public design parts on the screen of the live camera. The renderer moves
 * this SAME camera for Flow/Boxing (position, pitch and FOV), so the menu design
 * frame no longer matches the view. Public bases stay intact (layout and scroll
 * own them); only rendered roots move. The fitted layout frame fills the screen
 * exactly as it does in the menu. A part's optional `hudScale` sizes it around
 * its own centre.
 */
export function frameToCamera(ctx, layout, parts, scratch = {}) {
  const camera = ctx.camera, aspect = innerWidth / innerHeight;
  if (!(Number.isFinite(aspect) && aspect > 0)) return;
  const tan = Math.tan(camera.camera.fov * Math.PI / 360) / (camera.camera.horizontalFov ? aspect : 1);
  const pxPerDepth = 2 * tan / Math.max(layout.height, layout.width / aspect);
  const scale = pxPerDepth / ctx.pxAt(1), rotation = camera.getRotation(), eye = camera.getPosition();
  const inverse = scratch.inverse ??= ctx.cameraRotation.clone(), local = scratch.local ??= new ctx.pc.Vec3();
  inverse.copy(ctx.cameraRotation).invert();
  for (const part of parts) {
    inverse.transformVector(local.sub2(part.base, ctx.cameraPosition), local);
    local.x *= scale; local.y *= scale;
    rotation.transformVector(local, local).add(eye);
    const size = part.px * (part.hudScale ?? 1) * scale;
    part.root.setPosition(local);
    part.root.setRotation(rotation);
    part.root.setLocalScale(size, size, size);
  }
}

// Keep flat HUD plates screen-stable. Phone portrait follows the whole live
// camera (frameToCamera). Desktop only cancels the native camera's nose
// parallax. Gameplay, equipment, feedback world anchors and XR do not move.
export function lockWebcamHud(kit, parts) {
  const ctx = kit.ctx, camera = ctx.camera, eye = ctx.cameraPosition;
  if (!camera?.getPosition || !eye || kit.menu.xr.active) return () => {};
  const scratch = {};
  const update = () => {
    if (kit.menu.xr.active) return;
    if (kit.metrics?.phonePortrait && camera.camera && ctx.pc) { frameToCamera(ctx, kit.layout, parts, scratch); return; }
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
