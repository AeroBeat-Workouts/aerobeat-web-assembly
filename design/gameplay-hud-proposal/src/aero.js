// frutiger-aero drawing for the gameplay HUD proposal mock (not game code).
//
// The panel glass and the icon buttons are the theme's own parts (aerobeat-theme-frutiger-aero 0.4.0):
//   - the glass is the theme's FS_PANEL (src/shaders.js), the same frosted panel as its menu targets;
//   - the buttons are aeroIconButton from @aerobeat/theme-frutiger-aero/parts (tile, lens, glyph, label).
// Every HUD glyph comes from the theme's ICON_KINDS (the eight HUD glyphs landed in theme 395ac56).
export { default } from '../../../../aerobeat-theme-frutiger-aero/src/index.js';
import { aeroIconButton, ICON_STYLE } from '@aerobeat/theme-frutiger-aero/parts';
import { makeShaders } from '../../../../aerobeat-theme-frutiger-aero/src/shaders.js';
import { rr, shaderMat } from './draw.js';

export const FONT = 'Selawik';
/** Text: white, bold, with a soft dark shadow (contrast from weight + shadow + the frost patch). */
export const C = { ink: '#FFFFFF', soft: 'rgba(255,255,255,0.78)', accentInk: '#FFE27A' };
export const TEXT_SHADOW = 'rgba(0,30,90,0.55)';
/** Theme kit gameplay colours (aerobeat-web-contracts-theme-kit fixture frutiger-aero.json). */
export const gameplay = Object.freeze({ noteColors: { left: '#1C9BE8', right: '#7CD43A' }, playfieldColor: '#E8F6FF' });

// ---- canvas parts ----------------------------------------------------------------------------
/** A denser frost patch behind text: a soft blue-white veil with feathered edges. */
export function patch(g, x, y, w, h, r) {
  g.save();
  g.filter = 'blur(6px)';
  rr(g, x + 4, y + 4, w - 8, h - 8, r); g.fillStyle = 'rgba(0,70,190,0.20)'; g.fill();
  g.restore();
}
export function chip(g, s, x, y, { size = 14, gold = false, align = 'left' } = {}) {
  g.font = `700 ${size}px ${FONT}`;
  const w = g.measureText(s).width + size * 1.1, h = Math.round(size * 1.6), left = align === 'right' ? x - w : x;
  rr(g, left, y, w, h, h / 2); g.fillStyle = gold ? '#FFD23F' : 'rgba(255,255,255,0.92)'; g.fill();
  g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = gold ? '#0B3470' : '#0A5BE0'; g.fillText(s, left + w / 2, y + h / 2 + size * 0.36);
  return w;
}
export function tick(g, cx, cy) {
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.stroke();
  g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 1, cy + 4); g.lineTo(cx + 6, cy - 4); g.stroke(); g.restore();
}
/** The current song's row: a lighter frost inset, no stroke. */
export function activeRow(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,40,120,0.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3;
  rr(g, x, y, w, h, 14); g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill(); g.restore();
  rr(g, x, y, w, h, 14); g.fillStyle = 'rgba(0,70,190,0.14)'; g.fill();
}
export function timeline(g, x, y, w, h, p, glow) {
  rr(g, x, y, w, h, h / 2); g.fillStyle = 'rgba(0,40,120,0.30)'; g.fill();
  const fx = x + w * p, fg = g.createLinearGradient(0, y, 0, y + h);
  fg.addColorStop(0, '#7FE0FF'); fg.addColorStop(1, '#1E8BFF');
  rr(g, x, y, fx - x, h, h / 2); g.fillStyle = fg; g.fill();
  g.save(); if (glow) { g.shadowColor = 'rgba(150,240,255,0.95)'; g.shadowBlur = 10; }
  g.beginPath(); g.arc(fx, y + h / 2, 8, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
}
export function step(g, cx, cy, r, on, fresh) {
  if (fresh) { const hg = g.createRadialGradient(cx, cy, 3, cx, cy, r * 3); hg.addColorStop(0, 'rgba(170,250,255,0.95)'); hg.addColorStop(1, 'rgba(170,250,255,0)'); g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, r * 3, 0, 7); g.fill(); }
  g.beginPath(); g.arc(cx, cy, r, 0, 7);
  if (on) { const pg = g.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, r); pg.addColorStop(0, '#FFF2B0'); pg.addColorStop(1, '#FFC21A'); g.fillStyle = pg; g.fill(); }
  else { g.fillStyle = 'rgba(0,40,120,0.28)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.stroke(); }
}
/** HUD button -> the theme's icon kind (ICON_KINDS). */
const KIND = { resume: 'play', restart: 'replay', exitvr: 'exitVr', exitWorkout: 'back' };
/**
 * A pill button (the pause options): a lighter frost capsule like the current song's row; the accent
 * (Resume) takes the theme's accent gel. Text stays white.
 */
export function pill(g, x, y, w, h, accent) {
  g.save(); g.shadowColor = 'rgba(0,40,120,0.22)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
  rr(g, x, y, w, h, h / 2);
  if (accent) { const ag = g.createLinearGradient(0, y, 0, y + h); ag.addColorStop(0, ICON_STYLE.accentTop); ag.addColorStop(1, ICON_STYLE.accentBottom); g.fillStyle = ag; }
  else g.fillStyle = 'rgba(255,255,255,0.20)';
  g.fill(); g.restore();
  const gl = g.createLinearGradient(0, y, 0, y + h * 0.55); gl.addColorStop(0, 'rgba(255,255,255,0.34)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  rr(g, x + 2, y + 1.5, w - 4, h * 0.5, [h / 2, h / 2, h * 0.2, h * 0.2]); g.fillStyle = gl; g.fill();
  if (!accent) { rr(g, x, y, w, h, h / 2); g.fillStyle = 'rgba(0,70,190,0.12)'; g.fill(); }
}
/** The icon in a pill: the theme's Aero icon button, without its label. */
export function pillIcon(g, kind, cx, cy, size, accent) {
  aeroIconButton(g, { kind: KIND[kind] ?? kind, x: cx, y: cy - size / 2, size, accent });
}
/** The theme's Aero icon button: tile top at y, label below it. */
export function button(g, kind, cx, y, size, label, labelSize, accent) {
  return aeroIconButton(g, { kind: KIND[kind] ?? kind, x: cx, y, size, label, labelSize, accent });
}

// ---- the theme's frosted panel glass (FS_PANEL) --------------------------------------------------
// FS_PANEL reads the theme's device-scope uniforms (uBlur: the pre-blurred panorama, uPano, uBub, ...),
// which the theme sets in load(). SUNDIR is the theme's sun (bearing 120, elevation 48 degrees); the
// panel shader does not use it, but makeShaders needs it.
const DEG = Math.PI / 180;
const SH = makeShaders({ SUNDIR: { x: Math.sin(120 * DEG) * Math.cos(48 * DEG), y: Math.sin(48 * DEG), z: -Math.cos(120 * DEG) * Math.cos(48 * DEG) } });
/** Quad margin around the panel (design px) for its outer shadow, as in the theme. */
const MARGIN = 60;
/** Builds the panel: one FS_PANEL quad with the content canvas (text, buttons) on it. */
export function buildPanel({ pc, ctx, root, L, canvas }) {
  const m = shaderMat(pc, 'hud-aero-panel', SH.VS, SH.FS_PANEL, { params: {
    uWob: 0, uTex: ctx.texture(canvas), uSize: [L.W, L.H], uMargin: MARGIN, uRadius: 0.13 * Math.min(L.W, L.H),   // the theme's panelMat
    uAlpha: 1, uHover: 0, uProg: 0, uHead: 0, uBand: 1, uGlow: 0, uAccent: 0, uCAlpha: 1, uCOff: 0 } });
  const e = ctx.entity('hud-panel', root);
  ctx.addRender(e, ctx.quad, m, 150);
  e.setLocalScale(L.W + 2 * MARGIN, L.H + 2 * MARGIN, 1);
  return { setAlpha: (a) => m.setParameter('uAlpha', a) };
}
