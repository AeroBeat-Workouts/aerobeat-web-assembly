// @ts-check
// Settings/Account/Options composition; the existing app owns routes, entitlements,
// export/delete confirmation, persistence and every action. No legacy renderer is wrapped.
import { part, button, text, glyph, toggle, rowBackground, palette, wrapLines,
  buildHomeV2Bars, isNarrow, disableTarget } from '@aerobeat/web-ui/menu-kit';
import { createCameraMenuControlsScreen } from '@aerobeat/web-ui/screens';

const NAV = [
  { key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' },
  { key: 'library', label: 'Library', icon: 'library' }, { key: 'friends', label: 'Friends', icon: 'friends' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

// Only shared presentation lifecycle. No service, storage, route or account state is created.
function screen(kit, initial, actions, route) {
  const menu = kit.menu, narrow = isNarrow(menu), width = narrow ? 600 : 760;
  let view = initial, removed = false, body = [], bindings = [], signature = '', sharedBody = null;
  const cameraControls = route === 'camera-menu-controls';
  const navigation = cameraControls ? [{ key: 'back', label: 'Back', icon: 'back' }, ...NAV.slice(1)] : NAV;
  // Account/chrome facts never enter the public body's exact six-field model.
  const cameraModel = () => { const { title, subtitle, value, enabled, options, error } = view;
    return { title, subtitle, value, enabled, options, error }; };
  const parts = [], account = { label: '', subLabel: '', onSelect: () => request(actions.account) };
  const busy = () => Boolean(view.saving || view.loading);
  const request = (fn, ...args) => { if (!removed && !busy()) return fn?.(...args); };
  const bars = buildHomeV2Bars({ kit, menu }, { account,
    selected: route === 'options' ? 'home' : route === 'settings' || cameraControls ? 'settings' : null,
    items: navigation, utilities: [
      { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: () => request(actions.fullscreen) },
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: () => request(actions.calibrate) },
      { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: () => request(actions.settings) },
    ], onSelect: key => request(actions[key]) });
  const add = (p, patch) => { body.push(p); if (patch) bindings.push([p, patch]); return p; };
  const panel = (title, detail) => add(part(kit, `${route}-v2-panel`, 800, 523, width, 650, (g, W) => {
    text(g, title, 24, 52, { size: 30, max: W - 48 });
    if (detail) text(g, detail(), 24, 86, { size: 17, weight: 400, color: palette.mutedText, max: W - 48 });
    const message = view.error || '';
    wrapLines(g, message, W - 48, { size: 17 }).slice(0, 2).forEach((line, i) => text(g, line, 24, 504 + i * 24,
      { size: 17, weight: 400, color: palette.mutedText, max: W - 48 }));
    if (route === 'settings' && view.versionText) text(g, view.versionText, W / 2, 558,
      { size: 15, weight: 400, color: palette.mutedText, align: 'center', max: W - 48 });
  }));
  const row = (name, x, y, w, entry, select) => add(part(kit, name, x, y, w, 70, (g, W, H) => {
    const v = entry(); rowBackground(g, W, H);
    if (v.icon) glyph(g, v.icon, 28, H / 2, 10, palette.text);
    const left = v.icon ? 54 : 18, right = v.value ? Math.min(130, W * 0.4) : v.locked ? 46 : 18;
    text(g, v.label || '', left, v.sub ? 29 : 42, { size: 19, max: W - left - right });
    if (v.sub) text(g, v.sub, left, 53, { size: 13, weight: 400, color: palette.mutedText, max: W - left - right });
    if (v.value) text(g, v.value, W - 18, 42, { size: 16, align: 'right', color: palette.mutedText, max: right - 12 });
  }, () => { const v = entry(); if (v.id && !v.disabled && !v.locked) request(select); }, { kind: 'plate', noMat: true, depth: 1.7 }),
  () => ({ disabled: busy() || Boolean(entry().disabled), locked: Boolean(entry().locked) }));
  const footer = (done = false) => {
    add(button(kit, 'back', done ? 800 - width / 4 : 800, 799, done ? 210 : 240, 54, 'Back', () => request(actions.back)), () => ({ disabled: busy() }));
    if (done) add(button(kit, 'opt-done', 800 + width / 4, 799, 210, 54, 'Done', () => request(actions.done)), () => ({ disabled: busy() }));
  };
  function build() {
    for (const p of body) kit.remove(p);
    body = []; bindings = [];
    if (cameraControls) {
      sharedBody = createCameraMenuControlsScreen({ kit, menu }, { model: cameraModel(), actions: {
        setCameraControls: typeof actions.setCameraControls === 'function'
          ? (id, nativePart, input) => request(actions.setCameraControls, id, nativePart, input) : undefined,
      } });
    } else if (route === 'settings') {
      panel('Settings');
      const groups = view.groups || [], cell = (width - 72) / 2;
      groups.forEach((group, i) => row('settings-' + group.id, 800 + (i % 2 ? 1 : -1) * (cell + 24) / 2,
        304 + Math.floor(i / 2) * 92, cell, () => (view.groups || []).find(g => g.id === group.id) || {}, () => actions.select(group.id)));
      footer();
    } else if (route === 'account') {
      panel('Account', () => view.signedIn ? '' : 'You are playing as a guest.');
      if (!view.signedIn) {
        add(button(kit, 'account-signin', 800, 400, width - 96, 70, 'Sign in', () => request(actions.signIn)), () => ({ disabled: busy() }));
        add(part(kit, 'account-guest-note', 800, 531, width - 48, 130, (g, W) => {
          ['Signing in keeps your athlete score, streak and', 'progress, and lets you add friends.'].forEach((line, i) => text(g, line, W / 2, 48 + i * 26,
            { size: 18, weight: 400, align: 'center', max: W - 36 }));
        }, null, { kind: 'plate', noMat: true, depth: 1.7 }));
      } else {
        add(part(kit, 'account-card', 800, 323, width - 48, 96, (g, W) => {
          const right = view.scoreLabel ? 160 : 0;
          text(g, view.handle || 'Your account', 0, 32, { size: 26, max: W - right - 18 });
          if (view.scoreLabel) text(g, view.scoreLabel, W, 32, { size: 20, align: 'right', max: 150 });
          text(g, [view.tierLabel, view.friendCode && `friend code ${view.friendCode}`, view.ageLabel].filter(Boolean).join(' · '),
            0, 66, { size: 16, weight: 400, color: palette.mutedText, max: W });
        }, null, { kind: 'plate', noMat: true, depth: 1.7 }));
        const cell = (width - 72) / 2;
        (view.rows || []).forEach((entry, i) => row('account-' + entry.id, 800 + (i % 2 ? 1 : -1) * (cell + 24) / 2,
          421 + Math.floor(i / 2) * 92, cell, () => (view.rows || []).find(r => r.id === entry.id) || {}, () => actions.select(entry.id)));
      }
      footer();
    } else {
      panel('Options', () => 'Automatic difficulty follows your athlete score.');
      add(part(kit, 'opt-difficulty', 800, 350, width - 48, 78, (g, W, H) => {
        rowBackground(g, W, H);
        const fixed = view.paid === true && Number.isInteger(view.difficulty) && view.difficulty >= 1 && view.difficulty <= 5;
        text(g, 'Difficulty', 20, 31, { size: 23 });
        text(g, fixed ? 'Fixed level' : view.difficulty == null ? '—' : 'Automatic', 20, 57, { size: 15, color: palette.mutedText, weight: 400 });
        text(g, fixed ? `Level ${view.difficulty}` : view.difficulty == null ? '—' : 'Auto', W - 20, H / 2 + 7, { size: 19, align: 'right', max: 120 });
      }, () => {
        if (view.paid !== true || view.difficulty == null) return;
        request(actions.setDifficulty, view.difficulty === 'auto' ? 1 : view.difficulty >= 5 ? 'auto' : view.difficulty + 1);
      }, { kind: 'plate', noMat: true, depth: 1.7 }), () => ({ locked: view.paid !== true, disabled: busy() || view.difficulty == null }));
      [['obstaclesOff', 'Obstacles off'], ['oneHanded', 'One-handed'], ['seated', 'Seated']].forEach(([key, label], i) => {
        const available = key === 'obstaclesOff'; // Only the existing Options callback supports this setting.
        add(part(kit, 'opt-' + key, 800, 455 + i * 92, width - 48, 74, (g, W, H) => {
          rowBackground(g, W, H); text(g, label, 20, available ? 45 : 31, { size: 23, max: W - 152 });
          if (!available) text(g, 'Coming soon', 20, 55, { size: 15, weight: 400, color: palette.mutedText, max: W - 152 });
          if (typeof view[key] === 'boolean') toggle(g, W - 110, H / 2 - 15, available && view[key]);
          else text(g, '—', W - 50, H / 2 + 7, { size: 22, align: 'center' });
        }, () => { if (available && typeof view[key] === 'boolean') request(actions.setOption, key, !view[key]); },
        { kind: 'plate', noMat: true, depth: 1.7 }), () => ({ disabled: !available || busy() || typeof view[key] !== 'boolean' }));
      });
      footer(true);
    }
    parts.splice(0, parts.length, ...bars, ...body, ...(sharedBody?.parts ?? []));
  }
  function refresh() {
    account.label = view.signedIn ? view.handle?.split('#')[0] || 'Your account' : 'Guest';
    account.subLabel = view.signedIn ? view.tierLabel || '' : 'Login To Save Progress';
    for (const [p, patch] of bindings) { const state = patch(); p.set(state); disableTarget(menu, p, state.disabled); }
    for (const item of navigation) {
      const p = bars.find(p => p.name === 'v2-nav-' + item.key);
      p.set({ locked: false });
      disableTarget(menu, p, busy() || !actions[item.key]);
    }
    for (const [name, action] of [['v2-top-bar', 'account'], ['v2-utility-mode', 'fullscreen'], ['v2-utility-calibrate', 'calibrate'], ['v2-utility-settings', 'settings']]) {
      const p = bars.find(p => p.name === name); disableTarget(menu, p, busy() || !actions[action]);
    }
    for (const p of parts) p.redraw();
  }
  const shape = () => JSON.stringify([route === 'account' && Boolean(view.signedIn), (route === 'settings' ? view.groups || [] : view.rows || []).map(v => v.id)]);
  signature = shape(); build(); refresh();
  return { parts,
    update(next) { if (removed) return; view = next;
      if (sharedBody) { sharedBody.update(cameraModel()); parts.splice(0, parts.length, ...bars, ...body, ...sharedBody.parts); }
      const nextShape = shape(); if (nextShape !== signature) { signature = nextShape; build(); kit.reveal(body, { delay: 0 }); } refresh(); },
    reveal(options) { if (!removed) { kit.reveal([...bars, ...body], options); sharedBody?.reveal(options); } },
    remove() { if (removed) return; removed = true; sharedBody?.remove(); bars.dispose?.();
      for (const p of [...bars, ...body]) kit.remove(p); parts.length = 0; body = []; bindings = []; },
  };
}

// Existing view/callback contracts, plus the same optional common-bar intents as Home/Preview.
export const renderSettingsV2 = (kit, view, actions) => screen(kit, view, actions, 'settings');
export const renderAccountV2 = (kit, view, actions) => screen(kit, view, actions, 'account');
export const renderOptionsV2 = (kit, view, actions) => screen(kit, view, actions, 'options');
// Public SDK owns the complete body; this existing shell adds only identity and Back/bars.
export const renderCameraMenuControlsV2 = (kit, view, actions) => screen(kit, view, actions, 'camera-menu-controls');
