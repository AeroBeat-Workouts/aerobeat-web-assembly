// frutiger-aero drawing for the gameplay HUD proposal mock (not game code).
//
// PLACEHOLDER: the frosted glass below (FS_FROST) implements the recipe in
// design/theme-concepts/frutiger-aero-panels/REFERENCE.md directly, because the theme's own
// FS_PANEL (aerobeat-theme-frutiger-aero/src/shaders.js) is still the old dark-blue frost with a
// white outer stroke and navy inner band. The menu themes Lead is reworking FS_PANEL toward this
// recipe; it replaces FS_FROST here once it lands.
// PLACEHOLDER: the Aero icon tile (icon in a circle, in a rounded square, label below) is drawn
// here until the theme adds a real `iconButton` part.
export { default } from '../../../../aerobeat-theme-frutiger-aero/src/index.js';
import { rr, glyph, shaderMat } from './draw.js';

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
/** PLACEHOLDER Aero icon tile: a glossy rounded square, a white circle in it, the icon in the circle. */
export function button(g, kind, cx, cy, size, accent) {
  const s = size, x = cx - s / 2, y = cy - s / 2, r = s * 0.24;
  g.save(); g.shadowColor = 'rgba(0,30,100,0.30)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
  const sq = g.createLinearGradient(0, y, 0, y + s);
  if (accent) { sq.addColorStop(0, '#5FC8FF'); sq.addColorStop(1, '#0B62E0'); }
  else { sq.addColorStop(0, 'rgba(150,225,255,0.62)'); sq.addColorStop(1, 'rgba(30,130,230,0.50)'); }
  rr(g, x, y, s, s, r); g.fillStyle = sq; g.fill(); g.restore();
  const gl = g.createLinearGradient(0, y, 0, y + s * 0.5); gl.addColorStop(0, 'rgba(255,255,255,0.45)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  rr(g, x + 3, y + 2, s - 6, s * 0.46, [r * 0.9, r * 0.9, r * 0.4, r * 0.4]); g.fillStyle = gl; g.fill();
  const R = s * 0.33;
  g.save(); g.shadowColor = 'rgba(0,30,100,0.25)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill(); g.restore();
  glyph(g, kind, cx, cy, R * 0.5, accent ? '#0B62E0' : '#0A5BE0');
}

// ---- PLACEHOLDER frosted glass (REFERENCE.md recipe) ---------------------------------------------
const VS = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv; varying vec3 vWorld;
void main(){ vec4 w = matrix_model * vec4(aPosition, 1.0); vWorld = w.xyz + aNormal * 0.0; vUv = aUv0; gl_Position = matrix_viewProjection * w; }`;
// uBlur is the theme's pre-blurred panorama (a strong blur, set once on the device scope by the theme),
// sampled along the view ray. Recipe: mix(blurred, #0273f5, 0.15) + white 0.08, top a touch more
// saturated and bottom a touch whiter; corner radius 13% of the short side; a 1 px top rim at 30%
// white fading to 15% at the bottom; no outer stroke, no bevel; separation from a soft shadow only.
const FS_FROST = `
uniform vec3 view_position; uniform sampler2D uBlur; uniform float uPanoYaw; uniform float uPanoTilt;
uniform sampler2D uTex; uniform vec2 uSize; uniform float uMargin; uniform float uRadius; uniform float uAlpha; uniform float uPx;
varying vec2 vUv; varying vec3 vWorld;
float sdRR(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 full = uSize + 2.0 * uMargin;
  vec2 p = (vUv - 0.5) * full, h = uSize * 0.5;
  float d = sdRR(p, h, uRadius);
  float aa = max(uPx, 0.6);
  float inside = 1.0 - smoothstep(-aa, aa, d);
  vec3 V = normalize(vWorld - view_position);
  vec2 uv = vec2(atan(V.x, -V.z) / 6.2831853 + 0.5 + uPanoYaw, clamp(acos(clamp(V.y, -1.0, 1.0)) / 3.14159265 - uPanoTilt, 0.001, 0.999));
  vec3 bg = texture2D(uBlur, uv).rgb;
  float ty = clamp(0.5 - p.y / uSize.y, 0.0, 1.0);                  // 0 top .. 1 bottom
  vec3 g = mix(bg, vec3(0.008, 0.451, 0.961), 0.15 + 0.05 * (1.0 - ty)) + vec3(0.08 + 0.05 * ty);
  // 1 px top rim: white 30% at the top edge fading to 15% at the bottom
  float rim = exp(-pow((d + aa) / aa, 2.0)) * mix(0.30, 0.15, ty);
  g = mix(g, vec3(1.0), rim);
  vec2 cuv = (p + h) / uSize;
  vec4 c = texture2D(uTex, vec2(cuv.x, 1.0 - cuv.y));
  c.a *= step(0.0, cuv.x) * step(cuv.x, 1.0) * step(0.0, cuv.y) * step(cuv.y, 1.0);
  g = mix(g, c.rgb, c.a);
  // soft contact shadow (black <= 10%), blurred over about 2x the corner radius
  float sd = sdRR(p + vec2(0.0, uRadius * 0.35), h, uRadius);
  float sh = (1.0 - smoothstep(-uRadius * 0.4, uRadius * 2.0, sd)) * 0.10 * (1.0 - inside);
  vec4 o = vec4(g, 1.0) * inside + vec4(0.0, 0.02, 0.08, 1.0) * sh;
  gl_FragColor = o * uAlpha;
}`;
const MARGIN = 60;
/** Builds the panel: one frosted quad with the content canvas (text, tiles) on it. */
export function buildPanel({ pc, ctx, root, L, canvas }) {
  const radius = 0.13 * Math.min(L.W, L.H);
  const m = shaderMat(pc, 'hud-aero-frost', VS, FS_FROST, { params: {
    uTex: ctx.texture(canvas), uSize: [L.W, L.H], uMargin: MARGIN, uRadius: Math.min(radius, 40), uAlpha: 1, uPx: 1 } });
  const e = ctx.entity('hud-frost', root);
  ctx.addRender(e, ctx.quad, m, 150);
  e.setLocalScale(L.W + 2 * MARGIN, L.H + 2 * MARGIN, 1);
  return { setAlpha: (a) => m.setParameter('uAlpha', a) };
}
