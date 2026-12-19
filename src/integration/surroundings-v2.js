// @ts-check
// Host state adapter only. The shared kit owns all utility ink, layout and locks.
import { disableTarget } from '@aerobeat/web-ui/menu-kit';

// Both primary and Settings chrome share the same live XR controller.
export function menuSurroundings(menu, getView) {
  const view = () => ({ ...getView(), surroundings: menu.surroundings?.view() });
  const actions = { surroundings: menu.surroundings?.toggle };
  return {
    utilities: () => surroundingsUtilities(view, actions),
    mode(fullscreen) {
      if (!menu.xr.active && menu.surroundings?.view().pendingMode) {
        return { id: 'mode', icon: 'headset', onSelect: menu.surroundings.enterVr };
      }
      return { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: fullscreen };
    },
    sync(bars) { if (menu.surroundings) syncSurroundingsUtility(bars, menu, view(), actions); },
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
  return [{ id: 'surroundings', icon: 'show-surroundings', tip: 'Show Surroundings',
    selected: state.active === true, locked: state.locked === true,
    onSelect: () => {
      const view = getView(), state = value(view);
      if (state.available === true && state.locked !== true && !busy(view)) return actions.surroundings?.();
    } }];
}

export function syncSurroundingsUtility(bars, menu, view, actions) {
  const state = value(view);
  bars.update({ utilities: [{ id: 'surroundings', selected: state.active === true,
    locked: state.locked === true }] });
  const part = bars.find(p => p.name === 'v2-utility-surroundings' || p.key === 'v2-utility-surroundings');
  if (!part) return;
  // Locked is not disabled: the shared kit must still route it to Upgrade.
  disableTarget(menu, part, state.available !== true || busy(view) || typeof actions.surroundings !== 'function');
}
