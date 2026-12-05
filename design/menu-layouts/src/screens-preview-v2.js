// Home v2 Playlist preview: the pre-workout screen. Modifiers (left), Workout options (centre)
// and the playlist (right), on the shared Home v2 panel band. Review-local preferences only;
// no playlist, save, entitlement or tracking service is called.
import { FONT, T, rr, coverRect } from './kit.js';
import { state, cover, isPaid, signedIn, PLAYLISTS } from './data.js';
import { gameplay } from './gameplay.js';
import { homeV2State, homeV2Chevron } from './screens-home-v2.js';
import { SEARCH_CATALOG, searchV2State, searchV2Scroll } from './screens-search-v2.js';
import { playlistById, previewImg } from './screens.js';
import { hoverTip, panelSwitcher, isNarrow, narrowFramedScreens, NARROW } from './v2-common.js';
import { palette, fillPanel } from './palette.js';

const TOP = 198, BOTTOM = 848, INNER = 24; // Shared Home v2 panel band (650 tall, centred at y523).
const LANE_TIP = 'Lane changes need VR. A webcam can\'t follow you when you turn away.';
const MODES = [
  ['flow', 'Flow', 'Sweep through the notes in smooth arcs.'],
  ['boxing', 'Boxing', 'Jab, hook and uppercut to the beat.'],
  ['mixed', 'Mixed', 'Switches between Flow and Boxing within each song.'],
];
const modeInfo = m => MODES.find(x => x[0] === m) ?? MODES[0];
/** Review-local narrow-phone state: which single panel the common switcher shows. */
export const previewV2State = { narrowTab: 'workout' };
const NARROW_TABS = [{ key: 'modifiers', label: 'Modifiers' }, { key: 'workout', label: 'Workout' }, { key: 'playlist', label: 'Playlist' }];
// Narrow phones frame one 600px panel, like Home v2 (camera tick in screens-home-v2.js).
narrowFramedScreens.add('home-v2-preview');

/** Same data source as Search, then every other review playlist by id. */
export function previewPlaylist(id) { return SEARCH_CATALOG.find(p => p.id === id) ?? playlistById(id); }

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
const text = (g, s, x, y, opt = {}) => T(g, s, x, y, { color: palette.text, ...opt });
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
const divider = (g, y, W) => { g.fillStyle = palette.divider; g.fillRect(INNER, y, W - INNER * 2, 1.5); };
const rowBackground = (g, W, H) => { rr(g, 0, 0, W, H, 14); g.fillStyle = palette.rowFill; g.fill(); };
function switchArt(g, x, y, on) {
  rr(g, x, y, 52, 30, 15);
  if (on) { g.fillStyle = palette.highlight; g.fill(); } else { g.strokeStyle = palette.disabled; g.lineWidth = 2; g.stroke(); }
  g.beginPath(); g.arc(on ? x + 37 : x + 15, y + 15, 10, 0, Math.PI * 2); g.fillStyle = on ? palette.panelFill : palette.disabled; g.fill();
}
// v2Centre: authored on the Home frame already, so the shell does not refit it.
function panel(kit, name, x, w, draw) {
  return kit.add({ kind: 'panel', name, x, y: (TOP + BOTTOM) / 2, w, h: BOTTOM - TOP, depth: 1.8, v2Centre: true,
    draw: (g, W, H, it) => { fillPanel(g, W, H); draw?.(g, W, H, it); } });
}
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, draw, onSelect, ...extra });

// ---- Left: Modifiers --------------------------------------------------------------------------
// Width 360 on the wide band; 600 alone on narrow phones (same 24px coloured-inner padding).
// Seven rows: six 70px rows fit a clipped viewport above the chevrons; the list scrolls by one
// row with the shared Search/preview tween, crop and edge fade.
const MOD_VIEW = { y: 292, h: 460, rowH: 70, pitch: 78, visible: 6 };
function modifiersPanel(ctx, x, width = 360) {
  const { kit, menu } = ctx, { mover, motion } = searchV2Scroll;
  const m = previewModifiers(), webcam = state.input !== 'vr', inner = width - INNER * 2;
  const out = [panel(kit, 'preview-modifiers', x, width, (g, W) => {
    text(g, 'Modifiers', INNER, 48, { size: 25, max: W - 48 });
    text(g, 'Change how every song plays.', INNER, 76, { size: 15, weight: 400, color: palette.mutedText, max: W - 48 });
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
  const viewport = { x: x - inner / 2, y: MOD_VIEW.y, w: inner, h: MOD_VIEW.h }, places = [];
  const rowY = i => viewport.y + MOD_VIEW.rowH / 2 + i * MOD_VIEW.pitch;
  const parts = rows.map(([key, label, sub, on, toggle, lane], i) => {
    const grey = Boolean(lane && webcam);
    const it = plate(kit, `preview-mod-${key}`, x, rowY(i), inner, MOD_VIEW.rowH, (g, W, H) => {
      const value = !grey && on();
      rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = value ? palette.text : palette.disabled; g.lineWidth = 2; g.stroke();
      text(g, label, 20, 32, { size: 18, max: W - 104 });
      text(g, grey ? 'VR only' : sub(), 20, 54, { size: 14, weight: 400, color: palette.mutedText, max: W - 104 });
      switchArt(g, W - 20 - 52, H / 2 - 15, value);
    }, () => {
      // Greyed, not disabled, on webcam: still hoverable for its reason; a press changes nothing.
      if (grey) return;
      toggle(); writeModifiers(m);
      (lane ? parts.slice(0, 2) : [it]).forEach(p => p.redraw());
    }, { fade: grey ? 0.5 : 1, baseFade: grey ? 0.5 : 1, greyed: grey });
    if (grey) hoverTip(kit, it, LANE_TIP, { width: 460, height: 76 });
    places.push(mover(menu, it, viewport));
    return it;
  });
  const list = motion(menu, out[0], () => Math.max(0, parts.length - MOD_VIEW.visible), () => {},
    (value, busy) => places.forEach((place, i) => place(x, rowY(i - value), busy)));
  list.arrows = [homeV2Chevron(ctx, 'preview-modifiers-up', x - 36, 794, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'preview-modifiers-down', x + 36, 794, 'down', false, () => list.move(1))];
  out.push(...parts, ...list.arrows);
  list.reset(0);
  return out;
}

// ---- Centre: Workout --------------------------------------------------------------------------
// Width 760 on the wide band; 600 alone on narrow phones.
function workoutPanel({ kit }, x, p, views, width = 760) {
  const pref = state.prefs, o = pref.options, paid = isPaid(), inner = width - INNER * 2;
  o.difficulty ??= 'auto';
  const out = [panel(kit, 'preview-workout', x, width, (g, W) => {
    text(g, 'Workout', INNER, 48, { size: 25, max: W - 48 });
    text(g, 'GAME MODE', INNER, 96, { size: 15, color: palette.mutedText, max: W - 48 });
    rr(g, INNER, 116, W - INNER * 2, 56, 28); g.fillStyle = palette.rowFill; g.fill();
    divider(g, 236, W);
  })];
  const segW = inner / MODES.length;
  const segments = MODES.map(([mode, label], i) => plate(kit, `preview-mode-${mode}`, x + (i - 1) * segW, TOP + 144, segW, 56, (g, W, H) => {
    const on = pref.mode === mode;
    if (on) { rr(g, 3, 3, W - 6, H - 6, 25); g.fillStyle = palette.text; g.fill(); }
    text(g, label, W / 2, H / 2 + 7, { size: 19, align: 'center', color: on ? palette.panelFill : palette.text, max: W - 24 });
  }, () => {
    pref.mode = mode;
    segments.forEach(s => s.redraw()); note.redraw(); views.playlist?.redraw();
  }, { depth: 1.69 }));
  const note = plate(kit, 'preview-mode-note', x, TOP + 200, inner, 32, (g, W) =>
    text(g, modeInfo(pref.mode)[2], 0, 22, { size: 16, weight: 400, color: palette.mutedText, max: W }));
  const level = () => (paid && o.difficulty !== 'auto' ? o.difficulty : null);
  // Tap steps Automatic → Level 1…5 → Automatic. Free athletes always play Automatic (crowned).
  const difficulty = plate(kit, 'preview-difficulty', x, 494, inner, 84, (g, W, H) => {
    rowBackground(g, W, H);
    const lv = level();
    // Labels stop 12px before the first level dot (narrow rows are 552 wide, not 712).
    const labelMax = Math.min(300, W - 252 - 9 - 12 - INNER);
    text(g, 'Difficulty', INNER, 38, { size: 20, max: Math.min(280, labelMax) });
    const sub = lv ? 'Fixed level' : choose(g, ['Automatic · follows your athlete score', 'Automatic · follows your score', 'Automatic'], labelMax, 14);
    text(g, sub, INNER, 62, { size: 14, weight: 400, color: palette.mutedText, max: labelMax });
    for (let k = 0; k < 5; k++) {
      g.beginPath(); g.arc(W - 252 + k * 28, H / 2, 9, 0, Math.PI * 2);
      if (lv && k < lv) { g.fillStyle = palette.highlight; g.fill(); } else { g.strokeStyle = palette.disabled; g.lineWidth = 2; g.stroke(); }
    }
    if (paid) text(g, lv ? `Level ${lv}` : 'Auto', W - INNER, H / 2 + 6, { size: 18, align: 'right', max: 90 });
  }, () => { o.difficulty = o.difficulty === 'auto' ? 1 : o.difficulty >= 5 ? 'auto' : o.difficulty + 1; difficulty.redraw(); }, { locked: !paid });
  // The playlist theme in colour when on, grey when off. Crowned (Premium tip) for free athletes.
  const theme = plate(kit, 'preview-theme', x, 614, inner, 108, (g, W, H, it) => {
    rowBackground(g, W, H);
    const img = previewImg(p.theme, () => it.alive && !it.removing && it.redraw());
    g.save(); if (!pref.useTheme) g.filter = 'grayscale(1)';
    coverRect(g, img, INNER, 14, 144, 80, 12); g.restore();
    const switchX = W - INNER - 52 - (paid ? 0 : 40);
    text(g, 'Use Theme', 192, 48, { size: 20, max: switchX - 208 });
    text(g, p.themeName ?? 'Frutiger Aqua', 192, 74, { size: 15, weight: 400, color: palette.mutedText, max: switchX - 208 });
    switchArt(g, switchX, H / 2 - 15, pref.useTheme);
  }, () => { pref.useTheme = !pref.useTheme; theme.redraw(); }, { locked: !paid });
  const fmt = n => n.toLocaleString('en-US');
  const progress = plate(kit, 'preview-progress', x, 746, inner, 108, (g, W, H) => {
    rowBackground(g, W, H);
    if (!signedIn() || !p.last) {
      text(g, signedIn() ? 'Not played yet' : 'Sign in to keep your progress', INNER, 46, { size: 20, max: W - 48 });
      text(g, signedIn() ? 'Your last and best scores will appear here.' : 'Guest workouts are not saved.', INNER, 74, { size: 15, weight: 400, color: palette.mutedText, max: W - 48 });
      return;
    }
    [['Last', p.last], ['Best', p.best]].forEach(([label, r], i) => {
      const column = (W - INNER * 2) / 2, left = INNER + i * column, max = Math.min(260, column - 12);
      text(g, label.toUpperCase(), left, 32, { size: 14, color: palette.mutedText, max: Math.min(200, max) });
      text(g, fmt(r.score), left, 66, { size: 28, max: Math.min(200, max) });
      text(g, `${r.accuracy}% · ${r.when}`, left, 90, { size: 14, weight: 400, color: palette.mutedText, max });
    });
  });
  out.push(...segments, note, difficulty, theme, progress);
  return out;
}

// ---- Right: the playlist (Search detail style) ------------------------------------------------
// Width 360 on the wide band; 600 alone on narrow phones.
function playlistPanel(ctx, x, p, views, width = 360) {
  const { kit, menu, nav, params } = ctx, inner = width - INNER * 2, left = x - inner / 2, { mover, motion } = searchV2Scroll;
  const songs = p.songs, n = songs.length;
  const owner = panel(kit, 'preview-playlist', x, width, (g, W) => {
    text(g, fit(g, p.name, W - 48 - 52, 26), INNER, 48, { size: 26, max: W - 48 - 52 });
    coverRect(g, cover(p.cover), W / 2 - 70, 72, 140, 140, 16);
    text(g, `${modeInfo(state.prefs.mode)[1]} · ${p.total} · ${n} song${n === 1 ? '' : 's'}`, W / 2, 314, { size: 14, weight: 400, color: palette.mutedText, align: 'center', max: W - 48 });
    divider(g, 334, W); divider(g, 566, W);
  });
  views.playlist = owner;
  const bookmark = plate(kit, 'preview-bookmark', x + inner / 2 - 22, 244, 44, 44, (g, W, H) => {
    const saved = searchV2State.saved.has(p.id), cx = W / 2, cy = H / 2;
    g.beginPath(); g.moveTo(cx - 8, cy - 11); g.lineTo(cx + 8, cy - 11); g.lineTo(cx + 8, cy + 11); g.lineTo(cx, cy + 5); g.lineTo(cx - 8, cy + 11); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 2.2; g.strokeStyle = saved ? palette.highlight : palette.text; g.stroke();
    if (saved) { g.fillStyle = palette.highlight; g.fill(); }
  }, () => {
    if (state.account === 'guest') { nav.go('signin', { from: 'home-v2-preview', fromParams: { ...params } }); return; }
    if (searchV2State.saved.has(p.id)) searchV2State.saved.delete(p.id); else searchV2State.saved.add(p.id);
    bookmark.redraw();
  }, { depth: 1.69 });
  hoverTip(kit, bookmark, () => searchV2State.saved.has(p.id) ? 'Remove bookmark' : 'Bookmark', { width: 200, height: 52 });
  const locked = Boolean(!p.free && !isPaid() && PLAYLISTS[p.id] && p.id !== 'daily');
  const cta = plate(kit, 'preview-workout-cta', x, 454, inner, 60, (g, W, H) => {
    rr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.cta; g.fill();
    T(g, 'Workout', W / 2, H / 2 + 9, { size: 25, color: palette.ctaText, align: 'center', max: W - 40 });
  }, () => { gameplay.start(p, state.prefs.mode); nav.go('play', { id: p.id }); }, { depth: 1.69, disabled: !n, locked });
  const out = [owner, bookmark, cta];
  const viewport = { x: left, y: 536, w: inner, h: 222 };
  const rows = [], places = [];
  // Four 48px rows fit the viewport; longer playlists scroll by one row.
  const list = motion(menu, owner, () => Math.max(0, n - 4), () => {},
    (value, busy) => places.forEach((place, i) => place(x, viewport.y + 24 + (i - value) * 58, busy)));
  songs.forEach((s, i) => {
    const row = plate(kit, `preview-song-${i}`, x, viewport.y + 24 + i * 58, inner, 48, (g, W) => {
      text(g, fit(g, s.title, W - 64, 17), 0, 18, { size: 17, max: W - 64 });
      text(g, fit(g, s.artist, W - 64, 13, 400), 0, 38, { size: 13, weight: 400, color: palette.mutedText, max: W - 64 });
      text(g, s.length, W, 18, { size: 15, weight: 400, align: 'right', max: 56 });
    });
    hoverTip(kit, row, `${s.title} · ${s.artist}`, { width: 320, height: 56 });
    rows.push(row); places.push(mover(menu, row, viewport));
  });
  list.arrows = [homeV2Chevron(ctx, 'preview-songs-up', x - 36, 794, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'preview-songs-down', x + 36, 794, 'down', false, () => list.move(1))];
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
  return [...modifiersPanel(ctx, 220), ...workoutPanel(ctx, 800, p, views), ...playlistPanel(ctx, 1380, p, views)];
}
export const previewV2Screens = {
  'home-v2-preview': { build, back: p => [p.from ?? 'home-v2', p.fromParams ?? { panel: 'home' }] },
};
