// Shared layout helpers for the Home v2 CREATE and RECORDINGS discussion mockups (Derrick Dec 6
// 00:30). Built only from shared-kit parts and the approved VR legibility tokens: text >= 22 design
// px (body 28, titles 38), selectable targets >= 75x75 with >= 25 px spacing. No services.
import { FONT, rr, glyph, wrapLines, palette, part, rowBackground, text, clipped, disableTarget, isNarrow, NARROW,
  TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';

// Derrick 00:40: text >= 25, body 38, section/nav labels 40, panel titles 45 (kit TEXT_MIN/BODY/H3/H2).
export const SIZE = Object.freeze({ title: H2, section: H3, body: BODY, small: TEXT_MIN, target: TARGET_MIN, gap: TARGET_GAP, inner: 24 });
/** The shared panel band between the Home v2 bars (650 tall, centred at y523). */
export const BAND = Object.freeze({ top: 198, bottom: 848 });
/** Optional sub-page strip at the top of the band; panels then start at BODY_TOP. */
export const STRIP = Object.freeze({ top: 198, h: TARGET_MIN + 24 });
export const BODY_TOP = STRIP.top + STRIP.h + 24;
/** Three-panel columns (left 360 / centre 760 / right 360), as Search and Playlist preview. */
export const COLUMNS = Object.freeze({ left: { x: 220, w: 360 }, centre: { x: 800, w: 760 }, right: { x: 1380, w: 360 } });
export const narrowColumn = () => ({ x: NARROW.x, w: NARROW.width });

/** Text that is pre-clipped to its room, so the kit overflow check never sees a cut label. */
export function fit(g, value, x, y, size, max, options = {}) {
  return text(g, clipped(g, value, max, size), x, y, { size, max, ...options });
}
/** v2Centre: authored on the Home frame already, so the review shell does not refit it. */
export function panel(kit, name, x, top, w, h, draw) {
  return part(kit, name, x, top + h / 2, w, h, draw, undefined, { v2Centre: true });
}
export function plate(kit, name, x, y, w, h, draw, onSelect, extra = {}) {
  return part(kit, name, x, y, w, h, draw, onSelect, { kind: 'plate', noMat: true, depth: 1.7, ...extra });
}
function labelWidth(g, label, size) { g.save(); g.font = `700 ${size}px ${FONT}`; const w = g.measureText(label).width; g.restore(); return w; }
/** A selectable button of at least TARGET_MIN in both directions. `state()` is read at draw time. */
export function btn(kit, name, x, y, w, h, label, onSelect, { state = () => ({}), primary = false, icon = null, size = BODY } = {}) {
  const it = plate(kit, name, x, y, Math.max(TARGET_MIN, w), Math.max(TARGET_MIN, h), (g, W, H) => {
    const { selected = false, label: live = label, icon: liveIcon = icon } = state();
    if (primary) { rr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.cta; g.fill(); } else rowBackground(g, W, H);
    if (selected) { rr(g, 1.5, 1.5, W - 3, H - 3, 13); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
    const ink = primary ? palette.ctaText : selected ? palette.highlight : palette.text;
    if (liveIcon && !live) { glyph(g, liveIcon, W / 2, H / 2, 13, ink); return; }
    let x0 = W / 2;
    if (liveIcon) {
      const tw = Math.min(labelWidth(g, live, size), W - 80);
      glyph(g, liveIcon, W / 2 - tw / 2 - 10, H / 2, 11, ink); x0 = W / 2 + 18;
    }
    fit(g, live, x0, H / 2 + size * 0.36, size, liveIcon ? W - 84 : W - 24, { align: 'center', color: ink });
  }, onSelect, { depth: 1.69 });
  it.dis = () => Boolean(state().disabled);
  it.hid = () => Boolean(state().hidden);
  syncTarget(kit.menu, it);
  return it;
}
/** Up/down/left/right circular arrow inside a TARGET_MIN plate. */
export function arrowBtn(kit, name, x, y, direction, onSelect, disabled = () => false) {
  const it = plate(kit, name, x, y, TARGET_MIN, TARGET_MIN, (g, W, H) => {
    rowBackground(g, W, H);
    g.strokeStyle = palette.text; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    const angle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[direction];
    g.save(); g.translate(W / 2, H / 2); g.rotate(angle);
    g.beginPath(); g.moveTo(-6, -11); g.lineTo(6, 0); g.lineTo(-6, 11); g.stroke(); g.restore();
  }, onSelect, { depth: 1.69 });
  it.dis = disabled;
  syncTarget(kit.menu, it);
  return it;
}
/** Redraw every listed part in place and resync its disabled target (no rebuild/re-reveal). */
/** Attach live hidden/disabled predicates to any part; redrawAll resyncs them. */
export function attach(menu, it, { hidden, disabled } = {}) {
  if (hidden) it.hid = hidden;
  if (disabled) it.dis = disabled;
  syncTarget(menu, it);
  return it;
}
function syncTarget(menu, it) {
  const hidden = Boolean(it.hid?.());
  if (it.hid) it.hidden = hidden;
  if (it.dis || it.hid) disableTarget(menu, it, hidden || Boolean(it.dis?.()));
}
export function redrawAll(menu, parts) {
  for (const it of parts) {
    if (!it?.alive || it.removing) continue;
    syncTarget(menu, it);
    it.redraw();
  }
}
/** The sub-page strip: one full-width panel with equal tabs (short labels on narrow phones). */
export function subPageStrip(ctx, { id, tabs, selected, onSelect }) {
  const { kit, menu } = ctx, narrow = isNarrow(menu);
  const width = narrow ? NARROW.width : COLUMNS.right.x + COLUMNS.right.w / 2 - (COLUMNS.left.x - COLUMNS.left.w / 2);
  const y = STRIP.top + STRIP.h / 2, inner = width - SIZE.inner * 2;
  const w = (inner - TARGET_GAP * (tabs.length - 1)) / tabs.length;
  const out = [part(kit, `${id}-strip`, 800, y, width, STRIP.h, undefined, undefined, { v2Centre: true })];
  tabs.forEach(({ key, label, short }, i) => out.push(btn(kit, `${id}-tab-${key}`, 800 - inner / 2 + w / 2 + i * (w + TARGET_GAP), y, w, TARGET_MIN,
    narrow ? short : label, () => onSelect(key), { state: () => ({ selected: key === selected }), size: narrow ? TEXT_MIN : H3 })));
  return out;
}
/** Panel heading: a 38px title plus an optional 22px subtitle line. */
export function heading(g, W, title, subtitle, reserve = 0) {
  fit(g, title, SIZE.inner, 56, SIZE.title, W - SIZE.inner * 2 - reserve);
  if (subtitle) fit(g, subtitle, SIZE.inner, 92, SIZE.small, W - SIZE.inner * 2 - reserve, { weight: 400, color: palette.mutedText });
}
/** Content rows inside a BODY panel: first row top at 80 (title only) or 120 (title + subtitle), 100 pitch. */
export const ROW = Object.freeze({ h: TARGET_MIN, pitch: TARGET_MIN + TARGET_GAP, first: 80, firstWithSub: 120 });
export const rowCentre = (top, i, first = ROW.first) => top + first + ROW.h / 2 + i * ROW.pitch;
/** A selectable two-line list row (title 28 + detail 22), TARGET_MIN tall. Draw-time getters. */
export function listRow(kit, name, x, y, w, { title, detail, selected = () => false, mark = () => null, hidden, disabled }, onSelect) {
  const it = plate(kit, name, x, y, w, TARGET_MIN, (g, W, H) => {
    rowBackground(g, W, H);
    const on = selected(), m = mark();
    if (on) { rr(g, 1.5, 1.5, W - 3, H - 3, 13); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
    const room = W - 40 - (m ? 44 : 0);
    fit(g, title(), 20, 33, BODY, room, { color: on ? palette.highlight : palette.text });
    fit(g, detail(), 20, 63, TEXT_MIN, room, { weight: 400, color: palette.mutedText });
    if (m) glyph(g, m, W - 38, H / 2, 10, palette.highlight);
  }, onSelect, { depth: 1.69 });
  return attach(kit.menu, it, { hidden, disabled });
}
/** Wrap 22px+ prose into lines that fit `max`, at most `limit` lines. */
export function prose(g, value, x, y, max, { size = SIZE.small, lineH = size * 1.32, limit = 6, color = palette.mutedText, weight = 400 } = {}) {
  const lines = wrapLines(g, value, max, { size, weight }).slice(0, limit);
  lines.forEach((line, i) => text(g, line, x, y + i * lineH, { size, max, color, weight }));
  return y + lines.length * lineH;
}
export const divider = (g, y, W) => { g.fillStyle = palette.divider; g.fillRect(SIZE.inner, y, W - SIZE.inner * 2, 1.5); };
export const fmtTime = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
