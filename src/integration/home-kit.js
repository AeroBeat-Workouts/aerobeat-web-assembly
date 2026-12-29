// @ts-check
// One public supplier for the actually migrated menu routes.
import { createKit, createWristConfirm, bindMenuTheme, attachMenuFraming, getScrollRegions, mountScrollInput } from '@aerobeat/web-ui/menu-kit';
import { ONBOARDING_V2_ROUTES } from './onboarding-v2.js';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';

// A cold seasonal start loads its own face, not Aqua Sans. Bind before layout,
// including XR theme changes that reuse the existing kit.
export function bindMenuTypeface(theme) {
  bindMenuTheme({ ...primitives, FONT: theme?.typeface || primitives.FONT });
}
export { createKit as createMenuKit };

/** Menu FOV framing never owns gameplay; flat Pause moves only its public roots. */
export function attachSharedMenuFraming(menu, host, isMenuVisible, refresh) {
  const offMenu = attachMenuFraming(menu, {
    get current() { return host.active ? host.route : null; },
    refresh,
  }, { isMenuVisible, framedScreens: new Set(['home', 'weekly-goal', 'preview', 'station', 'results', 'search', 'library', 'create', 'lobby', 'recordings', 'archive', 'for-you', 'settings', 'audio', 'avatar', 'icon', 'achievements', 'multiplayer', 'settings-rewards', 'settings-more', 'settings-friends', 'privacy-policy', 'info', 'friends', 'account', 'options', 'privacy', 'themes', 'camera-menu-controls', ...ONBOARDING_V2_ROUTES]) });
  const ctx = menu.context, camera = ctx.camera, pc = ctx.pc;
  let inverse, local;
  let placed = new Set();
  const restore = part => {
    if (part.alive === false) return;
    part.root.setPosition(part.base);
    part.root.setRotation(ctx.cameraRotation);
    part.root.setLocalScale(part.px, part.px, part.px);
  };
  const overGameplay = () => host.route === 'paused' || host.route === 'between' ||
    (host.route === 'setup-webcam' && !isMenuVisible() && !menu.hidden);
  function frameFlatUi() {
    // Keep disabled roots for flat restoration; XR owns placement until exit.
    if (menu.xr.active) return;
    // Results still runs in game mode. Reclaim the menu view after hosted updates.
    if (host.active && host.route === 'results') {
      camera.setPosition(ctx.cameraPosition);
      camera.setRotation(ctx.cameraRotation);
      const layout = host.kit.layout;
      const fitHeight = Math.max(layout.height, layout.width / (innerWidth / innerHeight));
      camera.camera.fov = 2 * Math.atan(ctx.pxAt(1) * fitHeight / 2) * 180 / Math.PI;
    }
    // Up Next keeps the gameplay camera, so the view does not jump between songs.
    const parts = host.active && overGameplay() ? host.screen.parts : [];
    const current = new Set(parts);
    if (parts.length && confirmKit === host.kit && confirm) {
      for (const part of confirmKit.items) if (part.name === 'wrist-confirm' && !part.removing) current.add(part);
    }
    for (const part of placed) if (!current.has(part)) restore(part);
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
    for (const part of current) {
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
  menu.app.on('prerender', frameFlatUi);
  const canScroll = () => {
    if (!host.active || !isMenuVisible() || menu.destroyed || menu.moving) return false;
    const modal = host.route === 'preview' && host.screen?.snapshot?.()?.modal;
    if (!modal) return true;
    // Phone Read More suspends the underlying page and owns its own scroll region.
    return !menu.xr.active && !!host.kit?.metrics?.phonePortrait &&
      (modal === 'playlist-description' || modal === 'song-description');
  };
  menu.xr?.setScrollRegions?.(() => canScroll() ? getScrollRegions(menu) : []);
  const canvas = menu.app.graphicsDevice?.canvas;
  let confirm, confirmKit;
  function clearConfirm() {
    confirm?.remove();
    confirm = confirmKit = null;
  }
  menu.hands?.setWristConfirm?.((primary, other) => {
    if (confirmKit !== host.kit) clearConfirm();
    if (!primary || !other || !host.active || !host.kit || menu.xr.active || menu.moving ||
        menu.hidden || menu.destroyed || (!isMenuVisible() && !overGameplay())) {
      clearConfirm(); return null;
    }
    // Native wrists already use canvas-local CSS pixels. Pause uses its own fitted camera.
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) { clearConfirm(); return null; }
    const layout = host.kit.layout;
    const scale = Math.max(layout.width / width, layout.height / height);
    const project = (x, y) => overGameplay()
      ? { x: layout.width / 2 + (x - width / 2) * scale, y: layout.height / 2 + (y - height / 2) * scale, depth: 1 }
      : menu.designProject(camera.camera.screenToWorld(x, y, 1));
    const a = project(0, 0), b = project(width, height), p = project(other.x, other.y);
    if (!(a.depth > 0 && b.depth > 0 && p.depth > 0)) { clearConfirm(); return null; }
    confirmKit = host.kit;
    confirm ??= createWristConfirm(confirmKit);
    const region = confirm.update({
      primary, filled: true,
      bounds: { left: a.x, top: a.y, right: b.x, bottom: b.y },
    });
    return region && p.x >= region.left && p.x <= region.right && p.y >= region.top && p.y <= region.bottom;
  });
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
    menu.hands?.setWristConfirm?.(null);
    clearConfirm();
    unmount?.();
    menu.xr?.setScrollRegions?.(null);
    menu.app.off('prerender', frameFlatUi);
    if (!menu.xr.active) for (const part of placed) restore(part);
    placed.clear(); offMenu();
  }, { tick: offMenu.tick, reset: offMenu.reset });
}
