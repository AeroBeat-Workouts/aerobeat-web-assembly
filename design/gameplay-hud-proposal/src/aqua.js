// frutiger-aqua drawing for the gameplay HUD proposal mock (not game code). The theme's own parts:
// its clear glass (FS_GLASS) as a slab around a white mat with an ink hairline, glass bubbles (its
// sphere + white disc) as buttons, and its "band of sunlight" as progress and reached level steps.
export { default } from '../../../../aerobeat-theme-frutiger-aqua/src/index.js';
import * as AQ from '../../../../aerobeat-theme-frutiger-aqua/src/shaders.js';
import { sphereMesh, roundedBox } from '../../../../aerobeat-theme-frutiger-aqua/src/geometry.js';
import { C as CQ, FONT as FONT_Q } from '../../../../aerobeat-theme-frutiger-aqua/src/palette.js';
import { rr, glyph, makeCanvas, shaderMat } from './draw.js';
const SKY_URL = new URL('../../../../aerobeat-theme-frutiger-aqua/assets/sky-kloofendal48-upper.jpg', import.meta.url).href;

export const FONT = FONT_Q;
export const C = { ink: CQ.ink, soft: '#4E7A93', accentInk: '#B07A00', pillInk: CQ.ink };
export const TEXT_SHADOW = null;
/** The theme's gameplay colours (aerobeat-theme-frutiger-aqua src/index.js `gameplay`). */
export const gameplay = Object.freeze({ noteColors: { left: '#20C4D8', right: '#F2C14E' }, playfieldColor: '#DFF7FA' });

/** The white mat every aqua bubble uses, with its ink hairline. */
export function mat(g, L) {
  rr(g, 2, 2, L.W - 4, L.H - 4, 28); g.fillStyle = CQ.cloud; g.fill();
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(11,69,102,0.45)'; rr(g, 2.5, 2.5, L.W - 5, L.H - 5, 28); g.stroke();
}
export function patch() {}   // text sits on the white mat already
export function chip(g, s, x, y, { size = 14, gold = false, align = 'left' } = {}) {
  g.font = `700 ${size}px ${FONT}`;
  const w = g.measureText(s).width + size * 1.1, h = Math.round(size * 1.65), left = align === 'right' ? x - w : x;
  rr(g, left, y, w, h, h / 2); g.fillStyle = gold ? CQ.sun : 'rgba(46,201,207,0.18)'; g.fill();
  if (!gold) { g.lineWidth = 1.2; g.strokeStyle = CQ.lagoon; g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = CQ.ink; g.fillText(s, left + w / 2, y + h / 2 + size * 0.36);
  return w;
}
export function tick(g, cx, cy) {
  g.save(); g.strokeStyle = CQ.lagoon; g.lineWidth = 2.2; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.stroke();
  g.lineCap = 'round'; g.strokeStyle = CQ.ink; g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 1, cy + 4); g.lineTo(cx + 6, cy - 4); g.stroke(); g.restore();
}
export function activeRow(g, x, y, w, h) { rr(g, x, y, w, h, 16); g.fillStyle = 'rgba(46,201,207,0.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = CQ.lagoon; g.stroke(); }
export function timeline(g, x, y, w, h, p, glow) {
  rr(g, x, y, w, h, h / 2); g.fillStyle = 'rgba(11,69,102,0.08)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.45)'; g.stroke();
  const fx = x + w * p, fg = g.createLinearGradient(0, y, 0, y + h);
  fg.addColorStop(0, '#FFF1C4'); fg.addColorStop(0.45, CQ.sun); fg.addColorStop(1, '#F2B640');
  rr(g, x + 1.5, y + 1.5, fx - x - 1.5, h - 3, (h - 3) / 2); g.fillStyle = fg; g.fill();
  g.save(); if (glow) { g.shadowColor = 'rgba(255,217,120,0.95)'; g.shadowBlur = 10; }
  g.beginPath(); g.arc(fx, y + h / 2, 8, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
  g.beginPath(); g.arc(fx, y + h / 2, 8, 0, 7); g.lineWidth = 1.4; g.strokeStyle = CQ.ink; g.stroke();
}
export function step(g, cx, cy, r, on, fresh) {
  if (fresh) { const hg = g.createRadialGradient(cx, cy, 3, cx, cy, r * 3); hg.addColorStop(0, 'rgba(255,214,110,0.95)'); hg.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, r * 3, 0, 7); g.fill(); }
  g.beginPath(); g.arc(cx, cy, r, 0, 7); if (on) { g.fillStyle = CQ.sun; g.fill(); }
  g.lineWidth = 1.3; g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke();
}
// buttons are 3D glass bubbles (buildPanel), so the canvas draws only their labels
/** A pill button (the pause options, as the menu layouts mock's kit pill): the white mat with an ink hairline; the accent (Resume) in sunlight. */
export function pill(g, x, y, w, h, accent) {
  g.save(); g.shadowColor = 'rgba(11,69,102,0.22)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
  rr(g, x, y, w, h, h / 2); g.fillStyle = accent ? CQ.sun : CQ.cloud; g.fill(); g.restore();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; rr(g, x + 0.5, y + 0.5, w - 1, h - 1, h / 2); g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(46,201,207,0.55)'; rr(g, x + 3, y + 3, w - 6, h - 6, (h - 6) / 2); g.stroke();
}
/** The icon in a pill: an ink glyph, as in the mock's pills. */
export function pillIcon(g, kind, cx, cy, size) { glyph(g, GLYPH[kind] ?? kind, cx, cy, size * 0.34, CQ.ink); }

let SKY = null;
async function sky(ctx) {
  if (SKY) return SKY;
  const img = await ctx.loadImage(SKY_URL);
  SKY = { hi: ctx.texture(img, { repeat: true, mips: false }), lo: ctx.texture(makeCanvas(512, 128, (g) => g.drawImage(img, 0, 0, 512, 128), 1), { repeat: true, mips: false }), sphere: sphereMesh(ctx.mesh) };
  // the bubble mesh is shared by every panel: hold a reference, so destroying a panel (the last one
  // using it, e.g. on Pause, whose options are pills) does not destroy the mesh
  SKY.sphere.incRefCount();
  return SKY;
}
export const ready = (ctx) => sky(ctx);
/** HUD button -> the mock's aqua glyph (draw.js; frutiger-aqua has no icon set of its own). */
const GLYPH = { restart: 'replay', exitWorkout: 'back' };
/** Builds the panel: the white mat in a glass slab, glass bubble buttons with white discs. */
export function buildPanel({ pc, ctx, root, L, canvas, buttons }) {
  const S = SKY, mats = [];
  const base = { uWob: 0, uAlpha: 1, uSink: 1000, uFloor: -100, uSky: S.hi, uSkyLo: S.lo };
  const glass = (b, extra = {}) => { const m = shaderMat(pc, 'hud-ha-glass', AQ.VS, AQ.FS_GLASS, { depthWrite: true, cull: pc.CULLFACE_BACK,
    params: { ...base, uTube: 1, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uBase: b, uPx: 0.001, uSink: 1, ...extra } }); mats.push(m); return m; };
  const plate = (name, cv, w, h, x, y, z, order) => {
    const e = ctx.entity(name, root), m = shaderMat(pc, 'hud-ha-tex', AQ.VS, AQ.FS_TEX, { depthWrite: true, params: { ...base, uTex: ctx.texture(cv), uSink: 1 } });
    mats.push(m); ctx.addRender(e, ctx.quad, m, order); e.setLocalScale(w, h, 1); e.setLocalPosition(x - L.W / 2, L.H / 2 - y, z); return e;
  };
  const HZ = 12;
  plate('hud-mat', canvas, L.W, L.H, L.W / 2, L.H / 2, 0, 150);
  const slab = ctx.entity('hud-slab', root);
  ctx.addRender(slab, roundedBox(ctx.mesh, L.W / 2 + 12, L.H / 2 + 12, HZ, 14).mesh, glass(0.05), 151);
  for (const { cx, cy: y, tile, kind: k, accent } of buttons) {
    const R = tile * 0.52, kind = GLYPH[k] ?? k, z = HZ + R * 0.55, D = R * 1.72;
    plate('hud-btn-disc', makeCanvas(D, D, (g) => {
      const r = D / 2; g.beginPath(); g.arc(r, r, r - 1.5, 0, 7); g.fillStyle = CQ.cloud; g.fill();
      g.lineWidth = 1.6; g.strokeStyle = 'rgba(11,69,102,0.55)'; g.beginPath(); g.arc(r, r, r - 2, 0, 7); g.stroke();
      glyph(g, kind, r, r, D * 0.2, CQ.ink);
    }, 3), D, D, cx, y, z + R * 0.1, 152);
    const e = ctx.entity('hud-btn', root);
    ctx.addRender(e, S.sphere, glass(0.07, { uProg: accent ? 1 : 0 }), 153);
    e.setLocalScale(R, R, R); e.setLocalPosition(cx - L.W / 2, L.H / 2 - y, z);
  }
  return { setAlpha: (a) => { for (const m of mats) m.setParameter('uAlpha', a); } };
}
