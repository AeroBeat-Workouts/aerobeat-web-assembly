// Text checks for checklist lines 23-25, on the real theme in Chromium.
//
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/theme-pipeline/textcheck.mjs --theme <theme repo> --manifest <theme.json> [--out DIR] [--two-row-fixture F]
//   node design/theme-pipeline/textcheck.mjs --theme <theme repo> --manifest <theme.json> [--two-row-fixture F] --check-fixture   (contract only, no browser)
//
// How it works. An init script wraps CanvasRenderingContext2D before the page runs:
//   - fillText / strokeText record every text drawn: the string, font, x/y, alignment, maxWidth, the
//     measured width and glyph box (measureText), the current transform and the canvas size; and, before the
//     text is drawn, what lies under its box on that canvas (opaque, translucent, transparent; from a fill or not).
//   - fill / fillRect mark the pixels they change as "background fill"; drawImage / putImageData unmark the
//     pixels they change (cover art is not a background). Every 2D canvas gets willReadFrequently.
//   - measureText records the strings a theme measures (its fit / wrap helpers), per canvas.
// The theme's own tools/states.mjs then walks every menu state in probe mode, once with the demo content
// and once with long-content fixtures (very long playlist titles, owners and song names). The theme's probe
// (window.__themeProbe.texts()) says which strings are on screen in which state.
//
// Line 23, text never floats free: each text must sit on a background fill on its canvas (>= 98% of its
//   box opaque and filled before the text is drawn). Text over cover art, off the canvas, or over nothing
//   fails. For a theme whose worldUi.textBacking is "panel", the panel is drawn by the theme's shader behind
//   a transparent canvas, so text over clear canvas pixels is checked on screen instead: in every state its
//   box must lie inside its panel's outline (window.__themeProbe.edges(), 4 design px outside the edge).
//   A panel theme whose probe gives no outline makes the line manual (state screenshots attached).
// Line 24, text overflow, by the menu layouts mockup's rules (aerobeat-web-assembly menu-layouts,
//   design/menu-layouts/src/kit.js T(), whose E2E fails on window.__mlOverflow): a label cut (ellipsised, or
//   squeezed by fillText maxWidth), spilling past its part (the canvas: advance width, size*0.8 above and size*0.25
//   below the baseline, 0.5 design px tolerance) or out of a bubble's disc (radius w/2 - 3). With the demo content
//   every cut fails, as in kit.js; with the long-content fixtures a cut with an ellipsis is expected (listed, not a
//   failure), and a truncation that drops characters without an ellipsis fails.
//   Line 24 also checks two more things (2026-12-02, Derrick's review):
//   - Inner padding (panel themes): in every state, with every content, each text box must lie inside its panel's
//     outline drawn PADDING_PX (8) design px INSIDE the edge (window.__themeProbe.edges([-8])). This is separate
//     from line 23's outline 4 px outside the edge, which is unchanged. A text whose panel has no inner outline is
//     a harness gap, never a pass.
//   - Two rows, the common case: a third content, the theme's two-row fixture, is walked through every state like
//     the other two. Every fixture string must be drawn, and never cut (no ellipsis, no dropped characters); each
//     panel the fixture declares (twoRowTargets) must show at least one string drawn complete on exactly two rows.
//     The result lists the true two-row coverage of every panel (a string on one row, or cut, does not count). Fixture contract: <theme>/tools/two-row-fixture.mjs (or
//     --two-row-fixture F) exports twoRowContent (a self-contained function run in the page before data.js, as the
//     long-content fixture is), twoRowStrings (the strings that must wrap onto exactly two rows) and optionally
//     twoRowTargets (panel targets that must each show at least one two-row string). Without the fixture, line 24
//     cannot pass (manual, "two-row fixture missing").
// Line 25, preview with no UI: captures the theme at the preview size with the menu shown and with it
//   hidden (menu.setHidden(true): no targets, content, wrist markers or Exit VR), and compares the preview
//   with both inside the menu's area. Closer to the capture with the menu: fail. Close to the capture
//   without UI: pass. Otherwise manual, both images attached.
//
// Writes <out>/textcheck.json (the three line results and every finding) and screenshots under <out>/text/.
// Exit 0 when no line fails, 1 when one does, 2 on a harness error.
import { existsSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------------------------------------
// Pure helpers (also run by checklist.mjs --selftest)
// ---------------------------------------------------------------------------------------------------------
/**
 * The glyph box of one recorded text in canvas pixels: the measureText box around (x, y) (the box already
 * accounts for textAlign and textBaseline) through the context transform T = [a, b, c, d, e, f].
 */
export function textBox(r) {
  const [a, b, c, d, e, f] = r.T;
  const pts = [[r.x - r.abL, r.y - r.asc], [r.x + r.abR, r.y - r.asc], [r.x - r.abL, r.y + r.desc], [r.x + r.abR, r.y + r.desc]]
    .map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
const r1 = (v) => Math.round(v * 10) / 10;
/**
 * Overflow problems of one recorded text, by the same rules as the menu layouts mockup's T()
 * (aerobeat-web-assembly branch menu-layouts, design/menu-layouts/src/kit.js), so both tools agree on clipping:
 *   - the text box is its advance width (placed by textAlign) from size * 0.8 above the alphabetic baseline to
 *     size * 0.25 below it; it must stay inside its canvas (its part) within 0.5 design px;
 *   - on a round part (a bubble's disc: a square canvas whose corners are clear and centre is filled), every corner
 *     of the box from size * 0.72 above to size * 0.2 below the baseline must sit within (width / 2 - 3) design px
 *     of the centre;
 *   - a fillText maxWidth narrower than the text squeezes it: a cut.
 * r: {x, ya (alphabetic baseline y), align, width, size, maxWidth, T (context transform), cw, ch (canvas px), round}.
 * Distances are reported in design px (canvas px over the context scale).
 */
export function overflowProblems(r) {
  const out = [], [a, b, c, d, e, f] = r.T, S = Math.hypot(a, b) || 1;
  const tx = ([x, y]) => [a * x + c * y + e, b * x + d * y + f];
  const left = r.align === 'center' ? r.x - r.width / 2 : r.align === 'right' || r.align === 'end' ? r.x - r.width : r.x, right = left + r.width;
  if (r.maxWidth !== null && r.maxWidth !== undefined && r.width > r.maxWidth + 0.5) out.push(`cut: ${r1(r.width)} px wide, squeezed into maxWidth ${r1(r.maxWidth)}`);
  const edge = [[left, r.ya - r.size * 0.8], [right, r.ya - r.size * 0.8], [left, r.ya + r.size * 0.25], [right, r.ya + r.size * 0.25]].map(tx);
  const xs = edge.map((p) => p[0]), ys = edge.map((p) => p[1]), tol = 0.5 * S;
  const L = Math.min(...xs), R = Math.max(...xs), Tp = Math.min(...ys), B = Math.max(...ys);
  if (L < -tol) out.push(`runs ${r1(-L / S)} px past its part's left edge`);
  if (R > r.cw + tol) out.push(`runs ${r1((R - r.cw) / S)} px past its part's right edge (part ${r1(r.cw / S)} px wide)`);
  if (Tp < -tol) out.push(`runs ${r1(-Tp / S)} px past its part's top edge`);
  if (B > r.ch + tol) out.push(`runs ${r1((B - r.ch) / S)} px past its part's bottom edge (part ${r1(r.ch / S)} px tall)`);
  if (r.round) {
    const r0 = r.cw / 2 - 3 * S;
    const worst = Math.max(...[[left, r.ya - r.size * 0.72], [right, r.ya - r.size * 0.72], [left, r.ya + r.size * 0.2], [right, r.ya + r.size * 0.2]]
      .map(tx).map(([x, y]) => Math.hypot(x - r.cw / 2, y - r.ch / 2) - r0));
    if (worst > 0) out.push(`out of its bubble's disc by ${r1(worst / S)} px`);
  }
  return out;
}
const ELLIPSIS = /(…|\.\.\.)\s*$/;
const stripDots = (s) => s.replace(ELLIPSIS, '').trimEnd();
/**
 * Lines a truncation helper cut without an ellipsis. `drawn` is one canvas's texts in draw order, `measured`
 * the strings the theme measured on it (its fit and wrap helpers measure every full string and candidate line).
 * Starting at a drawn line without an ellipsis that is a strict prefix of a measured string, the following
 * drawn lines must carry the rest of that string (word wrap) until it is complete or a line ends in an
 * ellipsis. If the lines run out or stop matching first, characters were dropped. Returns [{text, from}]:
 * the last drawn line of the cut string and the longest measured string it was cut from.
 */
export function droppedWithoutEllipsis(drawn, measured) {
  const out = [], seen = new Set();
  const full = [...new Set(measured.map(stripDots))];
  drawn.forEach((raw, i) => {
    const t = raw.trim();
    if (!t || ELLIPSIS.test(t)) return;
    const longer = full.filter((m) => m.length > t.length && m.startsWith(t));
    if (!longer.length) return;
    let last = t;
    const continues = (m) => {
      let rem = m;
      for (const line of drawn.slice(i)) {
        const L = stripDots(line.trim()), dots = ELLIPSIS.test(line.trim());
        rem = rem.trimStart();
        if (!rem || L.startsWith(rem)) return true;      // complete
        if (!L || !rem.startsWith(L)) return false;      // the next line is not this string's
        rem = rem.slice(L.length); last = line.trim();
        if (dots) return true;                           // the string ends on an ellipsised line
      }
      return !rem.trim();
    };
    if (!longer.some(continues) && !seen.has(last)) { seen.add(last); out.push({ text: last, from: longer.sort((x, y) => y.length - x.length)[0] }); }
  });
  return out;
}
/**
 * Labels a truncation helper cut with an ellipsis (kit.js counts every cut label as clipping): a drawn line that
 * ends in an ellipsis whose stem starts a longer string the theme measured on that canvas. Returns [{text, from}].
 */
export function cutLines(drawn, measured) {
  const full = [...new Set(measured.map(stripDots))], out = [], seen = new Set();
  for (const raw of drawn) {
    const t = raw.trim();
    if (!ELLIPSIS.test(t) || seen.has(t)) continue;
    const stem = stripDots(t), from = full.filter((m) => m.length > stem.length && m.startsWith(stem)).sort((x, y) => y.length - x.length)[0];
    if (from) { seen.add(t); out.push({ text: t, from }); }
  }
  return out;
}
/**
 * What lies under a text box before it is drawn (u: pixel counts from the page), as one word:
 * backed (>= 98% opaque background fill), off-canvas, on-image (over art that is not a fill),
 * clear (over transparent or translucent pixels: nothing behind it on the canvas), or unknown (empty box).
 */
export function backing(u, tol = 0.02) {
  if (!u || !u.total) return 'unknown';
  if (u.inside < u.total * (1 - tol)) return 'off-canvas';
  if (u.fill >= u.total * (1 - tol)) return 'backed';
  if (u.image > u.total * tol) return 'on-image';
  return 'clear';
}

/** Even-odd point-in-polygon (screen px). */
export function inPolygon([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Corners of a screen rect {left, top, right, bottom} that fall outside `poly`. */
export function cornersOutside(rect, poly) {
  return [[rect.left, rect.top], [rect.right, rect.top], [rect.left, rect.bottom], [rect.right, rect.bottom]].filter((p) => !inPolygon(p, poly));
}

/** Minimum inner padding (design px) between a text box and its panel's edge, checked with edges([-PADDING_PX]). */
export const PADDING_PX = 8;
/**
 * How a string is drawn on one canvas (`drawn`: its lines in draw order): the first run of consecutive lines that
 * spells it (lines joined by single spaces), as {rows, complete}. complete: the whole string is drawn; a run that
 * ends in an ellipsised line is {rows, complete: false}. null when it is not drawn there.
 */
export function rowsOf(drawn, s) {
  const want = s.trim().replace(/\s+/g, ' ');
  for (let i = 0; i < drawn.length; i++) {
    let got = '';
    for (let j = i; j < drawn.length; j++) {
      const line = drawn[j].trim().replace(/\s+/g, ' '), dots = ELLIPSIS.test(line), stem = stripDots(line);
      const next = got ? got + ' ' + stem : stem;
      if (!stem || !want.startsWith(next)) break;
      if (dots) return { rows: j - i + 1, complete: false };
      got = next;
      if (got === want) return { rows: j - i + 1, complete: true };
    }
  }
  return null;
}
/**
 * Two-row coverage per panel. found: [{string, rows, complete, targets}], one per canvas that draws a fixture string
 * (targets: the panels showing that canvas); targets: the panels to report. A string drawn complete on exactly two
 * rows covers its panels. Returns {perTarget: {panel: n}, uncovered: [panels with none], cut: [found entries drawn
 * incomplete (an ellipsis): clipping], otherRows: [complete but not on two rows: listed, a wider panel may fit it on
 * one], missing: [strings never drawn]}.
 */
export function twoRowCoverage(strings, found, targets) {
  const perTarget = Object.fromEntries(targets.map((t) => [t, 0]));
  for (const f of found) if (f.complete && f.rows === 2) for (const t of f.targets) perTarget[t] = (perTarget[t] ?? 0) + 1;
  return { perTarget, uncovered: Object.keys(perTarget).filter((t) => !perTarget[t]),
    cut: found.filter((f) => !f.complete), otherRows: found.filter((f) => f.complete && f.rows !== 2),
    missing: strings.filter((s) => !found.some((f) => f.string === s)) };
}

// ---------------------------------------------------------------------------------------------------------
// In-page instrumentation (an init script; textBox is inlined from above)
// ---------------------------------------------------------------------------------------------------------
const INSTRUMENT = `(() => {
  const textBox = ${textBox.toString()};
  const P = CanvasRenderingContext2D.prototype, H = HTMLCanvasElement.prototype;
  const og = { fillText: P.fillText, strokeText: P.strokeText, measureText: P.measureText, fill: P.fill, fillRect: P.fillRect,
    drawImage: P.drawImage, putImageData: P.putImageData, getImageData: P.getImageData, getContext: H.getContext };
  const tc = window.__tc = { phase: 'boot', records: [], canvases: new Map(), n: 0, busy: false };
  H.getContext = function (type, opts) { return og.getContext.call(this, type, type === '2d' ? { ...(opts || {}), willReadFrequently: true } : opts); };
  const st = (c) => {
    let s = tc.canvases.get(c);
    if (!s) { s = { id: ++tc.n, w: 0, h: 0, mask: null, drawn: [], measured: new Set() }; tc.canvases.set(c, s); }
    if (s.w !== c.width || s.h !== c.height) { s.w = c.width; s.h = c.height; s.mask = new Uint8Array(c.width * c.height); }
    return s;
  };
  const px32 = (ctx, x, y, w, h) => new Uint32Array(og.getImageData.call(ctx, x, y, w, h).data.buffer);
  // fill / fillRect mark the pixels they change; drawImage / putImageData unmark them
  function tracked(ctx, fn, args, mark) {
    const c = ctx.canvas;
    if (tc.busy || !c || !c.width || !c.height) return fn.apply(ctx, args);
    const s = st(c);
    let before;
    tc.busy = true;
    try { before = px32(ctx, 0, 0, c.width, c.height); } catch { tc.busy = false; return fn.apply(ctx, args); }
    try {
      const r = fn.apply(ctx, args), after = px32(ctx, 0, 0, c.width, c.height);
      for (let i = 0; i < after.length; i++) if (before[i] !== after[i]) s.mask[i] = mark && (after[i] >>> 24) > 0 ? 1 : 0;
      return r;
    } finally { tc.busy = false; }
  }
  P.fill = function (...a) { return tracked(this, og.fill, a, true); };
  P.fillRect = function (...a) { return tracked(this, og.fillRect, a, true); };
  P.drawImage = function (...a) { return tracked(this, og.drawImage, a, false); };
  P.putImageData = function (...a) { return tracked(this, og.putImageData, a, false); };
  P.measureText = function (text) { if (!tc.busy && this.canvas) st(this.canvas).measured.add(String(text)); return og.measureText.call(this, text); };
  function rec(ctx, kind, text, x, y, maxWidth) {
    const c = ctx.canvas;
    if (tc.busy || !c) return;
    tc.busy = true;
    try {
      const s = st(c), str = String(text), m = og.measureText.call(ctx, str), t = ctx.getTransform();
      const size = parseFloat((/(\d+(?:\.\d+)?)px/.exec(ctx.font) || [0, '16'])[1]);
      let ya = y;
      if (ctx.textBaseline !== 'alphabetic') {   // the alphabetic baseline: the same glyph top under both baselines
        const bl = ctx.textBaseline; ctx.textBaseline = 'alphabetic';
        const aa = og.measureText.call(ctx, str).actualBoundingBoxAscent; ctx.textBaseline = bl;
        ya = y - m.actualBoundingBoxAscent + aa;
      }
      if (s.round === undefined) {   // a bubble's disc: a square canvas, clear corners, filled centre (when its first text is drawn)
        try {
          const at = (px, py) => px32(ctx, px, py, 1, 1)[0] >>> 24, W = c.width - 2, H = c.height - 2;
          s.round = c.width === c.height && [at(1, 1), at(W, 1), at(1, H), at(W, H)].every((v) => v < 10) && at(c.width >> 1, c.height >> 1) >= 230;
        } catch { s.round = false; }
      }
      const r = { canvas: s.id, phase: tc.phase, kind, text: str, font: ctx.font, align: ctx.textAlign, baseline: ctx.textBaseline, x, y,
        maxWidth: maxWidth === undefined ? null : maxWidth, width: m.width, abL: m.actualBoundingBoxLeft, abR: m.actualBoundingBoxRight,
        asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent, T: [t.a, t.b, t.c, t.d, t.e, t.f], cw: c.width, ch: c.height,
        size, ya, round: s.round };
      const b = textBox(r);
      const x0 = Math.floor(b.left), x1 = Math.ceil(b.right), y0 = Math.floor(b.top), y1 = Math.ceil(b.bottom);
      const u = { total: Math.max(0, x1 - x0) * Math.max(0, y1 - y0), inside: 0, opaque: 0, fill: 0, image: 0, transparent: 0, translucent: 0 };
      const cx0 = Math.max(0, x0), cx1 = Math.min(c.width, x1), cy0 = Math.max(0, y0), cy1 = Math.min(c.height, y1);
      if (cx1 > cx0 && cy1 > cy0) {
        try {
          const w = cx1 - cx0, d = px32(ctx, cx0, cy0, w, cy1 - cy0);
          for (let k = 0; k < d.length; k++) {
            const a = d[k] >>> 24, mk = s.mask[(cy0 + Math.floor(k / w)) * c.width + cx0 + (k % w)];
            u.inside++;
            if (a >= 230) { u.opaque++; if (mk) u.fill++; else u.image++; } else if (a < 10) u.transparent++; else u.translucent++;
          }
        } catch { u.unreadable = true; }
      }
      r.under = u;
      s.drawn.push(str);
      tc.records.push(r);
    } finally { tc.busy = false; }
  }
  P.fillText = function (text, x, y, maxWidth) { rec(this, 'fill', text, x, y, maxWidth); return og.fillText.apply(this, arguments); };
  P.strokeText = function (text, x, y, maxWidth) { rec(this, 'stroke', text, x, y, maxWidth); return og.strokeText.apply(this, arguments); };
  window.__tcDump = () => ({ records: tc.records, canvases: [...tc.canvases.values()].map((s) => ({ id: s.id, w: s.w, h: s.h, round: Boolean(s.round), drawn: s.drawn, measured: [...s.measured] })) });
})();`;

/** Long-content fixtures (runs in the page before data.js): the demo playlists renamed with very long titles, owners and song names. */
const longContent = () => {
  const PLAYLISTS = [
    'Extraordinarily Long Winter Morning Warm-Up Collection For Everyone Who Loves Very Long Playlist Titles Volume Twelve',
    'Supercalifragilisticexpialidociouscardiocollection',
    'WWWWWWWWWWWW MMMMMMMMMMMM WWWWWWWWWWWW',
    'A Playlist Title Long Enough To Wrap Onto Three Lines At Least On Any Card',
  ];
  const OWNER = 'AnExceptionallyLongMapperNameWithNoSpacesAtAll_2026';
  const SONGS = [
    'Pneumonoultramicroscopicsilicovolcanoconiosis Extended Club Remix',
    'The Longest Song Title Anyone Has Ever Put On A Rhythm Game Menu Card, Part Two',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'Mmmmmmmmmmmmmmmmmmmm Wwwwwwwwwwwwwwwwwwww Mmmmmmmmmmmmmmmmmmmm',
    'Short',
  ];
  const tweak = (p, i) => ({ ...p, name: PLAYLISTS[i], owner: OWNER, description: PLAYLISTS[i],
    maps: p.maps.map((m, j) => { const s = SONGS[(i + j) % SONGS.length] + (j >= SONGS.length ? ` ${j + 1}` : ''); return { ...m, name: s, songName: s }; }) });
  let data = null;
  Object.defineProperty(window, 'AEROBEAT_PROTOTYPE', { configurable: true, get: () => data,
    set(v) { data = { ...v, playlistOfTheDay: tweak(v.playlistOfTheDay, 0), recommended: v.recommended.map((p, i) => tweak(p, i + 1)) }; } });
};

// ---------------------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------------------
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n, d = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const themeDir = arg('--theme') && resolve(arg('--theme')), manifestPath = arg('--manifest') && resolve(arg('--manifest'));
  if (!themeDir || !manifestPath) { console.error('usage: node textcheck.mjs --theme <theme repo> --manifest <theme.json> [--out DIR]'); process.exit(2); }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const here = fileURLToPath(new URL('.', import.meta.url));
  const outDir = resolve(arg('--out', join(here, 'out', manifest.id ?? basename(themeDir)))), shotDir = join(outDir, 'text');
  mkdirSync(shotDir, { recursive: true });
  // the theme's two-row fixture (the common case: content that wraps onto exactly two rows)
  const fixtureFile = arg('--two-row-fixture') ? resolve(arg('--two-row-fixture')) : join(themeDir, 'tools/two-row-fixture.mjs');
  let twoRow = null;
  if (existsSync(fixtureFile)) {
    const m = await import(pathToFileURL(fixtureFile).href);
    if (typeof m.twoRowContent !== 'function' || !Array.isArray(m.twoRowStrings) || !m.twoRowStrings.length) { console.error(`${fixtureFile}: must export twoRowContent (function) and twoRowStrings (non-empty array)`); process.exit(2); }
    if (m.twoRowTargets !== undefined && !(Array.isArray(m.twoRowTargets) && m.twoRowTargets.every((t) => typeof t === 'string'))) { console.error(`${fixtureFile}: twoRowTargets must be an array of panel target names`); process.exit(2); }
    twoRow = { file: fixtureFile, content: m.twoRowContent, strings: m.twoRowStrings, targets: m.twoRowTargets ?? null };
  }
  // --check-fixture: validate the fixture contract only (no browser)
  if (process.argv.includes('--check-fixture')) {
    if (!twoRow) { console.error(`no two-row fixture at ${fixtureFile}`); process.exit(2); }
    console.log(JSON.stringify({ file: twoRow.file, strings: twoRow.strings.length, targets: twoRow.targets, contentIsFunction: true }));
    process.exit(0);
  }
  const statesFile = join(themeDir, 'tools/states.mjs');
  if (!existsSync(statesFile)) { console.error(`${statesFile} not found: the theme needs tools/states.mjs (menu states and probe)`); process.exit(2); }
  const T = await import(pathToFileURL(statesFile).href);
  const { server, url } = await T.serve();
  const browser = await T.launch();
  const errors = [];
  const panelTheme = manifest.worldUi?.textBacking === 'panel';
  const result = { tool: 'textcheck', theme: manifest.id, generated: new Date().toISOString(), textBacking: manifest.worldUi?.textBacking ?? null,
    paddingPx: PADDING_PX, twoRowFixture: twoRow ? { file: twoRow.file, strings: twoRow.strings, targets: twoRow.targets } : null, fixtures: {} };
  let harness = null;
  try {
    // --- lines 23 and 24: every state, demo content and long content ---
    for (const fixture of ['demo', 'long', ...(twoRow ? ['common'] : [])]) {
      const withInit = { newPage: async (o) => {
        const p = await browser.newPage(o);
        await p.addInitScript({ content: INSTRUMENT });
        if (fixture === 'long') await p.addInitScript(longContent);
        if (fixture === 'common') await p.addInitScript(twoRow.content);
        return p;
      } };
      const page = await T.open(withInit, url, 1600, 1000, { errors });
      const seen = new Map();   // text -> Set of "state (target)"
      const shots = [], offPanel = [], padding = [];
      let outlines = 0, innerOutlines = 0, paddingChecked = 0;
      await T.walk(page, async (s) => {
        await page.evaluate((n) => { window.__tc.phase = n; }, s.name);
        const texts = await T.probe(page, 'texts');
        for (const t of texts) {
          if (!seen.has(t.text)) seen.set(t.text, new Set());
          seen.get(t.text).add(`${s.name} (${t.target})`);
        }
        if (panelTheme) {
          const polys = new Map((await T.probe(page, 'edges', [4])).map((o) => [o.target, o.pts.map((p) => p[0])]));
          outlines += polys.size;
          for (const t of texts) {
            const poly = polys.get(t.target);
            if (!poly) { offPanel.push({ text: t.text, problem: 'no panel outline for its target', states: [`${s.name} (${t.target})`] }); continue; }
            const out = cornersOutside(t.rect, poly);
            if (out.length) offPanel.push({ text: t.text, problem: `${out.length} corners of its box outside the panel`, states: [`${s.name} (${t.target})`] });
          }
          // inner padding: the same texts against the outline PADDING_PX inside the edge (a separate, stricter check)
          const inner = new Map((await T.probe(page, 'edges', [-PADDING_PX])).map((o) => [o.target, o.pts.map((p) => p[0])]));
          innerOutlines += inner.size;
          for (const t of texts) {
            paddingChecked++;
            const poly = inner.get(t.target);
            if (!poly) { padding.push({ text: t.text, problem: `harness gap: no inner outline (edges([-${PADDING_PX}])) for its target`, gap: true, states: [`${s.name} (${t.target})`] }); continue; }
            const out = cornersOutside(t.rect, poly);
            if (out.length) padding.push({ text: t.text, problem: `${out.length} corners of its box within ${PADDING_PX} design px of the panel edge`, states: [`${s.name} (${t.target})`] });
          }
        }
        const f = join(shotDir, `${fixture}-${s.name}.jpg`);
        writeFileSync(f, await page.screenshot({ type: 'jpeg', quality: 80 }));
        shots.push(f);
      });
      const dump = await page.evaluate(() => window.__tcDump());
      await page.close();
      const where = (r) => (seen.has(r.text) ? [...seen.get(r.text)] : [`drawn during ${r.phase} on a canvas no walked state shows (e.g. another playlist's preview screen)`]);
      const recs = dump.records.filter((r) => r.text.trim());
      const overflow = [], floating = [], glass = [];
      for (const r of recs) {
        const p = overflowProblems(r);
        if (p.length) overflow.push({ text: r.text, problems: p, font: r.font, canvas: `${r.cw}x${r.ch}`, states: where(r) });
        const b = backing(r.under);
        if (b === 'backed' || b === 'unknown') continue;
        const item = { text: r.text, backing: b, under: r.under, canvas: `${r.cw}x${r.ch}`, states: where(r) };
        if (panelTheme && b === 'clear') glass.push(item); else floating.push(item);
      }
      const dropped = [], cut = [];
      for (const c of dump.canvases) {
        const phase = recs.find((r) => r.canvas === c.id)?.phase ?? '?';
        for (const d of droppedWithoutEllipsis(c.drawn, c.measured)) dropped.push({ ...d, problems: [`characters dropped without an ellipsis (cut from "${d.from}")`], canvas: `${c.w}x${c.h}`, states: where({ text: d.text, phase }) });
        for (const d of cutLines(c.drawn, c.measured)) cut.push({ ...d, problems: [`label cut with an ellipsis (from "${d.from}")`], canvas: `${c.w}x${c.h}`, states: where({ text: d.text, phase }) });
      }
      const uniq = (list) => { const m = new Map(); for (const x of list) { const k = x.text + '|' + (x.problems ?? [x.backing]).join(';'); if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
      const offMap = new Map();
      for (const x of offPanel) { const k = x.text + '|' + x.problem; if (offMap.has(k)) offMap.get(k).states.push(...x.states); else offMap.set(k, { ...x }); }
      const padMap = new Map();
      for (const x of padding) { const k = x.text + '|' + x.problem; if (padMap.has(k)) padMap.get(k).states.push(...x.states); else padMap.set(k, { ...x }); }
      result.fixtures[fixture] = { texts: recs.length, canvases: dump.canvases.length, roundCanvases: dump.canvases.filter((c) => c.round).length,
        overflow: uniq(overflow), dropped: uniq(dropped), cut: uniq(cut), floating: uniq(floating),
        panelGlass: uniq(glass), panelOutlines: outlines, offPanel: [...offMap.values()],
        padding: [...padMap.values()], paddingChecked, innerOutlines, shots };
      if (fixture === 'common') {
        // which fixture strings each canvas draws, on how many rows, and on which panels (targets) they show
        const targetsOf = (line) => [...new Set([...(seen.get(line) ?? [])].map((x) => /\((.*)\)$/.exec(x)?.[1]).filter(Boolean))];
        const found = [];
        for (const str of twoRow.strings) for (const c of dump.canvases) {
          const r = rowsOf(c.drawn, str);
          if (!r) continue;
          const norm = (x) => stripDots(x.trim()).replace(/\s+/g, ' ');
          const lines = c.drawn.filter((l) => norm(l) && str.trim().replace(/\s+/g, ' ').includes(norm(l)));
          found.push({ string: str, ...r, canvas: `${c.w}x${c.h}`, targets: [...new Set(lines.flatMap((l) => targetsOf(l.trim())))] });
        }
        const allTargets = [...new Set([...seen.values()].flatMap((v) => [...v].map((x) => /\((.*)\)$/.exec(x)?.[1]).filter(Boolean)))];
        result.fixtures.common.twoRow = { ...twoRowCoverage(twoRow.strings, found, twoRow.targets ?? allTargets), found, declaredTargets: twoRow.targets };
      }
      console.error(`${fixture}: ${recs.length} texts on ${dump.canvases.length} canvases (${result.fixtures[fixture].roundCanvases} round); overflow ${result.fixtures[fixture].overflow.length}, dropped ${result.fixtures[fixture].dropped.length}, cut with ellipsis ${result.fixtures[fixture].cut.length}, floating ${result.fixtures[fixture].floating.length}, on panel glass ${result.fixtures[fixture].panelGlass.length} (off panel ${offMap.size}, ${outlines} outlines)`);
    }

    // --- line 25: the preview against captures with and without the menu ---
    const pv = manifest.preview, pvFile = pv?.url ? join(themeDir, pv.url) : null;
    if (!pvFile || !existsSync(pvFile)) result.preview = { status: 'fail', note: `preview image not found (${pv?.url ?? 'no manifest preview'})` };
    else {
      const W = pv.width ?? 1280, H = pv.height ?? 720;
      const page = await T.open(browser, url, W, H, { errors });
      await page.waitForTimeout(500);
      const canvas = page.locator('canvas').first();
      const withMenu = await canvas.screenshot();
      await page.evaluate(() => window.__menu.setHidden(true));
      await page.waitForFunction(() => window.__menu.hidden && window.__menu.targets.every((o) => !o.root.enabled) && !window.__menu.moving, null, { timeout: 20000 });
      await page.waitForTimeout(500);
      const noUi = await canvas.screenshot();
      const fMenu = join(shotDir, 'capture-with-menu.png'), fNoUi = join(shotDir, 'capture-no-ui.png'), fPv = join(shotDir, 'preview' + (pvFile.match(/\.[a-z0-9]+$/i)?.[0] ?? '.webp'));
      writeFileSync(fMenu, withMenu); writeFileSync(fNoUi, noUi); copyFileSync(pvFile, fPv);
      const mime = /\.webp$/i.test(pvFile) ? 'image/webp' : /\.png$/i.test(pvFile) ? 'image/png' : 'image/jpeg';
      const cmp = await page.evaluate(async ([a, b, p, pm, W, H]) => {
        const load = async (b64, type) => {
          const i = new Image(); i.src = `data:${type};base64,${b64}`; await i.decode();
          const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H);
          return g.getImageData(0, 0, W, H).data;
        };
        const M = await load(a, 'image/png'), N = await load(b, 'image/png'), V = await load(p, pm);
        const d = (X, Y, i) => (Math.abs(X[i] - Y[i]) + Math.abs(X[i + 1] - Y[i + 1]) + Math.abs(X[i + 2] - Y[i + 2])) / 3;
        let mask = 0, dN = 0, dM = 0, outN = 0, out = 0;
        for (let i = 0; i < M.length; i += 4) {
          if (d(M, N, i) > 24) { mask++; dN += d(V, N, i); dM += d(V, M, i); } else { out++; outN += d(V, N, i); }
        }
        return { maskFrac: mask / (W * H), inMenuVsNoUi: mask ? dN / mask : null, inMenuVsMenu: mask ? dM / mask : null, elsewhereVsNoUi: out ? outN / out : null };
      }, [withMenu.toString('base64'), noUi.toString('base64'), readFileSync(pvFile).toString('base64'), mime, W, H]);
      await page.close();
      const f1 = (v) => (v === null ? '-' : v.toFixed(1));
      const nums = `In the menu's area (${(cmp.maskFrac * 100).toFixed(1)}% of the frame) the preview differs from the no-UI capture by ${f1(cmp.inMenuVsNoUi)} and from the capture with the menu by ${f1(cmp.inMenuVsMenu)} (mean of 255); elsewhere it differs from the no-UI capture by ${f1(cmp.elsewhereVsNoUi)}.`;
      let status, note;
      if (cmp.maskFrac < 0.01) { status = 'manual'; note = `The menu was not found in the capture (it covers under 1% of the frame), so the preview cannot be judged automatically. ${nums}`; }
      else if (cmp.inMenuVsMenu < cmp.inMenuVsNoUi * 0.8) { status = 'fail'; note = `The preview shows UI: where the menu sits it matches the capture with the menu, not the theme without UI. ${nums} Recapture it with the menu hidden (menu.setHidden(true)).`; }
      else if (cmp.inMenuVsNoUi <= 16 && cmp.elsewhereVsNoUi <= 20) { status = 'pass'; note = `The preview matches the theme with no UI loaded. ${nums}`; }
      else { status = 'manual'; note = `Not decided automatically: the preview is not close to either capture. ${nums} Reviewer: compare the preview with capture-no-ui.png.`; }
      result.preview = { status, note, evidence: [fPv, fNoUi, fMenu], ...cmp };
    }
  } catch (e) { harness = e.stack ?? String(e); console.error(harness); }
  await browser.close(); server.close();
  if (errors.length) result.pageErrors = errors;

  // --- the three line results ---
  const fx = Object.entries(result.fixtures);
  const list = (items, fmt, n = 12) => items.slice(0, n).map(fmt).join('; ') + (items.length > n ? `; and ${items.length - n} more (textcheck.json)` : '');
  const at = (x) => x.states.slice(0, 3).join(', ') + (x.states.length > 3 ? ` and ${x.states.length - 3} more` : '');
  const shotsOf = () => fx.flatMap(([, f]) => f.shots);
  if (harness || fx.length < 2 + (twoRow ? 1 : 0)) {
    const note = `textcheck harness error: ${(harness ?? 'fixtures did not run').split('\n')[0]}`;
    result.line23 = { status: 'fail', note }; result.line24 = { status: 'fail', note };
    result.line25 = result.preview ?? { status: 'fail', note };
  } else {
    const floating = fx.flatMap(([k, f]) => f.floating.map((x) => ({ ...x, fixture: k })));
    const glass = fx.flatMap(([k, f]) => f.panelGlass.map((x) => ({ ...x, fixture: k })));
    const offPanel = fx.flatMap(([k, f]) => f.offPanel.map((x) => ({ ...x, fixture: k })));
    const noOutlines = panelTheme && fx.some(([, f]) => !f.panelOutlines);
    const total = fx.map(([k, f]) => `${f.texts} texts (${k} content)`).join(', ');
    const panelNote = panelTheme ? ` ${glass.length} distinct texts lie on clear canvas pixels over the theme's shader panel (worldUi.textBacking "panel"); on screen, every text box in every state is checked against its panel's outline.` : '';
    const bad = [...floating.map((x) => `"${x.text}" ${x.backing} [${x.fixture}; ${at(x)}]`), ...offPanel.map((x) => `"${x.text}" ${x.problem} [${x.fixture}; ${at(x)}]`)];
    result.line23 = bad.length ? { status: 'fail', note: `${bad.length} texts float free: ${list(bad, (x) => x)}. Checked ${total}.${panelNote}`, evidence: shotsOf() }
      : noOutlines && glass.length ? { status: 'manual',
        note: `No text sits on cover art or off its canvas, but the theme's probe gives no panel outline (edges()), so text on its shader panel cannot be checked: the reviewer checks it in the state screenshots. Checked ${total}.`, evidence: shotsOf() }
        : { status: 'pass', note: `Every text sits on a theme background: a fill on its canvas (>= 98% of its box opaque fill before it is drawn)${panelTheme ? ' or its panel (box inside the panel outline in every state)' : ''}. Checked ${total}.${panelNote}`, evidence: shotsOf() };
    // the demo content is real content (kit.js's E2E runs on its own): any cut label is clipping there. The
    // long-content fixtures must be cut; with them only a cut without an ellipsis is clipping (cuts are listed).
    // The demo and the two-row fixture are real content: any cut there is clipping.
    const clipped = fx.flatMap(([k, f]) => [...f.overflow, ...f.dropped, ...(k !== 'long' ? f.cut : [])].map((x) => ({ ...x, fixture: k })));
    const longCuts = result.fixtures.long?.cut ?? [];
    // inner padding (panel themes): every text in every state and content, PADDING_PX inside the panel edge
    const pad = fx.flatMap(([k, f]) => (f.padding ?? []).map((x) => ({ ...x, fixture: k })));
    const padFail = pad.filter((x) => !x.gap), padGap = pad.filter((x) => x.gap);
    const noInner = panelTheme && fx.some(([, f]) => !f.innerOutlines);
    const padChecked = fx.reduce((n, [, f]) => n + (f.paddingChecked ?? 0), 0);
    const padNote = !panelTheme ? ` Inner padding: not checked (worldUi.textBacking "${manifest.worldUi?.textBacking}": text stays inside its own canvas by the rules above).`
      : noInner ? ` Inner padding: the probe gives no inner outline (edges([-${PADDING_PX}])), so it is not checked (a harness gap, not a pass).`
      : ` Inner padding: ${padChecked} text boxes (every state, every content) checked against their panel's outline ${PADDING_PX} design px inside the edge: ${padFail.length} too close${padGap.length ? `, ${padGap.length} with no inner outline (harness gap)` : ''}.`;
    // two rows, the common case
    const tr = result.fixtures.common?.twoRow;
    const cov = tr ? Object.entries(tr.perTarget).map(([t, n]) => `${t} ${n}`).join(', ') : '';
    const trFail = tr ? [...tr.cut.map((f) => `"${f.string}" cut after ${f.rows} row${f.rows === 1 ? '' : 's'} (two-row content must be complete) [${f.targets.join(', ') || f.canvas}]`),
      ...tr.missing.map((s) => `"${s}" never drawn`), ...(tr.declaredTargets ? tr.uncovered.map((t) => `declared panel ${t} shows no two-row string`) : [])] : [];
    const trGap = !tr ? `the two-row fixture is missing (tools/two-row-fixture.mjs: twoRowContent, twoRowStrings, optional twoRowTargets), so the common two-row case is not checked`
      : !tr.declaredTargets && tr.uncovered.length ? `panels with no two-row string: ${tr.uncovered.join(', ')} (the fixture declares no twoRowTargets, so this is listed, not failed)` : '';
    const trNote = tr ? ` Two rows (${basename(result.twoRowFixture.file)}): ${twoRow.strings.length} strings; ${tr.found.filter((f) => f.complete && f.rows === 2).length} drawings complete on exactly two rows, ${tr.otherRows.length} complete on another row count; two-row strings per panel: ${cov}.` : '';
    const problems24 = [
      ...clipped.map((x) => `"${x.text}" ${x.problems.join(', ')} [${x.fixture}; ${at(x)}]`),
      ...padFail.map((x) => `"${x.text}" ${x.problem} [${x.fixture}; ${at(x)}]`),
      ...padGap.map((x) => `"${x.text}" ${x.problem} [${x.fixture}; ${at(x)}]`),
      ...trFail,
    ];
    const gaps = [noInner && `no inner panel outline (edges([-${PADDING_PX}]))`, trGap].filter(Boolean);
    result.line24 = problems24.length ? { status: 'fail',
      note: `${problems24.length} problems: ${list(problems24, (x) => x, 20)}.${padNote}${trNote}`, evidence: shotsOf() }
      : gaps.length ? { status: 'manual', note: `No clipping found, but not every rule could be checked: ${gaps.join('; ')}.${padNote}${trNote} Checked ${total}.`, evidence: shotsOf() }
      : { status: 'pass', note: `No label is cut in the demo or two-row content, and none spills past its part or out of a bubble's disc or loses characters without an ellipsis in any content (menu-layouts kit.js rules): ${total}, every state in tools/states.mjs. The long-content fixtures are cut with an ellipsis ${longCuts.length} times, as they should be.${padNote}${trNote}`, evidence: shotsOf() };
    result.line25 = result.preview;
  }
  writeFileSync(join(outDir, 'textcheck.json'), JSON.stringify(result, null, 1) + '\n');
  for (const n of [23, 24, 25]) console.log(`line ${n}: ${result['line' + n].status}: ${result['line' + n].note}`);
  console.error(`written: ${join(outDir, 'textcheck.json')}`);
  process.exit(harness ? 2 : [23, 24, 25].some((n) => result['line' + n].status === 'fail') ? 1 : 0);
}
