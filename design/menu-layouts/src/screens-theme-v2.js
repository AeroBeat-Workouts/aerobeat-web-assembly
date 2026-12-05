// Home v2 Settings > Theme: a scrolling list of themes (centre) and the selected theme's
// preview with Switch theme (right). Shared bars stay; Settings stays highlighted.
// Switching goes through the single theme seam (theme-seam.js); nothing else changes theme.
import { FONT, T, rr, coverRect, wrapLines } from './kit.js';
import { state } from './data.js';
import { homeV2State, homeV2Chevron } from './screens-home-v2.js';
import { searchV2Scroll } from './screens-search-v2.js';
import { panelSwitcher, isNarrow, narrowFramedScreens, NARROW } from './v2-common.js';
import { palette, fillPanel } from './palette.js';
import { applyTheme } from './theme-seam.js';

const TOP = 198, BOTTOM = 848, INNER = 24; // Shared Home v2 panel band (650 tall, centred at y523).
/** Settings > Theme list, in display order, keyed by canonical theme id (theme-seam.js).
 * `preview` names the no-UI image in public/previews. Admin rows are the Aero border
 * variants, shown only to admin athletes (state.admin); there is no public border picker. */
const AERO = { preview: 'frutiger-aero', gradient: ['#8FD3F4', '#5DBB3F'] };
export const THEMES = [
  { id: 'frutiger-aqua', name: 'Frutiger Aqua', description: 'Clear water and bright clouds over a calm sea.', preview: 'frutiger-aqua', gradient: ['#7CC8F0', '#2EC9CF'] },
  { id: 'winter-holidays', name: 'Winter', description: 'Snowy pines, cabin lights and a glowing tree.', preview: 'winter-holidays', gradient: ['#0E4C6B', '#DCEAF2'] },
  { id: 'new-years', name: 'New Year', description: 'Fireworks over a city skyline on the night sea.', preview: 'new-years', gradient: ['#141B4D', '#4A2E7A'] },
  { id: 'frutiger-aero', name: 'Aero', description: 'Green meadows, glass towers and floating bubbles.', ...AERO },
  { id: 'frutiger-aero--aero-bevel', name: 'Aero Bevel', description: 'Aero with bevelled glass panel edges.', admin: true, ...AERO },
  { id: 'frutiger-aero--aero-aurora', name: 'Aero Aurora', description: 'Aero with softly glowing aurora panel edges.', admin: true, ...AERO },
  { id: 'frutiger-aero--aero-droplets', name: 'Aero Droplets', description: 'Aero with water droplets along the panel edges.', admin: true, ...AERO },
];
/** Themes this athlete can see: admin-only rows need state.admin. */
export const visibleThemes = () => THEMES.filter(t => !t.admin || state.admin);
/** Review-local Settings > Theme state: highlighted row, list offset, narrow tab. */
export const themeV2State = { selected: 'frutiger-aqua', offset: 0, narrowTab: 'list' };
narrowFramedScreens.add('home-v2-theme');

// ---- Preview images (one load each; every live part using one redraws when it arrives) ----------
const images = new Map(), waiting = new Map();
function themeImage(t, part) {
  let img = images.get(t.id);
  if (!img) {
    img = new Image(); images.set(t.id, img); waiting.set(t.id, new Set());
    img.onload = () => { for (const it of waiting.get(t.id)) if (it.alive && !it.removing) it.redraw(); waiting.get(t.id).clear(); };
    img.src = `./previews/${t.preview}.jpg`;
  }
  if (img.complete && img.naturalWidth) return img;
  waiting.get(t.id).add(part);
  return null;
}
/** The theme's image, or a themed gradient while it loads (or if it is missing). */
function themeArt(g, t, part, x, y, w, h, r) {
  const img = themeImage(t, part);
  if (img) { coverRect(g, img, x, y, w, h, r); return; }
  g.save(); rr(g, x, y, w, h, r); g.clip();
  const gradient = g.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, t.gradient[0]); gradient.addColorStop(1, t.gradient[1]);
  g.fillStyle = gradient; g.fillRect(x, y, w, h); g.restore();
}

// ---- Drawing helpers --------------------------------------------------------------------------
const text = (g, s, x, y, opt = {}) => T(g, s, x, y, { color: palette.text, ...opt });
function fit(g, s, max, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  let t = String(s);
  if (g.measureText(t).width > max) {
    while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
    t = t.trimEnd() + '…';
  }
  g.restore(); return t;
}
// v2Centre: authored on the Home frame already, so the shell does not refit it.
function panel(kit, name, x, w, draw) {
  return kit.add({ kind: 'panel', name, x, y: (TOP + BOTTOM) / 2, w, h: BOTTOM - TOP, depth: 1.8, v2Centre: true,
    draw: (g, W, H, it) => { fillPanel(g, W, H); draw?.(g, W, H, it); } });
}
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, draw, onSelect, ...extra });
function setDisabled(menu, it, disabled) {
  it.disabled = disabled;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = disabled;
  if (disabled && it.target) { it.target.hover = false; it.target.arm = 0; }
}
const selectedTheme = () => visibleThemes().find(t => t.id === themeV2State.selected) ?? THEMES[0];

// ---- Centre: the theme list (Search result-row style, full-bleed art) ---------------------------
// Three 148px rows fill the clipped viewport above the chevrons; further rows scroll into view.
const LIST = { y: 270, h: 468, rowH: 148, pitch: 160, visible: 3 };
function listPanel(ctx, x, width, views, narrow) {
  const { kit, menu, nav } = ctx, { mover, motion } = searchV2Scroll, inner = width - INNER * 2;
  const owner = panel(kit, 'theme-list', x, width, (g, W) => {
    text(g, 'Theme', INNER, 48, { size: 25, max: W * 0.4 });
    text(g, 'Changes the look of every menu', W - INNER, 47, { size: 15, weight: 400, color: palette.mutedText, align: 'right', max: W * 0.55 });
  });
  const viewport = { x: x - inner / 2, y: LIST.y, w: inner, h: LIST.h }, places = [];
  const rowY = i => viewport.y + LIST.rowH / 2 + i * LIST.pitch;
  const themes = visibleThemes();
  const rows = themes.map((t, i) => {
    const row = plate(kit, `theme-row-${t.id}`, x, rowY(i), inner, LIST.rowH, (g, W, H, it) => {
      themeArt(g, t, it, 0, 0, W, H, 14);
      // Fixed dark scrim strip (never themed) so the name reads on any art.
      const sc = palette.cover, strip = 56;
      g.save(); rr(g, 0, 0, W, H, 14); g.clip();
      g.globalAlpha = sc.alpha; g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip); g.restore();
      const current = state.theme === t.id, tagW = current ? 150 : 0;
      text(g, fit(g, t.name, W - 48 - tagW, 24), INNER, H - strip / 2 + 8, { size: 24, color: sc.text, max: W - 48 - tagW });
      if (current) text(g, 'Current theme', W - INNER, H - strip / 2 + 6, { size: 15, weight: 400, color: sc.mutedText, align: 'right', max: tagW - 8 });
      if (themeV2State.selected === t.id) { rr(g, 1.5, 1.5, W - 3, H - 3, 13); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
    }, () => {
      themeV2State.selected = t.id;
      if (narrow) { themeV2State.narrowTab = 'preview'; nav.refresh(); return; }
      rows.forEach(r => { if (!r.hidden) r.redraw(); });
      views.preview?.update();
    });
    places.push(mover(menu, row, viewport));
    return row;
  });
  const list = motion(menu, owner, () => Math.max(0, themes.length - LIST.visible), n => { themeV2State.offset = n; },
    (value, busy) => places.forEach((place, i) => place(x, rowY(i - value), busy)));
  list.arrows = [homeV2Chevron(ctx, 'theme-up', x - 36, 802, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'theme-down', x + 36, 802, 'down', false, () => list.move(1))];
  list.reset(themeV2State.offset);
  return [owner, ...rows, ...list.arrows];
}

// ---- Right: the selected theme's preview and Switch theme (Search detail style) -----------------
function previewPanel(ctx, x, width, views) {
  // Large art: at least 240 tall (wide crops the 16:9 image slightly at the sides).
  const { kit, menu } = ctx, inner = width - INNER * 2, artH = Math.max(240, Math.round(inner * 9 / 16));
  const owner = panel(kit, 'theme-preview', x, width, (g, W, H, it) => {
    const t = selectedTheme();
    text(g, fit(g, t.name, W - 48, 26), INNER, 48, { size: 26, max: W - 48 });
    themeArt(g, t, it, INNER, 72, inner, artH, 16);
    wrapLines(g, t.description, W - 48, { size: 17, weight: 400 }).slice(0, 2)
      .forEach((line, i) => text(g, line, INNER, 72 + artH + 40 + i * 24, { size: 17, weight: 400, color: palette.mutedText, max: W - 48 }));
  });
  // The CTA follows the two description lines (Search detail order: art, text, action).
  const cta = plate(kit, 'theme-switch', x, TOP + 72 + artH + 164, inner, 60, (g, W, H) => {
    const current = state.theme === selectedTheme().id;
    rr(g, 0, 0, W, H, H / 2);
    if (current) { g.fillStyle = palette.rowFill; g.fill(); }
    else { g.fillStyle = palette.cta; g.fill(); }
    T(g, current ? 'Current theme' : 'Switch theme', W / 2, H / 2 + 9, { size: 25, color: current ? palette.mutedText : palette.ctaText, align: 'center', max: W - 40 });
  }, () => { if (state.theme !== selectedTheme().id) applyTheme(selectedTheme().id); }, { depth: 1.69 });
  views.preview = { update() {
    const current = state.theme === selectedTheme().id;
    owner.redraw();
    // The current theme's CTA is inactive but stays legible (no extra kit dimming).
    setDisabled(menu, cta, current); cta.fade = current ? 1 / 0.45 : 1; cta.redraw();
  } };
  views.preview.update();
  return [owner, cta];
}

let shownParams = null;
function build(ctx) {
  const { params, menu, nav } = ctx;
  homeV2State.panel = 'settings';
  searchV2Scroll.ensureTicker(menu);
  // A fresh visit (new params) starts on params.selected or the current theme; refreshes keep
  // the selection unless it is no longer visible (admin switched off).
  const themes = visibleThemes(), fresh = params !== shownParams;
  if (fresh) {
    const wanted = params.selected ?? state.theme;
    themeV2State.selected = themes.some(t => t.id === wanted) ? wanted : 'frutiger-aqua';
    themeV2State.narrowTab = 'list';
  } else if (!themes.some(t => t.id === themeV2State.selected)) themeV2State.selected = 'frutiger-aqua';
  const index = themes.findIndex(t => t.id === themeV2State.selected), limit = Math.max(0, themes.length - LIST.visible);
  themeV2State.offset = fresh ? Math.max(0, Math.min(limit, index - LIST.visible + 1)) : Math.min(limit, themeV2State.offset);
  shownParams = params;
  const views = {};
  if (isNarrow(menu)) {
    // Common mobile panel switcher (v2-common): theme-tabs-bg + theme-tab-list|preview.
    if (!['list', 'preview'].includes(themeV2State.narrowTab)) themeV2State.narrowTab = 'list';
    const tab = themeV2State.narrowTab, { x, width } = NARROW;
    return [...panelSwitcher(ctx, { id: 'theme', selected: tab,
      tabs: [{ key: 'list', label: 'Themes' }, { key: 'preview', label: 'Preview' }],
      onSelect: key => { themeV2State.narrowTab = key; nav.refresh(); } }),
      ...(tab === 'preview' ? previewPanel(ctx, x, width, views) : listPanel(ctx, x, width, views, true))];
  }
  return [...listPanel(ctx, 800, 760, views, false), ...previewPanel(ctx, 1380, 360, views)];
}
export const themeV2Screens = {
  'home-v2-theme': { build, back: () => ['home-v2', { panel: 'settings' }] },
};
