// @ts-check
// One public supplier for the actually migrated menu routes.
import { createKit, bindMenuTheme, attachMenuFraming, getScrollRegions, mountScrollInput } from '@aerobeat/web-ui/menu-kit';
import { ONBOARDING_V2_ROUTES } from './onboarding-v2.js';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';

export function createMenuKit(menu, pc) {
  bindMenuTheme(primitives);
  return createKit(menu, pc);
}

/** Menu FOV framing never owns gameplay; flat Pause moves only its public roots. */
export function attachSharedMenuFraming(menu, host, isMenuVisible, refresh) {
  const offMenu = attachMenuFraming(menu, {
    get current() { return host.active ? host.route : null; },
    refresh,
  }, { isMenuVisible, framedScreens: new Set(['home', 'preview', 'search', 'settings', 'account', 'options', 'more', 'privacy', 'themes', ...ONBOARDING_V2_ROUTES]) });
  const ctx = menu.context, camera = ctx.camera, pc = ctx.pc;
  let inverse, local;
  let placed = new Set();
  const restore = part => {
    if (part.alive === false) return;
    part.root.setPosition(part.base);
    part.root.setRotation(ctx.cameraRotation);
    part.root.setLocalScale(part.px, part.px, part.px);
  };
  function framePause() {
    const parts = !menu.xr.active && host.active && host.route === 'paused' ? host.screen.parts : [];
    const current = new Set(parts);
    // XR's kit update has already installed its native panel planes. Do not
    // overwrite those with a flat restoration on the first headset frame.
    for (const part of placed) if (!current.has(part) && !menu.xr.active) restore(part);
    placed = current;
    if (!parts.length) return;
    // The renderer changes this SAME camera for Flow/Boxing, including its FOV.
    // Keep public design bases intact: scroll/layout owns them, not the camera.
    const layout = host.kit.layout, aspect = innerWidth / innerHeight;
    const tan = Math.tan(camera.camera.fov * Math.PI / 360) / (camera.camera.horizontalFov ? aspect : 1);
    const pxPerDepth = 2 * tan / Math.max(layout.height, layout.width / aspect);
    const scale = pxPerDepth / ctx.pxAt(1), rotation = camera.getRotation(), eye = camera.getPosition();
    inverse ??= ctx.cameraRotation.clone(); local ??= new pc.Vec3();
    inverse.copy(ctx.cameraRotation).invert();
    for (const part of parts) {
      inverse.transformVector(local.sub2(part.base, ctx.cameraPosition), local);
      local.x *= scale; local.y *= scale;
      rotation.transformVector(local, local).add(eye);
      part.root.setPosition(local);
      part.root.setRotation(rotation);
      part.root.setLocalScale(part.px * scale, part.px * scale, part.px * scale);
    }
  }
  // Both native camera and public kit layout run during update. Hit planes are
  // children of these roots, so pixels and native targets move together.
  menu.app.on('postupdate', framePause);
  const canScroll = () => host.active && isMenuVisible() && !menu.destroyed && !menu.moving &&
    !(host.route === 'preview' && host.screen?.snapshot?.()?.modal);
  menu.xr?.setScrollRegions?.(() => canScroll() ? getScrollRegions(menu) : []);
  const canvas = menu.app.graphicsDevice?.canvas;
  const unmount = canvas?.ownerDocument && mountScrollInput(menu, {
    canvas,
    enabled: () => !menu.xr.active && canScroll(),
    toDesign(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      // Use the live camera FOV, including narrow framing. Captured drags may leave the canvas.
      const point = camera.camera.screenToWorld(clientX - rect.left, clientY - rect.top, 1);
      const projected = menu.designProject(point);
      return projected.depth > 0 ? projected : null;
    },
  });
  return Object.assign(() => {
    unmount?.();
    menu.xr?.setScrollRegions?.(null);
    menu.app.off('postupdate', framePause);
    for (const part of placed) restore(part);
    placed.clear(); offMenu();
  }, { tick: offMenu.tick, reset: offMenu.reset });
}
