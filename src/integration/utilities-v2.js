// @ts-check
// Presentation only. Root owns real theme rows/world changes, account authority and privacy saves.
// Themes rows: {id,label,baseId,adminOnly,previewImage?,description?,locked,disabled?,sub?}.
// Genuine me (not a local admin switch), switchLocked, currentId and optional selectedId come from Root.
// Browsing/previewing every public theme is free; only the explicit Switch action is crowned.
// Privacy rows: {id:'capture'|'region',label,sub?,on:boolean,locked?,disabled?}; no Friends share model.
// Actions: Themes select(id); Privacy select(id); More settings()/library(); all have back().
// Optional imageFor(url, redraw) is Root's existing image loader; returned images are never fabricated.
import { part, button, text, toggle, rowBackground, palette, coverRect, wrapLines, rr,
  buildHomeV2Bars, panelSwitcher, isNarrow, disableTarget, movingPart, scrollMotion,
  attachScrollTicker, homeV2Chevron, TARGET_MIN, TARGET_GAP, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';

// Back is BACK_W wide; on the phone the theme arrows flank it with TARGET_GAP edge gaps.
const BACK_W = 240, BACK_Y = 799, PAIR = TARGET_MIN + TARGET_GAP;
// Theme rows keep their 160 stride (three visible) with a TARGET_GAP between them; privacy rows likewise.
const THEME_STRIDE = 160, THEME_ROW_H = THEME_STRIDE - TARGET_GAP, PRIVACY_STRIDE = 110;
const NAV = [
  { key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' },
  { key: 'library', label: 'Library', icon: 'library' }, { key: 'friends', label: 'Friends', icon: 'friends' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

function render(kit, initial, actions, route) {
  const menu = kit.menu, ctx = { kit, menu }, parts = [], motions = new Set(), moving = new Set();
  let view = initial ?? {}, removed = false, bindings = [], bars = [], signature = '', generation = 0;
  let selected = view.selectedId ?? view.currentId, tab = 'list', offset = 0, motion = null;
  const busy = () => Boolean(view.loading || view.saving);
  const request = (fn, ...args) => { if (!removed && !busy()) return fn?.(...args); };
  const themeRows = () => (view.rows ?? []).filter(row => row?.id && (!row.adminOnly || view.me?.tier === 'admin'));
  const privacyRows = () => (view.rows ?? []).filter(row => row && ['capture', 'region'].includes(row.id));
  const chosen = () => themeRows().find(row => row.id === selected);
  const add = (p, disabled) => { parts.push(p); if (disabled) bindings.push([p, disabled]); return p; };
  const plate = (name, x, y, w, h, draw, select, disabled) => {
    const owner = generation;
    return add(part(kit, name, x, y, w, h, draw, select && (() => {
      if (owner === generation && !disabled?.()) request(select);
    }), { kind: 'plate', noMat: true, depth: 1.7 }), disabled);
  };
  const panel = (name, x, width, title) => add(part(kit, name, x, 523, width, 650, (g, W) => {
    text(g, title, 24, 48, { size: 25, max: W - 48 });
    const message = view.error || (view.loading ? 'Loading…' : view.saving ? 'Saving…' : '');
    wrapLines(g, message, W - 48, { size: 16 }).slice(0, 2).forEach((line, i) => text(g, line, 24, 553 + i * 22,
      { size: 16, weight: 400, color: palette.mutedText, max: W - 48 }));
  }));
  const image = (g, row, owner, x, y, w, h) => {
    // Loader callbacks may arrive after removal/reflow; they never update retired parts.
    const img = row?.previewImage && actions.imageFor?.(row.previewImage, () => {
      if (!removed && owner.alive && !owner.removing && parts.includes(owner)) owner.redraw();
    });
    if (img && img.complete !== false && (img.naturalWidth ?? img.width) > 0) coverRect(g, img, x, y, w, h, 14);
    else { g.save(); g.translate(x, y); rowBackground(g, w, h); g.restore(); } // No synthetic world preview.
  };

  function themeList(width) {
    const owner = panel('theme-list', 800, width, 'Theme'), rows = themeRows(), inner = width - 48;
    const viewport = { x: 800 - inner / 2, y: 270, w: inner, h: 468 }, places = [];
    const y = index => 344 + index * 160;
    rows.forEach((row, i) => {
      const get = () => themeRows().find(next => next.id === row.id);
      const p = plate(`theme-row-${row.id}`, 800, y(i), inner, THEME_ROW_H, (g, W, H, item) => {
        const current = get(); image(g, current, item, 0, 0, W, H);
        const cover = palette.cover;
        g.save(); rr(g, 0, 0, W, H, 14); g.clip(); g.globalAlpha = cover.alpha;
        g.fillStyle = cover.strip; g.fillRect(0, H - 56, W, 56); g.restore();
        text(g, current?.label ?? '—', 24, H - 20, { size: 22, color: cover.text,
          max: W - (view.currentId === row.id ? 198 : 48) });
        if (view.currentId === row.id) text(g, 'Current theme', W - 24, H - 22,
          { size: 15, weight: 400, color: cover.mutedText, align: 'right', max: 142 });
        if (selected === row.id) { rr(g, 1.5, 1.5, W - 3, H - 3, 13); g.lineWidth = 3; g.strokeStyle = palette.highlight; g.stroke(); }
      }, () => {
        if (!get()) return;
        selected = row.id;
        if (isNarrow(menu)) { tab = 'preview'; rebuild(); } else refresh();
      }, () => busy() || !get());
      places.push(movingPart(ctx, p, viewport, moving));
    });
    motion = scrollMotion(menu, offset, () => Math.max(0, rows.length - 3), next => { offset = next; },
      (value, scrolling) => places.forEach((place, i) => place(800, y(i - value), busy() || scrolling)), motions, owner);
    const ownerGeneration = generation;
    const spread = isNarrow(menu) ? BACK_W / 2 + TARGET_GAP + TARGET_MIN / 2 : PAIR / 2;
    motion.arrows = ['up', 'down'].map((direction, i) => add(homeV2Chevron(ctx, `theme-${direction}`, 800 + (i ? spread : -spread), 802,
      direction, false, () => { if (!removed && ownerGeneration === generation && !busy()) motion.move(i ? 1 : -1); })));
    motion.reset(offset);
    if (!rows.length) plate('theme-empty', 800, 430, inner, 70,
      (g, W) => text(g, '—', W / 2, 42, { size: 23, align: 'center' }));
  }

  function themePreview(x, width) {
    const inner = width - 48, artH = Math.max(240, Math.round(inner * 9 / 16));
    add(part(kit, 'theme-preview', x, 523, width, 650, (g, W, H, owner) => {
      const row = chosen(); text(g, row?.label ?? '—', 24, 48, { size: 26, max: W - 48 });
      image(g, row, owner, 24, 72, inner, artH);
      wrapLines(g, row?.description ?? '', inner, { size: 17, weight: 400 }).slice(0, 2).forEach((line, i) =>
        text(g, line, 24, 72 + artH + 40 + i * 24, { size: 17, weight: 400, color: palette.mutedText, max: inner }));
      const message = view.error || (view.loading ? 'Loading…' : view.saving ? 'Saving…' : row?.sub || '');
      wrapLines(g, message, inner, { size: 16 }).slice(0, 2).forEach((line, i) =>
        text(g, line, 24, 560 + i * 22, { size: 16, weight: 400, color: palette.mutedText, max: inner }));
    }));
    // Phone: Back shares this column, so Switch keeps TARGET_GAP above it.
    const switchY = isNarrow(menu) ? Math.min(198 + 72 + artH + 164, BACK_Y - PAIR) : 198 + 72 + artH + 164;
    plate('theme-switch', x, switchY, inner, TARGET_MIN, (g, W, H) => {
      rowBackground(g, W, H);
      text(g, chosen()?.id === view.currentId && chosen() ? 'Current theme' : 'Switch theme', W / 2, H / 2 + TEXT_MIN * .36,
        { size: TEXT_MIN, align: 'center', max: W - 40 });
    }, () => {
      if (view.switchLocked === true) return; // Native locked target owns the existing Premium prompt.
      const row = chosen(); if (row) return actions.select?.(row.id);
    },
    () => busy() || !chosen() || chosen().locked !== false || Boolean(chosen().disabled) || chosen().id === view.currentId || !actions.select);
  }

  function build() {
    const narrow = isNarrow(menu), width = narrow ? 600 : 760;
    const account = { label: view.signedIn === true ? view.handle?.split('#')[0] || 'Your account' : view.signedIn === false ? 'Guest' : '—',
      subLabel: view.signedIn === true ? view.tierLabel || '' : view.signedIn === false ? 'Login To Save Progress' : '',
      onSelect: () => request(actions.account) };
    bars = buildHomeV2Bars(ctx, { account, selected: 'settings', items: NAV, utilities: [
      { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: () => request(actions.fullscreen) },
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: () => request(actions.calibrate) },
      { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: () => request(actions.settings) },
    ], onSelect: key => request(actions[key]) });
    parts.push(...bars);
    if (route === 'themes') {
      parts.push(...panelSwitcher(ctx, { id: 'theme', selected: tab, tabs: [{ key: 'list', label: 'Themes' }, { key: 'preview', label: 'Preview' }],
        onSelect: key => { if (!removed && !busy()) { tab = key; rebuild(); } } }));
      if (!narrow || tab === 'list') themeList(width);
      if (!narrow || tab === 'preview') themePreview(narrow ? 800 : 1380, narrow ? 600 : 360);
    } else if (route === 'more') {
      panel('more-v2-panel', 800, width, 'More');
      for (const [i, key] of ['settings', 'library'].entries()) add(button(kit, `more-${key}`, 800, 365 + i * PAIR, width - 96, TARGET_MIN,
        key === 'settings' ? 'Settings' : 'Library', () => request(actions[key])), () => busy() || !actions[key]);
    } else {
      panel('privacy-v2-panel', 800, width, 'Privacy');
      privacyRows().forEach((row, i) => {
        const get = () => privacyRows().find(next => next.id === row.id);
        plate(`privacy-${row.id}`, 800, 355 + i * PRIVACY_STRIDE, width - 48, PRIVACY_STRIDE - TARGET_GAP, (g, W, H) => {
          const current = get(); rowBackground(g, W, H);
          text(g, current?.label ?? '—', 20, 34, { size: 21, max: W - 152 });
          text(g, current?.sub ?? '', 20, 63, { size: 15, weight: 400, color: palette.mutedText, max: W - 152 });
          if (typeof current?.on === 'boolean') toggle(g, W - 110, H / 2 - 15, current.on);
          else text(g, '—', W - 65, H / 2 + 7, { size: 22, align: 'center' });
        }, () => actions.select?.(row.id), () => busy() || !get() || typeof get().on !== 'boolean' || Boolean(get().locked || get().disabled) || !actions.select);
      });
    }
    add(button(kit, 'back', route === 'themes' && !narrow ? 220 : 800, BACK_Y, BACK_W, TARGET_MIN, 'Back', () => request(actions.back)), () => busy() || !actions.back);
  }

  function refresh() {
    if (route === 'themes') parts.find(p => p.name === 'theme-switch')?.set({ locked: view.switchLocked === true && Boolean(chosen()) && chosen().id !== view.currentId });
    for (const [p, disabled] of bindings) { const value = Boolean(disabled()); p.set({ disabled: value }); disableTarget(menu, p, value); }
    for (const item of NAV) {
      const p = bars.find(p => p.name === 'v2-nav-' + item.key);
      p.set({ locked: false });
      disableTarget(menu, p, busy() || !actions[item.key]);
    }
    for (const [name, action] of [['v2-top-bar', 'account'], ['v2-utility-mode', 'fullscreen'], ['v2-utility-calibrate', 'calibrate'], ['v2-utility-settings', 'settings']])
      disableTarget(menu, bars.find(p => p.name === name), busy() || !actions[action]);
    motion?.paint();
    for (const p of parts) p.redraw();
  }
  const shape = () => JSON.stringify([isNarrow(menu), Boolean(menu.xr.active), view.signedIn, view.handle, view.tierLabel,
    route === 'themes' ? themeRows().map(row => row.id) : privacyRows().map(row => row.id), tab]);
  function rebuild() {
    generation++; for (const p of parts) kit.remove(p);
    parts.length = 0; bindings = []; motions.clear(); moving.clear(); motion = null;
    build(); signature = shape(); refresh(); kit.reveal(parts, { delay: 0 });
  }
  const detach = route === 'themes' ? attachScrollTicker(menu, motions, moving) : () => {};
  build(); signature = shape(); refresh();
  return { parts,
    update(next) {
      if (removed) return;
      view = next ?? view; // Framing-only refresh retains the last complete native view.
      if (Object.hasOwn(view, 'selectedId')) selected = view.selectedId;
      if (!themeRows().some(row => row.id === selected)) selected = undefined;
      if (shape() !== signature) rebuild(); else refresh();
    },
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() {
      if (removed) return; removed = true; generation++; detach();
      motions.clear(); moving.clear(); for (const p of parts) kit.remove(p); parts.length = 0; bindings = []; bars = []; motion = null;
    },
  };
}

export const renderThemesV2 = (kit, view, actions) => render(kit, view, actions, 'themes');
export const renderMoreV2 = (kit, view, actions) => render(kit, view, actions, 'more');
export const renderPrivacyV2 = (kit, view, actions) => render(kit, view, actions, 'privacy');
