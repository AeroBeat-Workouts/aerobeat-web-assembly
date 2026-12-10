// Common UI kit page layout for the retained next-review Settings pages (Workout options, Themes, Ghosts,
// Form & Record + recording + feedback) that the Home v2 review reaches. Common kit only (Derrick Dec 6 16:46)
// and the VR legibility tokens (Derrick/C4 Dec 6 00:30–00:47): text >= TEXT_MIN 25, body BODY 38, tab labels
// H3 40, page title H2 45; every live target >= TARGET_MIN 75 with TARGET_GAP 25 between neighbours.
//
// Every page is ONE v2Centre panel (top y 198, 1300 wide, NARROW.width on phones), so the review shell never
// rescales it. It ends below the current tab's rows (critic r3 233); a paged page fills the band (to y 848). Dense pages split into tabs (`${prefix}-tab-${key}`) and, when a tab's rows still do
// not fit, into pages of whole rows with the kit's circular chevrons (`${prefix}-page-up|down`) centred beneath. Text never
// shrinks below the tokens. Tab and page live in nav params (`nkTab`, `nkPage`), so refreshes keep them.
// Buttons keep the item fields tools/e2e.mjs reads: label, sub (reason), icon, accent and disabled.
import { FONT, T, rr, glyph, wrapLines, part, palette, isNarrow, NARROW, homeV2Chevron, strokeWidth, disableTarget } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, CENTRE, onTokens, PROFILE, VR_PAGE_W } from './tokens.js';
import { listArrows, ARROW_ROW } from './screens-search-v2.js';

export let NK = Object.freeze({ top: 198, bottom: 848, wide: 1300, pad: 24 });
let SUB_LABEL = BODY;
// wide: 1300 flat; in VR the live centre width (tokens VR_PAGE_W, from kit.layout.centre), like every page panel.
onTokens(() => { NK = Object.freeze({ top: CENTRE.top, bottom: CENTRE.bottom, wide: PROFILE === 'vr' ? VR_PAGE_W : 1300, pad: 24 }); SUB_LABEL = BODY; });
const PAD = NK.pad, ROW_PAD = 16, SUB_H = 110, SIDE_TEXT_MIN = 520; // narrower text columns stack the choices below instead
const DETAIL_LH = 33; // TEXT_MIN 25 × 1.32

let measureContext = null;
const mg = () => (measureContext ??= document.createElement('canvas').getContext('2d'));
export function textWidth(value, size, weight = 700) { const g = mg(); g.font = `${weight} ${size}px ${FONT}`; return g.measureText(String(value)).width; }
const wrap = (value, max, size, weight) => wrapLines(mg(), String(value), max, { size, weight });
const value = v => typeof v === 'function' ? v() : v;

/** Palette ink for a role: 'text' (default), 'muted', 'highlight' or 'error'. */
export const ink = (role = 'text') => role === 'muted' ? palette.mutedText : role === 'highlight' ? palette.highlight
  : role === 'error' ? (palette.name === 'light' ? '#B3261E' : '#FF8A80') : palette.text;

/** An informational kit panel (fillPanel + draw). Extra kit.add fields pass through. */
export function nkPanel(kit, name, x, y, w, h, draw, extra = {}) {
  return part(kit, name, x, y, w, h, draw, undefined, { depth: 1.8, ...extra });
}

/** Natural size of a button: label at BODY, reason line at TEXT_MIN; 75 tall, 110 with a reason. */
export function nkButtonSize({ label = '', sub, icon, size }) {
  const s = size ?? (sub ? SUB_LABEL : BODY), iw = icon ? s * 1.1 + 10 : 0;
  const w = Math.max(textWidth(label, s) + iw, sub ? textWidth(sub, TEXT_MIN, 400) : 0) + 48;
  return { w: Math.max(TARGET_MIN, Math.ceil(w)), h: sub ? SUB_H : TARGET_MIN };
}

/** A selectable kit plate (>= 75×75) with the legacy pill fields: label, sub (reason), icon, accent
 * (selected/CTA) and disabled. Width/height default to the natural size. The label steps down toward
 * TEXT_MIN only when a forced width is narrower; disabled keeps legible muted ink. */
export function nkButton(kit, { name, x, y, w, h, label, sub, icon, accent = false, disabled = false, size, onSelect, depth = 1.69, ...extra }) {
  const natural = nkButtonSize({ label, sub, icon, size });
  w = Math.max(TARGET_MIN, w ?? natural.w); h = Math.max(TARGET_MIN, h ?? natural.h);
  const it = kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth, label, sub, icon, accent, disabled, size, ...extra,
    draw: (g, W, H, item) => {
      item.fade = item.disabled ? 1 / 0.45 : 1;
      const on = item.accent && !item.disabled, text = item.label ?? '';
      rr(g, 0, 0, W, H, 18); g.fillStyle = on ? palette.cta : palette.rowFill; g.fill();
      if (item.disabled) { rr(g, 1, 1, W - 2, H - 2, 17); g.strokeStyle = palette.disabled; g.lineWidth = strokeWidth(2); g.stroke(); }
      const c = on ? palette.ctaText : item.disabled ? palette.mutedText : palette.text;
      let s = item.size ?? (item.sub ? SUB_LABEL : BODY);
      const iw = () => item.icon ? s * 1.1 + 10 : 0;
      while (s > TEXT_MIN && textWidth(text, s) + iw() > W - 32) s--;
      const lw = Math.min(W - 32 - iw(), textWidth(text, s)), x0 = (W - lw - iw()) / 2;
      const base = item.sub ? H / 2 - 6 : H / 2 + s * 0.36;
      if (item.icon) glyph(g, item.icon, x0 + s * 0.55, base - s * 0.36, s * 0.42, c);
      T(g, text, x0 + iw(), base, { size: s, color: c, max: W - 32 - iw() });
      if (item.sub) T(g, item.sub, W / 2, H / 2 + 34, { size: TEXT_MIN, weight: 400, align: 'center', color: on ? palette.ctaText : palette.mutedText, max: W - 24 });
    },
    // Disabled keeps its hit region (as the legacy pills did) and ignores selection here.
    onSelect: onSelect ? (...a) => { if (!it.disabled) onSelect(...a); } : undefined });
  return it;
}

// ---- Rows ---------------------------------------------------------------------------------------
// A row is { key, title, titleSize, detail: [string | fn | { text, color }], choices: [button spec],
//   below: { h, make(cx, top, w) }, custom: { h(w), make(left, top, w) }, stack, plain }.
// Text rows paint on one rowFill plate named `key`; choices sit right of the text when there is room
// (wide), otherwise below it in left-aligned lines. `plain` rows are choices only, centred, no plate.
function textLines(row, width) {
  const out = []; let cur = ROW_PAD;
  const title = value(row.title), size = row.titleSize ?? BODY;
  if (title) for (const text of wrap(title, width, size, 700)) {
    out.push({ text, size, weight: 700, color: row.titleColor ?? 'text', y: cur + size * 0.86 }); cur += size * 1.26;
  }
  for (const d of value(row.detail) ?? []) {
    const item = value(d); if (item == null || item === '') continue;
    const { text, color = 'muted', weight = 400 } = typeof item === 'object' ? item : { text: item };
    for (const line of wrap(text, width, TEXT_MIN, weight)) { out.push({ text: line, size: TEXT_MIN, weight, color, y: cur + TEXT_MIN * 0.9 }); cur += DETAIL_LH; }
  }
  return { lines: out, h: out.length ? cur - ROW_PAD : 0 };
}
/** Wrap choice sizes into lines no wider than `room`; returns [{ items:[{spec,w,h}], w, h }]. */
function choiceLines(choices, room) {
  const lines = []; let line = null;
  for (const spec of choices) {
    const n = nkButtonSize(spec), w = spec.w === 'full' ? room : Math.min(room, spec.w ?? n.w), h = n.h;
    if (!line || line.w + TARGET_GAP + w > room + 0.5) { line = { items: [], w: -TARGET_GAP, h: 0 }; lines.push(line); }
    line.items.push({ spec, w, h }); line.w += TARGET_GAP + w; line.h = Math.max(line.h, h);
  }
  return lines;
}
const linesH = lines => lines.reduce((sum, l) => sum + l.h, 0) + Math.max(0, lines.length - 1) * TARGET_GAP;
function measureRow(row, W, narrow) {
  if (row.custom) return { kind: 'custom', h: row.custom.h(W) };
  const choices = row.choices ?? [];
  if (row.plain) { const lines = choiceLines(choices, W); return { kind: 'plain', lines, h: linesH(lines) }; }
  const natural = choices.map(c => c.w === 'full' ? Infinity : (c.w ?? nkButtonSize(c).w));
  const cw = natural.reduce((a, b) => a + b, 0) + Math.max(0, choices.length - 1) * TARGET_GAP;
  if (choices.length && !narrow && !row.stack && !row.below && W - PAD * 3 - cw >= SIDE_TEXT_MIN) {
    const text = textLines(row, W - PAD * 3 - cw), bh = Math.max(...choices.map(c => nkButtonSize(c).h));
    return { kind: 'side', textW: W - PAD * 3 - cw, text, cw, bh, h: Math.max(text.h, bh) + ROW_PAD * 2 };
  }
  const text = textLines(row, W - PAD * 2), lines = choiceLines(choices, W - PAD * 2);
  const blocks = [text.h, row.below?.h ?? 0, linesH(lines)].filter(Boolean);
  return { kind: 'stack', textW: W - PAD * 2, text, lines, h: blocks.reduce((a, b) => a + b, 0) + (blocks.length - 1) * 16 + ROW_PAD * 2 };
}
function placeChoices(kit, lines, x0, top, center, W) {
  const out = []; let y = top;
  for (const line of lines) {
    let x = center ? x0 + (W - line.w) / 2 : x0;
    for (const { spec, w, h } of line.items) {
      // Critic r3 233: one height per line (a reason line makes its neighbours as tall), so a row's choices align.
      out.push(nkButton(kit, { ...spec, x: x + w / 2, y: y + line.h / 2, w, h: Math.max(h, line.h) })); x += w + TARGET_GAP;
    }
    y += line.h + TARGET_GAP;
  }
  return out;
}
function buildRow(ctx, row, m, left, top, W, fallbackKey) {
  const { kit } = ctx, out = [];
  if (m.kind === 'custom') return row.custom.make(left, top, W);
  if (m.kind === 'plain') return placeChoices(kit, m.lines, left, top, true, W);
  const textW = m.textW, h = m.h;
  const plate = kit.add({ kind: 'plate', noMat: true, name: row.key ?? fallbackKey, x: left + W / 2, y: top + h / 2, w: W, h, depth: 1.72,
    draw: (g, PW, PH) => {
      rr(g, 0, 0, PW, PH, 16); g.fillStyle = palette.rowFill; g.fill();
      // Draw-time lines: a row title may be live (the recording timer redraws in place).
      const { lines } = textLines(row, textW), dy = m.kind === 'side' ? Math.max(0, (PH - ROW_PAD * 2 - m.text.h) / 2) : 0;
      for (const l of lines) T(g, l.text, PAD, l.y + dy, { size: l.size, weight: l.weight, color: ink(l.color), max: textW });
    } });
  out.push(plate);
  if (m.kind === 'side') {
    let x = left + W - PAD;
    for (const spec of [...row.choices].reverse()) {
      const { w } = nkButtonSize(spec), bw = spec.w ?? w, h = m.bh;   // every choice in the row as tall as the tallest
      out.push(nkButton(kit, { ...spec, x: x - bw / 2, y: top + m.h / 2, w: bw, h })); x -= bw + TARGET_GAP;
    }
    return out;
  }
  let y = top + ROW_PAD + m.text.h + (m.text.h ? 16 : 0);
  if (row.below) { out.push(row.below.make(left + W / 2, y, W - PAD * 2)); y += row.below.h + 16; }
  out.push(...placeChoices(kit, m.lines, left + PAD, y, false, W - PAD * 2));
  return out;
}

/** One band-filling page: title (H2, stepping down only to fit), tabs, then the current page of rows.
 * Returns { parts, tab, page, pages }. `tab` is controlled by the caller (default params.tab or the
 * first tab); onTab(key) defaults to a params change. `shortTitle` replaces a title that would drop below H3. `back` = { sub, onSelect } adds the next-review
 * Back below the band (the Home v2 shell removes it: its shared bars own navigation). */
export function nkPage(ctx, { prefix, title, shortTitle, tabs = [], tab, onTab, rows = [], back }) {
  const { kit, menu, nav } = ctx, params = nav.params ?? {};
  const narrow = isNarrow(menu), w = narrow ? NARROW.width : NK.wide;
  const left = 800 - w / 2 + PAD, inner = w - PAD * 2, right = left + inner;
  const headY = NK.top + PAD + TARGET_MIN / 2, bottom = NK.bottom - PAD;
  tab ??= tabs.some(t => t.key === params.nkTab) ? params.nkTab : tabs[0]?.key;
  const go = patch => nav.go(nav.current, { ...nav.params, ...patch });
  const tabW = tabs.map(t => Math.max(TARGET_MIN, Math.ceil(textWidth(t.label, H3) + 40)));
  const tabsTotal = tabW.reduce((a, b) => a + b, 0) + Math.max(0, tabs.length - 1) * TARGET_GAP;
  // A long title gives way to its short form before stepping below H3 (phones).
  const fitTitle = room => { if (shortTitle && textWidth(title, H3) > room) title = shortTitle; let s = H2; while (s > TEXT_MIN && textWidth(title, s) > room) s--; return s; };
  // Layout: tabs beside the title when wide and room allows (H2, else H3 title), else on their own row.
  const layout = reserve => {
    if (tabs.length && !narrow) for (const size of [H2, H3]) {
      if (textWidth(title, size) + 40 + tabsTotal + reserve <= inner) return { size, beside: true, top: headY + TARGET_MIN / 2 + TARGET_GAP };
    }
    const size = fitTitle(inner - reserve);
    return { size, beside: false, top: headY + TARGET_MIN / 2 + TARGET_GAP + (tabs.length ? TARGET_MIN + TARGET_GAP : 0) };
  };
  // A row taller than the whole content area splits into its text plate, then one plain row per choice line.
  const split = top => rows.flatMap(r => {
    const m = measureRow(r, inner, narrow);
    if (m.h <= bottom - top + 0.5 || r.custom || r.plain || !r.choices?.length) return [r];
    return [{ ...r, choices: [] }, ...choiceLines(r.choices, inner).map(line => ({ plain: true, choices: line.items.map(i => ({ ...i.spec, w: i.w })) }))];
  });
  let pageRows = rows;
  // reserve: room kept free at the bottom of every page (the Up/Down row when paged).
  const paginate = (top, reserve = 0) => {
    pageRows = split(top);
    const measured = pageRows.map(r => measureRow(r, inner, narrow)), pages = [[]]; let used = 0;
    measured.forEach((m, i) => {
      const add = (pages.at(-1).length ? TARGET_GAP : 0) + m.h;
      if (pages.at(-1).length && used + add > bottom - reserve - top + 0.5) { pages.push([]); used = m.h; } else used += add;
      pages.at(-1).push(i);
    });
    return { measured, pages };
  };
  // Derrick Dec 8 10:53: when the rows need more than one page, the page Up/Down pair sits centred beneath the rows
  // (never in the header), so every page leaves ARROW_ROW free at its bottom.
  const L = layout(0);   // the header no longer reserves chevron room
  let P = paginate(L.top);
  if (P.pages.length > 1) P = paginate(L.top, ARROW_ROW());
  const paged = P.pages.length > 1, page = Math.max(0, Math.min(P.pages.length - 1, Number(params.nkPage) || 0));
  // Critic r3 233/238: an unpaged page ends below its last row (top-anchored under the header bar) instead of
  // leaving a large empty band; a paged page keeps the full band so its Up/Down pair stays put between pages.
  // The tabs sit at the top, so only the bottom edge moves between tabs.
  const rowsBottom = P.pages[page].reduce((y, i) => y + P.measured[i].h + TARGET_GAP, L.top) - TARGET_GAP;
  const panelBottom = paged ? NK.bottom : Math.min(NK.bottom, Math.max(rowsBottom + PAD, headY + TARGET_MIN / 2 + PAD));
  const parts = [part(kit, `${prefix}-page`, 800, (NK.top + panelBottom) / 2, w, panelBottom - NK.top, (g) => {
    T(g, title, PAD, headY - NK.top + L.size * 0.36, { size: L.size, color: palette.text, max: inner });
  }, undefined, { v2Centre: true })];
  if (tabs.length) {
    const select = onTab ?? (key => go({ nkTab: key, nkPage: 0 }));
    if (L.beside) {
      let x = right - tabsTotal;
      tabs.forEach((t, i) => { parts.push(nkButton(kit, { name: `${prefix}-tab-${t.key}`, label: t.label, size: H3, x: x + tabW[i] / 2, y: headY, w: tabW[i], h: TARGET_MIN,
        accent: t.key === tab, onSelect: () => { if (t.key !== tab) select(t.key); } })); x += tabW[i] + TARGET_GAP; });
    } else {
      const each = (inner - TARGET_GAP * (tabs.length - 1)) / tabs.length, y = headY + TARGET_MIN + TARGET_GAP;
      tabs.forEach((t, i) => {
        let s = H3; while (s > TEXT_MIN && textWidth(t.label, s) > each - 24) s--;
        parts.push(nkButton(kit, { name: `${prefix}-tab-${t.key}`, label: t.label, size: s, x: left + each / 2 + i * (each + TARGET_GAP), y, w: each, h: TARGET_MIN,
          accent: t.key === tab, onSelect: () => { if (t.key !== tab) select(t.key); } }));
      });
    }
  }
  let y = L.top;
  for (const i of P.pages[page]) {
    parts.push(...buildRow(ctx, pageRows[i], P.measured[i], left, y, inner, `${prefix}-row-${i}`));
    y += P.measured[i].h + TARGET_GAP;
  }
  if (paged) {
    // At a fixed spot (the page's bottom minus the arrow row), so the pair does not move between pages.
    const arrows = listArrows(ctx, `${prefix}-page`, 800, bottom - ARROW_ROW(), d => go({ nkPage: page + d }));
    for (const [a, off] of [[arrows[0], page <= 0], [arrows[1], page >= P.pages.length - 1]]) if (disableTarget(menu, a, off)) a.redraw();
    parts.push(...arrows);
  }
  if (back) parts.push(nkButton(kit, { name: `${prefix}-back`, label: 'Back', sub: back.sub, icon: 'back', x: 800 - w / 2 + 160, y: NK.bottom + PAD + SUB_H / 2, w: 320, h: SUB_H, onSelect: back.onSelect }));
  return { parts, tab, page, pages: P.pages.length };
}

/** Inner content width of an nkPage on the current viewport. */
export const nkInner = menu => (isNarrow(menu) ? NARROW.width : NK.wide) - PAD * 2;
/** Route params without this page layout's own tab/page (for Back targets into other screens). */
export const withoutPage = ({ nkTab, nkPage, ...rest } = {}) => rest;
/** Re-render the current screen on its first page (sub-view changes). */
export const firstPage = nav => nav.go(nav.current, { ...nav.params, nkPage: 0 });
