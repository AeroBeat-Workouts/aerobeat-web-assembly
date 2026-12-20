// @ts-check
// Bind the existing native XR controller and renderer aperture to one menu world.
import { createArThemeAperture } from '@aerobeat/web-renderer';
import { createSurroundingsController } from './surroundings-controller.js';

export function bindHostedSurroundings({ menu, game, entitled, isInGame, isPlaying,
  vrSelected = () => false, changed = () => {}, vrButton, createAperture = createArThemeAperture }) {
  const aperture = createAperture({ app: menu.app, camera: menu.context.camera,
    layerIndex: menu.arEnvironment.layerIndex });
  let signature = '', destroyed = false;
  const notify = () => {
    if (destroyed) return;
    const view = controller.view(), next = JSON.stringify(view);
    if (next !== signature) { signature = next; changed(view); }
  };
  const controller = createSurroundingsController({
    available: () => menu.xr.isAvailable('ar') === true,
    entitled,
    mode: () => menu.xr.mode,
    enter: mode => menu.xr.enter(mode),
    end: () => menu.xr.exit(),
    prepareSwitch: () => {
      // A voluntary switch retains only a paused run. Loss of entitlement must
      // instead use the existing ordinary XR-end path, even during gameplay.
      if (entitled() && isInGame() && !game.beginHostedXrSwitch()) throw new Error('Pause the workout before switching XR modes.');
    },
    completeSwitch: async () => {
      if (game.hostedXrSwitchPending) await game.resumeHostedXrSwitch();
    },
    changed: notify,
  });
  const compose = () => {
    if (destroyed) return;
    const ar = menu.xr.mode === 'ar';
    // Never expose the complete theme while the native lane frame is not ready.
    // Pause, Between, calibration and Results are menus, not gameplay windows.
    const window = ar && isPlaying() ? game.getHostedArThemeWindow() : null;
    const phase = ar ? window ? 'gameplay' : 'menu' : null;
    if (menu.arEnvironment.phase !== phase) menu.arEnvironment.setPhase(phase);
    aperture.setWindow(window);
    // Entitlement comes from live auth. Ending requires no new user activation;
    // an eventual VR entry still requires the separate genuine Enter VR action.
    if (ar && !entitled() && !controller.view().busy) void controller.enterVr();
    notify();
  };
  const continueVr = event => {
    if (destroyed || menu.xr.active || !controller.view().pendingMode) return;
    event.stopImmediatePropagation(); event.preventDefault();
    void controller.enterVr();
  };
  const offXr = menu.xr.onChange(notify);
  menu.app.on('prerender', compose);
  vrButton?.addEventListener('click', continueVr, true);
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    controller.destroy(); offXr();
    menu.app.off('prerender', compose);
    vrButton?.removeEventListener('click', continueVr, true);
    aperture.destroy();
    menu.arEnvironment.setPhase(null);
  };
  menu.onDestroy(destroy);
  return { view: controller.view, vrSelected, toggle: controller.toggle, enterVr: controller.enterVr,
    sync: compose, destroy };
}
