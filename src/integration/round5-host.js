// @ts-check
// Production screen lifetime only. Routing/data belong to app.js; input stays in menu.hands.
import { createKit } from '../menu/kit/index.js';

/** A replaceable screen host on the existing menu world. */
export function createRound5Host({ menu, pc, makeKit = createKit }) {
  let kit = null, screen = null, route = null, disposed = false;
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
      screen?.remove();
      kit ??= makeKit(menu, pc);
      kit.clear();
      route = id; screen = build(kit);
      suppressStock(); screen.reveal({ delay: 0.15 });
    },
    update(view) { screen?.update(view); },
    suspend, dispose,
  };
}
