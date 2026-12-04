// Menu layouts mockup: the frutiger-aqua parts every screen is built from (design only, not game code).
//
// The shared menu runtime (src/menu, from the review copy) runs the real frutiger-aqua theme: sky,
// sea, glass shapes, wrist markers, VR rays and the hold rules. Its own twelve targets are kept
// hidden, and every screen here is built from these parts instead, registered with
// menu.addTarget so mouse, touch, webcam wrists and VR rays select them on the runtime's rules.
//
// Parts reuse the theme's own shaders (FS_GLASS, FS_TEX), meshes (sphere, torus, rounded box), palette
// and type (Aqua Sans): clear glass around a white mat with an ink hairline, and the band of sunlight
// as hold progress. Coordinates are design px on the 1600x1000 frame; an item stands `depth` metres
// from the eye and its local units are design px.
import { FS_GLASS_TINT, FS_TEX, VS } from '@aerobeat/theme-aqua/shaders.js';
import { sphereMesh, torusMesh, roundedBox } from '@aerobeat/theme-aqua/geometry.js';
import { C, FONT } from '@aerobeat/theme-aqua/palette.js';

import { SOFT } from './palette.js';

export { C, FONT };
// Live binding: the review colour toggle swaps sub-text ink at draw time.
export { SOFT };
/** The part whose canvas is being drawn (for the text-overflow check). */
export const TEXT_BOX = { current: null };
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const approach = (cur, to, dt, rate = 10) => cur + (to - cur) * Math.min(1, dt * rate);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------------------------------------------------------------------------------------------
// Canvas helpers (2D drawing of mats, type and icons)
// ---------------------------------------------------------------------------------------------
export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil(w * S)); c.height = Math.max(2, Math.ceil(h * S));
  const g = c.getContext('2d'); g.scale(S, S); draw(g, w, h);
  return c;
}
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
/** Text in Aqua Sans; returns its width. Ellipsises past `max`. */
export function T(g, s, x, y, { size = 20, weight = 700, color = C.ink, align = 'left', max = 9999, font = FONT, inkCenter = false, onBounds } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  let t = String(s);
  const full = g.measureText(t).width;
  if (full > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  const metrics = g.measureText(t);
  // Canvas centre alignment centres advance width, not the visible glyph bounds.
  if (inkCenter) x += (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2;
  g.fillText(t, x, y);
  if (onBounds) onBounds({ text: t, left: x - metrics.actualBoundingBoxLeft, right: x + metrics.actualBoundingBoxRight,
    top: y - metrics.actualBoundingBoxAscent, bottom: y + metrics.actualBoundingBoxDescent });
  const w = metrics.width; g.restore();
  // text-overflow check: a label that had to be cut, or that runs past its part's edges, is recorded
  // (window.__mlOverflow, read by the E2E) so clipping fails a test instead of hiding in a screenshot
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const box = TEXT_BOX.current;
  // round parts (bubbles, rings): every corner of the text must sit inside the white disc
  const r0 = box?.round ? box.w / 2 - 3 : 0, top = y - size * 0.72, bot = y + size * 0.2;
  const outOfDisc = box?.round && [[left, top], [left + w, top], [left, bot], [left + w, bot]].some(([px, py]) => Math.hypot(px - box.w / 2, py - box.h / 2) > r0);
  if (box && (full > max + 0.5 || outOfDisc || left < -0.5 || left + w > box.w + 0.5 || y - size * 0.8 < -0.5 || y + size * 0.25 > box.h + 0.5)) {
    (globalThis.__mlOverflow ??= []).push({ part: box.name, text: String(s), cut: full > max + 0.5, x: Math.round(left), w: Math.round(w), boxW: Math.round(box.w), boxH: Math.round(box.h), y: Math.round(y) });
  }
  return w;
}
/** Word wrap into lines of at most maxW. */
export function wrapLines(g, text, maxW, { size = 20, weight = 400 } = {}) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (!cur || g.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur); g.restore();
  return out;
}
/** The theme's white mat with an ink hairline. */
export function mat(g, x, y, w, h, r) {
  rr(g, x, y, w, h, r); g.fillStyle = C.cloud; g.fill();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; rr(g, x + 0.5, y + 0.5, w - 1, h - 1, r); g.stroke();
}
/** The theme's cue pill: sunlight with ink type. */
export function sunPill(g, s, x, y, size = 16, { align = 'left', fill = C.sun } = {}) {
  g.save(); g.font = `700 ${size}px ${FONT}`;
  const w = g.measureText(s).width + size * 1.3, h = Math.round(size * 1.8), left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rr(g, left, y, w, h, h / 2); g.fillStyle = fill; g.fill(); g.restore();
  T(g, s, left + w / 2, y + h / 2 + size * 0.36, { size, align: 'center' });
  return w;
}
export function hairline(g, x, y, w) { g.fillStyle = 'rgba(11,69,102,0.16)'; g.fillRect(x, y, w, 1.2); }
export function coverDisc(g, img, cx, cy, r) {
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  if (img) { const k = Math.max(2 * r / img.width, 2 * r / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); }
  else { g.fillStyle = C.lagoon; g.fill(); }
  g.restore();
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.30)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
}
export function coverRect(g, img, x, y, w, h, r = 14) {
  g.save(); rr(g, x, y, w, h, r); g.clip();
  if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); }
  else { g.fillStyle = C.lagoon; g.fillRect(x, y, w, h); }
  g.restore();
}
/** A two-tone toggle switch, drawn. */
export function toggle(g, x, y, on, { locked = false } = {}) {
  rr(g, x, y, 54, 30, 15); g.fillStyle = locked ? 'rgba(11,69,102,0.12)' : on ? C.lagoon : 'rgba(11,69,102,0.18)'; g.fill();
  g.beginPath(); g.arc(on ? x + 39 : x + 15, y + 15, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.4)'; g.stroke();
}

/** Icons: ink strokes centred on (cx, cy), half-size u. */
export function glyph(g, kind, cx, cy, u, ink = C.ink) {
  g.save();
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = u * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (...p) => { g.beginPath(); g.moveTo(cx + p[0] * u, cy + p[1] * u); for (let i = 2; i < p.length; i += 2) g.lineTo(cx + p[i] * u, cy + p[i + 1] * u); g.stroke(); };
  if (kind === 'pause') { rr(g, cx - u * 0.78, cy - u, u * 0.55, u * 2, u * 0.16); g.fill(); rr(g, cx + u * 0.23, cy - u, u * 0.55, u * 2, u * 0.16); g.fill(); }
  else if (kind === 'play' || kind === 'resume') { g.beginPath(); g.moveTo(cx - u * 0.6, cy - u); g.lineTo(cx + u * 1.05, cy); g.lineTo(cx - u * 0.6, cy + u); g.closePath(); g.fill(); }
  else if (kind === 'calibrate') {
    g.beginPath(); g.arc(cx, cy - u * 0.74, u * 0.27, 0, Math.PI * 2); g.fill();
    line(-1.05, -0.22, 1.05, -0.22); line(0, -0.36, 0, 0.32); line(-0.48, 1.05, 0, 0.32, 0.48, 1.05);
  } else if (kind === 'volume' || kind === 'music') {
    g.beginPath(); g.moveTo(cx - u * 1.05, cy - u * 0.36); g.lineTo(cx - u * 0.6, cy - u * 0.36); g.lineTo(cx - u * 0.1, cy - u * 0.86);
    g.lineTo(cx - u * 0.1, cy + u * 0.86); g.lineTo(cx - u * 0.6, cy + u * 0.36); g.lineTo(cx - u * 1.05, cy + u * 0.36); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.5, -0.85, 0.85); g.stroke(); g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.95, -0.85, 0.85); g.stroke();
  } else if (kind === 'fullscreen') {
    const a = 0.95, b = 0.5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(sx * a, sy * (a - b), sx * a, sy * a, sx * (a - b), sy * a);
  } else if (kind === 'recenter') {
    const r = u * 0.88, t0 = -0.3 * Math.PI, t1 = 1.42 * Math.PI;
    g.beginPath(); g.arc(cx, cy, r, t0, t1); g.stroke();
    const ex = cx + r * Math.cos(t1), ey = cy + r * Math.sin(t1), dx = -Math.sin(t1), dy = Math.cos(t1), nx = Math.cos(t1), ny = Math.sin(t1), h = u * 0.46;
    g.beginPath(); g.moveTo(ex + dx * h, ey + dy * h); g.lineTo(ex + nx * h * 0.75, ey + ny * h * 0.75); g.lineTo(ex - nx * h * 0.75, ey - ny * h * 0.75); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx, cy, u * 0.24, 0, Math.PI * 2); g.fill();
  } else if (kind === 'exitvr') {
    g.lineWidth = u * 0.2; rr(g, cx - u * 1.05, cy - u * 0.38, u * 2.1, u * 1.0, u * 0.3); g.stroke();
    g.beginPath(); g.arc(cx, cy + u * 0.62, u * 0.26, Math.PI, 0); g.stroke();
    line(0, -0.15, 0, -1.1); line(-0.36, -0.76, 0, -1.12, 0.36, -0.76);
  } else if (kind === 'settings') {
    g.lineWidth = u * 0.2;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(Math.cos(a) * 0.62, Math.sin(a) * 0.62, Math.cos(a) * 1.0, Math.sin(a) * 1.0); }
    g.lineWidth = u * 0.24; g.beginPath(); g.arc(cx, cy, u * 0.62, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, u * 0.24, 0, 7); g.stroke();
  } else if (kind === 'account') {
    g.beginPath(); g.arc(cx, cy - u * 0.38, u * 0.42, 0, 7); g.fill();
    g.beginPath(); g.arc(cx, cy + u * 1.05, u * 0.9, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); g.fill();
  } else if (kind === 'back') { g.lineWidth = u * 0.3; line(0.4, -0.9, -0.5, 0, 0.4, 0.9); }
  else if (kind === 'next') { g.lineWidth = u * 0.3; line(-0.4, -0.9, 0.5, 0, -0.4, 0.9); }
  else if (kind === 'library') { g.lineWidth = u * 0.18; for (const dx of [-0.72, 0, 0.72]) { rr(g, cx + dx * u - u * 0.24, cy - u * 0.9, u * 0.48, u * 1.8, u * 0.08); g.stroke(); } }
  else if (kind === 'search') { g.lineWidth = u * 0.24; g.beginPath(); g.arc(cx - u * 0.2, cy - u * 0.2, u * 0.62, 0, 7); g.stroke(); line(0.25, 0.25, 0.95, 0.95); }
  else if (kind === 'check') { g.lineWidth = u * 0.3; line(-0.8, 0, -0.25, 0.6, 0.85, -0.6); }
  else if (kind === 'close') { g.lineWidth = u * 0.28; line(-0.7, -0.7, 0.7, 0.7); line(0.7, -0.7, -0.7, 0.7); }
  else if (kind === 'rewind') { g.lineWidth = u * 0.22; g.beginPath(); g.arc(cx, cy, u * 0.85, -0.5 * Math.PI, 1.2 * Math.PI); g.stroke(); line(-0.35, -1.15, 0.05, -0.85, -0.35, -0.5); T(g, '10', cx, cy + u * 0.35, { size: u * 0.9, align: 'center' }); }
  else if (kind === 'restart') { g.lineWidth = u * 0.22; g.beginPath(); g.arc(cx, cy, u * 0.85, -0.3 * Math.PI, 1.5 * Math.PI); g.stroke(); line(0.25, -1.2, 0.5, -0.7, 0.0, -0.55); }
  else if (kind === 'quit') { g.lineWidth = u * 0.22; rr(g, cx - u * 0.9, cy - u, u * 1.1, u * 2, u * 0.2); g.stroke(); line(0.0, 0, 1.0, 0); line(0.65, -0.35, 1.0, 0, 0.65, 0.35); }
  else if (kind === 'skip') { g.beginPath(); g.moveTo(cx - u * 0.9, cy - u * 0.8); g.lineTo(cx + u * 0.4, cy); g.lineTo(cx - u * 0.9, cy + u * 0.8); g.closePath(); g.fill(); rr(g, cx + u * 0.5, cy - u * 0.8, u * 0.32, u * 1.6, u * 0.1); g.fill(); }
  else if (kind === 'options') { g.lineWidth = u * 0.2; for (const [y, k] of [[-0.6, -0.3], [0, 0.4], [0.6, -0.1]]) { line(-1, y, 1, y); g.beginPath(); g.arc(cx + k * u, cy + y * u, u * 0.22, 0, 7); g.fillStyle = C.cloud; g.fill(); g.stroke(); } }
  else if (kind === 'link') { g.lineWidth = u * 0.22; rr(g, cx - u * 1.0, cy - u * 0.4, u * 1.1, u * 0.8, u * 0.4); g.stroke(); rr(g, cx - u * 0.1, cy - u * 0.4, u * 1.1, u * 0.8, u * 0.4); g.stroke(); }
  else if (kind === 'browser') { g.lineWidth = u * 0.2; rr(g, cx - u, cy - u * 0.8, u * 2, u * 1.6, u * 0.2); g.stroke(); line(-1, -0.35, 1, -0.35); }
  else if (kind === 'phone') { g.lineWidth = u * 0.2; rr(g, cx - u * 0.55, cy - u, u * 1.1, u * 2, u * 0.25); g.stroke(); line(-0.15, 0.72, 0.15, 0.72); }
  else if (kind === 'webcam') { g.lineWidth = u * 0.2; g.beginPath(); g.arc(cx, cy - u * 0.15, u * 0.75, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy - u * 0.15, u * 0.3, 0, 7); g.fill(); line(-0.6, 1.0, 0.6, 1.0); line(0, 0.6, 0, 1.0); }
  else if (kind === 'headset') { g.lineWidth = u * 0.2; rr(g, cx - u * 1.05, cy - u * 0.5, u * 2.1, u * 1.0, u * 0.35); g.stroke(); g.beginPath(); g.arc(cx, cy + u * 0.5, u * 0.26, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(cx - u * 0.5, cy, u * 0.18, 0, 7); g.arc(cx + u * 0.5, cy, u * 0.18, 0, 7); g.fill(); }
  else if (kind === 'flow') { g.lineWidth = u * 0.26; g.beginPath(); g.moveTo(cx - u, cy + u * 0.5); g.bezierCurveTo(cx - u * 0.3, cy - u * 1.2, cx + u * 0.3, cy + u * 1.2, cx + u, cy - u * 0.5); g.stroke(); }
  else if (kind === 'boxing') { rr(g, cx - u * 0.75, cy - u * 0.9, u * 1.5, u * 1.3, u * 0.55); g.fill(); rr(g, cx - u * 0.5, cy + u * 0.45, u * 1.0, u * 0.5, u * 0.12); g.fill(); }
  else if (kind === 'friends') { for (const [dx, k] of [[-0.45, 0.8], [0.5, 1]]) { g.beginPath(); g.arc(cx + dx * u, cy - u * 0.35, u * 0.32 * k, 0, 7); g.fill(); g.beginPath(); g.arc(cx + dx * u, cy + u * 0.85, u * 0.62 * k, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill(); } }
  else if (kind === 'mic') { rr(g, cx - u * 0.35, cy - u, u * 0.7, u * 1.3, u * 0.35); g.fill(); g.lineWidth = u * 0.18; g.beginPath(); g.arc(cx, cy - u * 0.05, u * 0.65, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); line(0, 0.6, 0, 1.0); line(-0.4, 1.0, 0.4, 1.0); }
  else if (kind === 'crown') crown(g, cx, cy, u);
  else if (kind === 'lock') { g.lineWidth = u * 0.22; g.beginPath(); g.arc(cx, cy - u * 0.25, u * 0.5, Math.PI, 0); g.stroke(); rr(g, cx - u * 0.75, cy - u * 0.25, u * 1.5, u * 1.15, u * 0.2); g.fill(); }
  g.restore();
}
/** The Premium crown: sunlight gold with an ink outline. */
export function crown(g, cx, cy, u) {
  g.save();
  g.beginPath();
  g.moveTo(cx - u, cy + u * 0.6); g.lineTo(cx - u, cy - u * 0.35); g.lineTo(cx - u * 0.45, cy + u * 0.05); g.lineTo(cx, cy - u * 0.7);
  g.lineTo(cx + u * 0.45, cy + u * 0.05); g.lineTo(cx + u, cy - u * 0.35); g.lineTo(cx + u, cy + u * 0.6); g.closePath();
  g.fillStyle = '#FFC93C'; g.fill(); g.lineWidth = Math.max(1.2, u * 0.14); g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke();
  g.restore();
}
/** A crown badge: white disc with the crown, for the corner of a locked item. */
export function crownBadge(g, cx, cy, r) {
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; g.stroke();
  crown(g, cx, cy + r * 0.05, r * 0.58);
}

// ---------------------------------------------------------------------------------------------
// The kit
// ---------------------------------------------------------------------------------------------
/**
 * @param {*} menu the shared runtime (createMenu), frutiger-aqua loaded
 */
export function createKit(menu, pc) {
  const ctx = menu.context;
  const skyMat = menu.app.root.findByName('sky').render.meshInstances[0].material;
  const SKY = skyMat.getParameter('uSky')?.data, SKY_LO = skyMat.getParameter('uSkyLo')?.data;
  // Shared meshes: pinned with an extra reference, so destroying one screen's parts never frees
  // a mesh that other parts (or the runtime's own quad) still draw.
  const keep = (m) => { m.incRefCount(); return m; };
  keep(ctx.quad);
  const SPHERE = keep(sphereMesh(ctx.mesh));
  const boxCache = new Map();
  const box = (hx, hy, hz, r) => { const k = [hx, hy, hz, r].map((v) => Math.round(v)).join(); if (!boxCache.has(k)) boxCache.set(k, keep(roundedBox(ctx.mesh, hx, hy, hz, r).mesh)); return boxCache.get(k); };
  const torusCache = new Map();
  const torus = (R, r) => { const k = R + ',' + r; if (!torusCache.has(k)) torusCache.set(k, keep(torusMesh(ctx.mesh, R, r, 96, 22))); return torusCache.get(k); };

  function material(name, fs, { depthWrite = false, cull = pc.CULLFACE_NONE, params = {} } = {}) {
    const m = new pc.ShaderMaterial({ uniqueName: 'ml-' + name, vertexGLSL: VS, fragmentGLSL: fs,
      attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
    m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = depthWrite; m.cull = cull;
    for (const [k, v] of Object.entries({ uWob: 0, uAlpha: 1, uSink: 1000, uFloor: -100, uSky: SKY, uSkyLo: SKY_LO, ...params })) m.setParameter(k, v);
    m.update();
    return m;
  }
  const glass = (base, mode = 1, extra = {}) => material('glass', FS_GLASS_TINT, { depthWrite: true, cull: pc.CULLFACE_BACK,
    params: { uTint: [1, 1, 1], uTube: 1, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: mode, uRefl: 0, uBase: base, uPx: 0.001, ...extra } });
  const texMat = (tex) => material('tex', FS_TEX, { depthWrite: true, params: { uTex: tex, uSink: 1 } });

  const items = new Set();
  let nextId = 0;
  let tip = null;          // the Premium tip (one at a time)

  /**
   * One part of a screen.
   * @param {object} o
   * @param {'panel'|'pill'|'bubble'|'ring'|'plate'} o.kind panel: glass slab round a mat (no input unless onSelect);
   *   pill: a rounded glass button (corner: prominent Back/Play); bubble: a glass sphere with a disc;
   *   ring: the hero's glass ring round a disc; plate: a flat mat only.
   * @param {number} o.x @param {number} o.y centre on the design frame (px)
   * @param {number} o.w @param {number} o.h size (px); a bubble uses w as its diameter
   * @param {(g: CanvasRenderingContext2D, w: number, h: number, it: object) => void} [o.draw] the content (defaults draw the label)
   * @param {string} [o.label] @param {string} [o.sub] @param {string} [o.icon]
   * @param {() => void} [o.onSelect] makes it a target
   * @param {boolean} [o.locked] Premium: shows a crown; completed click/hold shows "Part of AeroBeat Premium" + Upgrade
   * @param {boolean} [o.corner] prominent white Aqua pill action (use kind: 'pill', w: 320, h: 120)
   * @param {boolean} [o.accent] sunlit (the one accent on a screen)
   * @param {number} [o.depth] metres from the eye (default 1.75)
   * @param {string} [o.name] stable target name (probes)
   */
  function add(o) {
    const it = { ...o, key: o.name ?? null, id: `${o.name ?? 'ml-' + o.kind}#${nextId++}`, show: 0, want: 1, hoverAmt: 0, armSm: 0, flash: 0, mats: [], glassMats: [], texs: [], alive: true };
    const depth = o.depth ?? 1.75, px = ctx.pxAt(depth);
    it.px = px;
    const root = new pc.Entity(it.id); menu.app.root.addChild(root);
    it.root = root;
    it.base = ctx.worldAt(o.x, o.y, depth);
    root.setPosition(it.base); root.setRotation(ctx.cameraRotation); root.setLocalScale(px, px, px);
    const inner = new pc.Entity('inner'); root.addChild(inner); it.inner = inner;
    const order = o.order ?? (o.kind === 'panel' || o.kind === 'plate' ? 150 : 160);
    const w = o.w, h = o.h ?? o.w;
    it.canvasSize = [w, h];
    // content plate
    const plateW = o.kind === 'bubble' ? w * 0.86 : o.kind === 'ring' ? w * 0.7 : w;
    const plateH = o.kind === 'bubble' ? w * 0.86 : o.kind === 'ring' ? w * 0.7 : h;
    it.plateSize = [plateW, plateH];
    const plate = new pc.Entity('plate'); inner.addChild(plate);
    it.plateMat = texMat(null); it.mats.push(it.plateMat);
    // Protect corner icon/type from shell glare without moving its projection plane.
    if (o.corner) { it.plateMat.depthTest = false; it.plateMat.depthWrite = false; it.plateMat.update(); }
    ctx.addRender(plate, ctx.quad, it.plateMat, o.corner ? order + 2 : order);
    plate.setLocalScale(plateW, plateH, 1);
    it.plate = plate;
    // glass
    if (o.kind === 'panel' || o.kind === 'pill') {
      // roundedBox needs its corner radius within every half-extent: a pill is a glass capsule
      // (depth = height), a panel a thin slab with 12 px rounding
      const pad = o.kind === 'panel' ? 12 : 6, r = o.kind === 'panel' ? 12 : Math.min((h + 2 * pad) / 2, (w + 2 * pad) / 2), hz = o.kind === 'panel' ? 12 : r;
      const gm = glass(o.kind === 'panel' ? 0.05 : 0.06, 1); it.glassMats.push(gm); it.mats.push(gm);
      const slab = new pc.Entity('slab'); inner.addChild(slab);
      ctx.addRender(slab, box(w / 2 + pad, h / 2 + pad, hz, r), gm, order + 1);
      plate.setLocalPosition(0, 0, 0);
    } else if (o.kind === 'bubble') {
      const gm = glass(0.07, 1); it.glassMats.push(gm); it.mats.push(gm);
      const ball = new pc.Entity('ball'); inner.addChild(ball);
      ctx.addRender(ball, SPHERE, gm, order + 1); ball.setLocalScale(w / 2, w / 2, w / 2);
      plate.setLocalPosition(0, 0, w * 0.05);
    } else if (o.kind === 'ring') {
      const R = w / 2, tube = w * 0.068, gm = glass(0.45, 0, { uTube: tube });
      it.glassMats.push(gm); it.mats.push(gm);
      const ring = new pc.Entity('ring'); inner.addChild(ring);
      ring.setLocalEulerAngles(0, 14, 0);
      ctx.addRender(ring, torus(R - tube, tube), gm, order + 1);
    }
    it.redraw = (draw = it.draw) => {
      it.draw = draw;
      const [pw, ph] = it.plateSize;
      it.textBounds = [];
      TEXT_BOX.current = { name: it.key ?? it.id, w: pw, h: ph, round: o.kind === 'bubble' || o.kind === 'ring' };
      if (globalThis.__mlOverflow) globalThis.__mlOverflow = globalThis.__mlOverflow.filter((r) => r.part !== (it.key ?? it.id));
      const c = makeCanvas(pw, ph, (g) => {
        drawContent(g, pw, ph, it);
        if (it.locked) {
          g.save(); g.globalCompositeOperation = 'source-atop';
          g.fillStyle = 'rgba(0,20,35,0.28)'; g.fillRect(0, 0, pw, ph); g.restore();
        }
      }, o.canvasScale ?? (o.kind === 'panel' || o.kind === 'plate' ? 2 : 3));
      TEXT_BOX.current = null;
      const old = it.tex;
      it.canvas = c; it.tex = ctx.texture(c, { mips: true });
      it.plateMat.setParameter('uTex', it.tex);
      if (old) old.destroy();
    };
    it.set = (patch) => { Object.assign(it, patch); it.redraw(); };
    it.redraw();
    if (o.onSelect) {
      it.target = menu.addTarget(it.id, root, {
        onSelect: () => {
          if (!it.alive || it.show < 0.9 || it.want < 1 || it.disabled) return;
          if (it.locked) { showTip(it); return; }
          it.flash = 1;
          o.onSelect(it);
        },
      });
    }
    root.enabled = false;
    items.add(it);
    return it;
  }

  /** Default content: the white mat, icon, label and sub-line, a crown if locked. */
  function drawContent(g, w, h, it) {
    const k = it.kind;
    if (k === 'bubble' || k === 'ring') {
      const r = w / 2;
      // Round UI content shares the theme's contrast disc, including custom-drawn
      // labels/icons. Leave empty decorative bubbles clear; keep their glass shape.
      if (k === 'ring' || it.label || it.icon || it.draw) {
        g.beginPath(); g.arc(r, r, r - 1.5, 0, Math.PI * 2); g.fillStyle = it.accent ? C.sun : C.cloud; g.fill();
        g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; g.beginPath(); g.arc(r, r, r - 2, 0, Math.PI * 2); g.stroke();
      }
      if (it.draw) it.draw(g, w, h, it);
      else {
        const hasIcon = Boolean(it.icon);
        if (hasIcon) glyph(g, it.icon, r, it.label ? r - w * 0.12 : r, w * 0.16);
        if (it.label && !hasIcon && [...it.label].length <= 2) T(g, it.label, r, r + w * 0.17, { size: Math.round(w * 0.46), align: 'center' });
        else if (it.label) {
          const lines = wrapLines(g, it.label, w * 0.76, { size: Math.round(w * 0.15), weight: 700 }).slice(0, 2);
          const y0 = hasIcon ? r + w * 0.2 : r + w * 0.06 - (lines.length - 1) * w * 0.08 - (it.sub ? w * 0.06 : 0);
          lines.forEach((l, i) => T(g, l, r, y0 + i * w * 0.16, { size: Math.round(w * 0.15), align: 'center', max: w * 0.8 }));
          if (it.sub) T(g, it.sub, r, y0 + lines.length * w * 0.16, { size: Math.round(w * 0.11), weight: 400, align: 'center', color: SOFT, max: w * 0.74 });
        }
      }
      if (it.locked) crownBadge(g, w * 0.78, w * 0.2, w * 0.12);
      return;
    }
    // panel, pill, plate: a rounded mat
    const r = k === 'pill' ? h / 2 : 26;
    if (!it.noMat) {
      rr(g, 2, 2, w - 4, h - 4, r); g.fillStyle = it.accent && !it.corner ? C.sun : C.cloud; g.fill();
      g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; rr(g, 2.5, 2.5, w - 5, h - 5, r); g.stroke();
    }
    if (it.draw) it.draw(g, w, h, it);
    else if (k === 'pill' && it.corner) {
      // Prominent corner action, using the same capsule glass/mat as other pills.
      const size = it.size ?? Math.round(Math.min(40, h * 0.32));
      const subSize = Math.round(size * 0.58);
      const cy = it.sub ? h / 2 - subSize * 0.65 : h / 2;
      g.font = `700 ${size}px ${FONT}`;
      const tw = g.measureText(it.label ?? '').width;
      if (it.icon) glyph(g, it.icon, w / 2 - tw / 2 - size * 0.36 - 12, cy, size * 0.36);
      const centered = (role) => it.label === 'Back' ? {
        inkCenter: true, onBounds: (bounds) => it.textBounds.push({ role, ...bounds }),
      } : {};
      T(g, it.label ?? '', w / 2, cy + size * 0.36, { size, align: 'center', max: w - 32, ...centered('label') });
      if (it.sub) T(g, it.sub, w / 2, cy + size * 0.36 + subSize * 1.35,
        { size: subSize, weight: 400, align: 'center', color: SOFT, max: w - 32, ...centered('subtitle') });
    }
    else if (k === 'pill') {
      const size = it.size ?? Math.round(Math.min(26, h * 0.36));
      g.font = `700 ${size}px ${FONT}`;
      const tw = it.label ? g.measureText(it.label).width : 0, iw = it.icon ? size * 1.1 : 0, gap = it.icon && it.label ? 12 : 0;
      const x0 = (w - tw - iw - gap) / 2, cy = it.sub ? h * 0.42 : h / 2;
      if (it.icon) glyph(g, it.icon, x0 + iw / 2, cy, size * 0.42);
      if (it.label) T(g, it.label, x0 + iw + gap, cy + size * 0.36, { size });
      if (it.sub) T(g, it.sub, w / 2, h * 0.42 + size * 1.25, { size: Math.round(size * 0.62), weight: 400, align: 'center', color: SOFT, max: w - 24 });
    }
    if (it.locked) crownBadge(g, w - Math.min(22, h * 0.32) - 4, Math.min(22, h * 0.32) + 4, Math.min(18, h * 0.28));
  }

  // ---- the Premium tip: "Part of AeroBeat Premium" and one Upgrade button --------------------
  let onUpgrade = () => {};
  function showTip(it) {
    if (!it.alive || it.removing || it.want < 1) return;
    // Only the target's completed-select callback opens this modal. Hover never does.
    // Once selected it stays until Upgrade, Close, or a screen change.
    if (tip && tip.of === it) return;
    hideTip();
    const right = it.x < 1100;
    const w = 400, h = 184, x = Math.max(w / 2 + 60, Math.min(1600 - w / 2 - 60, right ? it.x + (it.w / 2) + w / 2 + 10 : it.x - it.w / 2 - w / 2 - 10));
    const y = Math.max(h / 2 + 60, Math.min(1000 - h / 2 - 60, it.y));
    const dim = add({ kind: 'plate', x: 800, y: 500, w: 9600, h: 6000, canvasScale: 0.0625, depth: 1, order: 400, noMat: true, name: 'premium-dim',
      draw: (g, W, H) => { g.fillStyle = 'rgba(0,15,30,0.48)'; g.fillRect(0, 0, W, H); } });
    const panel = add({ kind: 'panel', x, y, w, h, depth: (it.depth ?? 1.75) - 0.05, order: 410, name: 'premium-tip',
      draw: (g) => {
        crown(g, 38, 52, 16);
        T(g, 'Part of AeroBeat Premium', 70, 59, { size: 21, max: w - 96 });
      } });
    const close = add({ kind: 'bubble', x: x + w / 2 + 6, y: y - h / 2 - 6, w: 56, depth: (it.depth ?? 1.75) - 0.09, order: 430, icon: 'close', name: 'premium-close',
      onSelect: () => hideTip() });
    const btn = add({ kind: 'pill', x, y: y + 40, w: 200, h: 52, depth: (it.depth ?? 1.75) - 0.08, order: 420, accent: true, label: 'Upgrade', name: 'premium-upgrade',
      onSelect: () => { hideTip(); onUpgrade(it); } });
    // Manual draw order alone cannot beat depth written by foreground glass.
    // These existing kit materials render after the dimmer without depth rejection.
    for (const p of [dim, panel, btn, close]) for (const m of p.mats) {
      m.depthTest = false; m.depthWrite = false; m.update();
    }
    for (const p of [dim, panel, btn, close]) p.revealPanel = panel;
    tip = { of: it, parts: [dim, panel, btn, close] };
    // Keep the selected source and modal controls active; all neighbours stay muted,
    // including those under the prompt controls.
    tip.muted = menu.hands.targets.filter((t) => !t.disabled && t.name !== it.id && t.name !== btn.id && t.name !== close.id);
    for (const t of tip.muted) t.disabled = true;
  }
  function hideTip() {
    if (!tip) return;
    for (const p of tip.parts) remove(p);
    for (const t of tip.muted ?? []) t.disabled = false;
    tip = null;
  }

  function remove(it) {
    it.want = 0; it.removing = true;
    // Removing a panel dismisses its content as one group, never as flying parts.
    if (it.revealPanel === it) for (const member of items) if (member.revealPanel === it) {
      member.want = 0; member.removing = true;
    }
  }
  function destroy(it) {
    if (!it.alive) return;
    it.alive = false; items.delete(it);
    it.root.destroy();
    it.tex?.destroy();
    if (it.target) { const h = menu.hands.targets.find((t) => t.name === it.id); if (h) { h.disabled = true; menu.hands.targets.splice(menu.hands.targets.indexOf(h), 1); } }
  }

  const tmp = new pc.Vec3();
  /** Per frame: show/hide motion (rise out of the sea, sink back), hover lift, hold band, flash. */
  function update(dt) {
    // Advance only group owners. Interiors consume exactly the same progress,
    // even when the owner was built after its content or is being dismissed.
    for (const it of items) if (it.revealPanel === it) {
      // Per-panel reveal delay is counted here, not by timers, so the small ordered
      // stagger survives slow frames (two timers can otherwise fire in one frame).
      let step = dt;
      if (it.want > it.show && it.revealDelay > 0) {
        it.revealDelay -= dt;
        if (it.revealDelay > 0) continue;
        step = -it.revealDelay; it.revealDelay = 0;
      }
      it.show = it.want > it.show ? Math.min(it.want, it.show + step / 0.375) : Math.max(it.want, it.show - dt / 0.32);
    }
    for (const it of [...items]) {
      const owner = it.revealPanel;
      if (owner && it !== owner) it.show = it.removing && !owner.removing ? 0 : owner.show;
      else if (!owner) it.show = it.want; // Unrevealed dynamic artwork never flies independently.
      if (it.removing && it.show <= 0) { destroy(it); continue; }
      const vis = it.show > 0.001 && !it.hidden;
      it.root.enabled = vis;
      if (!vis) continue;
      const t = it.target;
      // the runtime's resting-wrist rule: a part that rises under a resting pointer must be left once
      if (t && it.show < 0.99 && t.hover) t.blocked = true;
      const hover = t && t.hover && t.live && !it.disabled ? 1 : 0;
      it.hoverAmt = approach(it.hoverAmt, hover, dt, 10);
      it.armSm = approach(it.armSm, t && !it.disabled ? t.arm : 0, dt, 12);
      it.flash = Math.max(0, it.flash - dt * 2.5);
      const s = it.want >= it.show ? easeOutBack(it.show) : it.show;
      const lift = (s - 1) * 90 + it.hoverAmt * 8 + it.armSm * 14;
      tmp.copy(it.base); it.root.setPosition(tmp.x, tmp.y + lift * it.px, tmp.z);
      const alpha = clamp01(it.show * 1.4) * (it.disabled ? 0.45 : 1) * (it.fade ?? 1);
      for (const m of it.mats) m.setParameter('uAlpha', alpha);
      for (const m of it.glassMats) {
        m.setParameter('uTint', it.locked ? [0.48, 0.55, 0.6] : [1, 1, 1]);
        m.setParameter('uHover', it.hoverAmt); if (!it.manualProg) m.setParameter('uProg', it.accent ? Math.max(it.armSm, 1) : it.armSm);
        m.setParameter('uFlash', it.flash);
      }
    }
  }
  menu.app.on('update', (dt) => update(Math.min(0.1, dt)));

  /** Live Back text ink bounds. Local units are canvas px; projected units are
   * camera render-target px (not CSS px). Assert deltaX for each label/subtitle;
   * their separate vertical baselines intentionally differ. Hidden/exiting parts are omitted.
   */
  function textBounds() {
    const rows = [];
    for (const it of items) {
      if (!it.corner || it.label !== 'Back' || !it.alive || it.removing || it.hidden || it.show < 0.99 || it.want < 1) continue;
      const [w, h] = it.plateSize;
      const bubble = ctx.camera.camera.worldToScreen(it.root.getPosition());
      const matrix = it.plate.getWorldTransform();
      for (const b of it.textBounds ?? []) {
        const points = [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]].map(([x, y]) =>
          ctx.camera.camera.worldToScreen(matrix.transformPoint(new pc.Vec3(x / w - 0.5, 0.5 - y / h, 0))));
        const left = Math.min(...points.map((p) => p.x)), right = Math.max(...points.map((p) => p.x));
        rows.push({ part: it.key ?? it.id, id: it.id, role: b.role, text: b.text,
          local: { left: b.left, right: b.right, top: b.top, bottom: b.bottom,
            centerX: (b.left + b.right) / 2, bubbleCenterX: w / 2, deltaX: (b.left + b.right - w) / 2 },
          projected: { left, right, top: Math.min(...points.map((p) => p.y)), bottom: Math.max(...points.map((p) => p.y)),
            centerX: (left + right) / 2, bubbleCenterX: bubble.x, deltaX: (left + right) / 2 - bubble.x } });
      }
    }
    return rows;
  }
  globalThis.__mlTextBounds = textBounds;

  return {
    ctx, pc, menu, add, remove, items, hideTip, showTip, textBounds,
    set onUpgrade(fn) { onUpgrade = fn; },
    /** Removes every item (screen change), except those flagged `keep`. */
    clear(filter = () => true) { hideTip(); for (const it of items) if (!it.keep && filter(it)) remove(it); },
    /** Reveal outer panels, carrying their complete content with them. */
    reveal(list, { delay = 0.12, stagger = 0.04 } = {}) {
      const parts = [...new Set(list)].filter(it => it?.alive && !it.removing);
      if (!parts.length) return;
      const area = it => it.w * (it.h ?? it.w);
      const contains = (outer, inner) => outer !== inner && area(outer) > area(inner)
        && Math.abs(inner.x - outer.x) + inner.w / 2 <= outer.w / 2 + 12
        && Math.abs(inner.y - outer.y) + (inner.h ?? inner.w) / 2 <= (outer.h ?? outer.w) / 2 + 12;
      const panels = parts.filter(it => it.kind === 'panel');
      const owners = panels.filter(it => !panels.some(outer => contains(outer, it)));
      // Hero/button-only screens still have one owning composition, not one
      // entrance per glyph. No artificial visible panel or new layout is added.
      if (!owners.length) owners.push(parts[0]);
      const distance = (panel, it) => Math.hypot(
        Math.max(0, Math.abs(it.x - panel.x) - panel.w / 2),
        Math.max(0, Math.abs(it.y - panel.y) - (panel.h ?? panel.w) / 2));
      for (const it of parts) {
        const containing = owners.filter(panel => panel === it || contains(panel, it));
        it.revealPanel = (containing.length ? containing.sort((a, b) => area(a) - area(b))
          : [...owners].sort((a, b) => distance(a, it) - distance(b, it)))[0];
        it.show = 0; it.want = 0;
      }
      owners.forEach((owner, i) => { owner.revealDelay = delay + i * stagger; });
      for (const it of parts) it.want = 1;
    },
  };
}
