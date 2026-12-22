// @ts-check
// Bind the existing native XR controller and renderer aperture to one menu world.
import { createArThemeAperture } from '@aerobeat/web-renderer';
import { createSurroundingsController } from './surroundings-controller.js';

export function bindHostedSurroundings({ menu, game, entitled, isInGame, isPlaying,
  vrSelected = () => false, changed = () => {}, vrButton, retryDialog, createAperture = createArThemeAperture }) {
  const aperture = createAperture({ app: menu.app, camera: menu.context.camera,
    layerIndex: menu.arEnvironment.layerIndex, themeLayers: menu.arEnvironment.themeLayers });
  let signature = '', destroyed = false;
  const notify = () => {
    if (destroyed) return;
    const view = controller.view(), next = JSON.stringify(view);
    if (next === signature) return;
    signature = next;
    if (retryDialog) {
      const retry = !menu.xr.active && !view.busy && !view.status && view.pendingMode;
      if (retry && (retry === 'vr' || (view.available && !view.locked))) {
        retryButton.textContent = `Tap to enter ${retry.toUpperCase()}`;
        retryDialog.showModal();
      } else retryDialog.close();
    }
    changed(view);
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
  const retryButton = retryDialog?.querySelector('button');
  const retry = () => {
    if (!retryDialog.open || menu.xr.active) return;
    if (controller.view().pendingMode === 'ar') void controller.toggle();
    else void controller.enterVr();
  };
  retryButton?.addEventListener('click', retry);
  const offXr = menu.xr.onChange(notify);
  menu.app.on('prerender', compose);
  vrButton?.addEventListener('click', continueVr, true);
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    controller.destroy(); offXr();
    retryButton?.removeEventListener('click', retry);
    retryDialog?.close();
    menu.app.off('prerender', compose);
    vrButton?.removeEventListener('click', continueVr, true);
    aperture.destroy();
    menu.arEnvironment.setPhase(null);
  };
  menu.onDestroy(destroy);
  // Menu actions fire at selectstart. Keep the old session alive through
  // select (trigger release), the browser's user activation, before ending it.
  const onSelect = action => menu.xr.active ? menu.xr.runAfterSelect(action) : action();
  return { view: controller.view, vrSelected,
    toggle: () => menu.xr.mode === 'vr' ? onSelect(controller.toggle) : controller.toggle(),
    enterVr: () => onSelect(controller.enterVr),
    sync: compose, destroy };
}
