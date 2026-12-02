// Gameplay HUD panel: layout proposal mock, revision 3 (Bead aerobeat-web-assembly-3r8t.4). NOT game code.
// Revision 3 (Derrick, 2026-12-02, via the Coordinator; .plans/2026-12-01-athlete-score.md,
// "Gameplay panel review, revision 3"):
//   - flat (2D and webcam): never inside the gameplay area. A small card at the top right, outside the
//     playfield: song score, combo multiplier, progress, the level (5 dots) and one Pause button;
//   - phone portrait: the same card across the top; no bottom icon row;
//   - Pause opens the full panel front and centre with every option (Resume, Restart song, Next song,
//     Calibrate, Volume, Full screen, Exit workout; in VR Recenter and Exit VR instead of Full screen).
//     The options work only while paused; small screens get a condensed paused panel, centred;
//   - VR: the world panel stays at the lower left with one Pause button; paused, the panel comes to
//     the front and centre.
// The pause design follows the menu layouts mock (design/menu-layouts, branch menu-layouts 81e29d4,
// src/gameplay.js buildPlaying/buildPaused): playing, one wide "Pause workout" pill (VR panel); paused,
// a panel front and centre with the playlist, the song's timeline and volume on the left and a column
// of icon-and-label pills on the right (Resume the accent), with the same part names (hud-pause,
// pause-resume, ..., pause-quit). Its lower-left flat placement and its stand-in highway are not used:
// flat play is the approved top-right card, and the playfield is the real renderer's. Every button does something: Pause/Resume, Restart
// song, Next song and Exit workout change the demo's state; Volume drives a real Web Audio gain (a
// short tick at the new level); Full screen uses the Fullscreen API; Exit VR ends the WebXR session;
// Calibrate and Recenter show a "Demo" note (the game's calibration and recentring are not wired here).
//
// The shared menu runtime runs the real theme (sky, place, surroundings), hidden as during gameplay
// (menu.setHidden(true)). On top of it this page draws the playfield (AeroBeat's real gameplay GLBs,
// placed by the renderer's own scene model) and the panel, drawn per theme:
//   frutiger-aero: the theme's frosted panel glass (FS_PANEL) and its Aero icon buttons
//     (aeroIconButton from @aerobeat/theme-frutiger-aero/parts);
//   frutiger-aqua: the theme's own clear glass slab around a white mat, glass bubbles as buttons.
//
// Query: ?theme=aero|aqua &mode=2d|vr|closeup &state=playing|paused|stepup|results
//        &focus=auto|idle|on &layout=auto|full|compact &set=vr (close-up of the VR panel) &ui=0
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '../../../src/menu/index.js';
import { buildGameplaySceneModel, defaultRendererThemeTokens, defaultRendererTuning } from '../../../../aerobeat-web-renderer/src/gameplay-scene-model.js';
import { gameplayAssets, gameplayAssetReleaseVersion, gameplayAssetMaterialRole } from '../../../../aerobeat-web-renderer/src/gameplay-assets.js';
import { rr, makeCanvas } from './draw.js';

const q = new URLSearchParams(location.search);
const THEME = q.get('theme') === 'aqua' ? 'aqua' : 'aero';
const MODE = ['vr', 'closeup'].includes(q.get('mode')) ? q.get('mode') : '2d';
let STATE = ['paused', 'stepup', 'results'].includes(q.get('state')) ? q.get('state') : 'playing';
let FOCUS = ['idle', 'on'].includes(q.get('focus')) ? q.get('focus') : 'auto';
const LAYOUT_Q = q.get('layout') ?? 'auto';
const SET_Q = q.get('set') === 'vr' ? 'vr' : null;
const DEG = Math.PI / 180;
const BASE = new URL('./', document.baseURI);
const meta = (n, d) => document.querySelector(`meta[name="${n}"]`)?.content ?? d;

// Theme modules are separate chunks (each loads its own sky, fonts and art next to the page).
const theme = THEME === 'aqua' ? (await import('./aqua.js')) : (await import('./aero.js'));
const { FONT, C } = theme;

// ---------------------------------------------------------------------------------------------
// Sample data: playlist "Morning Mix", song 2 of 4 at 45%, level 3 of 5, live song score + combo.
// The athlete score is not shown during play; its change shows on the results card.
// ---------------------------------------------------------------------------------------------
const DATA = {
  playlist: 'Morning Mix', current: 1, progress: 0.45, level: 3, levels: 5, volume: 7,
  songScore: 12480, combo: 8, maxCombo: 24, levelReached: 4, athlete: { before: 47, after: 49 }, endedEarly: false,
  songs: [
    { title: 'Numb', artist: 'Linkin Park', dur: '3:07', cover: 'map-linkin-park-2.jpg' },
    { title: 'Reach for the Stars', artist: 'Sonic Colors', dur: '3:38', cover: 'map-sonic-18.jpg' },
    { title: 'Home Town', artist: 'Akari Kaida', dur: '2:51', cover: 'map-Mega Man-3.jpg' },
    { title: 'Castle of Glass', artist: 'Linkin Park', dur: '3:25', cover: 'map-linkin-park-12.jpg' },
  ],
};
const fmt = (n) => n.toLocaleString('en-US');
const secs = (s) => { const [m, x] = s.split(':').map(Number); return m * 60 + x; };
const clock = (t) => { t = Math.floor(t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const song = () => DATA.songs[DATA.current];
const atTime = () => `${clock(DATA.progress * secs(song().dur))} / ${song().dur}`;
/** A "Demo" note on the paused panel after an action the mock does not really perform. */
let NOTE = null;
const LOG = [];

// ---------------------------------------------------------------------------------------------
// Menu runtime + theme (hidden, as during gameplay)
// ---------------------------------------------------------------------------------------------
const coversBase = new URL(meta('aerobeat-covers', 'content/covers/'), BASE);
const canvasEl = document.getElementById('c');
const menu = await createMenu({
  pc, canvas: canvasEl, theme: theme.default, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path.replace(/^covers\//, ''), coversBase).href,
});
mountVrButton(menu);
menu.setHidden(true);
const ctx = menu.context;
const app = ctx.app;
globalThis.__faProbe?.freeze(true);
await theme.ready?.(ctx);
const covers = await Promise.all(DATA.songs.map((s) => ctx.loadImage(new URL(s.cover, coversBase).href)));

// ---------------------------------------------------------------------------------------------
// Layouts (design px).
//   card          flat play (desktop, phone landscape: top right; phone portrait: across the top)
//   full          VR play (lower left, one Pause button) and the results card
//   pause         the paused panel, front and centre (desktop and VR)
//   pauseCompact  the condensed paused panel, centred (small screens)
//   compact       the results card on small screens
// ---------------------------------------------------------------------------------------------
/** Pause options as in the menu layouts mock: [part name, glyph kind, label]. Next song is added (revision 3). */
const OPT = {
  resume: ['pause-resume', 'resume', 'Resume'], restart: ['pause-restart', 'restart', 'Restart song'], next: ['pause-next', 'next', 'Next song'],
  calibrate: ['pause-calibrate', 'calibrate', 'Calibrate'], fullscreen: ['pause-fullscreen', 'fullscreen', 'Fullscreen'],
  recenter: ['pause-recenter', 'recenter', 'Recenter'], exitvr: ['pause-exitvr', 'exitvr', 'Exit VR'], quit: ['pause-quit', 'exitWorkout', 'Exit workout'],
};
const PAUSE_OPTIONS = { '2d': ['resume', 'restart', 'next', 'calibrate', 'fullscreen', 'quit'], vr: ['resume', 'restart', 'next', 'calibrate', 'recenter', 'exitvr', 'quit'] };
function layout(variant, set) {
  if (variant === 'card') return { variant, set, W: 380, H: 160, P: 18 };
  if (variant === 'full') return { variant, set, W: set === 'vr' ? 560 : 452, P: 26, H: 506, TILE: 62, btnY: 382, pauseY: 396 };
  // paused: the left column (playlist, timeline, volume) is LW wide; the option pills stand in a column on the right
  if (variant === 'pause') return { variant, set, W: 800, P: 26, H: 528, LW: 512, volY: 392, noteY: 476,
    pills: { x: 512, w: 262, y: 78, h: set === 'vr' ? 54 : 62, gap: set === 'vr' ? 8 : 14, size: 19 } };
  if (variant === 'pauseCompact') return { variant, set, W: 374, P: 16, H: 388, LW: 374, volY: 140, noteY: 199,
    pills: { cols: 2, y: 208, w: 165, h: 44, gap: 9, size: 15 } };
  return { variant: 'compact', set, W: 374, P: 16, H: 226, TILE: 50, btnY: 126 };
}

// ---------------------------------------------------------------------------------------------
// Canvas helpers. Every label is measured as it is drawn (REC) for the text-overflow check:
// a label that had to be cut, that leaves its panel or its button, or that overlaps another fails.
// ---------------------------------------------------------------------------------------------
let REC = null;
function text(g, s, x, y, { size = 18, weight = 700, color = C.ink, align = 'left', max = 9999, shadow = theme.TEXT_SHADOW, rec = true } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${FONT}`;
  let t = s;
  if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 5; g.shadowOffsetY = 1.2; }
  g.fillText(t, x, y);
  const w = g.measureText(t).width;
  g.restore();
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  if (rec && REC) REC.texts.push({ s, x0, x1: x0 + w, y0: y - size * 0.8, y1: y + size * 0.22, cut: t !== s });
  return w;
}
/** The theme's chip (pill with text); `id` makes it a button. */
function chip(g, s, x, y, o = {}) {
  const size = o.size ?? 14, w = theme.chip(g, s, x, y, o), h = Math.round(size * 1.6), left = o.align === 'right' ? x - w : x;
  if (REC) {
    REC.texts.push({ s, x0: left, x1: left + w, y0: y, y1: y + h, cut: false });
    if (o.id) REC.hits.push({ id: o.id, x0: left - 5, x1: left + w + 5, y0: y - 6, y1: y + h + 6, cx: left + w / 2, cy: y + h / 2 });
  }
  return w;
}
function cover(g, img, x, y, s, r) {
  g.save(); rr(g, x, y, s, s, r); g.clip();
  if (img) { const k = Math.max(s / img.width, s / img.height); g.drawImage(img, x + (s - img.width * k) / 2, y + (s - img.height * k) / 2, img.width * k, img.height * k); }
  else { g.fillStyle = '#7FB6E8'; g.fillRect(x, y, s, s); }
  g.restore();
}
/** One button: the theme's icon button (aero) or a label under a glass bubble (aqua, buildPanel). */
function button(g, id, kind, label, cx, top, tile, cw, ls, accent = false) {
  let base;
  if (theme.button) base = theme.button(g, kind, cx, top, tile, label, ls, accent).label.y;
  else {
    // aqua: a 3D glass bubble (radius 0.52 tile, drawn by buildPanel, in front of the mat) with the label under it; the bubble
    // (with its perspective bulge) is recorded too, so a label that runs into it fails the check
    // visible extent: the sphere, its glass rim and the parallax of a bubble standing in front of the mat
    const R = tile * 0.7; REC.texts.push({ s: `(${kind} bubble)`, x0: cx - R, x1: cx + R, y0: top + tile / 2 - R, y1: top + tile / 2 + R, cut: false });
    base = top + tile * 1.34 + ls; text(g, label, cx, base, { size: ls, weight: 700, align: 'center', rec: false });
  }
  g.save(); g.font = `700 ${ls}px ${FONT}`; const w = g.measureText(label).width; g.restore();
  REC.texts.push({ s: label, x0: cx - w / 2, x1: cx + w / 2, y0: base - ls * 0.8, y1: base + ls * 0.22, cut: false, cell: [cx - cw / 2, cx + cw / 2] });
  REC.hits.push({ id, kind, accent, button: true, cx, cy: top + tile / 2, tile, x0: cx - cw / 2 + 2, x1: cx + cw / 2 - 2, y0: top - 6, y1: base + 6 });
}
/**
 * A pill button (the menu layouts mock's pause options): the theme draws the pill and the icon, the
 * label sits beside the icon, the pair centred, as in the mock's kit pill.
 */
function pill(g, id, kind, label, x, y, w, h, size, accent = false) {
  theme.pill(g, x, y, w, h, accent);
  g.save(); g.font = `700 ${size}px ${FONT}`; const tw = g.measureText(label).width; g.restore();
  const iw = h * 0.62, gap = 10, x0 = x + (w - tw - iw - gap) / 2;
  theme.pillIcon(g, kind, x0 + iw / 2, y + h / 2, iw, accent);
  text(g, label, x0 + iw + gap, y + h / 2 + size * 0.36, { size, color: C.pillInk ?? C.ink });
  REC.texts.push({ s: `(${id} icon)`, x0: x0, x1: x0 + iw, y0: y + h / 2 - iw / 2, y1: y + h / 2 + iw / 2, cut: false });
  const t = REC.texts[REC.texts.length - 2]; t.cell = [x, x + w];
  REC.hits.push({ id, kind, accent, pill: true, cx: x + w / 2, cy: y + h / 2, x0: x, x1: x + w, y0: y, y1: y + h });
}
/** The pause options: one column on the right (desktop, VR) or two columns under the song (small screens). */
function pills(g, L) {
  const P = L.pills, list = PAUSE_OPTIONS[L.set];
  list.forEach((o, i) => {
    const [id, kind, label] = OPT[o];
    if (P.cols === 2) {
      const col = i % 2, row = Math.floor(i / 2), x = L.P + col * (P.w + (L.W - 2 * L.P - 2 * P.w));
      pill(g, id, kind, label, x, P.y + row * (P.h + P.gap), P.w, P.h, P.size, o === 'resume');
    } else pill(g, id, kind, label, P.x, P.y + i * (P.h + P.gap), P.w, P.h, P.size, o === 'resume');
  });
}
function buttonRow(g, L, list, ls) {
  const cw = (L.W - 2 * L.P) / Math.max(list.length, 4), x0 = L.W / 2 - cw * list.length / 2;
  list.forEach(([id, kind, label], i) => button(g, id, kind, label, x0 + cw * (i + 0.5), L.btnY, L.TILE, cw, ls, kind === 'next'));
}

// ---------------------------------------------------------------------------------------------
// Panel content: one painter for both themes. The theme supplies colours, the frost patch (aero:
// a denser frost behind text) or mat (aqua: the theme's white mat), chips, level steps and buttons.
// ---------------------------------------------------------------------------------------------
function scoreCombo(g, right, base, size) {
  // the song's score and the combo multiplier
  const cw = chip(g, `x${DATA.combo}`, right, base - size * 0.92, { size: size * 0.6, align: 'right' });
  text(g, fmt(DATA.songScore), right - cw - 10, base, { size, align: 'right' });
}
function header(g, L, state, base, size, title = DATA.playlist) {
  const tw = text(g, title, L.P, base, { size, max: L.W * 0.45 });
  if (state === 'paused') chip(g, 'Paused', L.P + tw + 10, base - size * 0.72, { size: Math.max(11, size * 0.52), gold: true });
  scoreCombo(g, L.W - L.P, base, size);
}
function levelSteps(g, x0, cy, state, dx = 24, r = 8) {
  for (let k = 0; k < DATA.levels; k++) theme.step(g, x0 + k * dx, cy, r, k < DATA.level, state === 'stepup' && k === DATA.level - 1);
  if (state === 'stepup') chip(g, 'Level up', x0 + (DATA.levels - 1) * dx + 18, cy - 11, { size: 12, gold: true });
}
function timeline(g, x, y, w, state) { theme.timeline(g, x, y, w, 10, DATA.progress, state === 'playing' || state === 'stepup'); }
function volumeRow(g, L, y, size, seg) {
  const { LW: W, P } = L;
  theme.patch(g, P - 8, y + 2, W - 2 * P + 16, 44, 14);
  let x = P + text(g, 'Volume', P, y + 29, { size }) + 16;
  x += chip(g, '−', x, y + 11, { size: 15, id: 'vol-down' }) + 10;
  for (let k = 0; k < 10; k++) { rr(g, x + k * (seg + 4), y + 14, seg, 18, 4); g.fillStyle = k < DATA.volume ? C.ink : 'rgba(110,130,150,0.32)'; g.fill(); }
  x += 10 * (seg + 4) + 6;
  chip(g, '+', x, y + 11, { size: 15, id: 'vol-up' });
  text(g, `${DATA.volume * 10}%`, W - P, y + 29, { size, weight: 600, color: C.soft, align: 'right' });
}
function note(g, L, y, size) { if (NOTE) text(g, NOTE, L.LW / 2, y, { size, weight: 700, color: C.accentInk, align: 'center', max: L.LW - 2 * L.P }); }

/** The playlist rows of the full panel: 4 rows from y 78, the current song's row tall (timeline, level). */
function rowsFull(g, L, state, W = L.W) {
  const { P } = L;
  const T = (s, x, y, o) => text(g, s, x, y, o);
  theme.patch(g, P - 8, 76, W - 2 * P + 16, 292, 16);
  const first = Math.max(0, Math.min(DATA.current - 1, DATA.songs.length - 4));
  let y = 78;
  for (let i = first; i < first + 4; i++) {
    const s = DATA.songs[i];
    if (i !== DATA.current) {
      const done = i < DATA.current;
      if (done) theme.tick(g, P + 12, y + 22); else T(String(i + 1), P + 12, y + 28, { size: 15, color: C.soft, align: 'center' });
      cover(g, covers[i], P + 32, y + 7, 30, 7);
      T(s.title, P + 74, y + 21, { size: 17, color: done ? C.soft : C.ink, max: W - 2 * P - 130 });
      T(s.artist, P + 74, y + 38, { size: 12.5, weight: 600, color: C.soft, max: W - 2 * P - 130 });
      T(s.dur, W - P - 4, y + 28, { size: 14, weight: 600, color: C.soft, align: 'right' });
      y += 50;
    } else {
      theme.activeRow(g, P - 6, y, W - 2 * P + 12, 138);
      cover(g, covers[i], P + 8, y + 12, 56, 10);
      T(s.title, P + 76, y + 36, { size: 21, max: W - 2 * P - 90 });
      T(s.artist, P + 76, y + 58, { size: 14, weight: 600, color: C.soft, max: W - 2 * P - 90 });
      timeline(g, P + 8, y + 80, W - 2 * P - 16, state);
      T('Level', P + 8, y + 122, { size: 14, weight: 600, color: C.soft });
      levelSteps(g, P + 66, y + 117, state);
      T(atTime(), W - P - 8, y + 122, { size: 14, weight: 600, color: C.soft, align: 'right' });
      y += 144;
    }
  }
}

/** Flat play: the card. Score, combo, progress, level and the one Pause button. */
function paintCard(g, L, state) {
  const { W, P, H } = L;
  theme.patch(g, 8, 8, W - 16, H - 16, 18);
  const sw = text(g, fmt(DATA.songScore), P, 52, { size: 32 });
  chip(g, `x${DATA.combo}`, P + sw + 10, 29, { size: 15 });
  button(g, 'hud-pause', 'pause', 'Pause', W - P - 40, 14, 56, 84, 13);
  timeline(g, P, 106, W - 2 * P, state);
  text(g, 'Level', P, 148, { size: 14, weight: 600, color: C.soft });
  levelSteps(g, P + 56, 143, state, 22, 7);
  text(g, atTime(), W - P, 148, { size: 14, weight: 600, color: C.soft, align: 'right' });
}
/** VR play: the playlist panel with one Pause button; also the results card. */
function paintFull(g, L, state) {
  if (state === 'results') return paintResultsFull(g, L);
  theme.patch(g, L.P - 8, 12, L.W - 2 * L.P + 16, 54, 16);
  header(g, L, state, 48, 25);
  rowsFull(g, L, state);
  // one large button under the playlist, as in the menu layouts mock: Pause workout (the panel's width, 74 tall)
  pill(g, 'hud-pause', 'pause', 'Pause workout', L.P, L.pauseY, L.W - 2 * L.P, 74, 26);
}
/** Paused, front and centre: the playlist, volume and every option. */
function paintPause(g, L) {
  theme.patch(g, L.P - 8, 12, L.W - 2 * L.P + 16, 54, 16);
  header(g, L, 'paused', 48, 25);
  rowsFull(g, L, 'paused', L.LW);
  volumeRow(g, L, L.volY, 15, 14);
  note(g, L, L.noteY, 13);
  pills(g, L);
}
/** Paused on a small screen: the current song, volume and every option, condensed. */
function paintPauseCompact(g, L) {
  const { W, P } = L, s = song();
  theme.patch(g, 8, 8, W - 16, 132, 14);
  header(g, L, 'paused', 34, 18);
  cover(g, covers[DATA.current], P, 46, 40, 8);
  text(g, s.title, P + 50, 64, { size: 16, max: W - 2 * P - 50 });
  text(g, s.artist, P + 50, 81, { size: 12.5, weight: 600, color: C.soft, max: W - 2 * P - 50 });
  timeline(g, P, 96, W - 2 * P, 'paused');
  text(g, 'Level', P, 130, { size: 13, weight: 600, color: C.soft });
  levelSteps(g, P + 50, 125, 'paused', 21, 7);
  text(g, atTime(), W - P, 130, { size: 13, weight: 600, color: C.soft, align: 'right' });
  volumeRow(g, L, L.volY, 14, 11);
  note(g, L, L.noteY, 12);
  pills(g, L);
}
function paintResultsFull(g, L) {
  const { W, P } = L, s = song();
  const T = (t, x, y, o) => text(g, t, x, y, o);
  theme.patch(g, P - 8, 12, W - 2 * P + 16, 54, 16);
  header(g, L, 'results', 48, 25, DATA.endedEarly ? 'Workout ended' : 'Song complete');
  theme.patch(g, P - 8, 78, W - 2 * P + 16, 288, 16);
  cover(g, covers[DATA.current], P + 4, 92, 64, 10);
  T(s.title, P + 82, 118, { size: 21, max: W - 2 * P - 90 });
  T(s.artist, P + 82, 142, { size: 14, weight: 600, color: C.soft });
  const line = (label, value, y) => { T(label, P + 4, y, { size: 16, weight: 600, color: C.soft }); T(value, W - P - 4, y, { size: 18, align: 'right' }); };
  line('Song score', fmt(DATA.songScore), 190);
  line('Best combo', `x${DATA.maxCombo}`, 220);
  line('Level reached', `${DATA.levelReached} of ${DATA.levels}`, 250);
  // the athlete score change: the only place it shows around a song
  theme.activeRow(g, P - 6, 270, W - 2 * P + 12, 88);
  T('Athlete score', P + 10, 302, { size: 16, weight: 600, color: C.soft });
  T(`${DATA.athlete.before}  →  ${DATA.athlete.after}`, P + 10, 342, { size: 32 });
  chip(g, `+${DATA.athlete.after - DATA.athlete.before}`, W - P - 12, 300, { size: 22, gold: true, align: 'right' });
  buttonRow(g, L, [['next', 'next', 'Next song'], ['replay', 'replay', 'Replay']], 13.5);
}
function paintResultsCompact(g, L) {
  const { W, P } = L;
  theme.patch(g, P - 8, 8, W - 2 * P + 16, 110, 14);
  header(g, L, 'results', 32, 18, DATA.endedEarly ? 'Workout ended' : 'Song complete');
  text(g, 'Athlete score', P, 70, { size: 14, weight: 600, color: C.soft });
  text(g, `${DATA.athlete.before}  →  ${DATA.athlete.after}`, P, 102, { size: 26 });
  chip(g, `+${DATA.athlete.after - DATA.athlete.before}`, W - P, 78, { size: 18, gold: true, align: 'right' });
  buttonRow(g, L, [['next', 'next', 'Next song'], ['replay', 'replay', 'Replay']], 12);
}
const PAINT = { card: paintCard, full: paintFull, pause: paintPause, pauseCompact: paintPauseCompact, compact: paintResultsCompact };
function paint(L, state) {
  const rec = { texts: [], hits: [], W: L.W, H: L.H };
  REC = rec;
  const canvas = makeCanvas(L.W, L.H, (g) => { theme.mat?.(g, L); PAINT[L.variant](g, L, state); });
  REC = null;
  return { canvas, rec };
}
/** The text-overflow check for one painted panel: [] when every label fits. */
function overflowOf(rec) {
  const bad = [], r = (v) => Math.round(v);
  for (const t of rec.texts) {
    if (t.cut) bad.push(`cut: "${t.s}"`);
    if (t.x0 < 4 || t.x1 > rec.W - 4 || t.y0 < 2 || t.y1 > rec.H - 2) bad.push(`outside the panel: "${t.s}" (${r(t.x0)}..${r(t.x1)}, ${r(t.y0)}..${r(t.y1)} in ${rec.W}x${rec.H})`);
    if (t.cell && (t.x0 < t.cell[0] + 2 || t.x1 > t.cell[1] - 2)) bad.push(`wider than its button: "${t.s}" (${r(t.x1 - t.x0)} px in a ${r(t.cell[1] - t.cell[0])} px cell)`);
  }
  for (let i = 0; i < rec.texts.length; i++) for (let j = i + 1; j < rec.texts.length; j++) {
    const a = rec.texts[i], b = rec.texts[j];
    if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) bad.push(`overlap: "${a.s}" / "${b.s}"`);
  }
  return bad;
}

// ---------------------------------------------------------------------------------------------
// The playfield: AeroBeat's real gameplay GLBs at the renderer's own scene-model positions
// ---------------------------------------------------------------------------------------------
const gpScene = theme.gameplay;   // { noteColors: {left, right}, playfieldColor }
const containers = {};
let gameplayLayer = null, hudLayer = null;
// Gameplay draws after the theme world on its own layer (depth cleared, as the renderer's gameplay
// layers sit after the host world); the panel draws last, over everything.
function ensureLayers() {
  if (!hudLayer) {
    gameplayLayer = new pc.Layer({ name: 'Gameplay', opaqueSortMode: pc.SORTMODE_MATERIALMESH, transparentSortMode: pc.SORTMODE_BACK2FRONT });
    gameplayLayer.clearDepthBuffer = true;
    hudLayer = new pc.Layer({ name: 'Hud', opaqueSortMode: pc.SORTMODE_MANUAL, transparentSortMode: pc.SORTMODE_MANUAL });
    hudLayer.clearDepthBuffer = true;
    app.scene.layers.push(gameplayLayer); app.scene.layers.push(hudLayer);
    ctx.camera.camera.layers = [...ctx.camera.camera.layers, gameplayLayer.id, hudLayer.id];
  }
  return { gameplay: gameplayLayer, hud: hudLayer };
}
async function loadGlb(id) {
  const a = gameplayAssets.find((x) => x.id === id);
  const url = new URL(`${gameplayAssetReleaseVersion}/${a.path}`, new URL(meta('aerobeat-gameplay-assets', 'assets/gameplay/'), BASE)).href;
  return new Promise((ok, fail) => app.assets.loadFromUrl(url, 'container', (err, asset) => (err ? fail(new Error(`${id}: ${err}`)) : ok(asset.resource))));
}
const hex3 = (h) => { const c = new pc.Color(); c.fromString(h); return c; };
function instance(id, parent, { color = null, alpha = 1, order = 20 } = {}) {
  const e = containers[id].instantiateRenderEntity({ castShadows: false, receiveShadows: false });
  parent.addChild(e);
  for (const r of e.findComponents('render')) { r.layers = [gameplayLayer.id]; }
  for (const r of e.findComponents('render')) for (const mi of r.meshInstances) {
    const src = mi.material, m = src.clone(), role = gameplayAssetMaterialRole(id, src.name);
    // the renderer's applyAssetAppearance: tintable fills take the colour (emissive 0.32x); outlines stay
    if (color && (role === 'note_fill' || role === 'guard_fill')) { const c = hex3(color); m.diffuse.copy(c); m.emissive.set(c.r * 0.32, c.g * 0.32, c.b * 0.32); }
    if (color && role === 'saber_blade_tint') { const c = hex3(color); m.diffuse.copy(c); m.emissive.copy(c); m.useLighting = false; }
    if (id === 'track/blue-glass-v1' && src.name === 'mat/blue_glass') m.diffuse.lerp(m.diffuse.clone(), hex3(gpScene.playfieldColor), 0.35);   // the theme's playfield colour
    if (alpha < 1) { m.opacity *= alpha; m.blendType = pc.BLEND_NORMAL; m.depthWrite = false; }
    m.update(); mi.material = m; mi.drawOrder = order;
  }
  return e;
}
async function buildPlayfield() {
  await Promise.all(['track/blue-glass-v1', 'directional-arrow/rounded-outline-v1', 'any-note/outlined-circle-v1', 'bomb/urchin-v1', 'flow-saber/flow-saber-v1']
    .map(async (id) => { containers[id] = await loadGlb(id); }));
  // the hosted renderer's lighting (renderer-facade attachHosted): sRGB output, ambient and a key light
  ctx.camera.camera.gammaCorrection = pc.GAMMA_SRGB;
  app.scene.ambientLight = new pc.Color(0.85, 0.88, 0.95);
  const light = new pc.Entity('gameplay-light', app);
  light.addComponent('light', { type: 'directional', color: new pc.Color(1, 1, 1), intensity: 2, castShadows: false });
  light.setEulerAngles(50, 25, 0);
  app.root.addChild(light);
  // presentation space -> metres as in hosted Flow VR (xrRendererRig with xrModeCalibration "flow":
  // 0.6 m lanes, hit plane 0.9 m ahead, shoulders 1.4 m): root scale 0.6 at (0, 0.8, -0.9)
  gameplayLayer = ensureLayers().gameplay;
  const world = new pc.Entity('gameplay-world', app);
  app.root.addChild(world);
  // flat views: the renderer's canonical flat camera (0.05, 1, 5 WU; defaultGameplayCameraPose) lands on
  // the menu's design eye (1.6 m), so the 2D framing matches the game's flat view
  const placeWorld = () => { if (menu.xr.active) world.setPosition(0, 0.8, -0.9); else world.setPosition(-0.03, 1.0, -3.0); };
  world.setLocalScale(0.6, 0.6, 0.6); placeWorld(); menu.xr.onChange(placeWorld);
  const t = (id, hand, cell, ms, direction) => ({ id, kind: 'flow', hand, family: 'flow', cell, cells: [], lane: null, beatCenterMs: ms, direction, appearanceColor: gpScene.noteColors[hand] });
  const frame = { presentation: 'flow', nowMs: 0, timingWindowBeforeMs: 120, timingWindowAfterMs: 240, targets: [
    t('n1', 'left', 5, 450, 'down'), t('n2', 'right', 6, 700, 'right'), t('n3', 'left', 9, 1050, null), t('n4', 'right', 2, 1300, 'up-left'),
    t('n5', 'left', 4, 1650, 'left'), t('n6', 'right', 7, 1900, 'down'),
    { id: 'b1', kind: 'bomb', hand: 'left', family: 'bomb', cell: 10, cells: [], lane: null, beatCenterMs: 1200, direction: null },
  ] };
  const model = buildGameplaySceneModel(frame, defaultRendererThemeTokens, defaultRendererTuning);
  for (const o of model.objects) {
    if (o.kind !== 'icon' && o.kind !== 'track') continue;
    if (!containers[o.assetId]) continue;
    const e = instance(o.assetId, world, { color: o.kind === 'icon' ? o.appearanceColor : null, order: o.kind === 'track' ? 12 : 30 });
    e.setLocalPosition(o.position.x, o.position.y, o.position.z);
    e.setLocalScale(o.scale.x, o.scale.y, o.scale.z);
    e.setLocalEulerAngles(0, 0, o.rotationZRad / DEG);
  }
  // the sabers (scale 2 as in the default Flow equipment config), held mid-swing
  for (const [hand, x, y, z, ex, ez] of [['left', -1.7, 0.4, -1.2, 70, 25], ['right', 1.7, 0.3, -1.2, 70, -25]]) {
    const s = instance('flow-saber/flow-saber-v1', world, { color: gpScene.noteColors[hand], order: 40 });
    s.setLocalPosition(x, y, z); s.setLocalScale(2, 2, 2); s.setLocalEulerAngles(ex, 0, ez);
  }
}

// ---------------------------------------------------------------------------------------------
// The panel: built for the current (variant, set, state); rebuilt when its content changes
// ---------------------------------------------------------------------------------------------
let current = null;
function variantFor(state) {
  const vrSet = menu.xr.active || SET_Q === 'vr';
  const small = !vrSet && (LAYOUT_Q === 'compact' || (LAYOUT_Q === 'auto' && Math.min(innerWidth, innerHeight) < 600));
  if (state === 'paused') return small ? 'pauseCompact' : 'pause';
  if (state === 'results') return small ? 'compact' : 'full';
  return vrSet ? 'full' : 'card';
}
function build(variant, set, state) {
  const L = layout(variant, set);
  const { canvas, rec } = paint(L, state);
  const root = ctx.entity(`hud-${variant}-${set}-${state}`);
  const handle = theme.buildPanel({ pc, ctx, root, L, canvas, state, buttons: rec.hits.filter((h) => h.button) });   // pills are drawn on the canvas
  for (const r of root.findComponents('render')) r.layers = [ensureLayers().hud.id];
  return { root, L, handle, rec, key: `${variant}/${set}/${state}`, overflow: overflowOf(rec) };
}
function show() {
  const set = menu.xr.active || SET_Q === 'vr' ? 'vr' : '2d';
  const next = build(variantFor(STATE), set, STATE);
  if (current) current.root.destroy();
  current = next;
  place(next);
  window.__hudKey = next.key;
  window.__hudOverflow = next.overflow;
  if (next.overflow.length) console.warn('HUD text overflow', next.key, next.overflow);
}
function place(p) {
  const { root, L } = p;
  const cam = ctx.camera.camera;
  if (menu.xr.active) {
    const rigPos = menu.rig.getPosition(), eye = new pc.Vec3(rigPos.x, 1.6, rigPos.z), px = 0.00115;
    // playing: world-locked lower left of the athlete, turned to face the head;
    // paused and results: front and centre, a little below the eyes
    const [b, dist, height] = L.variant === 'full' && STATE !== 'results' ? [-55 * DEG, 1.3, 0.95] : [0, 1.05, 1.3];
    const pos = new pc.Vec3(rigPos.x + Math.sin(b) * dist, height, rigPos.z - Math.cos(b) * dist);
    const toEye = eye.clone().sub(pos).normalize();
    root.setPosition(pos); root.lookAt(pos.clone().sub(toEye));
    root.setLocalScale(px, px, px);
    return;
  }
  // flat: screen-aligned, placed in CSS px
  const w = innerWidth, h = innerHeight, d = 1.5;
  const pxW = 2 * d * Math.tan(cam.fov / 2 * DEG) / h;       // metres per CSS px at depth d
  let k, cx, cy;
  if (MODE === 'closeup') { k = Math.min((h - 60) / L.H, (w - 40) / L.W); cx = w / 2; cy = h / 2; }
  else if (L.variant === 'card') {
    if (w / h < 0.8) { k = w / (L.W + 16); cx = w / 2; cy = 8 * k + L.H * k / 2; }              // portrait: across the top
    else { k = Math.min(1.2, Math.max(0.6, h / 1080)); const m = h < 600 ? 12 : 16; cx = w - m - L.W * k / 2; cy = m + L.H * k / 2; }   // top right (short screens: smaller, above the playfield)
  } else { k = Math.min(1.1, (h - 32) / L.H, (w - 16) / L.W); cx = w / 2; cy = h / 2; }               // front and centre
  root.setPosition(cam.screenToWorld(cx, cy, d));
  root.setRotation(ctx.camera.getRotation());
  root.setLocalScale(pxW * k, pxW * k, pxW * k);
  // correct the scale by the panel's measured on-screen width (any aspect, any fov fit)
  const m = root.getWorldTransform(), a = cam.worldToScreen(m.transformPoint(new pc.Vec3(-L.W / 2, 0, 0))), b = cam.worldToScreen(m.transformPoint(new pc.Vec3(L.W / 2, 0, 0)));
  const measured = Math.abs(b.x - a.x), want = L.W * k;
  if (measured > 1) { const f = pxW * k * want / measured; root.setLocalScale(f, f, f); }
}

// ---------------------------------------------------------------------------------------------
// Input: a click (flat) or a controller ray + trigger (VR) on a button. Rays meet the panel's
// plane; the hit point in design px is matched against the buttons the painter recorded.
// ---------------------------------------------------------------------------------------------
const lp = new pc.Vec3();
/** Where a ray (origin o, direction d) meets the panel, in design px from its top left, or null. */
function rayDesign(p, o, d) {
  const m = p.root.getWorldTransform(), c = p.root.getPosition(), n = p.root.forward;
  const den = d.dot(n); if (Math.abs(den) < 1e-6) return null;
  const t = c.clone().sub(o).dot(n) / den; if (t <= 0) return null;
  const hit = o.clone().add(d.clone().mulScalar(t));
  m.clone().invert().transformPoint(hit, lp);
  const u = lp.x + p.L.W / 2, v = p.L.H / 2 - lp.y;
  return u >= 0 && u <= p.L.W && v >= 0 && v <= p.L.H ? { u, v } : null;
}
function screenRay(sx, sy) {
  const cam = ctx.camera.camera, o = ctx.camera.getPosition().clone();
  return { o, d: cam.screenToWorld(sx, sy, 10).sub(o).normalize() };
}
const hitAt = (p, at) => (at ? p.rec.hits.find((h) => at.u >= h.x0 && at.u <= h.x1 && at.v >= h.y0 && at.v <= h.y1) : null);

// Volume: a real Web Audio gain (created on the first press, a user gesture); a short tick plays at the new level.
let audio = null;
function setVolume(v) {
  DATA.volume = Math.max(0, Math.min(10, v));
  try {
    if (!audio) { const ac = new AudioContext(); const gain = ac.createGain(); gain.connect(ac.destination); audio = { ac, gain }; }
    audio.gain.gain.value = DATA.volume / 10;
    const o = audio.ac.createOscillator(), env = audio.ac.createGain(), t = audio.ac.currentTime;
    o.frequency.value = 880; env.gain.setValueAtTime(0.25, t); env.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(env); env.connect(audio.gain); o.start(t); o.stop(t + 0.1);
  } catch { /* no Web Audio: the level still changes */ }
  window.__hudVolume = { level: DATA.volume, gain: audio ? audio.gain.gain.value : null };
}
let exitArmed = false;
function act(id) {
  LOG.push(id);
  const was = exitArmed; exitArmed = false;
  const resumeAt = (progress) => { DATA.progress = progress; NOTE = null; setState('playing'); };
  switch (id) {
    case 'hud-pause': NOTE = null; return setState('paused');
    case 'pause-resume': return resumeAt(DATA.progress);
    case 'pause-restart': case 'replay': return resumeAt(0);
    case 'pause-next': case 'next': DATA.current = Math.min(DATA.songs.length - 1, DATA.current + 1); DATA.endedEarly = false; return resumeAt(0);
    case 'pause-calibrate': NOTE = 'Demo: calibration would open here (not wired)'; return show();
    case 'pause-recenter': NOTE = 'Demo: the view would recentre here (not wired)'; return show();
    case 'vol-down': setVolume(DATA.volume - 1); NOTE = null; return show();
    case 'vol-up': setVolume(DATA.volume + 1); NOTE = null; return show();
    case 'pause-fullscreen': {
      const on = !document.fullscreenElement;
      (on ? document.documentElement.requestFullscreen() : document.exitFullscreen())
        .then(() => { NOTE = on ? 'Full screen on' : 'Full screen off'; })
        .catch(() => { NOTE = 'Full screen is not available here'; })
        .finally(() => show());
      return;
    }
    case 'pause-exitvr': return void menu.xr.exit().catch(() => {});
    case 'pause-quit':
      if (!was) { exitArmed = true; NOTE = 'Press Exit workout again to end the workout'; return show(); }
      DATA.endedEarly = true; NOTE = null; return setState('results');
  }
}
addEventListener('pointerup', (e) => {
  if (!current || menu.xr.active || e.target !== canvasEl) return;
  const { o, d } = screenRay(e.clientX, e.clientY), h = hitAt(current, rayDesign(current, o, d));
  if (h) act(h.id);
});
// VR: the trigger while a controller ray is on a button
app.xr?.input?.on('select', (src) => {
  if (!current) return;
  const h = hitAt(current, rayDesign(current, src.getOrigin(), src.getDirection()));
  if (h) act(h.id);
});

// ---------------------------------------------------------------------------------------------
// Visibility while playing: VR fades to ~15% unless gazed at (cone) or pointed at (controller ray);
// flat stays at ~45% unless the cursor (or a wrist marker) is over it. Paused and results: full.
// ---------------------------------------------------------------------------------------------
const ALPHA_IDLE = { vr: 0.15, flat: 0.45 }, GAZE_CONE_DEG = 20;
let pointer = null, alpha = 1, focused = false;
addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerleave', () => { pointer = null; });
function focusNow(p) {
  if (STATE === 'paused' || STATE === 'results' || FOCUS === 'on') return true;
  if (FOCUS === 'idle') return false;
  if (menu.xr.active) {
    const camE = ctx.camera, f = camE.forward, to = p.root.getPosition().clone().sub(camE.getPosition()).normalize();
    if (Math.acos(Math.max(-1, Math.min(1, f.dot(to)))) / DEG < GAZE_CONE_DEG) return true;     // gaze cone
    for (const s of app.xr.input.inputSources) if (s.targetRayMode === 'tracked-pointer' && rayDesign(p, s.getOrigin(), s.getDirection())) return true;   // controller ray
    return false;
  }
  if (!pointer) return false;
  const { o, d } = screenRay(pointer.x, pointer.y);
  return !!rayDesign(p, o, d);
}
app.on('update', (dt) => {
  if (!current) return;
  focused = focusNow(current);
  const target = focused ? 1 : (menu.xr.active ? ALPHA_IDLE.vr : ALPHA_IDLE.flat);
  alpha = FOCUS === 'auto' && STATE !== 'paused' && STATE !== 'results' ? alpha + (target - alpha) * (1 - Math.exp(-dt / 0.12)) : target;
  current.handle.setAlpha(alpha);
  window.__hudAlpha = alpha; window.__hudFocused = focused;
  if (menu.xr.active) app.renderNextFrame = true;
});

function setState(s) { STATE = s; if (s !== 'paused') NOTE = null; show(); syncBar(); }
function setFocus(f) { FOCUS = f; syncBar(); }

// ---------------------------------------------------------------------------------------------
// Demo bar (hidden with ?ui=0): theme, state, visibility, layout. Enter VR is the runtime's button.
// ---------------------------------------------------------------------------------------------
const bar = document.getElementById('bar');
function syncBar() {
  if (!bar) return;
  for (const b of bar.querySelectorAll('button[data-state]')) b.classList.toggle('on', b.dataset.state === STATE);
  for (const b of bar.querySelectorAll('button[data-focus]')) b.classList.toggle('on', b.dataset.focus === FOCUS);
}
if (bar && q.get('ui') !== '0') {
  bar.hidden = false;
  for (const a of bar.querySelectorAll('a[data-theme]')) { const u = new URLSearchParams(location.search); u.set('theme', a.dataset.theme); a.href = '?' + u; a.classList.toggle('on', a.dataset.theme === THEME); }
  for (const a of bar.querySelectorAll('a[data-layout]')) { const u = new URLSearchParams(location.search); u.set('layout', a.dataset.layout); a.href = '?' + u; a.classList.toggle('on', a.dataset.layout === LAYOUT_Q); }
  bar.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (t.dataset.state) setState(t.dataset.state);
    if (t.dataset.focus) setFocus(t.dataset.focus);
  });
  syncBar();
}

if (MODE !== 'closeup') await buildPlayfield();
show();
addEventListener('resize', () => current && show());
menu.xr.onChange(() => { show(); });

// ---------------------------------------------------------------------------------------------
// Test hooks (shots.mjs): where a button is, the demo's state, and the text-overflow check of
// every panel (all variants, both button sets, every state) painted off screen.
// ---------------------------------------------------------------------------------------------
function localOf(id) {
  const h = current.rec.hits.find((x) => x.id === id);
  if (!h) return null;
  const u = h.cx ?? (h.x0 + h.x1) / 2, v = h.cy ?? (h.y0 + h.y1) / 2;
  return current.root.getWorldTransform().transformPoint(new pc.Vec3(u - current.L.W / 2, current.L.H / 2 - v, 0));
}
window.__menu = menu;
window.__hud = {
  show, setState, setFocus, layout, act,
  get current() { return current; },
  get state() { return { state: STATE, key: current?.key, current: DATA.current, progress: DATA.progress, volume: DATA.volume, note: NOTE, endedEarly: DATA.endedEarly, log: [...LOG], fullscreen: !!document.fullscreenElement }; },
  /** The buttons that work right now. */
  buttons: () => current.rec.hits.map((h) => h.id),
  /** A button's centre on screen (flat), or null. */
  hitScreen(id) { const w = localOf(id); if (!w) return null; const s = ctx.camera.camera.worldToScreen(w); return { x: s.x, y: s.y }; },
  /** A button's centre in the world (VR), or null. */
  hitWorld(id) { const w = localOf(id); return w ? { x: w.x, y: w.y, z: w.z } : null; },
  /** Screen rectangle of the playfield (track, notes, sabers) and of the panel, flat only. */
  rects() {
    const cam = ctx.camera.camera, world = app.root.findByName('gameplay-world');
    const box = () => ({ x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    const add = (b, v) => { const s = cam.worldToScreen(v); if (s.z <= 0) return; b.x0 = Math.min(b.x0, s.x); b.x1 = Math.max(b.x1, s.x); b.y0 = Math.min(b.y0, s.y); b.y1 = Math.max(b.y1, s.y); };
    const play = box();
    if (world) for (const r of world.findComponents('render')) for (const mi of r.meshInstances) {
      const { center: c, halfExtents: h } = mi.aabb;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) add(play, new pc.Vec3(c.x + sx * h.x, c.y + sy * h.y, c.z + sz * h.z));
    }
    const panel = box(), m = current.root.getWorldTransform(), { W, H } = current.L;
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) add(panel, m.transformPoint(new pc.Vec3(x, y, 0)));
    const clip = (b) => ({ x0: Math.max(0, Math.round(b.x0)), y0: Math.max(0, Math.round(b.y0)), x1: Math.min(innerWidth, Math.round(b.x1)), y1: Math.min(innerHeight, Math.round(b.y1)) });
    return { playfield: clip(play), panel: clip(panel) };
  },
  /** Text-overflow check of every panel: { key: [problems] } for those that fail ({} = all fit). */
  checkAll() {
    const out = {};
    for (const set of ['2d', 'vr']) for (const [variant, states] of [['card', ['playing', 'stepup']], ['full', ['playing', 'stepup', 'results']], ['pause', ['paused']], ['pauseCompact', ['paused']], ['compact', ['results']]]) {
      if ((variant === 'card' || variant === 'pauseCompact' || variant === 'compact') && set === 'vr') continue;
      for (const s of states) for (const note of [null, 'Demo: calibration would open here (not wired)', 'Demo: the view would recentre here (not wired)', 'Press Exit workout again to end the workout']) {
        if (note && variant !== 'pause' && variant !== 'pauseCompact') continue;
        const keep = NOTE; NOTE = note;
        const bad = overflowOf(paint(layout(variant, set), s).rec);
        NOTE = keep;
        if (bad.length) out[`${variant}/${set}/${s}${note ? ' +note' : ''}`] = bad;
      }
    }
    return out;
  },
};
await new Promise((ok) => { const t = () => (menu.moving ? requestAnimationFrame(t) : ok()); t(); });
window.__hudReady = true;
