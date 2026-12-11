// Review-local account preferences and safety actions. No network or media access.
import { FONT, T, rr, toggle, wrapLines, palette, onboardingPanel, onboardingGeometry, readyPanel, part, isNarrow,
  NARROW, homeV2Chevron, disableTarget } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, CENTRE, onTokens, PROFILE, VR_PAGE_W, liveOnboardingGeometry } from './tokens.js';
import { state, FRIENDS, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { demoAction } from './demo-picker.js';
import { searchV2Scroll, listArrows, ARROW_ROW } from './screens-search-v2.js';
import { createSafetyScreen, createDataScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';

export const MULTIPLAYER_KEYS = ['presence', 'movement', 'friendsCanJoin', 'voice'];
export const multiplayerState = {
  preferences: {}, initializedBand: null, failNextSave: false,
  muted: new Set(), blocked: new Set(), reports: [],
};
export function multiplayerAgeBand(today = new Date()) {
  const b = state.birthday;
  if (!b || !Number.isInteger(b.y) || !Number.isInteger(b.m) || !Number.isInteger(b.d)) return null;
  const date = new Date(b.y, b.m, b.d);
  if (date.getFullYear() !== b.y || date.getMonth() !== b.m || date.getDate() !== b.d || date > today) return null;
  const years = today.getFullYear() - b.y - (b.m > today.getMonth() || (b.m === today.getMonth() && b.d > today.getDate()) ? 1 : 0);
  return years < 13 ? 'under13' : years < 18 ? 'teen' : 'adult';
}
export function restrictMultiplayer() {
  // Do not turn an unchosen option into an explicit opt-out just by visiting an age guard.
  for (const key of MULTIPLAYER_KEYS) {
    if (typeof multiplayerState.preferences[key] === 'boolean') multiplayerState.preferences[key] = false;
  }
}
export function multiplayerPreferences() {
  const band = multiplayerAgeBand();
  if (!band || band === 'under13') { restrictMultiplayer(); return Object.fromEntries(MULTIPLAYER_KEYS.map(key => [key, false])); }
  // Fill missing values only. False is a saved choice, including after the 18th birthday.
  for (const key of MULTIPLAYER_KEYS) {
    if (typeof multiplayerState.preferences[key] !== 'boolean') multiplayerState.preferences[key] = band === 'adult' && multiplayerState.initializedBand !== 'teen';
  }
  multiplayerState.initializedBand ??= band;
  return { ...multiplayerState.preferences };
}
export function resetMultiplayerRegistration() {
  multiplayerState.preferences = {}; multiplayerState.initializedBand = null;
}
const target = p => [p.from || 'home-v2', p.fromParams || { panel: 'settings' }];

// ---- Centre-frame page kit (VR legibility, Derrick/C4 Dec 6 00:30–00:47) ---------------------------
// Every page is one v2Centre panel filling the shared band (y 198–848) so the review shell never
// rescales it: 1300 wide for list/grid pages, 760 for short cards, NARROW.width (600) on phones, and the live
// VR centre width in VR (pageWidth).
// Text uses the kit tokens (title H2 45, body BODY 38, minimum TEXT_MIN 25); every live target is
// TARGET_MIN (75) tall with TARGET_GAP (25) between neighbours. Shared with screens-home-v2-utilities.js.
/** The live centre band between the shared bars (kit.layout.centre; src/tokens.js). */
export let BAND = Object.freeze({ top: 198, bottom: 848 });
export const PAGE = Object.freeze({ wide: 1300, card: 760, pad: 24 });
const PAD = PAGE.pad;
let measureContext = null;
const mg = () => (measureContext ??= document.createElement('canvas').getContext('2d'));
export function textWidth(value, size, weight = 700) { const g = mg(); g.font = `${weight} ${size}px ${FONT}`; return g.measureText(String(value)).width; }
export const wrap = (value, max, size, weight = 400) => wrapLines(mg(), value, max, { size, weight });
/** The kit's live profile tokens (kit f831c22: scalar imports are DESKTOP; VR draws use kit.metrics). */
const tokens = ctx => ctx?.kit?.metrics ?? { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP };
const ink = key => key === 'error' ? (palette.name === 'light' ? '#B3261E' : '#FF8A80') : palette[key] ?? palette.text;
/** Phones: the narrow column. VR: the live centre width (tokens VR_PAGE_W, from kit.layout.centre) for every page,
 * card or wide, so pages fill the wider VR centre. Flat desktop: the authored width (card 760 = the centre). */
export const pageWidth = (menu, wide = PAGE.wide) => isNarrow(menu) ? NARROW.width : PROFILE === 'vr' ? VR_PAGE_W : wide;

/** One band-filling page panel: title (H2, H3 if long) and up to two subtitle lines; draw(g, W, H, page).
 * Returns the panel with `page` = { left, inner, contentTop, contentBottom } in design px. */
export function page(ctx, name, { title, subtitle, w = pageWidth(ctx.menu), draw } = {}) {
  const { H2, H3, TEXT_MIN } = tokens(ctx);
  const max = w - PAD * 2, size = textWidth(title, H2) <= max ? H2 : H3;
  const lines = subtitle ? wrap(subtitle, max, TEXT_MIN).slice(0, 2) : [];
  const info = { left: 800 - w / 2 + PAD, inner: max, contentTop: BAND.top + (lines.length ? 130 + (lines.length - 1) * 32 : 96), contentBottom: BAND.bottom - PAD };
  const it = part(ctx.kit, name, 800, (BAND.top + BAND.bottom) / 2, w, BAND.bottom - BAND.top, (g, W, H, item) => {
    T(g, title, PAD, 66, { size, color: palette.text, max });
    lines.forEach((line, i) => T(g, line, PAD, 106 + i * 32, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max }));
    draw?.(g, W, H, info);
  }, undefined, { v2Centre: true });
  it.page = info;
  return it;
}
/** A TARGET_MIN-tall button; the label shrinks toward TEXT_MIN only when it would not fit.
 * `label` stays on the part (e2e reads it); a disabled button keeps legible muted ink. */
export function pageButton(ctx, name, label, x, y, w, onSelect, { primary = false, disabled = false, size } = {}) {
  const { TARGET_MIN, TEXT_MIN, BODY } = tokens(ctx);
  size ??= BODY;
  const it = ctx.kit.add({ kind: 'plate', noMat: true, name, label, x, y, w: Math.max(TARGET_MIN, w), h: TARGET_MIN, depth: 1.69, disabled,
    draw: (g, W, H, item) => {
      const text = item.label ?? label, filled = primary && !item.disabled;
      item.fade = item.disabled ? 1 / 0.45 : 1;
      rr(g, 0, 0, W, H, 18); g.fillStyle = filled ? palette.cta : palette.rowFill; g.fill();
      let s = size; while (s > TEXT_MIN && textWidth(text, s) > W - 40) s--;
      T(g, text, W / 2, H / 2 + s * 0.36, { size: s, align: 'center', color: filled ? palette.ctaText : item.disabled ? palette.mutedText : palette.text, max: W - 24 });
    }, onSelect: () => { if (!it.disabled) onSelect?.(); } });
  disableTarget(ctx.menu, it, disabled);
  return it;
}
/** Wrap text items ({ text, size, weight, color }) into baseline-positioned lines. */
export function layoutLines(items, width, pad = 0) {
  const lines = []; let y = pad;
  for (const { text, size = BODY, weight = 400, color = 'text' } of items) {
    for (const line of wrap(text, width, size, weight)) {
      lines.push({ text: line, size, weight, color, y: y + size * 0.95 }); y += size * 1.32;
    }
  }
  return { lines, h: y + pad };
}
/** An informational text plate (optionally on a row fill) sized to its wrapped lines. */
export function textPlate(ctx, name, x, top, w, items, { fill = false, align = 'left' } = {}) {
  const inset = fill ? PAD : 0, { lines, h } = layoutLines(items, w - inset * 2, fill ? 18 : 0);
  const it = ctx.kit.add({ kind: 'plate', noMat: true, name, x, y: top + h / 2, w, h, depth: 1.72, draw: (g, W) => {
    if (fill) { rr(g, 0, 0, W, h, 16); g.fillStyle = palette.rowFill; g.fill(); }
    for (const l of lines) T(g, l.text, align === 'center' ? W / 2 : inset, l.y, { size: l.size, weight: l.weight, color: ink(l.color), align, max: W - inset * 2 });
  } });
  it.blockH = h;
  return it;
}
/** A clipped vertical list (kit movingPart/scrollMotion through the shared Search registries).
 * items: [{ h: width => height, make: (x, y, w, h) => part }]. When the items overflow `h`, the list ends one
 * ARROW_ROW higher and up/down chevrons (`${id}-up|down`, one item per step) sit centred beneath it. */
/** pinArrows: the Up/Down pair sits at the bottom of the given room (just above what follows the list) even when
 * snap ends the rows higher, so it never floats mid-panel (critic r3 224). */
export function scrollList(ctx, { id, owner, x, top, w, h, items, store = {}, busy = false, snap = false, pinArrows = false }) {
  const { TARGET_MIN, TARGET_GAP } = tokens(ctx);
  const measure = width => { const hs = items.map(it => it.h(width)); return { hs, total: hs.reduce((a, b) => a + b, 0) + TARGET_GAP * (hs.length - 1) }; };
  let listW = w, { hs, total } = measure(w);
  const scroll = total > h + 0.5;
  // Overflow (Derrick Dec 8 10:53): the list keeps its full width and ends ARROW_ROW above `h`; the Up/Down pair sits
  // centred beneath it. snap: the window ends after the last whole row, so no row shows half-cut.
  const room = h;
  if (scroll) h -= ARROW_ROW();
  if (scroll && snap) h = snapHeight(hs, h, TARGET_GAP, Math.min(hs[0], h));
  const left = x - w / 2, lx = left + listW / 2, tops = [];
  hs.reduce((acc, ih) => { tops.push(acc); return acc + ih + TARGET_GAP; }, 0);
  const parts = items.map((it, i) => it.make(lx, top + tops[i] + hs[i] / 2, listW, hs[i]));
  if (!scroll) return parts;
  const { mover, motion, ensureTicker } = searchV2Scroll;
  ensureTicker(ctx.menu);
  let limit = 0; while (limit < items.length - 1 && total - tops[limit] > h + 0.5) limit++;
  const viewport = { x: left, y: top, w: listW, h };
  const pos = v => { const i = Math.floor(v); return i >= limit ? tops[limit] : tops[i] + (tops[i + 1] - tops[i]) * (v - i); };
  const places = parts.map(p => mover(ctx.menu, p, viewport));
  const m = motion(ctx.menu, owner, () => limit, n => { store.offset = n; },
    (v, moving) => places.forEach((place, i) => place(lx, top + tops[i] + hs[i] / 2 - pos(v), moving || busy)));
  m.arrows = listArrows(ctx, id, x, top + (pinArrows ? room - ARROW_ROW() : h), d => m.move(d));
  m.reset(Math.min(limit, store.offset ?? 0));
  return [...parts, ...m.arrows];
}
/** Height of the whole leading rows (heights hs, gap apart) that fit in h; at least `min` (the two chevrons). */
export function snapHeight(hs, h, gap, min = 0) {
  let used = 0;
  for (const ih of hs) { const next = used + (used ? gap : 0) + ih; if (next > h + 0.5) break; used = next; }
  return Math.min(h, Math.max(min, used));
}
/** The action row at the bottom of a page panel: buttons share the inner width with TARGET_GAP gaps. */
export let ACTION_Y;
onTokens(() => { BAND = Object.freeze({ top: CENTRE.top, bottom: CENTRE.bottom }); ACTION_Y = BAND.bottom - PAD - TARGET_MIN / 2; });
export function actionRow(ctx, pagePart, specs, { y, maxW = 400 } = {}) {
  const { TARGET_MIN, TARGET_GAP } = tokens(ctx);
  y ??= BAND.bottom - PAD - TARGET_MIN / 2;
  const { left, inner } = pagePart.page, n = specs.length;
  const w = Math.min(maxW, (inner - TARGET_GAP * (n - 1)) / n);
  // One group, TARGET_GAP apart, ending at the panel's right inner edge with the primary (last) bottom right, as the
  // ceremony rule puts next/confirm (critic r2 161: spreading the pair to the far corners of a wide page split it).
  // On a card the buttons fill the inner width, so nothing moves there. A single button is centred.
  const x0 = left + inner - n * w - (n - 1) * TARGET_GAP;
  return specs.map(([name, label, onSelect, opts], i) => pageButton(ctx, name, label, n > 1 ? x0 + w / 2 + i * (w + TARGET_GAP) : 800, y, w, onSelect, opts));
}

// ---- Multiplayer toggles ------------------------------------------------------------------------
// Copy: Derrick Quest 3 review (Dec 7 12:22).
const OPTIONS = [
  ['presence', 'Presence', 'Friends see you online and activity.'],
  ['movement', 'Avatar', 'Show your avatar in multiplayer'],
  ['friendsCanJoin', 'Join Workouts', 'Friends and anyone in their lobby can join'],
  ['voice', 'Voice', 'Your voice is shared in lobbies'],
];
// Row metrics from the live profile (kit.metrics): label at BODY, description at TEXT_MIN; the kit's 54×30
// switch scales with BODY (1.4× at the VR BODY 38, as approved for the headset).
const rowMetrics = m => ({ ...m, sw: 1.4 * m.BODY / 38, name0: m.BODY + 14, nameStep: Math.round(m.BODY * 1.21), subGap: Math.round(m.TEXT_MIN * 1.44), subStep: Math.round(m.TEXT_MIN * 1.28) });
const labelRoom = (w, r) => w - PAD * 3 - 54 * r.sw;
const labelLines = (w, label, r) => wrap(label, labelRoom(w, r), r.BODY, 700);
const rowHeight = (w, label, sub, r) => r.name0 + (labelLines(w, label, r).length - 1) * r.nameStep + r.subGap + (wrap(sub, w - PAD * 2, r.TEXT_MIN).length - 1) * r.subStep + PAD;
/** One toggle row: label (BODY) with the switch on its right, the description (TEXT_MIN) below. */
function toggleRow(ctx, params, busy, [key, label, sub], x, y, w, h) {
  const r = rowMetrics(tokens(ctx));
  const it = ctx.kit.add({ kind: 'plate', noMat: true, name: 'multiplayer-' + key, x, y, w, h, depth: 1.72, disabled: busy,
    draw: (g, W, H) => {
      rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
      const names = labelLines(W, label, r), subTop = r.name0 + (names.length - 1) * r.nameStep + r.subGap;
      names.forEach((line, n) => T(g, line, PAD, r.name0 + n * r.nameStep, { size: r.BODY, color: palette.text, max: labelRoom(W, r) }));
      wrap(sub, W - PAD * 2, r.TEXT_MIN).forEach((line, n) => T(g, line, PAD, subTop + n * r.subStep, { size: r.TEXT_MIN, weight: 400, color: palette.mutedText, max: W - PAD * 2 }));
      toggle(g, W - PAD - 54 * r.sw, r.name0 - r.BODY * 0.34 - 15 * r.sw, params.draft[key], { scale: r.sw });
    }, onSelect: () => { if (!busy) { params.draft[key] = !params.draft[key]; it.redraw(); } } });
  disableTarget(ctx.menu, it, busy);
  return it;
}
const saveError = ctx => [{ text: 'Could not save. Your changes are still here. Try again.', size: tokens(ctx).TEXT_MIN, weight: 700, color: 'error' }];
/** List items for the clipped toggle list: the four rows, then the save error when a save failed. */
function optionItems(ctx, params, busy) {
  const r = rowMetrics(tokens(ctx)), err = saveError(ctx);
  return [...OPTIONS.map(option => ({ h: w => rowHeight(w, option[1], option[2], r), make: (x, y, w, h) => toggleRow(ctx, params, busy, option, x, y, w, h) })),
    ...(params.status === 'error' ? [{ h: w => layoutLines(err, w).h, make: (x, y, w, h) => textPlate(ctx, 'multiplayer-save-error', x, y - h / 2, w, err) }] : [])];
}
/** Teens get the opt-in reminder; adults no subtitle (Derrick Dec 7 12:22 removed "Choose what you share..."). */
const subtitleFor = band => band === 'teen' ? 'Start with everything off. Turn on only what you want to use.' : undefined;

// Signup Multiplayer step (onboarding shell): four toggles in the centre panel; Back → Country,
// Next saves then shows the "You're ready" finish panel (its Continue sits in the bottom-right Next slot).
// First-run onboarding (params.firstRun, after calibration) keeps the athlete a guest and its
// Continue goes Home; account signup continues to the weekly goal.
/** Who may save the signup step: a signed-in athlete, or the first-run guest onboarding. */
const mayChoose = (params) => signedIn() || params.firstRun === true;
const signupNext = (params) => params.firstRun === true ? ['home-v2', { panel: 'home' }] : ['weekly-goal', { from: 'multiplayer-options', fromParams: { ...params, status: null, ready: false }, next: params.next || 'setup', nextParams: params.nextParams || {} }];
const listStore = {};
function signupOptions(ctx, band) {
  const { kit, nav, menu, params } = ctx;
  if (params.ready) {
    // Ceremony rule (Derrick Quest 3 review Dec 7 12:22): next/confirm sits bottom right in the bottom nav; the
    // centre panel is only for selection. The kit readyPanel puts its Continue in that slot (kit 896870e), so
    // the shell bar carries only Back.
    // The bar is built FIRST: kit parts of equal order draw in creation order, so a bar added after the kit's
    // ob-ready-continue painted over it (critic r1 180/252: only Back was visible).
    const bar = buildOnboardingNav(ctx, { step: 'multiplayer', nextLabel: null, onBack: () => nav.go('multiplayer-options', { ...params, ready: false, status: null }) }).parts;
    const ready = readyPanel(ctx, { celebrationLabel: false, onContinue: () => nav.go(...signupNext(params)) });
    return [...bar, ...ready.parts];
  }
  if (params !== listStore.params) { listStore.params = params; listStore.offset = 0; }
  params.draft ??= multiplayerPreferences();
  const busy = params.status === 'saving', { w, panelY, panelH } = liveOnboardingGeometry();
  const panelTop = panelY - panelH / 2, panelBottom = panelY + panelH / 2;
  const subtitle = subtitleFor(band);
  const panel = onboardingPanel(kit, 'ob-panel', null, { title: 'Multiplayer Options', subtitle });
  // onboardingPanel: H3 title at 62, up to two TEXT_MIN subtitle lines at 100/132 (40 px inset).
  const lines = subtitle ? wrap(subtitle, w - 80, tokens(ctx).TEXT_MIN).slice(0, 2).length : 0;
  const top = panelTop + (lines ? 130 + (lines - 1) * 32 : 96);
  const parts = [panel, ...scrollList(ctx, { id: 'multiplayer-list', owner: panel, x: 800, top, w: w - PAD * 2, h: panelBottom - PAD - top,
    items: optionItems(ctx, params, busy), store: listStore, busy })];
  const save = () => {
    if (params.status === 'saving') return;
    params.status = 'saving'; nav.refresh();
    setTimeout(() => {
      if (nav.current !== 'multiplayer-options' || nav.params !== params) return;
      if (!mayChoose(params) || !['adult', 'teen'].includes(multiplayerAgeBand())) { restrictMultiplayer(); nav.refresh(); return; }
      if (multiplayerState.failNextSave) { multiplayerState.failNextSave = false; params.status = 'error'; nav.refresh(); return; }
      for (const key of MULTIPLAYER_KEYS) multiplayerState.preferences[key] = params.draft[key] === true;
      params.status = null; params.ready = true; nav.refresh();
    }, 350);
  };
  parts.push(...buildOnboardingNav(ctx, { step: 'multiplayer', canNext: !busy, nextLabel: busy ? 'Saving…' : 'Next',
    onBack: () => nav.go('country', countryParams(params)), onNext: save }).parts);
  demoAction({ kit, name: 'multiplayer-save-failure', label: 'Save unavailable', onSelect: () => { multiplayerState.failNextSave = true; save(); } });
  return parts;
}
/** Country step params rebuilt from the Multiplayer params (Country Back → Birthday still works). */
const countryParams = (p) => ({ ageParams: p.ageParams || {}, next: p.next, nextParams: p.nextParams, firstRun: p.firstRun });
function options(ctx) {
  const { kit, nav, menu, params = {} } = ctx;
  const signup = nav.current === 'multiplayer-options', route = nav.current;
  const band = multiplayerAgeBand();
  // Settings keeps the signed-in guard; only the signup route admits the first-run guest.
  if (!(signup ? mayChoose(params) : signedIn()) || !band || band === 'under13') {
    restrictMultiplayer();
    const action = () => {
      if (band === 'under13') { state.account = 'guest'; state.chrome?.rebuild(); state.input && state.calibrated ? nav.go('home-v2', { panel: 'home' }) : nav.go('setup'); }
      else nav.go('age', { ...params, edit: !signup });
    };
    const subtitle = band === 'under13' ? 'AeroBeat accounts are for ages 13 and over.' : 'Complete your birthday before choosing multiplayer options.';
    const label = band === 'under13' ? 'Keep playing as a guest' : 'Continue to birthday';
    if (signup) {
      // Ceremony rule: the guard's action is the bottom-right Next ("Continue"); the subtitle says where it goes.
      return [onboardingPanel(kit, 'ob-panel', null, { title: 'Multiplayer Options', subtitle: `${subtitle} ${label}.` }),
        ...buildOnboardingNav(ctx, { step: 'multiplayer', canNext: true, nextLabel: 'Continue', onNext: action, onBack: () => nav.back() }).parts];
    }
    const p = page(ctx, 'multiplayer-panel', { title: 'Multiplayer Options', subtitle, w: pageWidth(menu, PAGE.card) });
    return [p, pageButton(ctx, 'multiplayer-age', label, 800, p.page.contentTop + 24 + tokens(ctx).TARGET_MIN / 2, Math.min(p.page.inner, 520), action, { primary: true })];
  }
  if (signup) return signupOptions(ctx, band);
  if (params !== listStore.params) { listStore.params = params; listStore.offset = 0; }
  params.draft ??= multiplayerPreferences();
  const busy = params.status === 'saving';
  // The standard page width (PAGE.wide flat, VR_PAGE_W in VR, the narrow column on phones), like Safety and More
  // (critic r2 161: the old 1400 overran every other Settings page). 'Join Workouts' fits one line in a half column.
  const p = page(ctx, 'multiplayer-panel', { title: 'Multiplayer Options', subtitle: subtitleFor(band) });
  const parts = [p], { left, inner, contentTop } = p.page;
  const save = () => {
    if (params.status === 'saving') return;
    params.status = 'saving'; nav.refresh();
    setTimeout(() => {
      if (nav.current !== route || nav.params !== params) return;
      if (!signedIn() || !['adult', 'teen'].includes(multiplayerAgeBand())) { restrictMultiplayer(); nav.refresh(); return; }
      if (multiplayerState.failNextSave) { multiplayerState.failNextSave = false; params.status = 'error'; nav.refresh(); return; }
      for (const key of MULTIPLAYER_KEYS) multiplayerState.preferences[key] = params.draft[key] === true;
      nav.go(...target(params));
    }, 350);
  };
  const cancel = ['multiplayer-cancel', 'Cancel', () => nav.go(...target(params))];
  const saveSpec = ['multiplayer-save', busy ? 'Saving…' : 'Save', save, { primary: true, disabled: busy }];
  if (isNarrow(menu)) {
    // Phone: the toggles (and any save error) scroll above Cancel · Save.
    const m = tokens(ctx), actionY = BAND.bottom - PAD - m.TARGET_MIN / 2;
    parts.push(...scrollList(ctx, { id: 'multiplayer-list', owner: p, x: 800, top: contentTop, w: inner, h: actionY - m.TARGET_MIN / 2 - m.TARGET_GAP - contentTop,
      items: optionItems(ctx, params, busy), store: listStore, busy }));
    parts.push(...actionRow(ctx, p, [cancel, saveSpec]));
  } else {
    // Wide: a 2×2 toggle grid, the save error when a save failed, then Cancel · Save.
    const m = rowMetrics(tokens(ctx)), gap = m.TARGET_GAP, colW = (inner - gap) / 2;
    const rowH = [0, 1].map(r => Math.max(...OPTIONS.slice(r * 2, r * 2 + 2).map(o => rowHeight(colW, o[1], o[2], m))));
    OPTIONS.forEach((option, i) => {
      const r = Math.floor(i / 2), c = i % 2, y = contentTop + (r ? rowH[0] + gap : 0) + rowH[r] / 2;
      parts.push(toggleRow(ctx, params, busy, option, left + colW / 2 + c * (colW + gap), y, colW, rowH[r]));
    });
    if (params.status === 'error') parts.push(textPlate(ctx, 'multiplayer-save-error', 800, contentTop + rowH[0] + rowH[1] + gap + 20, inner, saveError(ctx)));
    parts.push(...actionRow(ctx, p, [cancel, saveSpec]));
  }
  demoAction({ kit, name: 'multiplayer-save-failure', label: 'Save unavailable', onSelect: () => { multiplayerState.failNextSave = true; save(); } });
  return parts;
}
// ---- Safety and More (account data): the kit's shared Safety / Data presenters ----------------------------------
// This host supplies the review-local athletes, mute/block/report facts, copy and controls, and routes every named
// intent (view changes stay host routes: settings-safety → safety-report → safety-confirm).
const SAFETY_REASONS = ['Offensive handle', 'Harassment', 'Cheating'];
const on = label => ({ label, enabled: true });
function safetyModel(view, params) {
  const handle = params.handle || FRIENDS[0]?.handle || null;
  const selected = handle ? { id: handle, label: handle, muted: multiplayerState.muted.has(handle), blocked: multiplayerState.blocked.has(handle),
    status: `${multiplayerState.muted.has(handle) ? 'Muted' : 'Not muted'} · ${multiplayerState.blocked.has(handle) ? 'Blocked' : 'Not blocked'}` } : null;
  const report = params.action === 'report', unblock = params.action === 'unblock';
  const base = { view, athletes: FRIENDS.slice(0, 3).map(f => ({ id: f.handle, label: f.handle, enabled: true })), selected,
    reasons: SAFETY_REASONS.map(r => ({ id: r, label: r, enabled: true })), reasonId: params.reason ?? null,
    operation: view === 'confirm' ? (report ? 'report' : unblock ? 'unblock' : 'block') : null, history: [], confirmation: [], controls: {} };
  if (view === 'manage') return { ...base, title: 'Safety', subtitle: 'Choose an athlete to manage mute, block and report options.',
    emptyMessage: 'No athletes to manage.',
    controls: selected ? { mute: on(selected.muted ? 'Unmute' : 'Mute'), block: on(selected.blocked ? 'Unblock' : 'Block'), report: on('Report') } : {},
    history: selected ? [{ text: multiplayerState.reports.some(r => r.handle === handle) ? 'Report could not be sent. Try again later.' : 'Choose Report to select a reason before sending.', role: 'small', weight: 700 },
      { text: 'In a live room, use Mute, Block, Report or Leave whenever you need to.', role: 'small', tone: 'muted' }] : [] };
  if (view === 'report') return { ...base, title: `Report ${handle}`, subtitle: 'Choose a reason. You can check it before sending.' };
  return { ...base, title: report ? 'Send this report?' : `${unblock ? 'Unblock' : 'Block'} ${handle}?`,
    subtitle: report ? 'Check the athlete and reason before sending.' : 'Confirm your blocked-list change.',
    confirmation: report ? [{ text: handle, weight: 700 }, { text: params.reason, tone: 'highlight', weight: 700 }, { text: 'You can cancel and choose another reason.', role: 'small', tone: 'muted' }]
      : [{ text: unblock ? 'Remove this athlete from your blocked list?' : 'Add this athlete to your blocked list?' }],
    controls: { cancel: on('Cancel'), confirm: on(report ? 'Send report' : unblock ? 'Unblock' : 'Block') } };
}
function safetyScreen(view) {
  return ctx => {
    const { nav, params = {} } = ctx;
    const toManage = handle => nav.go('settings-safety', { handle });
    const screen = mountScreen(ctx, createSafetyScreen, { model: safetyModel(view, params), actions: {
      chooseAthlete: id => nav.go('settings-safety', { handle: id }),
      setMuted(id, muted) { if (muted) multiplayerState.muted.add(id); else multiplayerState.muted.delete(id); screen.update(safetyModel(view, params)); },
      requestBlock: (id, operation) => nav.go('safety-confirm', { handle: id, action: operation }),
      requestReport: id => nav.go('safety-report', { handle: id }),
      chooseReason: (id, reason) => nav.go('safety-confirm', { ...params, handle: id, action: 'report', reason }),
      cancel: id => toManage(id ?? params.handle),
      confirmBlock(id, operation) { if (operation === 'unblock') multiplayerState.blocked.delete(id); else multiplayerState.blocked.add(id); toManage(id); },
      sendReport(id, reason) { multiplayerState.reports.push({ handle: id, reason }); toManage(id); },
    } });
    return screen.parts;
  };
}
// Existing canonical destinations confirmed by the website owner.
export const accountLegalUrls = {
  terms: 'https://www.aerobeat-workouts.com/legal/terms/',
  copyright: 'https://www.aerobeat-workouts.com/help/copyright/',
  privacy: 'https://www.aerobeat-workouts.com/legal/privacy/',
};
const POLICY = ['Choose what you share in Multiplayer Options. You can change these choices in Settings.',
  'Presence is for accepted friends. Your avatar and voice are for people in your lobby, who may include friends of friends. Saving a preference does not grant device permissions or start sharing.',
  'Microphone access needs a separate local action and device permission when entering a room. You can continue muted.',
  'Find Download my data and Delete my account in Settings, under More. Read the full privacy policy in your browser for more about your account information.'];
const control = (id, label, available = true) => ({ id, label, available });
function dataModel(route, params, menu) {
  if (route === 'settings-data') return { view: 'more', title: 'More', subtitle: 'Privacy, legal information and account data, in one place.',
    legalTitle: 'Legal', personalTitle: 'Your data',
    legal: [{ ...control('data-terms', 'Terms', Boolean(accountLegalUrls.terms)), kind: 'legal' }, { ...control('data-policy', 'Privacy Policy'), kind: 'policy' },
      { ...control('data-copyright', 'Copyright / DMCA', Boolean(accountLegalUrls.copyright)), kind: 'legal' }],
    personal: [{ ...control('data-sharing', 'Sharing & privacy'), kind: 'sharing' }, { ...control('data-download', 'Download my data'), kind: 'download' },
      { ...control('data-delete', 'Delete my account'), kind: 'deletion' }],
    note: 'Your sharing preferences and device permissions are separate. You control what you share in Multiplayer Options.' };
  if (route === 'privacy-policy') return { view: 'policy', title: 'Privacy policy', subtitle: 'Understand your sharing choices and device permissions.',
    paragraphs: POLICY.map((text, i) => ({ id: i ? `privacy-policy-copy-${i}` : 'privacy-policy-copy', text })),
    fullPolicy: control('privacy-policy-open', isNarrow(menu) ? 'Full policy' : 'Read full privacy policy'), done: control('privacy-policy-done', 'Done') };
  const deleting = route === 'account-data-delete';
  const lines = deleting ? ['Deleting an account removes access to its profile and social features.', 'Check this choice carefully. Your account has not been deleted.']
    : ['Account download is unavailable. Please try again later.', 'No account archive has been downloaded.'];
  return { view: deleting ? (params.confirm ? 'delete-confirm' : 'delete-review') : 'download',
    title: deleting ? 'Delete my account' : 'Download my data', subtitle: deleting ? 'Review this choice before continuing.' : 'Keep a copy of your account information.',
    explanation: lines.map((text, i) => ({ id: `rights-${i}`, text, tone: i ? 'muted' : 'text' })),
    status: deleting && params.status === 'unavailable' ? { id: 'data-delete-unavailable', text: 'Account deletion is unavailable. Your account has not been deleted.', tone: 'error', emphasis: true } : null,
    review: deleting && !params.confirm ? control('data-delete-review', 'Review deletion') : null,
    confirm: deleting && params.confirm ? control('data-delete-confirm', 'Delete my account', params.status !== 'unavailable') : null,
    done: control('account-rights-done', deleting ? 'Keep my account' : 'Done') };
}
function dataScreen(ctx) {
  const { nav, menu, params = {} } = ctx, route = nav.current;
  const open = url => { if (url) window.open(url, '_blank', 'noopener,noreferrer'); };
  const screen = mountScreen(ctx, createDataScreen, { model: dataModel(route, params, menu), actions: {
    openLegal: id => open(id === 'data-terms' ? accountLegalUrls.terms : accountLegalUrls.copyright),
    openPolicy: id => id === 'privacy-policy-open' ? open(accountLegalUrls.privacy) : nav.go('privacy-policy', { from: 'settings-data' }),
    openSharing: () => nav.go('privacy'),
    openDownload: () => nav.go('account-data-download'),
    openDeletion: () => nav.go('account-data-delete'),
    reviewDeletion: () => nav.go('account-data-delete', { confirm: true }),
    // Review-local: deletion is never performed; the host publishes the honest unavailable status.
    confirmDeletion() { params.status = 'unavailable'; screen.update(dataModel(route, params, menu)); },
    done: () => route === 'privacy-policy' ? nav.go(...target(params)) : nav.go('settings-data'),
  } });
  return screen.parts;
}
export const multiplayerScreens = {
  // Signup step 'multiplayer' uses the onboarding shell (no Home shared bars); Back → Country.
  'multiplayer-options': { build: options, strip: false, onboarding: true, back: p => ['country', countryParams(p)] },
  'settings-multiplayer': { build: options, back: target },
  'settings-safety': { build: safetyScreen('manage'), back: () => ['home-v2', { panel: 'settings' }] },
  'safety-confirm': { build: safetyScreen('confirm'), back: p => ['settings-safety', { handle: p.handle }] },
  'safety-report': { build: safetyScreen('report'), back: p => ['settings-safety', { handle: p.handle }] },
  'settings-data': { build: dataScreen, back: () => ['home-v2', { panel: 'settings' }] },
  'account-data-download': { build: dataScreen, back: () => ['settings-data', {}] },
  'account-data-delete': { build: dataScreen, back: () => ['settings-data', {}] },
  'privacy-policy': { build: dataScreen, back: target },
};
