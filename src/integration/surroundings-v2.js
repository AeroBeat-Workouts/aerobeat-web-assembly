// @ts-check
// Host state adapter only. The shared kit owns all utility ink, layout and locks.
import { disableTarget } from '@aerobeat/web-ui/menu-kit';

// Both primary and Settings chrome share the same live XR controller.
export function menuSurroundings(menu, getView) {
  const view = () => ({ ...getView(), surroundings: menu.surroundings?.view() });
  const actions = { surroundings: menu.surroundings?.toggle };
  // What the built header shows. A header update repaints all of it, so send only changes (66iaw).
  let shown = [];
  const state = () => {
    const mode = actions.fullscreen && modeButton(menu, actions.fullscreen);
    return [...Object.values(arButton(value(view()))), mode?.icon, mode?.onSelect];
  };
  return {
    utilities: () => surroundingsUtilities(view, actions),
    // Called while the header is built, after utilities().
    mode(fullscreen) {
      actions.fullscreen = fullscreen; shown = state();
      return modeButton(menu, fullscreen);
    },
    sync(bars) {
      if (!menu.surroundings) return;
      const next = state(), changed = next.length !== shown.length || next.some((v, i) => v !== shown[i]);
      syncSurroundingsUtility(bars, menu, view(), actions, changed);
      shown = next;
    },
  };
}

const value = view => view?.surroundings ?? {};
const busy = view => Boolean(view?.busy || view?.saving || view?.loading || value(view).busy);

/** Include this descriptor in the existing public bars utilities, when supported.
 * Capability changes rebuild bars through the owning screen's normal lifecycle.
 * State changes use syncSurroundingsUtility without replacing any native target.
 */
export function surroundingsUtilities(getView, actions) {
  const state = value(getView());
  if (state.available !== true) return [];
  return [{ ...arButton(state),
    onSelect: () => {
      const view = getView(), state = value(view);
      if (state.available === true && state.locked !== true && !busy(view)) return actions.surroundings?.();
    } }];
}

function modeButton(menu, fullscreen) {
  const xr = menu.xr, ar = menu.surroundings;
  if (xr.mode === 'ar' || (!xr.active && (ar?.vrSelected?.() || ar?.view().pendingMode))) {
    return { id: 'mode', icon: 'headset', onSelect: ar.enterVr };
  }
  return { id: 'mode', icon: xr.active ? 'exitvr' : 'fullscreen', onSelect: fullscreen };
}

function arButton(state) {
  return { id: 'surroundings', icon: state.active ? 'exitvr' : 'show-surroundings',
    tip: state.active ? 'Exit AR' : 'Enter AR', selected: false, locked: state.locked === true };
}

export function syncSurroundingsUtility(bars, menu, view, actions, changed = true) {
  const state = value(view);
  const utilities = [arButton(state)];
  if (actions.fullscreen) utilities.push(modeButton(menu, actions.fullscreen));
  if (changed) bars.update({ utilities });
  const part = bars.find(p => p.name === 'v2-utility-surroundings' || p.key === 'v2-utility-surroundings');
  if (!part) return;
  // Locked is not disabled: the shared kit must still route it to Upgrade.
  disableTarget(menu, part, state.available !== true || busy(view) || typeof actions.surroundings !== 'function');
}
