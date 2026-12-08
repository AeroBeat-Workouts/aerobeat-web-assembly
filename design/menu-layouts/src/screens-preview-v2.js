// Home v2 Playlist preview: the pre-workout screen. Modifiers (left), Workout options (centre)
// and the playlist (right), on the shared Home v2 panel band. Review-local preferences only;
// no playlist, save, entitlement or tracking service is called.
import { FONT, T, rr, coverRect, wrapLines, palette, hoverTip, panelSwitcher, isNarrow, narrowFramedScreens, NARROW,
  INNER, text, rowBackground, part, homeV2Chevron, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { twoLineBaselines } from './v2-panels.js';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, CENTRE as BAND_CENTRE, onTokens, SWITCHED } from './tokens.js';
import { state, cover, isPaid, signedIn, PLAYLISTS } from './data.js';
import { gameplay } from './gameplay.js';
import { homeV2State } from './screens-home-v2.js';
import { SEARCH_CATALOG, searchV2State, searchV2Scroll, rowsThatFit } from './screens-search-v2.js';
import { playlistById, previewImg } from './screens.js';
import { nextPlaylists } from './screens-next-home.js';
import { DIFFICULTY_NAMES, difficultyName } from './difficulty.js';

// The shared Home v2 panel band: the live centre between the bars (kit.layout.centre).
let TOP = 198, BOTTOM = 848;
onTokens(() => { TOP = SWITCHED.top; BOTTOM = SWITCHED.bottom; });
// Wide band: 420 | 620 | 420 with 30px gaps across the 1600 frame (x 40–1560).
const SIDE = 420, CENTRE = 620, SIDE_X = 800 - CENTRE / 2 - 30 - SIDE / 2;
const LANE_TIP = 'Lane changes need VR. A webcam can\'t follow you when you turn away.';
const MODES = [
  ['flow', 'Flow', 'Sweep through the notes in smooth arcs.'],
  ['boxing', 'Boxing', 'Jab, hook and uppercut to the beat.'],
  ['mixed', 'Mixed', 'Switches between Flow and Boxing within each song.'],
];
const modeInfo = m => MODES.find(x => x[0] === m) ?? MODES[0];
/** Review-local narrow-phone state: which single panel the common switcher shows. */
export const previewV2State = { narrowTab: 'workout', viewports: { modifiers: null, songs: null } };
// viewports: the live clip windows (design px) of the Modifiers and song lists, for E2E scroll probes.
const NARROW_TABS = [{ key: 'modifiers', label: 'Modifiers' }, { key: 'workout', label: 'Workout' }, { key: 'playlist', label: 'Playlist' }];
// Narrow phones frame one 600px panel, like Home v2 (camera tick in screens-home-v2.js).
narrowFramedScreens.add('home-v2-preview');

/** Same data source as Search, then every other review playlist by id. */
export function previewPlaylist(id) { return SEARCH_CATALOG.find(p => p.id === id) ?? nextPlaylists.find(p => p.id === id) ?? playlistById(id); }
// Free content (Derrick 08:06, binding): guests and free accounts get full Search, Library and song
// play; Flow is free. Only Boxing (and Mixed, which includes Boxing) and the gameplay modifiers are
// Pro; non-Pro sees the kit crown/lock there and plays the safe effective choice (Flow, no modifiers).
export const PAID_MODES = new Set(['boxing', 'mixed']);
export const effectiveMode = () => isPaid() || !PAID_MODES.has(state.prefs.mode) ? state.prefs.mode : 'flow';
// Theme rule (Derrick 09:04): a playlist's theme applies for everyone; only Premium can turn it off.
export const effectiveUseTheme = () => !isPaid() || state.prefs.useTheme !== false;

/** state.prefs.modifiers, kept in sync with the shared prefs.options (Options screen, gameplay). */
export function previewModifiers() {
  const pref = state.prefs;
  const o = pref.options ??= { obstaclesOff: false, oneHanded: false, seated: false };
  const m = pref.modifiers ??= { lane: 'off', obstacles: true, noBombs: false, oneHanded: false, seated: false, knees: true };
  if (!['off', '90', '360'].includes(m.lane)) m.lane = 'off';
  m.noBombs = Boolean(m.noBombs);
  // Knee strikes default On; independent of mode and lane changes (never auto-off or greyed).
  m.knees = m.knees !== false;
  // prefs.options stays the source of truth for the three choices it already owns.
  m.obstacles = !o.obstaclesOff; m.oneHanded = Boolean(o.oneHanded); m.seated = Boolean(o.seated);
  return m;
}
function writeModifiers(m) {
  const o = state.prefs.options;
  o.obstaclesOff = !m.obstacles; o.oneHanded = m.oneHanded; o.seated = m.seated;
}

// ---- Drawing helpers ------------------------------------------------------------------------
/** First candidate that fits max at this font (no ellipsis, so no overflow record). */
function choose(g, candidates, max, size, weight = 400) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  const t = candidates.find(c => g.measureText(c).width <= max) ?? candidates[candidates.length - 1];
  g.restore(); return t;
}
function fit(g, s, max, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  let t = String(s);
  if (g.measureText(t).width > max) {
    while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
    t = t.trimEnd() + '…';
  }
  g.restore(); return t;
}
/** Largest token size at which every string fits max (one size per group keeps rows consistent). */
function sizeFor(g, strings, max, sizes, weight = 700) {
  g.save();
  const size = sizes.find(sz => { g.font = `${weight} ${sz}px ${FONT}`; return strings.every(s => g.measureText(s).width <= max); }) ?? sizes[sizes.length - 1];
  g.restore(); return size;
}
let measureCtx = null;
const measure = () => (measureCtx ??= document.createElement('canvas').getContext('2d'));
function switchArt(g, x, y, on) {
  rr(g, x, y, 52, 30, 15);
  if (on) { g.fillStyle = palette.highlight; g.fill(); } else { g.strokeStyle = palette.disabled; g.lineWidth = strokeWidth(2); g.stroke(); }
  g.beginPath(); g.arc(on ? x + 37 : x + 15, y + 15, 10, 0, Math.PI * 2); g.fillStyle = on ? palette.panelFill : palette.disabled; g.fill();
}
// v2Centre: authored on the Home frame already, so the shell does not refit it.
const panel = (kit, name, x, w, draw) => part(kit, name, x, (TOP + BOTTOM) / 2, w, BOTTOM - TOP, draw, undefined, { v2Centre: true });
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  part(kit, name, x, y, w, h, draw, onSelect, { kind: 'plate', noMat: true, depth: 1.7, ...extra });
// Panel-local y (0 = band top) to design y.
const Y = local => TOP + local;
// Shared scroll chevrons sit on one line at the foot of Modifiers and the playlist (TARGET_MIN tall, TARGET_GAP
// above them, inside the panel's inner padding). Lists fill the room above them with as many whole rows as fit
// (Derrick Dec 7 18:46 rule 5); when every row fits down to the panel padding, the chevrons are hidden.
const ARROW_DX = 55; let ARROW_Y;

// ---- Left: Modifiers --------------------------------------------------------------------------
// Width 420 on the wide band; 600 alone on narrow phones (same 24px coloured-inner padding).
// Seven 88px rows, TARGET_GAP apart: as many as fit the clipped viewport above the chevrons (four on the 650 band), so
// every visible row is a whole live target. The chevrons page by a full view (rows 1–4, then 4–7) with the
// shared Search/preview tween, crop and edge fade.
// Row height stays the authored 88 (two lines inside the rounded outline); the gap is the live profile TARGET_GAP.
let MOD_VIEW, MOD_PITCH;
onTokens(() => { MOD_VIEW = { top: 98, rowH: 88, gap: TARGET_GAP }; MOD_PITCH = MOD_VIEW.rowH + MOD_VIEW.gap; });
/** Whole rows that fit below band-local `top`: all n when they reach the panel's inner padding without the
 * chevron line, otherwise as many as fit above the chevrons. */
function fitRows(top, n, rowH, gap) {
  const room = BOTTOM - INNER - Y(top), pitch = rowH + gap;
  if (n * pitch - gap <= room + 0.5) return n;
  return rowsThatFit(ARROW_Y - TARGET_MIN / 2 - TARGET_GAP - Y(top), pitch, gap);
}
function modifiersPanel(ctx, x, width = SIDE) {
  const { kit, menu } = ctx, { mover, motion } = searchV2Scroll;
  const m = previewModifiers(), webcam = state.input !== 'vr', inner = width - INNER * 2, locked = !isPaid();
  const out = [panel(kit, 'preview-modifiers', x, width, (g, W) => {
    text(g, 'Modifiers', INNER, 66, { size: H2, max: W - INNER * 2 });
  })];
  const rows = [
    ['lane90', 'Lane changes 90°', () => 'Turns left and right', () => m.lane === '90', () => { m.lane = m.lane === '90' ? 'off' : '90'; }, true],
    ['lane360', 'Lane changes 360°', () => 'Turns all the way round', () => m.lane === '360', () => { m.lane = m.lane === '360' ? 'off' : '360'; }, true],
    ['obstacles', 'Obstacles', () => m.obstacles ? 'Walls to duck and dodge' : 'Obstacles off', () => m.obstacles, () => { m.obstacles = !m.obstacles; }],
    ['nobombs', 'No Bombs', () => 'Skip the bombs in Flow', () => m.noBombs, () => { m.noBombs = !m.noBombs; }],
    ['onehanded', 'One-handed', () => 'Play with one arm', () => m.oneHanded, () => { m.oneHanded = !m.oneHanded; }],
    ['seated', 'Seated', () => 'Moves stay within reach', () => m.seated, () => { m.seated = !m.seated; }],
    ['knees', 'Knee strikes', () => m.knees ? 'Knee strikes in every song' : 'Knee strikes off', () => m.knees, () => { m.knees = !m.knees; }],
  ];
  // Labels share one size (body where it fits) and stop 16px before the switch.
  const labelMax = inner - 20 - 52 - 20 - 16;
  const labelSize = sizeFor(measure(), rows.map(r => r[1]), labelMax, [BODY, 34, 30, 28, TEXT_MIN]);
  const VISIBLE = fitRows(MOD_VIEW.top, rows.length, MOD_VIEW.rowH, MOD_VIEW.gap), viewH = VISIBLE * MOD_PITCH - MOD_VIEW.gap;
  const viewport = { x: x - inner / 2, y: Y(MOD_VIEW.top), w: inner, h: viewH }, places = [];
  previewV2State.viewports.modifiers = viewport;
  const rowY = i => viewport.y + MOD_VIEW.rowH / 2 + i * MOD_PITCH;
  const parts = rows.map(([key, label, sub, on, toggle, lane], i) => {
    const grey = Boolean(lane && webcam);
    const it = plate(kit, `preview-mod-${key}`, x, rowY(i), inner, MOD_VIEW.rowH, (g, W, H) => {
      const value = !grey && !locked && on();
      rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = value ? palette.text : palette.disabled; g.lineWidth = strokeWidth(2); g.stroke();
      text(g, label, 20, 40, { size: labelSize, max: labelMax });
      text(g, grey ? 'VR only' : sub(), 20, 72, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 40 });
      // Pro rows show the kit crown badge in the switch's corner instead of a switch.
      if (!locked) switchArt(g, W - 20 - 52, 16, value);
    }, () => {
      // Greyed, not disabled, on webcam: still hoverable for its reason; a press changes nothing.
      if (grey) return;
      toggle(); writeModifiers(m);
      (lane ? parts.slice(0, 2) : [it]).forEach(p => p.redraw());
    }, { fade: grey ? 0.5 : 1, baseFade: grey ? 0.5 : 1, greyed: grey, locked });
    if (grey) hoverTip(kit, it, LANE_TIP, { width: 560, height: 90 });
    places.push(mover(menu, it, viewport));
    return it;
  });
  const limit = () => Math.max(0, parts.length - VISIBLE);
  const list = motion(menu, out[0], limit, () => {},
    (value, busy) => places.forEach((place, i) => place(x, rowY(i - value), busy)));
  // One press pages a whole view (clamped), so the last rows are one press away.
  list.arrows = [homeV2Chevron(ctx, 'preview-modifiers-up', x - ARROW_DX, ARROW_Y, 'up', false, () => list.move(-VISIBLE)),
    homeV2Chevron(ctx, 'preview-modifiers-down', x + ARROW_DX, ARROW_Y, 'down', false, () => list.move(VISIBLE))];
  out.push(...parts, ...list.arrows);
  list.reset(0);
  return out;
}

// ---- Centre: Workout --------------------------------------------------------------------------
// Width 620 on the wide band; 600 alone on narrow phones. Targets are 75+ tall and 25+ apart.
function workoutPanel({ kit }, x, p, views, width = CENTRE) {
  const pref = state.prefs, o = pref.options, paid = isPaid(), inner = width - INNER * 2;
  const mode = () => effectiveMode();
  o.difficulty ??= 'auto';
  const out = [panel(kit, 'preview-workout', x, width, (g, W) => {
    text(g, 'Workout', INNER, 66, { size: H2, max: W - INNER * 2 });
  })];
  // Authored on the 650 band (Y below). The compact MOBILE band (kit 963bd68: 640–1024 wide screens, ~500 tall) packs
  // the same rows top-down, TARGET_GAP apart, slightly shorter (rows hD/hT/hP), without the mode note.
  const tight = BOTTOM - INNER < Y(561 + 59), hD = tight ? 84 : 90, hT = tight ? 92 : 100, hP = tight ? 86 : 118;
  const at = (authored, offset) => tight ? Y(80) + offset : Y(authored);
  const segW = (inner - TARGET_GAP * (MODES.length - 1)) / MODES.length;
  const segments = MODES.map(([mode, label], i) => plate(kit, `preview-mode-${mode}`, x - inner / 2 + segW / 2 + i * (segW + TARGET_GAP), at(125.5, TARGET_MIN / 2), segW, TARGET_MIN, (g, W, H) => {
    const on = effectiveMode() === mode, pro = !paid && PAID_MODES.has(mode);
    rr(g, 0, 0, W, H, H / 2); g.fillStyle = on ? palette.text : palette.rowFill; g.fill();
    // Pro modes leave the top-right corner to the kit crown badge.
    // One label size for all three modes (the narrowest Pro room sets it).
    const room = pro ? W - 76 : W - 24, size = sizeFor(g, MODES.map(m => m[1]), paid ? W - 24 : W - 76, [BODY, 34, 30, TEXT_MIN]);
    text(g, label, pro ? 24 + room / 2 : W / 2, H / 2 + size * 0.36, { size, align: 'center', color: on ? palette.panelFill : palette.text, max: room });
  }, () => {
    pref.mode = mode;
    segments.forEach(s => s.redraw()); note?.redraw(); views.playlist?.redraw();
  }, { depth: 1.69, locked: !paid && PAID_MODES.has(mode) }));
  // Two lines of body-minimum copy under the modes.
  const note = tight ? null : plate(kit, 'preview-mode-note', x, Y(212), inner, 70, (g, W) => {
    wrapLines(g, modeInfo(mode())[2], W, { size: TEXT_MIN, weight: 400 }).slice(0, 2)
      .forEach((line, i) => text(g, line, 0, 27 + i * 33, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W }));
  });
  const level = () => (o.difficulty !== 'auto' ? o.difficulty : null);
  // Tap steps Automatic → Easy, Medium, Hard, Expert, Expert+ → Automatic, for every account (only modes/modifiers are Pro).
  const difficulty = plate(kit, 'preview-difficulty', x, at(307, TARGET_MIN + TARGET_GAP + hD / 2), inner, hD, (g, W, H) => {
    rowBackground(g, W, H);
    // The dots keep a 16px gap (plus their 9px radius) before the widest value, Expert+ (critic r1 258).
    const lv = level(), valueW = 116, dotsX = W - INNER - valueW - 16 - 9 - 4 * 26;
    const labelMax = dotsX - 9 - 16 - INNER;
    text(g, 'Difficulty', INNER, H / 2 - 1, { size: sizeFor(g, ['Difficulty'], labelMax, [BODY, 34, 30]), max: labelMax });
    const sub = lv ? 'Fixed' : choose(g, ['Automatic · follows your score', 'Automatic · your score', 'Automatic'], labelMax, TEXT_MIN);
    text(g, sub, INNER, H / 2 + 31, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: labelMax });
    for (let k = 0; k < 5; k++) {
      g.beginPath(); g.arc(dotsX + k * 26, H / 2, 9, 0, Math.PI * 2);
      if (lv && k < lv) { g.fillStyle = palette.highlight; g.fill(); } else { g.strokeStyle = palette.disabled; g.lineWidth = strokeWidth(2); g.stroke(); }
    }
    // One value size for every name so Expert+ never ellipsises (Derrick Dec 7 18:46: names, not Level #).
    const valueSize = sizeFor(g, ['Auto', ...DIFFICULTY_NAMES], valueW, [30, 28, TEXT_MIN]);
    text(g, lv ? difficultyName(lv) : 'Auto', W - INNER, H / 2 + valueSize * 0.36, { size: valueSize, align: 'right', max: valueW });
  }, () => { o.difficulty = o.difficulty === 'auto' ? 1 : o.difficulty >= 5 ? 'auto' : o.difficulty + 1; difficulty.redraw(); });
  // The playlist theme in colour when on, grey when off. Guests/free: always ON and locked (kit crown,
  // Premium tip on press); Premium toggles it (Derrick 09:04).
  const themeLocked = !paid;
  const theme = plate(kit, 'preview-theme', x, at(427, TARGET_MIN + hD + 2 * TARGET_GAP + hT / 2), inner, hT, (g, W, H, it) => {
    rowBackground(g, W, H);
    const img = previewImg(p.theme, () => it.alive && !it.removing && it.redraw());
    g.save(); if (!effectiveUseTheme()) g.filter = 'grayscale(1)';
    coverRect(g, img, INNER - 8, (H - 72) / 2, 128, 72, 12); g.restore();
    const switchX = W - INNER - 52 - (themeLocked ? 40 : 0), left = 160, max = switchX - left - 16;
    text(g, 'Use Theme', left, H / 2 - 4, { size: sizeFor(g, ['Use Theme'], max, [BODY, 34, 30]), max });
    text(g, fit(g, p.themeName ?? 'Frutiger Aqua', max, TEXT_MIN, 400), left, H / 2 + 28, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max });
    switchArt(g, switchX, H / 2 - 15, effectiveUseTheme());
  }, () => { pref.useTheme = !pref.useTheme; theme.redraw(); }, { locked: themeLocked });
  if (themeLocked) hoverTip(kit, theme, 'Premium can turn off playlist themes', { width: 560, height: 90 });
  const fmt = n => n.toLocaleString('en-US');
  const progress = plate(kit, 'preview-progress', x, at(561, TARGET_MIN + hD + hT + 3 * TARGET_GAP + hP / 2), inner, hP, (g, W, H) => {
    rowBackground(g, W, H);
    if (!signedIn() || !p.last) {
      const title = signedIn() ? 'Not played yet' : 'Sign in to keep your progress';
      text(g, title, INNER, tight ? 38 : 50, { size: sizeFor(g, [title], W - 48, [BODY, 34, 30, TEXT_MIN]), max: W - 48 });
      const sub = choose(g, signedIn() ? ['Your last and best scores will appear here.', 'Your scores will appear here.'] : ['Guest workouts are not saved.'], W - 48, TEXT_MIN);
      text(g, sub, INNER, tight ? 70 : 88, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 48 });
      return;
    }
    [['Last', p.last], ['Best', p.best]].forEach(([label, r], i) => {
      const column = (W - INNER * 2) / 2, left = INNER + i * column, max = column - 16;
      // Tight: the label shares the score line ("LAST 46,800"), accuracy below.
      const lw = tight ? text(g, label.toUpperCase(), left, 40, { size: TEXT_MIN, color: palette.mutedText, max: max / 2 }) + 10 : 0;
      if (!tight) text(g, label.toUpperCase(), left, 34, { size: TEXT_MIN, color: palette.mutedText, max });
      text(g, fmt(r.score), left + lw, tight ? 40 : 74, { size: BODY, max: max - lw });
      text(g, fit(g, `${r.accuracy}% · ${r.when}`, max, TEXT_MIN, 400), left, tight ? 72 : 104, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max });
    });
  });
  out.push(...segments, ...(note ? [note] : []), difficulty, theme, progress);
  return out;
}

// ---- Right: the playlist (Search detail style) ------------------------------------------------
// Width 420 on the wide band; 600 alone on narrow phones. Title + bookmark, the length line,
// cover beside the Workout CTA, then TARGET_MIN song rows (as many as fit) that scroll by one row.
let SONG_VIEW, SONG_PITCH;
onTokens(() => { ARROW_Y = BOTTOM - INNER - TARGET_MIN / 2; SONG_VIEW = { top: 248, rowH: TARGET_MIN, gap: TARGET_GAP }; SONG_PITCH = SONG_VIEW.rowH + SONG_VIEW.gap; });
function playlistPanel(ctx, x, p, views, width = SIDE) {
  const { kit, menu, nav, params } = ctx, inner = width - INNER * 2, left = x - inner / 2, { mover, motion } = searchV2Scroll;
  const songs = p.songs, n = songs.length;
  const titleMax = inner - TARGET_MIN - 16;
  const owner = panel(kit, 'preview-playlist', x, width, (g, W) => {
    const size = sizeFor(g, [p.name], titleMax, [H2, H3, BODY, 34, 30]);
    text(g, fit(g, p.name, titleMax, size), INNER, 74, { size, max: titleMax });
    const meta = `${modeInfo(effectiveMode())[1]} · ${p.total} · ${n} song${n === 1 ? '' : 's'}`;
    text(g, fit(g, meta, W - 48, TEXT_MIN, 400), INNER, 128, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 48 });
    coverRect(g, cover(p.cover), INNER, 146, TARGET_MIN, TARGET_MIN, 14);
  });
  views.playlist = owner;
  const bookmark = plate(kit, 'preview-bookmark', x + inner / 2 - TARGET_MIN / 2, Y(61.5), TARGET_MIN, TARGET_MIN, (g, W, H) => {
    const saved = searchV2State.saved.has(p.id), cx = W / 2, cy = H / 2;
    g.beginPath(); g.moveTo(cx - 10, cy - 14); g.lineTo(cx + 10, cy - 14); g.lineTo(cx + 10, cy + 14); g.lineTo(cx, cy + 6); g.lineTo(cx - 10, cy + 14); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = strokeWidth(2.5); g.strokeStyle = saved ? palette.highlight : palette.text; g.stroke();
    if (saved) { g.fillStyle = palette.highlight; g.fill(); }
  }, () => {
    if (state.account === 'guest') { nav.go('signin', { from: 'home-v2-preview', fromParams: { ...params } }); return; }
    if (searchV2State.saved.has(p.id)) searchV2State.saved.delete(p.id); else searchV2State.saved.add(p.id);
    bookmark.redraw();
  }, { depth: 1.69 });
  hoverTip(kit, bookmark, () => searchV2State.saved.has(p.id) ? 'Remove bookmark' : 'Bookmark', { width: 300, height: 76 });
  const ctaW = inner - TARGET_MIN - 20;
  const cta = plate(kit, 'preview-workout-cta', x + inner / 2 - ctaW / 2, Y(183.5), ctaW, TARGET_MIN, (g, W, H) => {
    rr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.cta; g.fill();
    T(g, 'Workout', W / 2, H / 2 + BODY * 0.36, { size: BODY, color: palette.ctaText, align: 'center', max: W - 40 });
  }, () => { gameplay.start(p, effectiveMode()); nav.go('play', { id: p.id }); }, { depth: 1.69, disabled: !n });
  const out = [owner, bookmark, cta];
  const VISIBLE = fitRows(SONG_VIEW.top, n, SONG_VIEW.rowH, SONG_VIEW.gap);
  const viewport = { x: left, y: Y(SONG_VIEW.top), w: inner, h: VISIBLE * SONG_PITCH - SONG_VIEW.gap };
  previewV2State.viewports.songs = viewport;
  const rows = [], places = [];
  const rowY = i => viewport.y + SONG_VIEW.rowH / 2 + i * SONG_PITCH;
  const list = motion(menu, owner, () => Math.max(0, n - VISIBLE), () => {},
    (value, busy) => places.forEach((place, i) => place(x, rowY(i - value), busy)));
  songs.forEach((s, i) => {
    const row = plate(kit, `preview-song-${i}`, x, rowY(i), inner, SONG_VIEW.rowH, (g, W) => {
      const lenW = 76, max = W - lenW - 12, size = Math.min(30, BODY), [y1, y2] = twoLineBaselines(SONG_VIEW.rowH, size);
      text(g, fit(g, s.title, max, size), 0, y1, { size, max });
      text(g, fit(g, s.artist, max, TEXT_MIN, 400), 0, y2, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max });
      text(g, s.length, W, y1, { size: TEXT_MIN, weight: 400, align: 'right', max: lenW });
    });
    hoverTip(kit, row, `${s.title} · ${s.artist}`, { width: 480, height: 90 });
    rows.push(row); places.push(mover(menu, row, viewport));
  });
  list.arrows = [homeV2Chevron(ctx, 'preview-songs-up', x - ARROW_DX, ARROW_Y, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'preview-songs-down', x + ARROW_DX, ARROW_Y, 'down', false, () => list.move(1))];
  out.push(...rows, ...list.arrows);
  list.reset(0);
  return out;
}

function build(ctx) {
  const { params, menu } = ctx;
  // Footer highlight follows the panel this preview was opened from.
  homeV2State.panel = params.fromParams?.panel ?? 'home';
  searchV2Scroll.ensureTicker(menu);
  const p = previewPlaylist(params.id), views = {};
  if (isNarrow(menu)) {
    // Common mobile panel switcher (v2-common): preview-tabs-bg + preview-tab-<key>.
    // Only the selected panel is built, 600 wide at the centre position.
    if (!NARROW_TABS.some(t => t.key === previewV2State.narrowTab)) previewV2State.narrowTab = 'workout';
    const tab = previewV2State.narrowTab, { x, width } = NARROW;
    return [...panelSwitcher(ctx, { id: 'preview', tabs: NARROW_TABS, selected: tab, onSelect: key => { previewV2State.narrowTab = key; ctx.nav.refresh(); } }),
      ...(tab === 'modifiers' ? modifiersPanel(ctx, x, width) : tab === 'playlist' ? playlistPanel(ctx, x, p, views, width) : workoutPanel(ctx, x, p, views, width))];
  }
  return [...modifiersPanel(ctx, SIDE_X), ...workoutPanel(ctx, 800, p, views), ...playlistPanel(ctx, 1600 - SIDE_X, p, views)];
}
export const previewV2Screens = {
  'home-v2-preview': { build, back: p => [p.from ?? 'home-v2', p.fromParams ?? { panel: 'home' }] },
};
