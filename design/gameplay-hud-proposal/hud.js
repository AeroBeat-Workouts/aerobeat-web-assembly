// Gameplay HUD panel: layout proposal mock (Bead aerobeat-web-assembly-3r8t.4). NOT game code.
//
// The shared menu runtime runs the real theme (sky, place, surroundings), hidden the way gameplay
// hides it (menu.setHidden(true)). On top of it this page draws:
//   - a gameplay stand-in: a glass note highway and a few notes (not the real renderer);
//   - the proposed world-space HUD panel, built from each theme's OWN parts:
//       frutiger-aero: the theme's frosted-glass panel shader (FS_PANEL from its shaders.js), white
//         Selawik type, white chips, gold cue pills and glassy icon discs (the style of its art.js);
//       helvetica-aqua: the theme's clear glass (FS_GLASS) as a slab around a white mat with an ink
//         hairline (its art.js mats), glass bubbles (its sphere + white disc) as buttons and as the
//         level steps, and its "band of sunlight" as progress.
//
// Query: ?theme=aero|aqua  &mode=2d|vr|closeup  &state=playing|paused|stepup|hold  &set=2d|vr
//   mode=2d       desktop view: the panel lower-left, turned toward the eye like the theme's panels
//   mode=vr       same page; "Enter VR" (or the capture tool) re-places it in world space at true scale
//   mode=closeup  the panel alone, facing the camera, large (for reading the parts)
//   set           which buttons: 2d (Full screen) or vr (Recenter, Exit VR); vr mode switches itself
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import frutigerAero from '@aerobeat/theme-frutiger-aero';
import helveticaAqua from '@aerobeat/theme-helvetica-aqua';
import { makeShaders, PANEL_EDGE } from '../../../aerobeat-theme-frutiger-aero/src/shaders.js';
import { C as CA, FONT as FONT_A } from '../../../aerobeat-theme-frutiger-aero/src/palette.js';
import * as AQ from '../../../aerobeat-theme-helvetica-aqua/src/shaders.js';
import { sphereMesh, roundedBox } from '../../../aerobeat-theme-helvetica-aqua/src/geometry.js';
import { C as CQ, FONT as FONT_Q } from '../../../aerobeat-theme-helvetica-aqua/src/palette.js';

const q = new URLSearchParams(location.search);
const THEME = q.get('theme') === 'aqua' ? 'aqua' : 'aero';
const MODE = q.get('mode') ?? '2d';
const STATE = q.get('state') ?? 'playing';
const SET0 = q.get('set') ?? '2d';
const DEG = Math.PI / 180;

// ---------------------------------------------------------------------------------------------
// Sample data (the brief): playlist "Morning Mix", song 2 of 4 at 45%, level 3 of 5, score 47.
// ---------------------------------------------------------------------------------------------
const DATA = {
  playlist: 'Morning Mix', score: 47, current: 1, progress: 0.45, level: 3, levels: 5,
  songs: [
    { title: 'Numb', artist: 'Linkin Park', dur: '3:07', cover: 'covers/map-linkin-park-2.jpg' },
    { title: 'Reach for the Stars', artist: 'Sonic Colors', dur: '3:38', at: '1:38', cover: 'covers/map-sonic-18.jpg' },
    { title: 'Home Town', artist: 'Akari Kaida', dur: '2:51', cover: 'covers/map-Mega Man-3.jpg' },
    { title: 'Castle of Glass', artist: 'Linkin Park', dur: '3:25', cover: 'covers/map-linkin-park-12.jpg' },
  ],
};

// ---------------------------------------------------------------------------------------------
// Layout (design px; the panel is drawn in these units and scaled into the world).
// ---------------------------------------------------------------------------------------------
const W = 440, MAIN_H = 382, GAP = 14, BTN_H = 88;
const ROWS = [{ y: 76, h: 44 }, { y: 126, h: 138 }, { y: 270, h: 44 }, { y: 320, h: 44 }];
const AQ_H = MAIN_H + 122;                         // aqua: one mat holds the list and the button labels
const TOTAL = THEME === 'aqua' ? AQ_H : MAIN_H + GAP + BTN_H;
const BUTTONS = { '2d': ['pause', 'calibrate', 'volume', 'fullscreen'], vr: ['pause', 'calibrate', 'volume', 'recenter', 'exitvr'] };
const LABEL = { pause: 'Pause', resume: 'Resume', calibrate: 'Calibrate', volume: 'Volume', fullscreen: 'Full screen', recenter: 'Recenter', exitvr: 'Exit VR' };
const PIP = { x0: 96, dx: 26, r: 9 };              // level steps in the active row (x of the first, spacing)
const PAUSED = STATE === 'paused';
const kindOf = (b) => (b === 'pause' && PAUSED ? 'resume' : b);

/** Where the panel stands (proposal). */
const PLACE = {
  // 2D: lower-left of the design frame, outside the highway, 0.75 of the close-up size.
  flat: { sx: 205, sy: 752, depth: 1.5, k: 0.75 },
  // VR: world-locked, lower-left and angled up at the athlete (bearing from north, metres).
  vr: { bearing: -55, dist: 1.3, height: 0.95, width: 0.52 },
};

// ---------------------------------------------------------------------------------------------
// Menu runtime + theme (hidden, as during gameplay)
// ---------------------------------------------------------------------------------------------
const theme = THEME === 'aqua' ? helveticaAqua : frutigerAero;
const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc, canvas: document.getElementById('c'), theme, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
});
mountVrButton(menu);
menu.setHidden(true);
const ctx = menu.context;
globalThis.__faProbe?.freeze(true);                // aero (?probe=1): bubbles, water and balloons frozen
const covers = await Promise.all(DATA.songs.map((s) => ctx.loadImage(new URL(s.cover, coversBase).href)));

// ---------------------------------------------------------------------------------------------
// Canvas helpers
// ---------------------------------------------------------------------------------------------
function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.scale(S, S); draw(g);
  return c;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function text(g, s, x, y, { size = 18, weight = 700, color = '#FFFFFF', align = 'left', font, max = 9999, shadow = null } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  let t = s;
  if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 6; g.shadowOffsetY = 1.5; }
  g.fillText(t, x, y);
  const w = g.measureText(t).width;
  g.restore();
  return w;
}
function coverSquare(g, img, x, y, s, r, frame) {
  g.save();
  rr(g, x, y, s, s, r); g.clip();
  if (img) { const k = Math.max(s / img.width, s / img.height); g.drawImage(img, x + (s - img.width * k) / 2, y + (s - img.height * k) / 2, img.width * k, img.height * k); }
  else { g.fillStyle = CA.lagoon; g.fillRect(x, y, s, s); }
  const lg = g.createLinearGradient(0, y, 0, y + s * 0.5);
  lg.addColorStop(0, 'rgba(255,255,255,0.30)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg; g.fillRect(x, y, s, s * 0.5);
  g.restore();
  rr(g, x + 0.75, y + 0.75, s - 1.5, s - 1.5, r); g.strokeStyle = frame; g.lineWidth = 1.5; g.stroke();
}
function coverDisc(g, img, cx, cy, r) {
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  if (img) { const k = Math.max(2 * r / img.width, 2 * r / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); }
  g.restore();
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.30)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
}

/** The icon set: pause, resume, calibrate, volume, fullscreen, recenter, exitvr. u = half-size. */
function glyph(g, kind, cx, cy, u, ink) {
  g.save();
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = u * 0.24; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'pause') {
    rr(g, cx - u * 0.78, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
    rr(g, cx + u * 0.23, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
  } else if (kind === 'resume') {
    g.beginPath(); g.moveTo(cx - u * 0.6, cy - u); g.lineTo(cx + u * 1.05, cy); g.lineTo(cx - u * 0.6, cy + u); g.closePath(); g.fill();
  } else if (kind === 'calibrate') {          // T-pose: the body calibration pose
    g.beginPath(); g.arc(cx, cy - u * 0.74, u * 0.27, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.moveTo(cx - u * 1.05, cy - u * 0.22); g.lineTo(cx + u * 1.05, cy - u * 0.22);
    g.moveTo(cx, cy - u * 0.36); g.lineTo(cx, cy + u * 0.32);
    g.moveTo(cx, cy + u * 0.32); g.lineTo(cx - u * 0.48, cy + u * 1.05);
    g.moveTo(cx, cy + u * 0.32); g.lineTo(cx + u * 0.48, cy + u * 1.05);
    g.stroke();
  } else if (kind === 'volume') {
    g.beginPath();
    g.moveTo(cx - u * 1.05, cy - u * 0.36); g.lineTo(cx - u * 0.6, cy - u * 0.36); g.lineTo(cx - u * 0.1, cy - u * 0.86);
    g.lineTo(cx - u * 0.1, cy + u * 0.86); g.lineTo(cx - u * 0.6, cy + u * 0.36); g.lineTo(cx - u * 1.05, cy + u * 0.36); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.5, -0.85, 0.85); g.stroke();
    g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.95, -0.85, 0.85); g.stroke();
  } else if (kind === 'fullscreen') {
    const a = u * 0.95, b = u * 0.5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath(); g.moveTo(cx + sx * a, cy + sy * (a - b)); g.lineTo(cx + sx * a, cy + sy * a); g.lineTo(cx + sx * (a - b), cy + sy * a); g.stroke();
    }
  } else if (kind === 'recenter') {          // a circular arrow round the athlete's spot
    const r = u * 0.88, t0 = -0.3 * Math.PI, t1 = 1.42 * Math.PI;
    g.beginPath(); g.arc(cx, cy, r, t0, t1); g.stroke();
    const ex = cx + r * Math.cos(t1), ey = cy + r * Math.sin(t1), dx = -Math.sin(t1), dy = Math.cos(t1), nx = Math.cos(t1), ny = Math.sin(t1), h = u * 0.46;
    g.beginPath(); g.moveTo(ex + dx * h, ey + dy * h); g.lineTo(ex + nx * h * 0.75, ey + ny * h * 0.75); g.lineTo(ex - nx * h * 0.75, ey - ny * h * 0.75); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx, cy, u * 0.24, 0, Math.PI * 2); g.fill();
  } else if (kind === 'exitvr') {            // the headset, and an arrow out of it
    g.lineWidth = u * 0.2;
    rr(g, cx - u * 1.05, cy - u * 0.38, u * 2.1, u * 1.0, u * 0.3); g.stroke();
    g.beginPath(); g.arc(cx, cy + u * 0.62, u * 0.26, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(cx, cy - u * 0.15); g.lineTo(cx, cy - u * 1.1); g.stroke();
    g.beginPath(); g.moveTo(cx - u * 0.36, cy - u * 0.76); g.lineTo(cx, cy - u * 1.12); g.lineTo(cx + u * 0.36, cy - u * 0.76); g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------------------------------------
// frutiger-aero: frosted-glass panels (the theme's FS_PANEL), white Selawik type
// ---------------------------------------------------------------------------------------------
const INK_ON_WHITE = '#0A4FB8', SH = 'rgba(0,28,96,0.42)', SOFT = '#CFE6FF', SOFTER = '#A9CCF4';
function aeroChip(g, s, x, y, { size = 14, gold = false, align = 'left' } = {}) {
  g.font = `700 ${size}px ${FONT_A}`;
  const w = g.measureText(s).width + size * 1.2, h = Math.round(size * 1.7), left = align === 'right' ? x - w : x;
  rr(g, left, y, w, h, h / 2); g.fillStyle = gold ? CA.sun : '#FFFFFF'; g.fill();
  text(g, s, left + w / 2, y + h / 2 + size * 0.36, { size, color: gold ? CA.ink : INK_ON_WHITE, align: 'center', font: FONT_A });
  return w;
}
function aeroMain() {
  return makeCanvas(W, MAIN_H, (g) => {
    const T = (s, x, y, o = {}) => text(g, s, x, y, { font: FONT_A, shadow: o.shadow === false ? null : SH, ...o });
    // header: playlist, song n of N, athlete score
    T(`PLAYLIST  ·  SONG ${DATA.current + 1} OF ${DATA.songs.length}`, 30, 32, { size: 12, color: SOFT });
    const tw = T(DATA.playlist, 30, 60, { size: 27 });
    if (PAUSED) aeroChip(g, 'Paused', 30 + tw + 12, 40, { size: 14, gold: true });
    T('Athlete', 328, 36, { size: 13, weight: 600, color: SOFT, align: 'right' });
    T('score', 328, 53, { size: 13, weight: 600, color: SOFT, align: 'right' });
    rr(g, 338, 16, 76, 46, 23); g.fillStyle = '#FFFFFF'; g.fill();
    text(g, String(DATA.score), 376, 50, { size: 30, color: INK_ON_WHITE, align: 'center', font: FONT_A });
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(26, 70, W - 52, 1.2);
    DATA.songs.forEach((s, i) => {
      const { y, h } = ROWS[i];
      if (i !== DATA.current) {
        const done = i < DATA.current;
        if (done) {                                  // a check in a ring
          g.save(); g.strokeStyle = SOFTER; g.lineWidth = 2; g.beginPath(); g.arc(44, y + 22, 10, 0, 7); g.stroke();
          g.lineCap = 'round'; g.beginPath(); g.moveTo(39, y + 22); g.lineTo(43, y + 26); g.lineTo(50, y + 18); g.stroke(); g.restore();
        } else T(String(i + 1), 44, y + 28, { size: 16, color: SOFT, align: 'center' });
        coverSquare(g, covers[i], 64, y + 7, 30, 7, 'rgba(255,255,255,0.7)');
        T(s.title, 106, y + 21, { size: 18, weight: 600, color: done ? SOFT : '#FFFFFF', max: 230 });
        T(s.artist, 106, y + 38, { size: 13, weight: 600, color: SOFTER, max: 230 });
        T(s.dur, 412, y + 28, { size: 15, weight: 600, color: SOFTER, align: 'right' });
        return;
      }
      // the current song: a lighter frosted inset with a white rim
      rr(g, 22, y, W - 44, h, 16); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill();
      const lg = g.createLinearGradient(0, y, 0, y + 30); lg.addColorStop(0, 'rgba(255,255,255,0.16)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      rr(g, 22, y, W - 44, 30, [16, 16, 0, 0]); g.fillStyle = lg; g.fill();
      rr(g, 22, y, W - 44, h, 16); g.strokeStyle = 'rgba(255,255,255,0.78)'; g.lineWidth = 1.5; g.stroke();
      g.save(); g.shadowColor = 'rgba(0,24,80,0.45)'; g.shadowBlur = 10; g.shadowOffsetY = 3; rr(g, 36, y + 12, 56, 56, 10); g.fillStyle = '#1F63CF'; g.fill(); g.restore();
      coverSquare(g, covers[i], 36, y + 12, 56, 10, 'rgba(255,255,255,0.8)');
      T(s.title, 106, y + 36, { size: 22, max: 296 });
      T(s.artist, 106, y + 58, { size: 15, weight: 600, color: SOFT, max: 296 });
      // timeline: a navy track with a white rim, the cobalt gel fill and a white head
      const tx = 36, tw2 = W - 72, ty = y + 80, th = 12, fx = tx + tw2 * DATA.progress;
      rr(g, tx, ty, tw2, th, th / 2); g.fillStyle = PANEL_EDGE; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2; g.stroke();
      const fg = g.createLinearGradient(0, ty, 0, ty + th); fg.addColorStop(0, '#5FD4FF'); fg.addColorStop(0.5, '#1E8BFF'); fg.addColorStop(1, '#0B5BE0');
      rr(g, tx + 1.5, ty + 1.5, fx - tx - 1.5, th - 3, (th - 3) / 2); g.fillStyle = fg; g.fill();
      rr(g, tx + 4, ty + 2.5, fx - tx - 8, 3, 1.5); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      g.save(); if (!PAUSED) { g.shadowColor = 'rgba(150,240,255,0.95)'; g.shadowBlur = 10; }
      g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
      // level: five gel steps (no names), and the time
      T('Level', 36, y + 122, { size: 15, weight: 600, color: SOFT });
      for (let k = 0; k < DATA.levels; k++) {
        const cx = PIP.x0 + k * PIP.dx, cy = y + 117, on = k < DATA.level, fresh = STATE === 'stepup' && k === DATA.level - 1;
        if (fresh) {
          const hg = g.createRadialGradient(cx, cy, 4, cx, cy, 26); hg.addColorStop(0, 'rgba(170,250,255,0.95)'); hg.addColorStop(1, 'rgba(170,250,255,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill();
        }
        g.beginPath(); g.arc(cx, cy, PIP.r, 0, 7);
        if (on) {
          const pg = g.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, PIP.r); pg.addColorStop(0, '#FFF2B0'); pg.addColorStop(1, '#FFC21A');
          g.fillStyle = pg; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = fresh ? 2.5 : 1.5; g.stroke();
          g.beginPath(); g.ellipse(cx, cy - 4, 5, 2.4, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
        } else { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.stroke(); }
      }
      if (STATE === 'stepup') aeroChip(g, 'Level up', PIP.x0 + 4 * PIP.dx + 20, y + 104, { size: 13, gold: true });
      T(`${s.at} / ${s.dur}`, W - 36, y + 122, { size: 15, weight: 600, color: SOFT, align: 'right' });
    });
  });
}
function aeroButton(kind, bw, accent) {
  return makeCanvas(bw, BTN_H, (g) => {
    const cx = bw / 2, cy = 34, R = 22;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
    if (accent) { g.fillStyle = '#FFFFFF'; g.shadowColor = 'rgba(0,30,120,0.45)'; g.shadowBlur = 10; g.fill(); }
    else {
      const rg = g.createLinearGradient(0, cy - R, 0, cy + R); rg.addColorStop(0, 'rgba(255,255,255,0.34)'); rg.addColorStop(1, 'rgba(255,255,255,0.08)');
      g.fillStyle = rg; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.stroke();
    }
    g.restore();
    glyph(g, kind, cx, cy, 10, accent ? '#0A5BE0' : '#FFFFFF');
    text(g, LABEL[kind], cx, 76, { size: 15, weight: 600, align: 'center', font: FONT_A, shadow: SH });
  });
}
let AERO_SH = null;
function aeroMat(name, fs, params) {
  const m = new pc.ShaderMaterial({ uniqueName: 'hud-fa-' + name, vertexGLSL: AERO_SH.VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  m.setParameter('uWob', 0);
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
const MARGIN = 40;
function aeroPanel(parent, name, canvas, w, h, x, y, radius, order, { accent = false, glow = 0, prog = 0, hover = 0 } = {}) {
  const e = ctx.entity(name, parent);
  const m = aeroMat('panel', AERO_SH.FS_PANEL, {
    uTex: ctx.texture(canvas), uSize: [w, h], uMargin: MARGIN, uRadius: radius, uAlpha: 1, uHover: hover, uProg: prog, uHead: 0, uBand: 1,
    uGlow: glow, uAccent: accent ? 1 : 0, uCAlpha: 1, uCOff: 0,
  });
  ctx.addRender(e, ctx.quad, m, order);
  e.setLocalScale(w + 2 * MARGIN, h + 2 * MARGIN, 1);
  e.setLocalPosition(x + w / 2 - W / 2, TOTAL / 2 - (y + h / 2), 0);
  return e;
}
function buildAero(root, set) {
  if (!AERO_SH) { const s = 7 * DEG, el = 48 * DEG; AERO_SH = makeShaders({ SUNDIR: { x: Math.sin(s) * Math.cos(el), y: Math.sin(el), z: -Math.cos(s) * Math.cos(el) } }); }
  aeroPanel(root, 'hud-main', aeroMain(), W, MAIN_H, 0, 0, 28, 150, { glow: STATE === 'stepup' ? 0.45 : 0 });
  const list = BUTTONS[set], n = list.length, bw = (W - (n - 1) * 10) / n;
  list.forEach((b, i) => {
    const kind = kindOf(b), accent = kind === 'resume';
    aeroPanel(root, 'hud-btn-' + b, aeroButton(kind, bw, accent), bw, BTN_H, i * (bw + 10), MAIN_H + GAP, BTN_H * 0.27, 151 + i,
      { accent, prog: STATE === 'hold' && b === 'pause' ? 0.5 : 0, hover: STATE === 'hold' && b === 'pause' ? 1 : 0 });
  });
}

// ---------------------------------------------------------------------------------------------
// helvetica-aqua: a white mat in clear glass, glass bubbles, the band of sunlight
// ---------------------------------------------------------------------------------------------
const AQ_SOFT = '#4E7A93';
function aquaPill(g, s, x, y, size = 15) {        // the theme's cue pill: sunlight, ink type
  g.font = `700 ${size}px ${FONT_Q}`;
  const w = g.measureText(s).width + size * 1.2, h = Math.round(size * 1.75);
  rr(g, x, y, w, h, h / 2); g.fillStyle = CQ.sun; g.fill();
  text(g, s, x + w / 2, y + h / 2 + size * 0.36, { size, color: CQ.ink, align: 'center', font: FONT_Q });
  return w;
}
function aquaButtonX(i, n) { return W / n * (i + 0.5); }
function aquaMatCanvas(set) {
  return makeCanvas(W, AQ_H, (g) => {
    const T = (s, x, y, o = {}) => text(g, s, x, y, { font: FONT_Q, color: CQ.ink, ...o });
    rr(g, 2, 2, W - 4, AQ_H - 4, 30); g.fillStyle = CQ.cloud; g.fill();
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; rr(g, 2.5, 2.5, W - 5, AQ_H - 5, 30); g.stroke();
    T(`PLAYLIST  ·  SONG ${DATA.current + 1} OF ${DATA.songs.length}`, 30, 32, { size: 12, color: AQ_SOFT });
    const tw = T(DATA.playlist, 30, 60, { size: 28 });
    if (PAUSED) aquaPill(g, 'Paused', 30 + tw + 12, 39, 14);
    T('Athlete', 344, 36, { size: 13, weight: 400, color: AQ_SOFT, align: 'right' });
    T('score', 344, 53, { size: 13, weight: 400, color: AQ_SOFT, align: 'right' });
    g.beginPath(); g.arc(384, 40, 27, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 3; g.strokeStyle = CQ.lagoon; g.stroke();
    g.beginPath(); g.arc(384, 40, 29.5, 0, 7); g.lineWidth = 1; g.strokeStyle = 'rgba(11,69,102,0.5)'; g.stroke();
    T(String(DATA.score), 384, 50, { size: 27, align: 'center' });
    g.fillStyle = 'rgba(11,69,102,0.16)'; g.fillRect(26, 74, W - 52, 1.2);
    DATA.songs.forEach((s, i) => {
      const { y, h } = ROWS[i];
      if (i !== DATA.current) {
        const done = i < DATA.current;
        if (done) {
          g.save(); g.strokeStyle = CQ.lagoon; g.lineWidth = 2.2; g.beginPath(); g.arc(44, y + 22, 10, 0, 7); g.stroke();
          g.lineCap = 'round'; g.strokeStyle = CQ.ink; g.beginPath(); g.moveTo(39, y + 22); g.lineTo(43, y + 26); g.lineTo(50, y + 18); g.stroke(); g.restore();
        } else T(String(i + 1), 44, y + 28, { size: 16, color: AQ_SOFT, align: 'center' });
        coverDisc(g, covers[i], 79, y + 22, 15);
        T(s.title, 106, y + 21, { size: 18, color: done ? AQ_SOFT : CQ.ink, max: 230 });
        T(s.artist, 106, y + 38, { size: 13, weight: 400, color: AQ_SOFT, max: 230 });
        T(s.dur, 412, y + 28, { size: 15, weight: 400, color: AQ_SOFT, align: 'right' });
        return;
      }
      rr(g, 22, y, W - 44, h, 18); g.fillStyle = 'rgba(46,201,207,0.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = CQ.lagoon; g.stroke();
      coverDisc(g, covers[i], 64, y + 40, 28);
      T(s.title, 106, y + 36, { size: 22, max: 296 });
      T(s.artist, 106, y + 58, { size: 15, weight: 400, max: 296 });
      // timeline: a pale glass track; progress is the theme's band of sunlight with a white head
      const tx = 36, tw2 = W - 72, ty = y + 80, th = 12, fx = tx + tw2 * DATA.progress;
      rr(g, tx, ty, tw2, th, th / 2); g.fillStyle = 'rgba(11,69,102,0.08)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.45)'; g.stroke();
      const fg = g.createLinearGradient(0, ty, 0, ty + th); fg.addColorStop(0, '#FFF1C4'); fg.addColorStop(0.45, CQ.sun); fg.addColorStop(1, '#F2B640');
      rr(g, tx + 1.5, ty + 1.5, fx - tx - 1.5, th - 3, (th - 3) / 2); g.fillStyle = fg; g.fill();
      g.save(); if (!PAUSED) { g.shadowColor = 'rgba(255,217,120,0.95)'; g.shadowBlur = 10; }
      g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
      g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.lineWidth = 1.4; g.strokeStyle = CQ.ink; g.stroke();
      // level: five sockets; the reached ones hold sunlight (glass bubbles sit on top, in 3D)
      T('Level', 36, y + 122, { size: 15, weight: 400 });
      for (let k = 0; k < DATA.levels; k++) {
        const cx = PIP.x0 + k * PIP.dx, cy = y + 117, on = k < DATA.level, fresh = STATE === 'stepup' && k === DATA.level - 1;
        if (fresh) {
          const hg = g.createRadialGradient(cx, cy, 4, cx, cy, 26); hg.addColorStop(0, 'rgba(255,214,110,0.95)'); hg.addColorStop(1, 'rgba(255,214,110,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill();
        }
        g.beginPath(); g.arc(cx, cy, PIP.r, 0, 7);
        if (on) { g.fillStyle = CQ.sun; g.fill(); }
        g.lineWidth = 1.3; g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke();
      }
      if (STATE === 'stepup') aquaPill(g, 'Level up', PIP.x0 + 4 * PIP.dx + 20, y + 103, 13);
      T(`${s.at} / ${s.dur}`, W - 36, y + 122, { size: 15, weight: 400, align: 'right' });
    });
    // under the list: button labels (the buttons are glass bubbles in front of the mat)
    g.fillStyle = 'rgba(11,69,102,0.16)'; g.fillRect(26, MAIN_H - 4, W - 52, 1.2);
    const list = BUTTONS[set];
    list.forEach((b, i) => T(LABEL[kindOf(b)], aquaButtonX(i, list.length), MAIN_H + 104, { size: 15, align: 'center' }));
  });
}
function aquaDisc(kind, D) {
  return makeCanvas(D, D, (g) => {
    const r = D / 2;
    g.beginPath(); g.arc(r, r, r - 1.5, 0, Math.PI * 2); g.fillStyle = CQ.cloud; g.fill();
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; g.beginPath(); g.arc(r, r, r - 2, 0, Math.PI * 2); g.stroke();
    glyph(g, kind, r, r, D * 0.2, CQ.ink);
  }, 3);
}
const AQS = { sky: null, skyLo: null, sphere: null };
async function aquaLoad() {
  if (AQS.sky) return;
  const img = await ctx.loadImage(new URL('../../../aerobeat-theme-helvetica-aqua/assets/sky-kloofendal48-upper.jpg', import.meta.url).href);
  AQS.sky = ctx.texture(img, { repeat: true, mips: false });
  AQS.skyLo = ctx.texture(makeCanvas(512, 128, (g) => g.drawImage(img, 0, 0, 512, 128), 1), { repeat: true, mips: false });
  AQS.sphere = sphereMesh(ctx.mesh);
}
function aquaMat(name, fs, { depthWrite = false, cull = pc.CULLFACE_NONE, params = {} } = {}) {
  const m = new pc.ShaderMaterial({ uniqueName: 'hud-ha-' + name, vertexGLSL: AQ.VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = depthWrite; m.cull = cull;
  for (const [k, v] of Object.entries({ uWob: 0, uAlpha: 1, uSink: 1000, uFloor: -100, uSky: AQS.sky, uSkyLo: AQS.skyLo, ...params })) m.setParameter(k, v);
  m.update();
  return m;
}
const glass = (base, extra = {}) => aquaMat('glass', AQ.FS_GLASS, { depthWrite: true, cull: pc.CULLFACE_BACK,
  params: { uTube: 1, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uBase: base, uPx: 0.001, uSink: 1, ...extra } });
const lx = (x) => x - W / 2, ly = (y) => TOTAL / 2 - y;
function aquaPlate(parent, name, canvas, w, h, x, y, z, order) {
  const e = ctx.entity(name, parent);
  ctx.addRender(e, ctx.quad, aquaMat('tex', AQ.FS_TEX, { depthWrite: true, params: { uTex: ctx.texture(canvas), uSink: 1 } }), order);
  e.setLocalScale(w, h, 1); e.setLocalPosition(lx(x), ly(y), z);
  return e;
}
function aquaBubble(parent, name, R, x, y, z, order, params) {
  const e = ctx.entity(name, parent);
  ctx.addRender(e, AQS.sphere, glass(0.07, params), order);
  e.setLocalScale(R, R, R); e.setLocalPosition(lx(x), ly(y), z);
  return e;
}
function buildAqua(root, set) {
  const HZ = 12;
  aquaPlate(root, 'hud-mat', aquaMatCanvas(set), W, AQ_H, W / 2, AQ_H / 2, 0, 150);
  const slab = ctx.entity('hud-slab', root);
  ctx.addRender(slab, roundedBox(ctx.mesh, W / 2 + 14, AQ_H / 2 + 14, HZ, 14).mesh, glass(0.05), 151);
  slab.setLocalPosition(0, 0, 0);
  // level steps: small glass bubbles over the sockets; reached ones hold the band of sunlight
  const ry = ROWS[DATA.current].y + 117;
  for (let k = 0; k < DATA.levels; k++) {
    const on = k < DATA.level, fresh = STATE === 'stepup' && k === DATA.level - 1;
    aquaBubble(root, 'hud-pip', PIP.r + 2, PIP.x0 + k * PIP.dx, ry, HZ + 8, 153, { uProg: on ? 1 : 0, uFlash: fresh ? 0.7 : 0, uHover: fresh ? 1 : 0 });
  }
  // buttons: glass bubbles, each with the theme's white disc and an ink icon
  const list = BUTTONS[set], R = 34;
  list.forEach((b, i) => {
    const kind = kindOf(b), x = aquaButtonX(i, list.length), y = MAIN_H + 46, z = HZ + R * 0.55;
    const hold = STATE === 'hold' && b === 'pause';
    aquaPlate(root, 'hud-btn-disc', aquaDisc(kind, R * 1.72), R * 1.72, R * 1.72, x, y, z + R * 0.1, 152);
    aquaBubble(root, 'hud-btn-' + b, R, x, y, z, 153, { uProg: kind === 'resume' ? 1 : hold ? 0.5 : 0, uHover: hold ? 1 : 0 });
  });
}

// ---------------------------------------------------------------------------------------------
// Gameplay stand-in: a glass note highway and a few notes (NOT the real renderer)
// ---------------------------------------------------------------------------------------------
const VS_SIMPLE = `
attribute vec3 aPosition; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv;
void main(){ vUv = aUv0; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0); }`;
const FS_SIMPLE = `
uniform sampler2D uTex; varying vec2 vUv;
void main(){ vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y)); gl_FragColor = vec4(t.rgb * t.a, t.a); }`;
function simpleMat(canvas) {
  const m = new pc.ShaderMaterial({ uniqueName: 'hud-standin', vertexGLSL: VS_SIMPLE, fragmentGLSL: FS_SIMPLE,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  m.setParameter('uTex', ctx.texture(canvas)); m.update();
  return m;
}
const HW = { half: 0.85, near: -0.9, far: -16 };
function buildHighway() {
  const track = makeCanvas(256, 1024, (g) => {
    const lg = g.createLinearGradient(0, 1024, 0, 0);
    lg.addColorStop(0, 'rgba(40,150,255,0.42)'); lg.addColorStop(0.75, 'rgba(40,150,255,0.25)'); lg.addColorStop(1, 'rgba(40,150,255,0)');
    g.fillStyle = lg; g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i <= 4; i++) { const x = i * 64; g.fillStyle = i % 4 === 0 ? 'rgba(160,250,255,0.95)' : 'rgba(200,245,255,0.55)'; g.fillRect(Math.min(252, Math.max(0, x - 2)), 0, 4, 1024); }
    for (let y = 1024; y > 0; y -= 96) { g.fillStyle = 'rgba(230,250,255,0.45)'; g.fillRect(8, y, 240, 3); }
  }, 1);
  const p = [-HW.half, 0.012, HW.near, HW.half, 0.012, HW.near, HW.half, 0.012, HW.far, -HW.half, 0.012, HW.far];
  const mesh = ctx.mesh(p, [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  const e = ctx.entity('standin-highway');
  ctx.addRender(e, mesh, simpleMat(track), 17);
  const pal = THEME === 'aqua' ? { L: '#2EC9CF', R: '#FF8A5B' } : { L: '#1BC6C6', R: '#FF7A3D' };   // theme-kit fixtures leftHand/rightHand
  const note = (color, dir) => makeCanvas(128, 128, (g) => {
    rr(g, 8, 8, 112, 112, 26); g.fillStyle = '#16324A'; g.fill();
    rr(g, 14, 14, 100, 100, 22); g.fillStyle = '#FFFFFF'; g.fill();
    rr(g, 21, 21, 86, 86, 18); g.fillStyle = color; g.fill();
    g.save(); g.translate(64, 64); g.rotate({ down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[dir]);
    g.beginPath(); g.moveTo(-26, -8); g.lineTo(0, 22); g.lineTo(26, -8); g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#FFFFFF'; g.stroke();
    g.restore();
  }, 1);
  for (const [x, y, z, hand, dir] of [[-0.3, 1.2, -3.0, 'L', 'down'], [0.3, 1.45, -3.8, 'R', 'right'], [-0.3, 1.0, -4.4, 'L', 'left'],
    [0.3, 1.25, -5.8, 'R', 'down'], [-0.3, 1.45, -7.6, 'L', 'up'], [0.3, 1.0, -9.8, 'R', 'down']]) {
    const n = ctx.entity('standin-note');
    ctx.addRender(n, ctx.quad, simpleMat(note(pal[hand], dir)), 20 + (-z));
    n.setPosition(x, y, z); n.setLocalScale(0.24, 0.24, 1);
  }
}

// ---------------------------------------------------------------------------------------------
// Build and place
// ---------------------------------------------------------------------------------------------
const roots = {};   // one panel per button set, built once and toggled (shared meshes are never destroyed)
function place(r, mode) {
  if (mode === 'vr') {
    const { bearing, dist, height, width } = PLACE.vr, b = bearing * DEG;
    const pos = new pc.Vec3(Math.sin(b) * dist, height, -Math.cos(b) * dist);
    const eye = new pc.Vec3(0, 1.6, 0), toEye = eye.clone().sub(pos).normalize();
    r.setPosition(pos); r.lookAt(pos.clone().sub(toEye));
    const s = width / W; r.setLocalScale(s, s, s);
  } else if (mode === 'closeup') {
    const d = 1.5, k = 900 / TOTAL;
    r.setPosition(ctx.worldAt(800, 500, d)); r.setRotation(ctx.cameraRotation);
    const s = ctx.pxAt(d) * k; r.setLocalScale(s, s, s);
  } else {
    const { sx, sy, depth, k } = PLACE.flat;
    const pos = ctx.worldAt(sx, sy, depth), P = ctx.cameraPosition;
    const toEye = P.clone().sub(pos).normalize();
    const n = new pc.Vec3(toEye.x * 0.35, toEye.y * 0.2, toEye.z).normalize();   // the theme panels' turn (35% / 20%)
    r.setPosition(pos); r.lookAt(pos.clone().sub(n));
    const s = ctx.pxAt(depth) * k; r.setLocalScale(s, s, s);
  }
}
async function build(set, mode) {
  if (!roots[set]) {
    const r = ctx.entity('hud-panel-' + set);
    if (THEME === 'aqua') { await aquaLoad(); buildAqua(r, set); } else buildAero(r, set);
    roots[set] = r;
  }
  for (const [k, r] of Object.entries(roots)) r.enabled = k === set;
  place(roots[set], mode);
  window.__hudSet = set; window.__hudMode = mode;
}
if (MODE !== 'closeup') buildHighway();
await build(SET0, MODE === 'closeup' ? 'closeup' : '2d');
menu.xr.onChange(() => { build(menu.xr.active ? 'vr' : SET0, menu.xr.active ? 'vr' : (MODE === 'closeup' ? 'closeup' : '2d')); });

window.__menu = menu;
window.__hud = { build, PLACE, DATA, W, TOTAL };
await new Promise((ok) => { const t = () => (menu.moving ? requestAnimationFrame(t) : ok()); t(); });
window.__hudReady = true;
