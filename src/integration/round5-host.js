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
  // zyfct: one page may be kept, hidden and switched off, on a kit of its own.
  let own = null;    // {key, signature} while the page on screen has its own kit
  let other = null;  // the shared {kit, factory} while it does
  let kept = null;   // {kit, factory, screen, key, signature, route} while it is hidden
  const signature = k => JSON.stringify([k.metrics?.id, k.layout]);
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  function discardKept() {
    if (!kept) return;
    const { screen: page, kit: k } = kept; kept = null;
    page.remove(); k.dispose();
  }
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
    discardKept();
    if (!screen) return;
    screen.remove(); screen = null; route = null;
    // The kit on screen stays and fades out as before; the spare shared one goes.
    other?.kit.dispose(); other = null; own = null;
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
    discardKept,
    /**
     * `keep` = { key, resume(screen) }: leaving this page hides it instead of removing it, and
     * the next show with an equal key (and unchanged layout) only reveals it again.
     */
    show(id, build, { keep } = {}) {
      if (disposed) return;
      if (typeof build !== 'function') throw new Error('This menu page is not available.');
      const factory = shared.has(id) ? makeSharedKit : makeKit;
      // Keep one kit per supplier: the pinned public kit's target IDs are
      // kit-local. Stage new parts without clearing the usable previous page.
      // Leaving the kept page goes back to the shared kit; entering one gets its own.
      const leaving = own && id !== route ? { kit, factory: kitFactory, screen, route, ...own } : null;
      // Phone layouts switch panels, which a kept page would remember: rebuild there as before.
      const entering = Boolean(keep) && id !== route && kit?.metrics?.id !== 'mobile';
      if (entering && kept?.route === id && same(kept.key, keep.key) && kept.signature === signature(kept.kit)) {
        const page = kept; kept = null;
        try {
          page.kit.unpark();
          const resume = () => { keep.resume(page.screen); page.screen.reveal({ delay: 0.15 }); };
          if (page.kit.batch) page.kit.batch(resume); else resume();
        } catch (error) {
          console.warn('Kept menu page could not be reused', error);
          page.screen.remove(); page.kit.dispose();
          return this.show(id, build, { keep });
        }
        screen?.remove();
        other = kit ? { kit, factory: kitFactory } : null;
        kit = page.kit; kitFactory = page.factory; route = id; screen = page.screen;
        own = { key: page.key, signature: page.signature };
        suppressStock();
        return;
      }
      if (entering || kept?.route === id) discardKept();
      let current = leaving ? other : kit ? { kit, factory: kitFactory } : null;
      // Only a kit that can be switched off may hold a kept page.
      const dedicated = entering ? factory(menu, pc) : null;
      const candidate = dedicated ?? (current && current.factory === factory ? current.kit : factory(menu, pc));
      const previousParts = new Set(candidate.items);
      let next;
      try {
        next = build(candidate);
        if (!next || typeof next.reveal !== 'function') throw new Error('This menu page could not render.');
        next.reveal({ delay: 0.15 });
      } catch (error) {
        next?.remove?.();
        if (candidate !== kit && candidate !== current?.kit) candidate.dispose();
        else candidate.clear(part => !previousParts.has(part));
        throw error;
      }
      const keepable = Boolean(keep) && typeof candidate.park === 'function' && candidate.metrics?.id !== 'mobile';
      candidate.unpark?.();
      if (leaving) {
        leaving.screen.park?.(); leaving.kit.park();
        kept = leaving; own = null; other = null;
        if (current && current.kit !== candidate) current.kit.dispose();
      } else {
        screen?.remove();
        if (!(entering && keepable) && kit !== candidate) kit?.dispose();
      }
      if (entering && keepable) {
        // The shared kit stays alive, fading the replaced page.
        other = leaving ? current : kit ? { kit, factory: kitFactory } : null;
        if (leaving && current?.kit === candidate) other = null;
      }
      if (!keepable && keep) { if (other && other.kit !== candidate) other.kit.dispose(); other = null; }
      own = keepable ? { key: keep.key, signature: signature(candidate) } : null;
      kit = candidate; kitFactory = factory; route = id; screen = next;
      suppressStock();
    },
    update(view) { screen?.update(view); },
    suspend, dispose,
  };
}
