// @ts-check
// Existing place data and onItem actions, rendered on the host-owned menu.
// No account, acquisition, entitlement or playback decisions belong here.
import { part, button, text, rowBackground, palette, buildHomeV2Bars, isNarrow } from '@aerobeat/web-ui/menu-kit';

export function renderLibraryV2(kit, initial, actions) {
  const menu = kit.menu, width = isNarrow(menu) ? 600 : 760;
  let view = initial, removed = false;
  const parts = [], rows = [];
  const request = (fn, ...args) => { if (!removed) return fn?.(...args); };
  const nav = ['home', 'search', 'library', 'friends', 'settings'].map(key => ({ key,
    label: key[0].toUpperCase() + key.slice(1), icon: key }));
  parts.push(...buildHomeV2Bars({ kit, menu }, { selected: 'library', items: nav,
    account: { label: view.signedIn ? view.handle?.split('#')[0] || 'Your account' : 'Guest',
      subLabel: view.signedIn ? view.tierLabel || '' : 'Login To Save Progress', onSelect: () => request(actions.account) },
    utilities: [
      { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: () => request(actions.fullscreen) },
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: () => request(actions.calibrate) },
      { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: () => request(actions.settings) },
    ], onSelect: key => request(actions[key]) }));
  parts.push(part(kit, 'library-v2-panel', 800, 523, width, 650, (g, W) => {
    text(g, view.title || 'Library', 24, 52, { size: 30, max: W - 48 });
    text(g, (view.lines || []).join(' · '), 24, 86,
      { size: 17, weight: 400, color: palette.mutedText, max: W - 48 });
  }));
  function buildRows() {
    for (const p of rows) { kit.remove(p); parts.splice(parts.indexOf(p), 1); }
    rows.length = 0;
    (view.items || []).forEach((item, index) => {
      const p = part(kit, `library-row-${index}`, 800, 340 + index * 92, width - 48, 70, (g, W, H) => {
        rowBackground(g, W, H);
        text(g, item.title || '', 20, item.sub ? 29 : 43, { size: 21, max: W - 40 });
        if (item.sub) text(g, item.sub, 20, 54, { size: 15, weight: 400, color: palette.mutedText, max: W - 40 });
      }, () => request(actions.select, item, index), { kind: 'plate', noMat: true, depth: 1.7 });
      rows.push(p); parts.push(p);
    });
  }
  buildRows();
  parts.push(button(kit, 'back', 800, 799, 240, 54, 'Back', () => request(actions.back)));
  return { parts,
    update(next) { if (removed) return; view = next ?? view; buildRows(); for (const p of parts) p.redraw(); kit.reveal(rows, { delay: 0 }); },
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() { if (removed) return; removed = true; for (const p of parts) kit.remove(p); parts.length = 0; rows.length = 0; },
  };
}
