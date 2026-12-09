// Settings, account, sign-in (device code in VR, hosted login flat), payment prompts, first sign-in
// (age, handle) and friends. Fake state only; "Mock" pills stand in for what the APIs would do.
//
// Contracts (main.js): no history. Each screen names its own Back target (`back(params, state)`);
// a setting that changes re-renders only its own part (`it.redraw()`), never the whole screen.
// Text always sits on a mat or panel and always fits its part (`T(..., { max })`).
import { C, SOFT, T, fitText, glyph, crown, sunPill, toggle, rr, wrapLines, coverRect,
  onboardingPanel, onboardingButton, onboardingGeometry, setOnboardingEnabled, palette, button, disableTarget, isNarrow,
  FONT, strokeWidth } from '@aerobeat/web-ui/menu-kit';
// Live profile tokens (src/tokens.js, synced from kit.metrics / kit.layout.centre before every build): the kit's
// scalar exports are fixed DESKTOP defaults, so phone and VR sizes come only from here.
import { TEXT_MIN, BODY, H1, H2, H3, TARGET_MIN, TARGET_GAP, CENTRE, LABEL_SM, liveOnboardingGeometry } from './tokens.js';
import { state, THEMES, FRIENDS, FEED, REACTIONS, REQUESTS, isPaid, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { mockPill } from './screens.js';
import qrcode from './vendor/qrcode.js';
import { demoAction } from './demo-picker.js';
import { multiplayerScreens, multiplayerPreferences, restrictMultiplayer, resetMultiplayerRegistration,
  page, pageButton, textPlate, layoutLines, wrap, textWidth, pageWidth, PAGE, snapHeight } from './screens-multiplayer.js';
import { searchV2Scroll, listArrows, ARROW_ROW } from './screens-search-v2.js';
import { country } from './screens-country.js';
import { needsParentConsent, kaiConsentAge } from './kai-mock.js';
import { savedCalibration, saveCalibration } from './mock-calibration.js';
import { createAccountScreen, createAccountPrivacyScreen, createFriendsScreen, createThemeSwapScreen,
  createBirthdayScreen, createBirthdayHelloScreen, createHandleScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
export { multiplayerState, multiplayerAgeBand, multiplayerPreferences, MULTIPLAYER_KEYS, resetMultiplayerRegistration } from './screens-multiplayer.js';

const val = (v) => (typeof v === 'function' ? v() : v);
// Token-sized layout helpers for the centre-panel screens (VR legibility, Dec 6).
let measureG = null;
function measure() { return (measureG ??= document.createElement('canvas').getContext('2d')); }
/** The largest token size in `sizes` whose single line fits `room` (else the smallest). */
// Sizes come from the live profile (src/tokens.js): BODY, then LABEL_SM, then TEXT_MIN; never fixed px.
export function fitSize(text, room, { sizes = [BODY, LABEL_SM, TEXT_MIN], weight = 700 } = {}) {
  const g = measure();
  for (const size of sizes) { g.font = `${weight} ${size}px ${FONT}`; if (g.measureText(text).width <= room) return size; }
  return sizes[sizes.length - 1];
}
/** Word-wrapped lines measured off-screen (layout decides heights before drawing). */
export function measureLines(text, maxW, opts) { return wrapLines(measure(), text, maxW, opts); }
/** A TARGET_MIN-tall onboarding button; the kit fits its label from BODY down to TEXT_MIN (fit: true). */
function obBtn(kit, name, x, y, w, label, onSelect, opts = {}) {
  return onboardingButton(kit, name, x, y, w, TARGET_MIN, label, onSelect, { labelSize: BODY, fit: true, ...opts });
}
/** Rule 13 (Derrick Dec 7): a ceremony step's confirm is the bottom-nav Next. Same kit bar and Back; Next is the
 * kit onboardingButton in the kit's right-hand slot (same key 'ob-next', size, primary style and icon) with
 * fit: true, because the kit's buildOnboarding Next cannot fit long labels such as "Continue as guest" at VR
 * sizes (kit gap). Returns the bar plus setCanNext. */
function ceremonyNav(ctx, { label, canNext = true, onNext, ...options }) {
  const { kit } = ctx, geo = liveOnboardingGeometry();
  const bar = buildOnboardingNav(ctx, { ...options, nextLabel: null });
  // Same right edge as the kit slot; a long label widens the button leftward (never past Back + gap).
  const g = measure(); g.font = `700 ${BODY}px ${FONT}`;
  const slot = geo.narrow ? 200 : 220, room = geo.w - 48 - slot - TARGET_GAP;
  const bw = Math.min(room, Math.max(slot, Math.ceil(g.measureText(label).width) + 96)), x = 800 + geo.w / 2 - 24 - bw / 2;
  const next = onboardingButton(kit, 'ob-next', x, geo.navY, bw, TARGET_MIN, label, () => onNext?.(),
    { primary: true, icon: 'next', iconSide: 'right', enabled: Boolean(canNext), fit: true, labelSize: BODY });
  return { ...bar, next, parts: [...bar.parts, next],
    setCanNext(enabled) { if (next.alive && !next.removing && next.disabled === Boolean(enabled)) setOnboardingEnabled(kit, next, Boolean(enabled)); } };
}
/** Centre-panel frame numbers: top edge, inner width (24px padding) and a half column. */
function centre(menu) {
  const inner = CENTRE.w - 48;
  return { narrow: isNarrow(menu), w: CENTRE.w, h: CENTRE.h, top: CENTRE.top, bottom: CENTRE.bottom, inner, half: (inner - TARGET_GAP) / 2 };
}
/** Legacy (non-Home v2) Back corner, clear of the 760-wide centre panel. */
const panelBackCorner = (kit, nav, sub = null) => kit.add({ kind: 'pill', corner: true, x: 220, y: 830, w: 300, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
/** Flips a boolean in `obj` and redraws only the selected row. */
const flipRow = (obj, k) => (it) => { obj[k] = !obj[k]; it.redraw(); };

// ---------------------------------------------------------------------------------------------
// Common-kit Settings pages (Derrick Dec 6 16:46): every account/settings screen is one band-filling
// page() panel (screens-multiplayer.js) with rowFill plates, kit toggles and palette ink, like
// Settings > More / Safety. Text >= TEXT_MIN, live targets >= TARGET_MIN with TARGET_GAP between.
// ---------------------------------------------------------------------------------------------
const PAD = PAGE.pad, SWITCH = 1.4; // the kit's 54×30 switch drawn 40% larger (as Multiplayer Options)
const ink = (key) => key === 'error' ? palette.error : palette[key] ?? palette.text;
/** Palette text: `color` names a palette token. */
const tx = (g, text, x, y, { size = TEXT_MIN, weight = 700, color = 'text', align = 'left', max = 9999 } = {}) =>
  T(g, text, x, y, { size, weight, color: ink(color), align, max });
/** Home v2 supplies Back/Home in its shared bars; the retained non-v2 reviews keep a kit Back ('back'). */
function withBack(ctx, parts) {
  if (!ctx.sharedBars) parts.push(pageButton(ctx, 'back', 'Back', 220, 915, 240, () => ctx.nav.back()));
  return parts;
}
/** Scroll offsets survive redraws of the same params (a new visit starts at the top). */
const stores = {};
const storeFor = (key, params) => { const s = (stores[key] ??= {}); if (s.params !== params) { s.params = params; s.offset = 0; } return s; };

/** Setting-row layout: label (BODY, shrinking toward TEXT_MIN, wraps only at TEXT_MIN), optional wrapped
 * sub (TEXT_MIN muted), and on the right a toggle, an age tag or a value. Heights >= TARGET_MIN. */
function rowLayout(w, { label, sub, value, on, lockLabel, crowned }) {
  const s = val(sub), v = val(value), o = val(on);
  let right = PAD + (crowned ? 44 : 0);
  if (lockLabel) right += textWidth(lockLabel, TEXT_MIN) + 28 + 14;
  if (o !== undefined) right += 54 * SWITCH + 16;
  else if (v) right += textWidth(v, TEXT_MIN, 400) + 16 + (v.endsWith('›') ? TEXT_MIN * 0.45 : 0);
  const room = w - PAD - right;
  const size = fitSize(label, room, { sizes: [BODY, LABEL_SM, TEXT_MIN] });
  const labels = textWidth(label, size) <= room ? [label] : wrap(label, room, TEXT_MIN, 700);
  const subs = s ? wrap(s, room, TEXT_MIN, 400) : [];
  const lh = labels.length > 1 ? TEXT_MIN : size;
  // Sub-line pitch from the live TEXT_MIN (31 at desktop's old 25; scales with the profile).
  const h = Math.max(TARGET_MIN, Math.ceil(16 + labels.length * lh * 1.2 + subs.length * TEXT_MIN * 1.24 + 12));
  return { s, v, o, room, size: lh, labels, subs, h };
}
/** One rowFill setting row. `sub`, `value` and `on` may be functions of state, so onSelect can flip a
 * value and `it.redraw()` only this row. crowned: the kit's locked Premium crown and tip. */
function rowPlate(ctx, name, x, y, w, h, opts) {
  return ctx.kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.72, locked: Boolean(opts.crowned), onSelect: opts.onSelect,
    draw: (g, W, H) => {
      rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
      const L = rowLayout(W, opts);
      let r = W - PAD - (opts.crowned ? 44 : 0);
      if (opts.lockLabel) {
        const tw = textWidth(opts.lockLabel, TEXT_MIN) + 28;
        rr(g, r - tw, H / 2 - 20, tw, 40, 20); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(2); g.stroke();
        tx(g, opts.lockLabel, r - tw / 2, H / 2 + 9, { color: 'highlight', align: 'center' });
        r -= tw + 14;
      }
      if (L.o !== undefined) toggle(g, r - 54 * SWITCH, H / 2 - 15 * SWITCH, L.o, { locked: Boolean(opts.lockLabel), scale: SWITCH });
      else if (L.v) {
        // A trailing › is a token-sized chevron glyph (critic r1 226: the TEXT_MIN character read as a speck).
        const more = L.v.endsWith('›'), words = more ? L.v.slice(0, -1).trimEnd() : L.v, u = TEXT_MIN * 0.45;
        if (more) { glyph(g, 'next', r - u * 0.6, H / 2, u, palette.mutedText); r -= u * 1.6 + 10; }
        if (words) tx(g, words, r, H / 2 + TEXT_MIN * 0.36, { weight: 400, color: 'mutedText', align: 'right' });
      }
      const block = L.labels.length * L.size * 1.2 + L.subs.length * TEXT_MIN * 1.24;
      let y0 = (H - block) / 2;
      L.labels.forEach((line) => { tx(g, line, PAD, y0 + L.size * 0.95, { size: L.size, max: L.room }); y0 += L.size * 1.2; });
      L.subs.forEach((line, i) => tx(g, line, PAD, y0 + TEXT_MIN + i * TEXT_MIN * 1.24, { weight: 400, color: 'mutedText', max: L.room }));
    } });
}
/** A rowFill (or other palette fill) plate with custom drawing; selectable only with onSelect. */
function card(ctx, name, x, y, w, h, draw, { onSelect, fill = 'rowFill', selected = false, locked = false } = {}) {
  return ctx.kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.72, onSelect, locked,
    draw: (g, W, H, item) => {
      rr(g, 0, 0, W, H, 16); g.fillStyle = selected ? palette.selectedFill : palette[fill]; g.fill();
      if (selected) { rr(g, 1.5, 1.5, W - 3, H - 3, 15); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke(); }
      draw?.(g, W, H, item);
    } });
}
// List items for columns()/groupList(): { h: width => height, make: (x, y, w, h) => part | part[] }.
const rowItem = (ctx, name, opts) => ({ h: (w) => rowLayout(w, opts).h, make: (x, y, w, h) => rowPlate(ctx, name, x, y, w, h, opts) });
const textItem = (ctx, name, lines, opts = {}) => ({ h: (w) => layoutLines(lines, w - (opts.fill ? PAD * 2 : 0), opts.fill ? 18 : 0).h,
  make: (x, y, w, h) => textPlate(ctx, name, x, y - h / 2, w, lines, opts) });
const buttonItem = (ctx, name, label, onSelect, opts = {}, maxW = 520) => ({ h: () => TARGET_MIN,
  make: (x, y, w) => pageButton(ctx, name, label, x, y, Math.min(w, maxW), onSelect, opts) });
const cardItem = (ctx, name, h, draw, opts) => ({ h: typeof h === 'function' ? h : () => h, make: (x, y, w, hh) => card(ctx, name, x, y, w, hh, draw, opts) });

/** A clipped vertical list like the page kit's scrollList, but an item may be several parts (a row
 * with its buttons) that scroll together. When it overflows, the list keeps its full width and ends ARROW_ROW above
 * its bottom; the Up/Down pair sits centred beneath it (Derrick Dec 8 10:53). A part with keepDisabled() stays
 * disabled while the list moves. */
function groupList(ctx, { id, owner, x, top, w, h, items, store = {} }) {
  const measure = (width) => { const hs = items.map((it) => it.h(width)); return { hs, total: hs.reduce((a, b) => a + b, 0) + TARGET_GAP * (hs.length - 1) }; };
  let listW = w, { hs, total } = measure(w);
  const scroll = total > h + 0.5;
  // The window ends after the last whole row (critic r1 227: the next row showed half-cut at the bottom).
  if (scroll) h = snapHeight(hs, h - ARROW_ROW(), TARGET_GAP, Math.min(hs[0], h - ARROW_ROW()));
  const left = x - w / 2, lx = left + listW / 2, tops = [];
  hs.reduce((acc, ih) => { tops.push(acc); return acc + ih + TARGET_GAP; }, 0);
  const groups = items.map((it, i) => [].concat(it.make(lx, top + tops[i] + hs[i] / 2, listW, hs[i])).filter(Boolean));
  const parts = groups.flat();
  if (!scroll) return parts;
  const { mover, motion, ensureTicker } = searchV2Scroll;
  ensureTicker(ctx.menu);
  let limit = 0; while (limit < items.length - 1 && total - tops[limit] > h + 0.5) limit++;
  const viewport = { x: left, y: top, w: listW, h };
  const pos = (v) => { const i = Math.floor(v); return i >= limit ? tops[limit] : tops[i] + (tops[i + 1] - tops[i]) * (v - i); };
  const places = groups.map((g, i) => g.map((p) => ({ p, place: mover(ctx.menu, p, viewport), x: p.x, dy: p.y - (top + tops[i]) })));
  const m = motion(ctx.menu, owner, () => limit, (n) => { store.offset = n; }, (v, moving) => places.forEach((row, i) => row.forEach(({ p, place, x: px, dy }) => {
    place(px, top + tops[i] + dy - pos(v), moving);
    if (p.keepDisabled?.() && disableTarget(ctx.menu, p, true)) p.redraw();
  })));
  m.arrows = listArrows(ctx, id, x, top + h, d => m.move(d));
  m.reset(Math.min(limit, store.offset ?? 0));
  return [...parts, ...m.arrows];
}
/** Wide: the given columns side by side when they fit the page; otherwise (and on phones) one
 * clipped list of every item in order. */
function columns(ctx, p, id, cols, store, { top = p.page.contentTop, bottom = p.page.contentBottom } = {}) {
  const { left, inner } = p.page, h = bottom - top;
  if (!isNarrow(ctx.menu) && cols.length > 1) {
    const n = cols.length, colW = (inner - TARGET_GAP * (n - 1)) / n;
    const heights = cols.map((c) => c.reduce((a, it) => a + it.h(colW), 0) + TARGET_GAP * (c.length - 1));
    if (Math.max(...heights) <= h + 0.5) return cols.flatMap((c, k) => {
      let y = top; const x = left + colW / 2 + k * (colW + TARGET_GAP);
      return c.flatMap((it) => { const ih = it.h(colW), out = [].concat(it.make(x, y + ih / 2, colW, ih)); y += ih + TARGET_GAP; return out; });
    });
  }
  return groupList(ctx, { id, owner: p, x: 800, top, w: inner, h, items: cols.flat(), store });
}
/** A QR code on its white quiet zone (scanners need the contrast in every palette). */
function qr(g, text, x, y, size) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = size / (n + 4);
  rr(g, x, y, size, size, 12); g.fillStyle = '#fff'; g.fill(); g.fillStyle = C.ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 2) * m, y + (r + 2) * m, Math.ceil(m), Math.ceil(m));
}
/** Text lines (layoutLines items) beside a QR code: { h, qr, textW, lines }. */
function qrLayout(w, items, { maxQr = 240 } = {}) {
  const size = Math.min(maxQr, Math.round((w - PAD * 2) * 0.36)), textW = w - PAD * 3 - size;
  const { lines, h } = layoutLines(items, textW);
  return { qr: size, textW, lines, h: Math.max(size, h) + PAD * 2 };
}
function drawQrCard(g, W, L, url) {
  for (const l of L.lines) tx(g, l.text, PAD, PAD + l.y, { size: l.size, weight: l.weight, color: l.color, max: L.textW });
  qr(g, url, W - PAD - L.qr, PAD, L.qr);
}

// ---------------------------------------------------------------------------------------------
// Settings: group buttons; each group is its own page
// ---------------------------------------------------------------------------------------------
const GROUPS = [
  ['theme', 'Personal theme', 'crown'], ['account', 'Account', 'account'], ['comfort', 'Comfort', 'recenter'],
  ['audio', 'Audio', 'volume'], ['input', 'Input', 'calibrate'],
  ['multiplayer', 'Multiplayer', 'friends'], ['safety', 'Safety', 'account'], ['data', 'Privacy & data', 'account'],
];
function settings(ctx) {
  const { kit, nav, params } = ctx;
  if (state.dev || state.account === 'premium') demoAction({ kit, name: 'settings-dev', label: 'Advanced controls', onSelect: () => nav.go('settings-dev') });
  const p = page(ctx, 'settings-panel', { title: 'Settings' });
  const items = GROUPS.map(([id, label]) => buttonItem(ctx, 'settings-' + id, label, () => nav.go(id === 'account' ? 'account' : 'settings-' + id), {}, 9999));
  return withBack(ctx, [p, ...columns(ctx, p, 'settings-list', [items.slice(0, 4), items.slice(4)], storeFor('settings', params))]);
}
/** Theme cards: the preview fills the top, the name has its own line; the kit's locked crown sits in
 *  the top-right corner and "Current" in the top-left, so neither cuts the name. */
function themePicker(ctx) {
  const { nav, menu } = ctx, paid = isPaid(), narrow = isNarrow(menu);
  const p = page(ctx, 'settings-theme-panel', { title: 'Personal theme', subtitle: 'Used on home and menus, and for playlists when their theme toggle is off.' });
  const { left, inner, contentTop, contentBottom } = p.page;
  const cols = narrow ? 2 : 4, rows = Math.ceil(THEMES.length / cols), cw = (inner - TARGET_GAP * (cols - 1)) / cols;
  const ch = Math.min((cw - 28) * 9 / 16 + 28 + 60, (contentBottom - contentTop - TARGET_GAP * (rows - 1)) / rows), ih = ch - 28 - 60;
  const parts = [p];
  THEMES.forEach((t, i) => {
    const col = i % cols, r = Math.floor(i / cols), locked = !paid && !t.free, chosen = state.personalTheme === t.id;
    const img = new Image(); img.src = t.preview;
    const it = card(ctx, 'theme-' + t.id, left + cw / 2 + col * (cw + TARGET_GAP), contentTop + ch / 2 + r * (ch + TARGET_GAP), cw, ch, (g, W, H) => {
      coverRect(g, img.complete ? img : null, 14, 14, W - 28, ih, 12);
      fitText(g, t.name, W / 2, H - 24, { size: LABEL_SM, align: 'center', color: palette.text, max: W - 28 });
      if (chosen) {
        const tw = textWidth('Current', TEXT_MIN) + 28;
        rr(g, 24, 24, tw, 40, 20); g.fillStyle = palette.cta; g.fill();
        tx(g, 'Current', 24 + tw / 2, 53, { color: 'ctaText', align: 'center' });
      }
    }, { selected: chosen, locked, onSelect: () => { state.personalTheme = t.id; nav.go('theme-swap', { id: t.id }); } });
    img.onload = () => it.alive && it.redraw();
    parts.push(it);
  });
  return withBack(ctx, parts);
}
/** The theme swap: in VR a fade to black; flat, a crossfade (the mockup has one theme, so it returns). The note is
 *  the kit's shared swap presenter; the fade, its timing and the return route stay here (host-owned). */
function themeSwap(ctx) {
  const { nav, params, menu } = ctx;
  const t = THEMES.find((x) => x.id === params.id);
  const fade = document.getElementById('fade');
  fade.classList.add('on');
  setTimeout(() => { fade.classList.remove('on'); if (nav.current === 'theme-swap') nav.go('settings-theme', {}, { push: false }); }, 1300);
  return mountScreen(ctx, createThemeSwapScreen, { model: { title: t?.name ?? 'Personal theme',
    subtitle: menu.xr.active ? 'Fade to black, then the new theme' : 'Crossfade to the new theme' }, actions: {} }).parts;
}
/** A single-column settings page (card width) of rows. */
function rowsPage(ctx, name, title, items, { subtitle } = {}) {
  const p = page(ctx, name, { title, subtitle, w: pageWidth(ctx.menu, PAGE.card) });
  return withBack(ctx, [p, ...groupList(ctx, { id: name + '-list', owner: p, x: 800, top: p.page.contentTop, w: p.page.inner,
    h: p.page.contentBottom - p.page.contentTop, items, store: storeFor(name, ctx.params) })]);
}
function comfort(ctx) {
  const c = state.comfort;
  return rowsPage(ctx, 'comfort-panel', 'Comfort', [
    rowItem(ctx, 'comfort-seated', { label: 'Seated mode', sub: 'Notes stay within seated reach', on: () => c.seated, onSelect: flipRow(c, 'seated') }),
    rowItem(ctx, 'comfort-reduced', { label: 'Reduced motion', sub: 'Still sea, shorter effects', on: () => c.reducedMotion, onSelect: flipRow(c, 'reducedMotion') }),
    rowItem(ctx, 'comfort-recenter', { label: 'Recenter', sub: 'VR: face the menu again', value: 'Recenter ›', onSelect: () => {} })]);
}
function audio(ctx) {
  const a = state.audio;
  const bars = (key, label) => ({ h: () => TARGET_MIN, make: (x, y, w, h) => card(ctx, 'audio-' + key, x, y, w, h, (g, W, H) => {
    const barsW = 10 * 26 - 8, size = fitSize(label, W - PAD * 2 - barsW - 16);
    tx(g, label, PAD, H / 2 + size * 0.36, { size, max: W - PAD * 2 - barsW - 16 });
    for (let k = 0; k < 10; k++) { rr(g, W - PAD - barsW + k * 26, H / 2 - 14, 18, 28, 5); g.fillStyle = k < a[key] ? palette.highlight : palette.divider; g.fill(); }
  }, { onSelect: (it) => { a[key] = (a[key] + 2) % 12; it.redraw(); } }) });
  return rowsPage(ctx, 'audio-panel', 'Audio', [bars('music', 'Music'), bars('sfx', 'Sound effects')]);
}
function input(ctx) {
  const { nav } = ctx;
  return rowsPage(ctx, 'input-panel', 'Input', [
    rowItem(ctx, 'input-recalibrate', { label: 'Recalibrate', sub: 'Hold a T-pose again', value: 'Start ›', onSelect: () => nav.go('tpose', { then: 'settings-input' }) }),
    rowItem(ctx, 'input-setup', { label: 'Camera or VR setup', sub: 'Switch input', value: 'Open ›', onSelect: () => nav.go('setup') }),
    rowItem(ctx, 'input-camera-framing', { label: 'Camera framing', sub: 'Upper body only · head, shoulders and playing arms', value: 'Open ›', onSelect: () => nav.go('setup-webcam', { step: 'framing', from: 'settings-input' }) }),
    textItem(ctx, 'input-camera-note', [{ text: 'Knees are not tracked. Knee strikes become an overhead two-hand grab.', size: TEXT_MIN, color: 'mutedText' }])],
  { subtitle: `Playing with ${state.input === 'vr' ? 'a VR headset' : 'a webcam'}` });
}
const devFlags = { fps: false, research: false };
function dev(ctx) {
  const { kit, nav } = ctx;
  demoAction({ kit, name: 'dev-fps', label: `${devFlags.fps ? 'Hide' : 'Show'} frame rate`,
    onSelect: () => { devFlags.fps = !devFlags.fps; nav.refresh(); } });
  demoAction({ kit, name: 'dev-tier', label: 'Change account tier',
    onSelect: () => { state.account = { guest: 'free', free: 'premium', premium: 'guest' }[state.account]; state.chrome.rebuild(); nav.refresh(); } });
  demoAction({ kit, name: 'dev-research', label: `${devFlags.research ? 'Hide' : 'Show'} research items`,
    onSelect: () => { devFlags.research = !devFlags.research; nav.refresh(); } });
  return withBack(ctx, [page(ctx, 'dev-panel', { title: 'Settings', subtitle: 'Advanced controls are in Demo.', w: pageWidth(ctx.menu, PAGE.card) })]);
}

// ---------------------------------------------------------------------------------------------
// Account: sign in/out, tier, handle, friend code, subscription, privacy, notifications, friends
// ---------------------------------------------------------------------------------------------
/** The avatar as already-decoded artwork for shared presenters (an offscreen canvas of the mock painter). */
function avatarImage(id = state.avatar, size = 80) {
  if (!id) return null;
  const c = document.createElement('canvas'); c.width = c.height = size;
  drawMockAvatar(c.getContext('2d'), size / 2, size / 2, size / 2, id);
  return c;
}
// Review fixture trend (normalized 0..1 heights); the presenter never invents one.
const TREND = Array.from({ length: 26 }, (_, i) => Math.sin(i * 0.5) * 0.3 + i / 26 * 0.6 + 0.1);
/** Account: the kit's shared Account presenter; this host supplies the mock identity/progress and routes row IDs. */
function account(ctx) {
  const { nav } = ctx;
  const paid = isPaid(), teen = state.age === 'teen';
  const routes = {
    friends: () => nav.go('friends'), subscription: () => nav.go(paid ? 'manage' : 'upgrade'), privacy: () => nav.go('privacy'),
    notifications: () => nav.go('notifications'), theme: () => nav.go('settings-theme'), birthday: () => nav.go('age', { edit: true }),
    signout: () => { state.account = 'guest'; state.chrome.rebuild(); nav.home(); },
  };
  const row = (id, label, extra = {}) => ({ id, label, sub: null, value: null, disabled: false, locked: false, ...extra });
  return mountScreen(ctx, createAccountScreen, { model: {
    signedIn: signedIn(), signInDisabled: false, showBack: !ctx.sharedBars, backDisabled: false,
    account: { handle: state.handle, initial: state.handle?.[0]?.toUpperCase() ?? null, tierLabel: `${paid ? 'Premium' : 'Free'}${teen ? ' · teen account' : ''}`,
      friendCode: 'K7QM-2P', scoreLabel: teen ? 'from 18' : String(state.score), avatar: avatarImage() },
    progress: { dayStreak: state.streak ?? null, weekStreak: state.weekStreak ?? 3, totalHours: state.totalHours ?? 24, weekMinutes: state.weekMinutes ?? null,
      trendPoints: paid ? TREND : null, trendsLocked: !paid, disabled: false },
    rows: [
      row('friends', 'Friends', { sub: `${FRIENDS.length} friends · ${REQUESTS.length} requests`, value: '›' }),
      row('subscription', 'Subscription', { sub: paid ? 'Premium, renews monthly' : 'Free', value: paid ? 'Manage ›' : 'Upgrade ›' }),
      row('privacy', 'Privacy', { sub: 'Sharing, capture, search', value: '›' }),
      row('notifications', 'Notifications', { sub: 'Email, SMS, time zone', value: '›' }),
      // Personal theme is Premium: the kit crown + Premium prompt (kit.onUpgrade), never protected selection.
      row('theme', 'Personal theme', { sub: THEMES.find((t) => t.id === state.personalTheme)?.name ?? null, value: '›', locked: !paid }),
      row('birthday', 'Birthday', { value: 'Edit ›' }),
      row('signout', 'Sign out'),
    ],
  }, actions: {
    signIn: () => nav.go('signin', { from: 'account' }),
    selectAccountItem: id => routes[id]?.(),
    openProgress: () => nav.go('friends', { sec: 'you' }),
    back: () => nav.back(),
  } }).parts;
}
/** Account sharing preferences: the kit's shared Account Privacy presenter. Toggles flip review-local state.privacy
 *  and republish (no optimistic presenter state); teen-restricted rows carry their 18+ reason and stay off. */
function privacy(ctx) {
  const { kit, nav } = ctx;
  const p = state.privacy, teen = state.age === 'teen';
  const L = [
    ['capture', 'Share my play data', 'Movement recordings help improve tracking'], ['friends', 'Friends', 'Turn friends on or off'],
    ['shareWorkouts', 'Share workouts'], ['shareStreak', 'Share streak'], ['shareMinutes', 'Share weekly minutes'], ['shareBests', 'Share playlist bests'],
    ['shareScore', 'Share athlete score', null, teen], ['handleSearch', 'Find me by handle', null, teen], ['country', 'Count toward my country', 'Adds your workouts to your country'],
  ];
  const model = () => ({ showBack: !ctx.sharedBars, preferences: L.map(([id, label, sub, lock]) =>
    ({ id, label, sub: sub ?? null, value: lock ? false : Boolean(p[id]), disabled: false, lockLabel: lock ? '18+' : null })) });
  // the teen/adult mock changes which rows are locked: a layout change, so the screen re-renders
  mockPill(kit, 1300, 860, teen ? 'Adult account' : 'Teen account', () => { state.age = teen ? 'adult' : 'teen'; nav.refresh(); });
  const screen = mountScreen(ctx, createAccountPrivacyScreen, { model: model(), actions: {
    setPreference(id, next) { p[id] = next; screen.update(model()); },
    back: () => nav.back(),
  } });
  return screen.parts;
}
function notifications(ctx) {
  const { kit, nav, params } = ctx;
  const n = state.notify, step = params.sms ?? null;
  const left = [['requests', 'Friend requests'], ['reactions', 'Reactions'], ['beaten', 'A friend beats your best'], ['weekly', 'Weekly summary']]
    .map(([k, label]) => rowItem(ctx, 'email-' + k, { label, sub: 'Email', on: () => n.email[k], onSelect: flipRow(n.email, k) }));
  const right = [rowItem(ctx, 'notify-tz', { label: 'Time zone', value: 'New York', onSelect: () => {} })];
  if (state.age === 'teen') right.push(rowItem(ctx, 'sms', { label: 'Text messages', lockLabel: '18+', on: false, onSelect: () => {} }));
  else if (!step) right.push(rowItem(ctx, 'sms', { label: 'Text messages', sub: n.sms ? '+1 ••• ••• 4821' : 'Off', on: n.sms,
    onSelect: () => nav.go('notifications', { sms: n.sms ? null : 'phone' }) }));
  if (step === 'phone') {
    const consent = 'Text me AeroBeat friend alerts. Up to 3 msgs/week. Msg & data rates may apply. Reply STOP to cancel, HELP for help. Consent is not required to use AeroBeat.';
    const consentLines = (w) => wrap(consent, w - PAD * 2 - 44, TEXT_MIN);
    right.push(cardItem(ctx, 'sms-consent', (w) => 150 + consentLines(w).length * 31 + 16, (g, W) => {
      tx(g, 'Phone number', PAD, 42, { max: W - PAD * 2 });
      rr(g, PAD, 58, W - PAD * 2, 64, 12); g.fillStyle = palette.cardFill; g.fill(); g.lineWidth = strokeWidth(2); g.strokeStyle = palette.mutedText; g.stroke();
      tx(g, '+1 (555) 010-4821', PAD + 18, 103, { size: LABEL_SM, weight: 400, max: W - PAD * 2 - 36 });
      rr(g, PAD, 144, 28, 28, 6); g.lineWidth = strokeWidth(2); g.strokeStyle = palette.text; g.stroke();
      consentLines(W).forEach((l, i) => tx(g, l, PAD + 44, 166 + i * 31, { weight: 400, color: 'mutedText', max: W - PAD * 2 - 44 }));
    }));
    right.push(buttonItem(ctx, 'sms-send', 'Send code', () => nav.go('notifications', { sms: 'code' }), { primary: true }, 320));
  } else if (step === 'code') {
    right.push(cardItem(ctx, 'sms-code', 170, (g, W) => {
      tx(g, 'Enter the 6-digit code we texted', PAD, 42, { max: W - PAD * 2 });
      const bw = Math.min(64, (W - PAD * 2 - 50) / 6);
      for (let k = 0; k < 6; k++) {
        rr(g, PAD + k * (bw + 10), 66, bw, 76, 12); g.fillStyle = palette.cardFill; g.fill(); g.lineWidth = strokeWidth(2); g.strokeStyle = palette.mutedText; g.stroke();
        if (k < 3) tx(g, '418'[k], PAD + k * (bw + 10) + bw / 2, 118, { size: BODY, align: 'center', max: bw - 8 });
      }
    }));
    mockPill(kit, 1040, 580, 'Code accepted', () => { n.sms = true; nav.go('notifications', {}); });
  }
  const p = page(ctx, 'notifications-panel', { title: 'Notifications' });
  return withBack(ctx, [p, ...columns(ctx, p, 'notifications-list', [left, right], storeFor('notifications', params))]);
}

// ---------------------------------------------------------------------------------------------
// Sign in: flat = hosted login page; VR = device code + QR, "Open in browser" as the second way.
// Back respects calibration; params.from/fromParams name the successful hosted-return destination.
// Hosted authentication is simulated here: only an explicit new-account return enters registration.
// ---------------------------------------------------------------------------------------------
function signin({ kit, nav, menu, params }) {
  const vr = menu.xr.active || params.vr;
  const status = params.status ?? 'waiting';
  const again = (patch) => nav.go('signin', { ...params, ...patch });
  const complete = () => nav.go('signin-done', { ...params });
  const hostedLabel = () => params.newAccount === true ? 'Continue to sign up' : 'Continue to sign in';
  demoAction({ kit, name: 'signin-account-path', label: params.newAccount === true ? 'Returning account' : 'New account',
    onSelect: () => again({ newAccount: params.newAccount !== true }) });
  const geo = centre(menu), { top, inner, half } = geo;
  const privacy = (x, y, w) => obBtn(kit, 'signin-privacy', x, y, w, 'Privacy policy', () => nav.go('privacy-policy', { from: 'signin', fromParams: params }));
  if (!vr) {
    const panel = onboardingPanel(kit, 'signin-panel', (g, W) => {
      wrapLines(g, 'AeroBeat opens its sign-in page in your browser.', W - 80, { size: TEXT_MIN, weight: 400 }).slice(0, 2)
        .forEach((line, i) => T(g, line, W / 2, 560 + i * 32, { size: TEXT_MIN, weight: 400, align: 'center', color: palette.mutedText, max: W - 80 }));
    }, { title: 'Sign in', subtitle: 'Keep your athlete score, streak and friends.' });
    const hosted = obBtn(kit, 'signin-flat', 800, top + 220, inner, hostedLabel(), complete, { primary: true, icon: 'browser' });
    hosted.label = hostedLabel();
    const code = obBtn(kit, 'signin-code', 800, top + 330, inner, 'Use a code instead', () => again({ vr: true }));
    const policy = privacy(800, top + 440, inner);
    return [panel, hosted, code, policy, panelBackCorner(kit, nav)];
  }
  const code = 'K7QM', narrow = geo.narrow;
  const bw = narrow ? 70 : 84, bh = narrow ? 90 : 104, q = narrow ? 160 : 200, boxY = 222;
  const statusY = narrow ? boxY + q + 14 : boxY + bh + 18, row1 = narrow ? 485 : 470, row2 = narrow ? 585 : 570;
  const parts = [onboardingPanel(kit, 'signin-panel', null, { title: 'Sign in' })];
  parts.push(kit.add({ kind: 'plate', noMat: true, x: 800, y: top + 325, w: geo.w, h: 650, depth: 1.75, name: 'device-code', draw: (g, W) => {
    const url = 'aerobeat-workouts.com/link';
    T(g, 'On your phone or computer, go to', 40, 112, { size: TEXT_MIN, weight: 400, color: palette.text, max: W - 80 });
    fitText(g, url, 40, 160, { size: BODY, color: palette.text, max: W - 80 });
    T(g, 'and enter this code', 40, 202, { size: TEXT_MIN, weight: 400, color: palette.text, max: W - 80 });
    for (let k = 0; k < 4; k++) {
      rr(g, 40 + k * (bw + 12), boxY, bw, bh, 16); g.fillStyle = status === 'expired' ? '#EEF2F4' : '#fff'; g.fill(); g.lineWidth = strokeWidth(2); g.strokeStyle = C.lagoon; g.stroke();
      T(g, code[k], 40 + k * (bw + 12) + bw / 2, boxY + bh / 2 + 22, { size: narrow ? 56 : 64, align: 'center', color: status === 'expired' ? SOFT : C.ink, max: bw - 8 });
    }
    const msg = { waiting: 'Waiting for you to approve…', expired: 'This code expired. Get a new one.', done: 'Signed in' }[status];
    if (status === 'waiting') sunPill(g, msg, 40, statusY, TEXT_MIN);
    else T(g, msg, 40, statusY + 32, { size: TEXT_MIN, color: palette.text, max: W - 80 });
    qr(g, `https://aerobeat-workouts.com/link?code=${code}`, W - 40 - q, boxY, q);
  } }));
  const left = 800 - half / 2 - TARGET_GAP / 2, right = 800 + half / 2 + TARGET_GAP / 2;
  parts.push(obBtn(kit, 'signin-open-browser', left, top + row1, half, 'Open in browser', () => nav.go('leave-vr', { why: 'sign in', from: 'signin', fromParams: { ...params } }), narrow ? {} : { icon: 'browser' }));
  parts.push(privacy(right, top + row1, half));
  if (status === 'expired') parts.push(obBtn(kit, 'signin-new-code', 800, top + row2, half, 'New code', () => again({ status: 'waiting' }), { primary: true }));
  mockPill(kit, 1180, 860, 'Approved on phone', complete);
  mockPill(kit, 1180, 800, 'Code expires', () => again({ status: 'expired' }));
  parts.push(panelBackCorner(kit, nav));
  return parts;
}
/** Simulated hosted return: returning skips registration; sign-up explicitly starts it. */
function signinDone({ nav, params }) {
  if (!signedIn()) state.account = 'free';
  // Calibration travels with the account profile (Derrick Dec 7): restore it, or keep this device's on the profile.
  const saved = savedCalibration(state);
  if (saved && !state.calibrated) Object.assign(state, { input: saved.input, calibrated: true });
  else saveCalibration(state);
  state.chrome.rebuild();
  setTimeout(() => {
    if (nav.current !== 'signin-done' || nav.params !== params) return;
    if (params.newAccount === true) {
      state.birthday = null; state.age = null; state.country = null; resetMultiplayerRegistration();
      nav.go('handle', { from: params.from, fromParams: params.fromParams });
    }
    else { const [id, p] = signinReturn(params); nav.go(id, p); }
  }, 30);
  return [];
}
const signinReturn = (params) => !state.input || !state.calibrated ? ['setup', {}] : [params.from ?? 'home', params.fromParams ?? {}];
// Birthday remains editable from Account. Gregorian day limits include century leap-year rules.
const daysInMonth = (m, y) => m === 1 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [3, 5, 8, 10].includes(m) ? 30 : 31;
const clampDay = (p) => { p.d = Math.max(1, Math.min(p.d, daysInMonth(p.m, p.y))); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const signinBack = () => [state.input && state.calibrated ? 'home' : 'setup', {}];
const creationBack = () => { state.account = 'guest'; state.chrome.rebuild(); return signinBack(); };
// Derrick Quest 3 review (Dec 7 12:22, item 8): no separate confirm step. Back/Next in the bottom bar
// handle the picker; after Next a "Happy Birthday!" screen shows the chosen date, then Next continues.
const birthdayYears = (p) => { const t = new Date(), before = p.m > t.getMonth() || (p.m === t.getMonth() && p.d > t.getDate()); return t.getFullYear() - p.y - (before ? 1 : 0); };
function commitBirthday(nav, params) {
  state.birthday = { m: params.m, d: params.d, y: params.y };
  const years = birthdayYears(params);
  // Who needs a parent depends on the region's consent age (mock Kai, Derrick 17:01): signup decides at
  // Country (countryNext). An Account birthday edit already knows the country, so it stops here when
  // the new date is under that age (13 everywhere at minimum).
  if (params.edit && years >= 13 && needsParentConsent()) {
    restrictMultiplayer(); state.age = years < 18 ? 'teen' : 'adult'; state.account = 'guest'; state.chrome.rebuild();
    nav.go('age', { result: 'under13', consentAge: kaiConsentAge(state.country?.code, state.country?.region) }); return;
  }
  if (years < 13) {
    restrictMultiplayer(); state.age = 'under13'; state.account = 'guest'; state.chrome.rebuild();
    // Under-13 accounts need a parent (Dec 5): the same Country step as everyone, then Ask a parent
    // in US/CA/GB/EU markets. An Account birthday edit still stops here.
    if (params.edit) { nav.go('age', { result: 'under13' }); return; }
    nav.go('birthday-hello', { ageParams: { ...params } }); return;
  }
  state.age = years < 18 ? 'teen' : 'adult'; state.chrome.rebuild();
  multiplayerPreferences();
  if (params.edit) nav.go('account', {});
  else nav.go('birthday-hello', { ageParams: { ...params } });
}
/** Country params after the Happy Birthday screen (Country Back reopens the editable picker). */
function birthdayCountry(ageParams) {
  const [next, nextParams] = signinReturn(ageParams);
  return { ageParams, next, nextParams, firstRun: ageParams.firstRun };
}
/** "Happy Birthday!" (signup, after Birthday Next): the kit's shared greeting body (circle, cake, supplied date).
 *  The onboarding shell and Back/Next stay host-owned: Back → picker, Next → Country. */
function birthdayHello(ctx) {
  const { nav, params } = ctx;
  const ageParams = params.ageParams ?? {};
  const dateLabel = Number.isInteger(ageParams.m) ? `${MONTHS[ageParams.m]} ${ageParams.d}, ${ageParams.y}` : null;
  return [...mountScreen(ctx, createBirthdayHelloScreen, { model: { dateLabel }, actions: {} }).parts,
    ...buildOnboardingNav(ctx, { step: 'birthday', canNext: true, onBack: () => nav.back(), onNext: () => nav.go('country', birthdayCountry(ageParams)) }).parts];
}
/** Under-13 signup stop, inside the onboarding centre panel (no step tracker: signup ended). */
function under13Notice(ctx) {
  const { kit, nav, menu } = ctx;
  const { top, inner } = centre(menu);
  const leave = () => { const [id, p] = creationBack(); nav.go(id, p); };
  // From Country (a country without child accounts yet) or an Account birthday edit.
  const where = ctx.params.country;
  const minAge = ctx.params.consentAge ?? 13;
  const headline = where ? `Accounts for kids under ${minAge} aren't ready in ${where} yet.` : `You need to be ${minAge} or older to have an AeroBeat account.`;
  const panel = onboardingPanel(kit, 'ob-panel', (g, W) => {
    // Critic r1 174: balanced lines (no one-word orphan) at a normal 1.25 line height.
    const lh = Math.round(H3 * 1.25);
    let lines = wrapLines(g, headline, W - 80, { size: H3, weight: 700 });
    for (let room = W - 100; room > 200 && lines.length > 1; room -= 20) {
      const next = wrapLines(g, headline, room, { size: H3, weight: 700 });
      if (next.length > lines.length) break; lines = next;
    }
    lines.forEach((line, i) => T(g, line, W / 2, 190 + i * lh, { size: H3, align: 'center', color: palette.text, max: W - 80 }));
    const sub = wrapLines(g, 'You can keep playing as a guest.', W - 80, { size: LABEL_SM, weight: 400 });
    sub.forEach((line, i) => T(g, line, W / 2, 190 + (lines.length - 1) * lh + 28 + LABEL_SM + i * Math.round(LABEL_SM * 1.3), { size: LABEL_SM, weight: 400, align: 'center', color: palette.mutedText, max: W - 80 }));
  });
  // Rule 13 (Derrick Dec 7): the step's confirm is the bottom-nav Next, not a centre-panel button.
  return [panel, ...ceremonyNav(ctx, { step: null, label: 'Continue as guest', onNext: leave, onBack: () => nav.back() }).parts];
}
/** Birthday picker: the kit's shared Birthday body (Month / Year ±1 ±10 / Day). This host owns the date draft
 *  (nav.params m/d/y), month names, wrap-around and day clamping, and every outcome. No confirm step (Derrick Dec 7):
 *  Signup: the onboarding shell's Back/Next (Next shows Happy Birthday). Account edit: the body's Save commits and
 *  returns to Account under the shared Home v2 bars (retained reviews also get its standalone Back). */
function birthdayPicker(ctx, { edit = false } = {}) {
  const { nav, params } = ctx;
  const known = (label) => ({ label, ready: true, previousDisabled: false, nextDisabled: false });
  const model = () => ({ mode: edit ? 'edit' : 'signup', month: known(MONTHS[params.m]), day: known(String(params.d)),
    year: { ...known(String(params.y)), decreaseTenDisabled: false, increaseTenDisabled: false },
    disabled: false, saveDisabled: false, showBack: edit && !ctx.sharedBars, backDisabled: false });
  const step = (fn) => (delta) => { fn(delta); clampDay(params); screen.update(model()); };
  const screen = mountScreen(ctx, createBirthdayScreen, { model: model(), actions: {
    adjustMonth: step(d => { params.m = (params.m + d + 12) % 12; }),
    adjustYear: step(d => { params.y += d; }),
    adjustDay: step(d => { const n = daysInMonth(params.m, params.y); params.d = (params.d - 1 + d + n) % n + 1; }),
    editSave: () => commitBirthday(nav, params),
    back: () => nav.back(),
  } });
  if (edit) return screen.parts;
  // A date is always set, so Next is always enabled; it shows Happy Birthday, then Country.
  return [...screen.parts, ...buildOnboardingNav(ctx, { step: 'birthday', canNext: true, onBack: () => nav.back(),
    onNext: () => commitBirthday(nav, params) }).parts];
}
function age(ctx) {
  const { kit, nav, params } = ctx;
  params.m ??= state.birthday?.m ?? 4; params.y ??= state.birthday?.y ?? 1994;
  params.d ??= state.birthday?.d ?? 1; clampDay(params);
  delete params.confirm; // retired confirm step: old links open the picker
  if (params.result === 'under13') return under13Notice(ctx);
  return birthdayPicker(ctx, { edit: Boolean(params.edit) });
}
// New account, step 1: handle. Suggestions in every mode. Flat/webcam: the world-space keyboard and
// Speak (dictation). VR: the Quest system keyboard and Speak. Typing redraws only the field.
// Fixed mock suggestions, not availability checks. The bad/rude substring refusal below is a
// demonstration only, not production moderation; Speak and Quest typing also use canned values.
const SUGGEST = ['tidal_fox', 'glass_kite', 'sunny_wave', 'blue_otter_7'];
const REFUSED = "That handle isn't allowed; please choose another";
// The body is the kit's shared Handle presenter (@aerobeat/web-ui/screens createHandleScreen). This host owns the
// draft name (params.name), validation, the mock refusal, the canned Speak/Quest-keyboard values, the kit text entry
// (ctx.textEntry name mode, flat) and the ceremony shell with its bottom-nav "Save handle".
function handle(ctx) {
  const { kit, nav, params, menu, textEntry } = ctx;
  const vr = Boolean(menu.xr.active || params.vr);
  params.name ??= '';
  const valid = () => /^[A-Za-z0-9_]{3,16}$/.test(params.name);
  let typing = false, ob = null;
  const model = () => ({ name: params.name, suffix: '#4821', subtitle: 'Friends see you as name#4821. 3–16 letters, digits or _.',
    placeholder: vr ? 'Type, speak or pick one' : 'Tap to type, or pick one', typing,
    // Birthday is collected later, so do not infer a new athlete's age from the previous account.
    status: params.err ? { label: params.err, tone: 'error' } : params.heard ? { label: `Heard: “${params.heard}”` } : null,
    suggestions: SUGGEST.map(id => ({ id, label: id })), demoVR: Boolean(params.vr),
    capabilities: { textEntry: true, keyboard: true, speech: true } });
  const publish = () => { if (nav.current === 'handle' && nav.params === params) { screen.update(model()); ob?.setCanNext(valid()); } };
  function setName(name, { err = null, heard = null } = {}) {
    params.name = name.slice(0, 16); params.err = err; params.heard = heard; publish();
  }
  const screen = mountScreen(ctx, createHandleScreen, { model: model(), actions: {
    chooseSuggestion: id => setName(id),
    requestEntry(value, method) {
      // dictation (canned): the athlete says "glass kite"; spaces become underscores
      if (method === 'speech') { const heard = 'glass kite'; setName(heard.trim().replace(/\s+/g, '_'), { heard }); return; }
      if (method === 'keyboard') { setName('tidal_fox'); return; } // Quest system keyboard (canned)
      const end = () => { typing = false; publish(); };
      // Kit name mode: literal '_' is kept (VR key and desktop typing); spaces still map to '_'.
      const cancel = textEntry.requestName({ value, label: 'Handle', maxLength: 16,
        onChange: next => setName(next.replace(/\s+/g, '_')), onSubmit: end, onCancel: end });
      typing = true; publish();
      return () => { typing = false; cancel?.(); };
    },
  } });
  // Rule 13 (Derrick Dec 7): "Save handle" is the bottom-nav Next; ob.setCanNext tracks a valid name.
  const saveHandle = () => {
    if (/bad|rude/i.test(params.name)) setName(params.name, { err: REFUSED });
    else { state.handle = params.name + '#4821'; state.chrome.rebuild(); nav.go('avatar', { from: params.from, fromParams: params.fromParams }); }
  };
  mockPill(kit, 1250, 860, 'Handle refused', () => setName('rude_word', { err: REFUSED }));
  ob = ceremonyNav(ctx, { step: 'handle', canNext: valid(), label: 'Save handle', onNext: saveHandle, onBack: () => nav.back() });
  return [...screen.parts, ...ob.parts];
}

// New account, step 2: premade placeholder art only. No photo, upload, or generated-image path.
const AVATARS = [
  ['pets', 'Pets', [['cat', 'Cat'], ['dog', 'Pup']]],
  ['icons', 'Icons', [['bolt', 'Bolt'], ['star', 'Star']]],
  ['shapes', 'Shapes', [['orb', 'Orb'], ['diamond', 'Gem']]],
  ['nature', 'Nature', [['leaf', 'Leaf'], ['flower', 'Bloom']]],
];
function avatarArt(g, id, x, y) {
  g.save(); g.translate(x, y); g.fillStyle = C.lagoon; g.strokeStyle = C.ink; g.lineWidth = strokeWidth(3);
  const polygon = (points) => { g.beginPath(); points.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); g.stroke(); };
  if (id === 'cat' || id === 'dog') {
    g.beginPath(); g.arc(0, 4, 27, 0, Math.PI * 2); g.fill(); g.stroke();
    if (id === 'cat') { polygon([[-24, -8], [-24, -33], [-5, -21]]); polygon([[24, -8], [24, -33], [5, -21]]); }
    else { g.beginPath(); g.ellipse(-29, 2, 10, 23, 0.3, 0, 7); g.ellipse(29, 2, 10, 23, -0.3, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = C.ink; for (const dx of [-10, 10]) { g.beginPath(); g.arc(dx, 0, 3, 0, 7); g.fill(); }
    g.beginPath(); g.arc(0, 13, 4, 0, 7); g.fill();
  } else if (id === 'bolt') polygon([[5, -34], [-22, 6], [-2, 6], [-8, 34], [24, -9], [3, -9]]);
  else if (id === 'star') polygon(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 15 : 34; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  else if (id === 'diamond') polygon([[0, -34], [32, 0], [0, 34], [-32, 0]]);
  else if (id === 'leaf') { g.beginPath(); g.ellipse(0, 0, 19, 34, 0.6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-18, 29); g.lineTo(17, -26); g.stroke(); }
  else if (id === 'flower') {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(Math.cos(a) * 22, Math.sin(a) * 22, 12, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = C.sun; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.stroke();
  } else { g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-10, -11, 9, 0, 7); g.fill(); }
  g.restore();
}
/** Shared placeholder avatar painter. Geometry fits radius r; unknown/unset ids use the orb. */
export function drawMockAvatar(g, cx, cy, r, avatar = state.avatar) {
  g.save(); g.translate(cx, cy); g.scale(r / 40, r / 40);
  avatarArt(g, avatar, 0, 0);
  g.restore();
}
function avatar(ctx) {
  const { kit, nav, params, menu } = ctx;
  params.avatar ??= 'cat';
  const { top, inner } = centre(menu);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Pick an avatar' })];
  const choices = new Map();
  // Four category columns, two tiles each; columns TARGET_GAP apart inside the 24px padding.
  const colW = (inner - 3 * TARGET_GAP) / 4, tileH = 150;
  AVATARS.forEach(([category, label, options], col) => {
    const x = 800 - inner / 2 + colW / 2 + col * (colW + TARGET_GAP);
    const size = fitSize(label, colW - 8, { sizes: [LABEL_SM, TEXT_MIN] });
    parts.push(kit.add({ kind: 'plate', noMat: true, x, y: top + 112, w: colW, h: 44, depth: 1.7, name: 'avatar-category-' + category,
      draw: (g, W, H) => T(g, label, W / 2, H / 2 + size * 0.36, { size, align: 'center', color: palette.mutedText, max: W - 4 }) }));
    options.forEach(([id, name], i) => {
      const it = kit.add({ kind: 'plate', noMat: true, x, y: top + 214 + i * (tileH + TARGET_GAP), w: colW, h: tileH, depth: 1.7, name: 'avatar-' + id, selected: params.avatar === id,
        draw: (g, W, H, item) => {
          rr(g, 0, 0, W, H, 18); g.fillStyle = item.selected ? palette.selectedFill : palette.rowFill; g.fill();
          if (item.selected) { rr(g, 1.5, 1.5, W - 3, H - 3, 17); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke(); }
          avatarArt(g, id, W / 2, 58);
          fitText(g, name, W / 2, H - 20, { size: LABEL_SM, align: 'center', color: palette.text, max: W - 16 });
        },
        onSelect: () => { const previous = params.avatar; params.avatar = id; choices.get(previous)?.set({ selected: false, accent: false }); it.set({ selected: true, accent: true }); } });
      it.accent = params.avatar === id;
      choices.set(id, it); parts.push(it);
    });
  });
  // Rule 13 (Derrick Dec 7): Continue is the bottom-nav Next.
  parts.push(...ceremonyNav(ctx, { step: 'avatar', label: 'Continue', onBack: () => nav.back(),
    onNext: () => { state.avatar = params.avatar; state.chrome.rebuild(); nav.go('age', { from: params.from, fromParams: params.fromParams }); } }).parts);
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Payment: Upgrade. Flat: Stripe Checkout popup. VR: Open in browser, or Send me a link (+ QR)
// ---------------------------------------------------------------------------------------------
function upgrade(ctx) {
  const { kit, nav, menu, params } = ctx;
  const vr = menu.xr.active || params.vr;
  const p = page(ctx, 'upgrade-panel', { title: 'AeroBeat Premium', subtitle: 'Every playlist, your Library, For You, personal themes and trends.', w: pageWidth(menu, PAGE.card) });
  const { inner, contentTop } = p.page, half = (inner - TARGET_GAP) / 2;
  const parts = [p], first = contentTop + 24 + TARGET_MIN / 2;
  if (!signedIn()) {
    parts.push(pageButton(ctx, 'upgrade-signin', 'Sign in to upgrade', 800, first, Math.min(inner, 480), () => nav.go('signin', { from: 'upgrade' }), { primary: true }));
  } else if (!vr) {
    parts.push(pageButton(ctx, 'upgrade-checkout', 'Upgrade with Stripe', 800, first, Math.min(inner, 480), () => nav.go('upgrade-done'), { primary: true }));
    parts.push(textPlate(ctx, 'upgrade-note', 800, first + TARGET_MIN / 2 + 32, inner, [{ text: 'Opens Stripe Checkout in a popup. Card details never touch AeroBeat.', size: BODY }], { fill: true }));
    demoAction({ kit, name: 'upgrade-vr', label: 'VR upgrade screen', onSelect: () => nav.go('upgrade', { vr: true }) });
  } else if (params.link) {
    const items = [{ text: 'We sent a link to s•••@example.com', size: TEXT_MIN, weight: 700 }, { text: 'Or open it on your phone:', size: TEXT_MIN, color: 'mutedText' },
      { text: 'aerobeat-workouts.com/pay/K7QM', size: TEXT_MIN, weight: 700 }, { text: 'Waiting for payment…', size: TEXT_MIN, weight: 700, color: 'highlight' },
      { text: 'Your tier updates here as soon as you pay.', size: TEXT_MIN, color: 'mutedText' }];
    const L = qrLayout(inner, items);
    parts.push(card(ctx, 'payment-link', 800, contentTop + 12 + L.h / 2, inner, L.h, (g, W) => drawQrCard(g, W, L, 'https://aerobeat-workouts.com/pay/K7QM')));
    mockPill(kit, 1180, 860, 'Paid on phone', () => nav.go('upgrade-done'));
  } else {
    const note = textPlate(ctx, 'upgrade-vr-note', 800, contentTop + 12, inner, [{ text: "Card entry can't be shown inside VR.", size: BODY, weight: 700 },
      { text: 'Finish in the Quest Browser, or on your phone.', size: TEXT_MIN, color: 'mutedText' }], { fill: true });
    const y = contentTop + 12 + note.blockH + TARGET_GAP + TARGET_MIN / 2;
    parts.push(note, pageButton(ctx, 'pay-open-browser', 'Open in browser', 800 - half / 2 - TARGET_GAP / 2, y, half,
      () => nav.go('leave-vr', { why: 'pay with Stripe', from: 'upgrade', fromParams: { vr: true } }), { primary: true }),
    pageButton(ctx, 'pay-send-link', 'Send me a link', 800 + half / 2 + TARGET_GAP / 2, y, half, () => nav.go('upgrade', { vr: true, link: true })));
  }
  return withBack(ctx, parts);
}
function upgradeDone(ctx) {
  const { nav, menu } = ctx;
  state.account = 'premium'; state.chrome.rebuild();
  const p = page(ctx, 'upgrade-done-panel', { title: 'Welcome to Premium', subtitle: 'For You, Library, personal themes and trends are unlocked.', w: pageWidth(menu, PAGE.card) });
  // 'upgrade-home' ends in -home, so Home v2 strips it in favour of the shared Home bar.
  return [p, pageButton(ctx, 'upgrade-home', 'Home', 800, p.page.contentTop + 24 + TARGET_MIN / 2, Math.min(p.page.inner, 360), () => nav.home(), { primary: true })];
}
function manage(ctx) {
  const { nav, menu } = ctx;
  const p = page(ctx, 'manage-panel', { title: 'Manage subscription', subtitle: 'Opens the Stripe customer portal (in the browser; in VR, Open in browser).', w: pageWidth(menu, PAGE.card) });
  return withBack(ctx, [p, pageButton(ctx, 'manage-portal', 'Open portal', 800, p.page.contentTop + 24 + TARGET_MIN / 2, Math.min(p.page.inner, 420),
    () => nav.go('leave-vr', { why: 'manage your subscription', from: 'manage', fromParams: {} }), { primary: true })]);
}
function leaveVr(ctx) {
  const { nav, params, menu } = ctx;
  const p = page(ctx, 'leave-vr-panel', { title: `Leaving VR to ${params.why}`, subtitle: 'The Quest Browser opens it in a new tab. Come back to this tab when you are done.', w: pageWidth(menu, PAGE.card) });
  const { inner, contentTop } = p.page, w = Math.min(inner, 420), y = contentTop + 24 + TARGET_MIN / 2;
  return [p, pageButton(ctx, 'leave-vr-continue', 'Continue', 800, y, w, () => { if (menu.xr.active) menu.xr.exit().catch(() => {}); nav.back(); }, { primary: true }),
    pageButton(ctx, 'leave-vr-cancel', 'Stay in VR', 800, y + TARGET_MIN + TARGET_GAP, w, () => nav.back())];
}

// ---------------------------------------------------------------------------------------------
// Friends: Activity (you and your friends, newest first), You (your streaks), code, add, requests,
// list, referrals. Times are only ever "today", "this week" or "earlier".
// ---------------------------------------------------------------------------------------------
const SECTIONS = [['activity', 'Activity'], ['you', 'You'], ['code', 'Your code'], ['add', 'Add friend'], ['requests', 'Requests'], ['list', 'Friend list'], ['referrals', 'Referrals']];
const WHEN_ORDER = { today: 0, 'this week': 1, earlier: 2 };
const newestFirst = (list) => [...list].sort((a, b) => (WHEN_ORDER[a.when] ?? 3) - (WHEN_ORDER[b.when] ?? 3));
/** Your own workouts for the You tab (fake). */
const YOUR_ACTIVITY = [
  { who: 'you', what: 'finished Morning Mix · 24 min', when: 'today', reactions: { '🔥': 2 }, reactedBy: ['sam#4821', 'rio_k#1093'] },
  ...FEED.filter((f) => f.who === 'you'),
  { who: 'you', what: 'finished Cloud Steps · 19 min', when: 'earlier', reactions: {}, reactedBy: [] },
];
/** Review-local reactions you sent (activity index → reaction index); counts include yours. No service is called. */
const sentReactions = new Set();
/** The friend-code QR as already-decoded artwork (canvas) for the shared presenter. */
let qrImage = null;
function friendQr() {
  if (qrImage) return qrImage;
  qrImage = document.createElement('canvas'); qrImage.width = qrImage.height = 240;
  qr(qrImage.getContext('2d'), 'https://aerobeat-workouts.com/f/K7QM2P', 0, 0, 240);
  return qrImage;
}
/** Friends: the kit's shared Friends presenter. This host supplies the fake feed/friends/requests and handles each
 *  named intent (section routes, reactions, keypad entry, confirmations) with review-local state. */
function friends(ctx) {
  const { nav, params } = ctx;
  const sec = params.sec ?? 'activity';
  params.code ??= '';
  const feed = newestFirst(FEED);
  const activity = (f, id) => ({ id, who: f.who, what: f.what, when: f.when, isYou: f.who === 'you', reactedBy: f.reactedBy ?? [],
    reactions: f.who === 'you' ? Object.entries(f.reactions).map(([emoji, count], k) => ({ id: String(k), emoji, count, selected: false, disabled: true }))
      : REACTIONS.map((emoji, k) => {
        const mine = sentReactions.has(`${id}:${k}`), base = f.reactions[emoji] ?? 0;
        return { id: String(k), emoji, count: base + (mine ? 1 : 0), selected: mine, disabled: false };
      }) });
  const model = () => ({
    signedIn: signedIn(), section: sec, sections: SECTIONS.map(([id, label]) => ({ id, label })), disabled: false, restriction: null, message: null,
    signInDisabled: false, showBack: !ctx.sharedBars, backDisabled: false,
    summary: `You and your friends moved ${state.weekMinutes + FRIENDS.reduce((a, f) => a + f.minutes, 0)} minutes this week`,
    activity: feed.map((f, i) => activity(f, String(i))),
    yourActivity: YOUR_ACTIVITY.map((f, i) => activity(f, String(i))),
    progress: { dayStreak: state.streak ?? null, weekStreak: state.weekStreak ?? 3, weekMinutes: state.weekMinutes ?? null, days: [true, true, false, true, true, true, true] },
    code: { value: 'K7QM-2P', qr: friendQr(), disabled: false },
    add: { value: params.code, disabled: false, sendDisabled: params.code.length < 6, findHandleVisible: state.age === 'adult' },
    requests: REQUESTS.map((r, i) => ({ id: String(i), text: `${r.handle} wants to be friends`, disabled: false })),
    friends: FRIENDS.map((f, i) => ({ id: String(i), handle: f.handle, last: f.last, disabled: false })),
    referral: { title: 'You have a free month waiting', body: 'pax#3307 joined with your code. Invite more: each friend who joins gets 30 days of Premium.' },
  });
  const toList = () => nav.go('friends', { sec: 'list' });
  const handleOf = id => FRIENDS[Number(id)]?.handle;
  const screen = mountScreen(ctx, createFriendsScreen, { model: model(), actions: {
    guestSignIn: () => nav.go('signin', { from: 'friends' }),
    selectSection: id => nav.go('friends', { sec: id }),
    // A reaction toggles your own kudos on that workout and republishes its count (review-local, no optimistic UI).
    react(activityId, reactionId) {
      const key = `${activityId}:${reactionId}`;
      if (!sentReactions.delete(key)) sentReactions.add(key);
      screen.update(model());
    },
    invite: () => nav.go('invite'),
    newCode: () => {},
    enterCodeKey(key) { if (params.code.length < 6) { params.code += key; screen.update(model()); } },
    deleteCodeKey() { params.code = params.code.slice(0, -1); screen.update(model()); },
    sendRequest: () => {},
    findByHandle: () => {},
    acceptRequest: () => {},
    declineRequest: () => {},
    removeFriend: id => nav.go('confirm', { title: `Remove ${handleOf(id)}?`, body: 'You stop seeing each other’s workouts.', yes: 'Remove',
      onYes: toList, onNo: toList, backTo: ['friends', { sec: 'list' }] }),
    blockFriend: id => nav.go('safety-confirm', { handle: handleOf(id), action: 'block' }),
    reportFriend: id => nav.go('safety-report', { handle: handleOf(id) }),
    back: () => nav.back(),
  } });
  return screen.parts;
}
function report(ctx) {
  const { nav, menu, params } = ctx;
  const done = () => nav.go('friends', { sec: 'list' });
  const p = page(ctx, 'report-panel', { title: `Report ${params.handle}`, subtitle: 'Why are you reporting them?', w: pageWidth(menu, PAGE.card) });
  return withBack(ctx, [p, ...['Offensive handle', 'Harassment', 'Cheating'].map((r, i) => pageButton(ctx, 'report-' + i, r, 800,
    p.page.contentTop + 24 + TARGET_MIN / 2 + i * (TARGET_MIN + TARGET_GAP), p.page.inner, done))]);
}
function invite(ctx) {
  const { menu } = ctx;
  const p = page(ctx, 'invite-panel', { title: 'Invite a friend', w: pageWidth(menu, PAGE.card) });
  const { inner, contentTop } = p.page;
  const L = qrLayout(inner, [{ text: 'Your code', size: TEXT_MIN, color: 'mutedText' }, { text: 'K7QM-2P', size: Math.round(H1 * 1.15), weight: 700 },
    { text: 'aerobeat-workouts.com/f/K7QM2P', size: TEXT_MIN, weight: 700 },
    { text: 'They get 30 days of Premium; you get a free month when they join.', size: TEXT_MIN, color: 'mutedText' }], { maxQr: 260 });
  return withBack(ctx, [p, card(ctx, 'invite-card', 800, contentTop + 12 + L.h / 2, inner, L.h, (g, W) => drawQrCard(g, W, L, 'https://aerobeat-workouts.com/f/K7QM2P'))]);
}

const to = (id, params = {}) => () => [id, params];
export const accountScreens = {
  ...multiplayerScreens,
  settings: { build: settings, back: to('home') },
  'settings-theme': { build: themePicker, back: to('settings') },
  'theme-swap': { build: themeSwap, strip: false, transient: true, back: to('settings-theme') },
  'settings-comfort': { build: comfort, back: to('settings') },
  'settings-audio': { build: audio, back: to('settings') },
  'settings-input': { build: input, back: to('settings') },
  'settings-dev': { build: dev, back: to('settings') },
  account: { build: account, back: to('home') },
  privacy: { build: privacy, back: to('account') },
  notifications: { build: notifications, back: to('account') },
  signin: { build: signin, back: signinBack },
  'signin-done': { build: signinDone, transient: true, strip: false, back: (p) => p.newAccount === true ? creationBack() : signinBack() },
  'leave-vr': { build: leaveVr, strip: false, back: (p) => [p.from ?? 'home', p.fromParams ?? {}] },
  // Signup Birthday/Country use the onboarding shell; the Account birthday edit keeps the shared bars.
  // Birthday belongs to Create Account (Derrick Dec 7). A firstRun Birthday (Demo child signup) stays a guest.
  age: { build: age, strip: false, onboarding: (p) => !p.edit, back: (p) => p.edit ? ['account', {}] : p.countryParams ? ['country', p.countryParams] : creationBack() },
  // Create Account: Birthday → Happy Birthday → Country → Multiplayer Options.
  'birthday-hello': { build: birthdayHello, strip: false, onboarding: true, back: (p) => ['age', { ...(p.ageParams || {}) }] },
  country: { build: country, strip: false, onboarding: true, back: (p) => ['age', p.ageParams || {}], onXr: ({ nav }) => { nav.params.typing = false; nav.refresh(); } },
  // Signup Handle/Avatar use the onboarding shell (centre panel + Back bar, no step tracker).
  handle: { build: handle, strip: false, onboarding: true, back: creationBack, onXr: ({ nav }) => nav.refresh() },
  avatar: { build: avatar, strip: false, onboarding: true, back: creationBack },
  upgrade: { build: upgrade, back: to('home') },
  'upgrade-done': { build: upgradeDone, back: to('home') },
  manage: { build: manage, back: to('account') },
  friends: { build: friends, back: to('account') },
  report: { build: report, back: to('friends', { sec: 'list' }) },
  invite: { build: invite, back: to('friends', { sec: 'code' }) },
};
