// @ts-check
// Root owns identity, navigation, policy and persistence. Public screens own bodies.
import { buildHomeV2Bars, disableTarget } from '@aerobeat/web-ui/menu-kit';
import * as screens from '@aerobeat/web-ui/screens';

const NAV = [
  { key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' },
  { key: 'library', label: 'Library', icon: 'library' }, { key: 'friends', label: 'Friends', icon: 'friends' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

// Shared host chrome/lifetime only; no body drawing or fallback renderer.
export function utilityScreen(kit, initial, actions, selected, createBody) {
  const menu = kit.menu, parts = [];
  let view = initial ?? {}, removed = false;
  const busy = () => Boolean(view.saving || view.loading);
  const request = (fn, ...args) => { if (!removed && !busy()) return fn?.(...args); };
  const account = { label: '', subLabel: '', onSelect: () => request(actions.account) };
  const navigation = [{ key: 'back', label: 'Back', icon: 'back' }, ...NAV.slice(1)];
  const createBars = () => buildHomeV2Bars({ kit, menu }, { account, selected, items: navigation,
    utilities: [
      { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: () => request(actions.fullscreen) },
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: () => request(actions.calibrate) },
      { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: () => request(actions.settings) },
    ], onSelect: key => request(actions[key]) });
  const barFrame = () => JSON.stringify([kit.metrics, kit.layout, menu.xr.active]);
  let bars = createBars(), frame = barFrame(), body;
  try { body = createBody(request); }
  catch (error) { bars.dispose?.(); for (const p of bars) kit.remove(p); throw error; }
  function refresh() {
    const nextFrame = barFrame();
    if (nextFrame !== frame) {
      bars.dispose?.(); for (const p of bars) kit.remove(p);
      bars = createBars(); frame = nextFrame; kit.reveal(bars, { delay: 0 });
    }
    account.label = view.signedIn === true ? view.handle?.split('#')[0] || 'Your account' : view.signedIn === false ? 'Guest' : '—';
    account.subLabel = view.signedIn === true ? view.tierLabel || '' : view.signedIn === false ? 'Login To Save Progress' : '';
    parts.splice(0, parts.length, ...bars, ...body.parts);
    for (const item of navigation) { const p = bars.find(p => p.name === 'v2-nav-' + item.key); p.set({ locked: false }); disableTarget(menu, p, busy() || !actions[item.key]); }
    for (const [name, action] of [['v2-top-bar', 'account'], ['v2-utility-mode', 'fullscreen'], ['v2-utility-calibrate', 'calibrate'], ['v2-utility-settings', 'settings']])
      disableTarget(menu, bars.find(p => p.name === name), busy() || !actions[action]);
    for (const p of bars) p.redraw();
  }
  refresh();
  return { parts,
    update(next) { if (removed) return; view = next ?? view; body.update(view); refresh(); },
    reveal(options) { if (!removed) { kit.reveal(bars, options); body.reveal(options); } },
    remove() { if (removed) return; removed = true; body.remove(); bars.dispose?.(); for (const p of bars) kit.remove(p); parts.length = 0; },
  };
}

// Map supplied models once on each complete snapshot, retaining SDK update/lifecycle.
export function publicUtility(kit, view, actions, selected, factory, model, intents, aliases = () => {}) {
  if (typeof factory !== 'function') throw new Error('Required public utility screen is not available in the pinned UI supplier.');
  return utilityScreen(kit, view, actions, selected, request => {
    const sdkActions = Object.fromEntries(Object.entries(intents(request)).filter(([, value]) => typeof value === 'function'));
    const body = factory({ kit, menu: kit.menu }, { model: model(view), actions: sdkActions });
    aliases(body.parts);
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options), remove: () => body.remove(),
      update(next) { body.update(model(next)); aliases(body.parts); } };
  });
}
const message = v => v.error || (v.loading ? 'Loading…' : v.saving ? 'Saving…' : null);
const entry = (r, busy) => ({ id: r.id, label: r.label, disabled: busy || Boolean(r.disabled), locked: Boolean(r.locked) });
export const renderSettingsV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createSettingsScreen,
  v => ({ title: 'Settings', message: message(v), versionText: v.versionText ?? null,
    entries: (v.groups ?? []).map(r => entry(r, Boolean(v.loading || v.saving))) }),
  request => ({ selectSetting: actions.select && ((id, p, input) => request(actions.select, id, p, input)) }),
  parts => { for (const p of parts) if (p.settingId) p.name = 'settings-' + p.settingId; });

export const renderAccountV2 = (kit, view, actions) => publicUtility(kit, view, actions, null, screens.createAccountScreen,
  v => ({ signedIn: v.signedIn === true, account: { handle: v.handle ?? null, initial: v.initial ?? null,
    tierLabel: v.tierLabel ?? null, friendCode: v.friendCode ?? null, scoreLabel: v.scoreLabel ?? null, avatar: v.avatar ?? null },
    progress: { dayStreak: v.progress?.dayStreak ?? null, weekStreak: v.progress?.weekStreak ?? null,
      totalHours: v.progress?.totalHours ?? null, weekMinutes: v.progress?.weekMinutes ?? null,
      trendPoints: v.progress?.trendPoints ?? null, trendsLocked: v.progress?.trendsLocked === true, disabled: true },
    rows: (v.rows ?? []).map(r => ({ ...entry(r, Boolean(v.saving || v.loading)), sub: r.sub ?? null, value: r.value ?? null })),
    signInDisabled: Boolean(v.saving || v.loading), showBack: false }),
  request => ({ signIn: actions.signIn && ((p, input) => request(actions.signIn, p, input)),
    selectAccountItem: actions.select && ((id, p, input) => request(actions.select, id, p, input)) }));

export const renderCameraMenuControlsV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createCameraMenuControlsScreen,
  v => { const { title, subtitle, value, enabled, options, error } = v; return { title, subtitle, value, enabled, options, error }; },
  request => ({ setCameraControls: actions.setCameraControls && ((id, p, input) => request(actions.setCameraControls, id, p, input)) }));

// Missing contracts are dependencies, never a reason to retain the duplicate body.
export function renderOptionsV2() { throw new Error('Required public utility screen Options is not available in the pinned UI supplier.'); }
export function renderInfoAboutV2() { throw new Error('Required public utility screen Info/About is not available in the pinned UI supplier.'); }
