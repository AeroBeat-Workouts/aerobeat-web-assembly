// @ts-check
// Production screen lifetime only. Routing/data belong to app.js; input stays in menu.hands.
import { createKit } from '../menu/kit/index.js';

/** A replaceable screen host on the existing menu world. */
export function createRound5Host({ menu, pc, makeKit = createKit, makeSharedKit = makeKit,
  sharedRoutes = ['home', 'preview', 'search', 'settings', 'friends', 'account', 'options', 'privacy', 'themes', 'paused', 'between'] }) {
  // Register a migrated route only when its actual renderer binding is installed.
  // App ownership may defer that binding; never put an old renderer inside a new frame.
  const shared = new Set(sharedRoutes);
  let kit = null, kitFactory = null, screen = null, route = null, disposed = false;
  const saved = new Map();
  function suppressStock() {
    if (!screen || disposed) return;
    // Only runtime-owned stock roots/handles: never custom targets or hands globally.
    for (const o of menu.targets) {
      if (!saved.has(o)) saved.set(o, { enabled: o.root.enabled, disabled: o.handle.disabled });
      o.root.enabled = false; o.handle.disabled = true;
    }
  }
  function restoreStock() {
    for (const [o, value] of saved) { o.root.enabled = value.enabled; o.handle.disabled = value.disabled; }
    saved.clear();
  }
  function suspend() {
    if (!screen) return;
    screen.remove(); screen = null; route = null;
    kit?.clear();
    restoreStock();
  }
  function dispose() {
    if (disposed) return;
    suspend(); disposed = true;
    menu.app.off('update', suppressStock);
    offDestroy(); kit?.dispose(); kit = null;
  }
  menu.app.on('update', suppressStock);
  const offDestroy = menu.onDestroy(dispose);
  return {
    get active() { return screen !== null; },
    get route() { return route; },
    get kit() { return kit; },
    get screen() { return screen; },
    show(id, build) {
      if (disposed) return;
      if (typeof build !== 'function') throw new Error('This menu page is not available.');
      const factory = shared.has(id) ? makeSharedKit : makeKit;
      // Keep one kit per supplier: the pinned public kit's target IDs are
      // kit-local. Stage new parts without clearing the usable previous page.
      const candidate = kit && kitFactory === factory ? kit : factory(menu, pc);
      const previousParts = new Set(candidate.items);
      let next;
      try {
        next = build(candidate);
        if (!next || typeof next.reveal !== 'function') throw new Error('This menu page could not render.');
        next.reveal({ delay: 0.15 });
      } catch (error) {
        next?.remove?.();
        if (candidate !== kit) candidate.dispose();
        else candidate.clear(part => !previousParts.has(part));
        throw error;
      }
      screen?.remove();
      // Once Home has staged successfully, don't fade camera/setup surfaces over it.
      // The kit still owns exit cleanup; leave retained and newly staged parts alone.
      if (candidate === kit && id === 'home' && (route === 'setup-webcam' || route === 'setup-vr')) {
        for (const part of previousParts) if (part.removing) {
          part.hidden = true;
          part.root.enabled = false;
        }
      }
      if (candidate !== kit) kit?.dispose();
      kit = candidate; kitFactory = factory; route = id; screen = next;
      suppressStock();
    },
    update(view) { screen?.update(view); },
    suspend, dispose,
  };
}
