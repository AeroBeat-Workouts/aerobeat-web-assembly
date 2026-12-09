// Home v2 Settings > Theme: a scrolling list of themes (centre) and the selected theme's
// preview with Switch theme (right). Shared bars stay; Settings stays highlighted.
// Switching goes through the single theme seam (theme-seam.js); nothing else changes theme.
import { FONT, T, rr, coverRect, wrapLines, palette, panelSwitcher, isNarrow, narrowFramedScreens, NARROW, INNER, text,
  part, homeV2Chevron, disableTarget as setDisabled, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H2, TARGET_MIN, TARGET_GAP, CENTRE, onTokens, SWITCHED } from './tokens.js';
import { state, isPaid } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { searchV2Scroll, rowsThatFit, listArrows, ARROW_ROW } from './screens-search-v2.js';
import { applyTheme, themeRows } from './theme-seam.js';
import { twoLineBaselines } from './v2-panels.js';

// The shared Home v2 panel band: the live centre between the bars (kit.layout.centre).
let TOP = 198, BOTTOM = 848;
/** Mockup-only copy and loading/fallback gradients per base theme. Rows, ids, labels, admin
 * flags and preview images come from the shared kit's themeList() via the theme seam. */
const BASE_ART = {
  // focusY: which part of a wide preview a short list row shows (0 top … 1 bottom). Aqua's centre is its pale, hazy
  // horizon, so the row shows the bright sea instead (critic r1 183: washed out).
  'frutiger-aqua': { description: 'Clear water and bright clouds over a calm sea.', gradient: ['#7CC8F0', '#2EC9CF'], focusY: 0.78 },
  'winter-holidays': { description: 'Snowy pines, cabin lights and a glowing tree.', gradient: ['#0E4C6B', '#DCEAF2'] },
  'new-years': { description: 'Fireworks over a city skyline on the night sea.', gradient: ['#141B4D', '#4A2E7A'] },
  'frutiger-aero': { description: 'Green meadows, glass towers and floating bubbles.', gradient: ['#8FD3F4', '#5DBB3F'] },
};
const FALLBACK_ART = { description: '', gradient: ['#7CC8F0', '#2EC9CF'] };
/** Themes this athlete can see: the kit rows (admin-only rows need state.admin), with local art copy. */
export const visibleThemes = () => themeRows().map(row => ({ ...row, name: row.label, ...(BASE_ART[row.baseId] ?? FALLBACK_ART) }));
/** Review-local Settings > Theme state: highlighted row, list offset, narrow tab. */
export const themeV2State = { selected: 'frutiger-aqua', offset: 0, narrowTab: 'list' };
narrowFramedScreens.add('home-v2-theme');

// ---- Preview images (one load per URL; every live part using one redraws when it arrives) ------
const images = new Map(), waiting = new Map();
function themeImage(t, part) {
  if (!t.previewImage) return null; // No host preview: the gradient fallback below.
  let img = images.get(t.previewImage);
  if (!img) {
    const key = t.previewImage;
    img = new Image(); images.set(key, img); waiting.set(key, new Set());
    img.onload = () => { for (const it of waiting.get(key)) if (it.alive && !it.removing) it.redraw(); waiting.get(key).clear(); };
    img.src = key;
  }
  if (img.complete && img.naturalWidth) return img;
  waiting.get(t.previewImage).add(part);
  return null;
}
/** The theme's image, or a themed gradient while it loads (or if it is missing). */
function themeArt(g, t, part, x, y, w, h, r, focusY = 0.5) {
  const img = themeImage(t, part);
  if (img && focusY !== 0.5) {
    // Cover-fit like the kit coverRect, but crop around focusY instead of the vertical centre.
    const k = Math.max(w / img.width, h / img.height), dh = img.height * k;
    g.save(); rr(g, x, y, w, h, r); g.clip();
    g.drawImage(img, x + (w - img.width * k) / 2, y - (dh - h) * focusY, img.width * k, dh); g.restore(); return;
  }
  if (img) { coverRect(g, img, x, y, w, h, r); return; }
  g.save(); rr(g, x, y, w, h, r); g.clip();
  const gradient = g.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, t.gradient[0]); gradient.addColorStop(1, t.gradient[1]);
  g.fillStyle = gradient; g.fillRect(x, y, w, h); g.restore();
}

// ---- Drawing helpers --------------------------------------------------------------------------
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
const panel = (kit, name, x, w, draw) => part(kit, name, x, (TOP + BOTTOM) / 2, w, BOTTOM - TOP, draw, undefined, { v2Centre: true });
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  part(kit, name, x, y, w, h, draw, onSelect, { kind: 'plate', noMat: true, depth: 1.7, ...extra });
const selectedTheme = () => { const themes = visibleThemes(); return themes.find(t => t.id === themeV2State.selected) ?? themes[0]; };

// ---- Geometry (design px): 75 targets, 25 between them, 24 coloured-inner padding ----------------
let HIT, GAP, PITCH, ROW0, LIST;
/** Wide: list and preview side by side, centred on the frame (20 between). Narrow: one 600 panel. */
const WIDE = { list: { x: 510, w: 760 }, preview: { x: 1190, w: 560 } };

// ---- Left: the theme list (Search result-row style, full-bleed art) -----------------------------
// Header (title, note, chevrons), then 142px rows TARGET_GAP apart filling the panel; further rows scroll into view.
onTokens(() => { TOP = SWITCHED.top; BOTTOM = SWITCHED.bottom; HIT = TARGET_MIN; GAP = TARGET_GAP; PITCH = HIT + GAP; ROW0 = TOP + INNER;
  // As many 142px rows as fit the panel below the header (Derrick Dec 7 18:46 rule 5; three on the 650 band).
  // All rows when every theme fits; otherwise as many as fit above the centred Up/Down pair beneath them.
  LIST = { y: ROW0 + PITCH, rowH: 142, pitch: 142 + GAP }; });
/** Visible rows for n themes (Derrick Dec 8 10:53: chevrons beneath the list, never beside or above). */
const listFit = n => { const room = BOTTOM - INNER - LIST.y; return n * LIST.pitch - GAP <= room + 0.5 ? n : rowsThatFit(room - ARROW_ROW(), LIST.pitch, GAP); };
function listPanel(ctx, x, width, views, narrow) {
  const { kit, menu, nav } = ctx, { mover, motion } = searchV2Scroll, inner = width - INNER * 2, left = x - inner / 2;
  const headW = inner;
  // Title and note share the header row (HIT tall) above the first row at ROW0 + PITCH (overlap check, Dec 7).
  const owner = panel(kit, 'theme-list', x, width, (g) => {
    const [y1, y2] = twoLineBaselines(HIT, H2, TEXT_MIN);
    text(g, 'Theme', INNER, INNER + y1, { size: H2, max: headW });
    text(g, 'The look of every menu', INNER, INNER + y2, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: headW });
  });
  const themes = visibleThemes(), visible = listFit(themes.length);
  const viewport = { x: left, y: LIST.y, w: inner, h: visible * LIST.rowH + (visible - 1) * GAP }, places = [];
  const rowY = i => viewport.y + LIST.rowH / 2 + i * LIST.pitch;
  const rows = themes.map((t, i) => {
    const row = plate(kit, `theme-row-${t.id}`, x, rowY(i), inner, LIST.rowH, (g, W, H, it) => {
      themeArt(g, t, it, 0, 0, W, H, 16, t.focusY ?? 0.5);
      // Fixed dark scrim strip (never themed) so the name reads on any art.
      const sc = palette.cover, current = state.theme === t.id, tagW = current ? 190 : 0, max = W - INNER * 2 - tagW;
      // Long variant names (admin list) step down to TEXT_MIN, then wrap to two lines; never cut.
      let size = BODY;
      g.save(); while (size > TEXT_MIN) { g.font = `700 ${size}px ${FONT}`; if (g.measureText(t.name).width <= max) break; size--; } g.restore();
      const lines = wrapLines(g, t.name, max, { size, weight: 700 }).slice(0, 2), lineH = size * 1.2;
      const strip = Math.max(60, lines.length * lineH + 18);
      g.save(); rr(g, 0, 0, W, H, 16); g.clip();
      g.globalAlpha = sc.alpha; g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip); g.restore();
      lines.forEach((line, n) => text(g, fit(g, line, max, size), INNER, H - strip / 2 + size * 0.36 + (n - (lines.length - 1) / 2) * lineH, { size, color: sc.text, max }));
      if (current) text(g, 'Current theme', W - INNER, H - strip / 2 + TEXT_MIN * 0.36, { size: TEXT_MIN, weight: 400, color: sc.mutedText, align: 'right', max: tagW - 8 });
      if (themeV2State.selected === t.id) { rr(g, 1.5, 1.5, W - 3, H - 3, 15); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke(); }
    }, () => {
      themeV2State.selected = t.id;
      if (narrow) { themeV2State.narrowTab = 'preview'; nav.refresh(); return; }
      rows.forEach(r => { if (!r.hidden) r.redraw(); });
      views.preview?.update();
    });
    places.push(mover(menu, row, viewport));
    return row;
  });
  const list = motion(menu, owner, () => Math.max(0, themes.length - visible), n => { themeV2State.offset = n; },
    (value, busy) => places.forEach((place, i) => place(x, rowY(i - value), busy)));
  list.arrows = listArrows(ctx, 'theme', x, viewport.y + viewport.h, d => list.move(d));
  list.reset(themeV2State.offset);
  return [owner, ...rows, ...list.arrows];
}

// ---- Right: the selected theme's preview and Switch theme (Search detail style) -----------------
function previewPanel(ctx, x, width, views) {
  // Large 16:9 art (capped so the description and CTA keep their room).
  const { kit, menu } = ctx, inner = width - INNER * 2, artH = Math.min(300, Math.round(inner * 9 / 16));
  const artTop = INNER + HIT + 12, DESC = 30;
  const ctaTop = BOTTOM - INNER - HIT;
  const owner = panel(kit, 'theme-preview', x, width, (g, W, H, it) => {
    const t = selectedTheme();
    text(g, fit(g, t.name, inner, H2), INNER, INNER + 50, { size: H2, max: inner });
    themeArt(g, t, it, INNER, artTop, inner, artH, 16);
    const room = Math.max(1, Math.floor((ctaTop - TOP - GAP - (artTop + artH + 16)) / (DESC * 1.3)));
    const lines = wrapLines(g, t.description, inner, { size: DESC, weight: 400 });
    const shown = lines.length > room ? [...lines.slice(0, room - 1), fit(g, lines.slice(room - 1).join(' ') + '…', inner, DESC, 400)] : lines;
    shown.forEach((line, i) => text(g, line, INNER, artTop + artH + 16 + DESC * 1.3 * (i + 0.8), { size: DESC, weight: 400, color: palette.mutedText, max: inner }));
  });
  // The CTA sits at the panel foot (Search detail order: art, text, action).
  const cta = plate(kit, 'theme-switch', x, ctaTop + HIT / 2, inner, HIT, (g, W, H, item) => {
    const current = state.theme === selectedTheme().id;
    rr(g, 0, 0, W, H, H / 2);
    if (current) { g.fillStyle = palette.rowFill; g.fill(); }
    else { g.fillStyle = palette.cta; g.fill(); }
    // Pro (Derrick 08:46): the kit crown badge sits in the right end; the label keeps clear of it.
    const room = item.locked ? W - 120 : W - 40;
    T(g, current ? 'Current theme' : 'Switch theme', item.locked ? 40 + room / 2 : W / 2, H / 2 + BODY * 0.36, { size: BODY, color: current ? palette.mutedText : palette.ctaText, align: 'center', max: room });
  }, () => { if (state.theme !== selectedTheme().id) applyTheme(selectedTheme().id); }, { depth: 1.69, locked: !isPaid() });
  views.preview = { update() {
    const current = state.theme === selectedTheme().id;
    // Viewing and previewing every theme is free; only Switch theme is Premium (kit crown + Premium tip).
    cta.locked = !isPaid() && !current;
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
  const index = themes.findIndex(t => t.id === themeV2State.selected), limit = Math.max(0, themes.length - listFit(themes.length));
  themeV2State.offset = fresh ? Math.max(0, Math.min(limit, index - listFit(themes.length) + 1)) : Math.min(limit, themeV2State.offset);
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
  return [...listPanel(ctx, WIDE.list.x, WIDE.list.w, views, false), ...previewPanel(ctx, WIDE.preview.x, WIDE.preview.w, views)];
}
export const themeV2Screens = {
  'home-v2-theme': { build, back: () => ['home-v2', { panel: 'settings' }] },
};
