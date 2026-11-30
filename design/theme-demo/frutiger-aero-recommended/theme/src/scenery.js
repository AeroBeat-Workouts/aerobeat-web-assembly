// Canvas art for the frutiger-aero environment and hero, first painted for the style comp:
// the hot-air balloon, the terrarium interior and the meadow billboard atlas. Every painter
// reseeds the shared generator, so the art is stable. (The far shore, monorail, cliff and clouds
// are in the 360-degree sky panorama now, assets/sky/.)
//
// Scenery cards (assets/cards, made by tools/make-cards.mjs from approved concept images)
// replace single items. A card is { img, width, height, anchor: [u, v] }; the anchor is the
// card point that sits on the item's floor. An item without a card is painted procedurally.
import { C } from './palette.js';
import { makeCanvas } from './art.js';

let rseed = 7;
export const reseed = (s) => { rseed = s; };
export const rnd = () => { rseed = (rseed * 16807) % 2147483647; return rseed / 2147483647; };
export const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

/**
 * Card sizes for the items the environment and hero use:
 *  9 balloon: h is the procedural balloon's height in its 76 px reference (scales the balloon)
 * 11 grass: the meadow atlas's grass-tuft cell; 12 terrarium: inside the hero orb (h, base: share of D)
 * 18 fish: textured onto the under-water fish quads (len in metres)
 */
export const CARD_PLACE = {
  9: { h: 76 },
  12: { h: 0.62, base: 1.02 },
  18: { len: 0.2 },
};
/** The card ids the theme uses (other cards in a manifest are not loaded). */
export const CARD_IDS = ['9', '11', '12', '18'];
/**
 * Per-variant tuning on top of CARD_PLACE, keyed by concept label (e.g. '3b'), for picks whose
 * shape differs from the item's placeholder. Only the keys given change.
 */
export const VARIANT_PLACE = {
  '9b': { h: 92 },       // a pair in one card: a little taller so each envelope reads like the single 9a
  '18b': { len: 0.27 },  // a school of three in one quad: longer so each fish keeps the single-fish size
};
/** Placement for a card: CARD_PLACE[item] with the card's variant tuning applied. */
export const placeOf = (id, card) => ({ ...CARD_PLACE[id], ...(card && VARIANT_PLACE[card.variant]) });
/** Draws a card with its anchor at (x, base), h design px tall, through an optional canvas filter. */
export function drawCard(ctx, card, x, base, h, filter) {
  const w = h * card.width / card.height;
  if (filter) { ctx.save(); ctx.filter = filter; }
  ctx.drawImage(card.img, x - card.anchor[0] * w, base - card.anchor[1] * h, w, h);
  if (filter) ctx.restore();
}
export function paintBalloon() {
  return makeCanvas(80, 112, (ctx) => {
    const cx = 40, cy = 38, r = 34;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx - 14, 86); ctx.bezierCurveTo(cx - r * 1.25, 60, cx - r, cy - r * 1.05, cx, cy - r);
    ctx.bezierCurveTo(cx + r, cy - r * 1.05, cx + r * 1.25, 60, cx + 14, 86); ctx.closePath(); ctx.clip();
    const cols = ['#1E5BD6', '#FFFFFF', '#56C43A', '#FFFFFF', '#FFD23F', '#FFFFFF', '#1E5BD6', '#FFFFFF', '#56C43A'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy + 10, r * 1.4 * (1 - i / cols.length) + 1, 70, 0, 0, Math.PI * 2); ctx.fill(); });
    const g = ctx.createRadialGradient(cx - 12, cy - 16, 2, cx, cy, r * 1.2);
    g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.4, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,30,90,0.30)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 80, 112);
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 13, 86); ctx.lineTo(cx - 6, 98); ctx.moveTo(cx + 13, 86); ctx.lineTo(cx + 6, 98); ctx.stroke();
    ctx.fillStyle = '#9A6A3A'; ctx.beginPath(); ctx.roundRect(cx - 7, 97, 14, 11, 2); ctx.fill();
  }, 1.5);
}
/** Terrarium interior: moss mound, soil and pebbles, ferns climbing the glass sides (490 px orb). With a card: the card, standing on the orb's floor. */
export function plantsCanvas(D, card) {
  return makeCanvas(D, D, (ctx) => {
    const r = D / 2;
    ctx.beginPath(); ctx.arc(r, r, r * 0.965, 0, Math.PI * 2); ctx.clip();
    if (card) {
      const P = placeOf(12, card);
      drawCard(ctx, card, r, D * P.base, D * P.h);
      const g = ctx.createRadialGradient(r, r, r * 0.7, r, r, r);
      g.addColorStop(0, 'rgba(180,240,255,0)'); g.addColorStop(1, 'rgba(180,240,255,0.25)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, D, D);
      return;
    }
    rseed = 17;
    // soil and pebbles
    let g = ctx.createLinearGradient(0, D * 0.86, 0, D); g.addColorStop(0, '#7A5531'); g.addColorStop(1, '#3E2A18');
    ctx.fillStyle = g; ctx.fillRect(0, D * 0.86, D, D * 0.14);
    for (let i = 0; i < 60; i++) {
      const x = rnd() * D, y = D * (0.87 + rnd() * 0.12), rr = 3 + rnd() * 6;
      ctx.fillStyle = ['#D9CDB5', '#A9AAB2', '#E9E3D3', '#8E8676'][i % 4];
      ctx.beginPath(); ctx.ellipse(x, y, rr * 1.3, rr, 0, 0, Math.PI * 2); ctx.fill();
    }
    // ferns climbing the sides
    const frond = (x, y, ang, len, curl) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      for (let i = 0; i < 18; i++) {
        const t = i / 18, px = Math.sin(t * curl) * len * 0.12, py = -t * len, s = (1 - t) * 15 + 3;
        for (const side of [-1, 1]) {
          const lg = ctx.createLinearGradient(px, py, px + side * s * 1.6, py - s * 0.4);
          lg.addColorStop(0, '#2E9A3E'); lg.addColorStop(1, '#8FE064');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(px + side * s * 0.8, py - s * 0.25, s * 0.9, s * 0.32, side * -0.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.strokeStyle = '#2B7F36'; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 18; i++) { const t = i / 18; ctx.lineTo(Math.sin(t * curl) * len * 0.12, -t * len); } ctx.stroke();
      ctx.restore();
    };
    frond(D * 0.13, D * 0.86, -0.15, D * 0.50, 1.6); frond(D * 0.20, D * 0.88, 0.10, D * 0.38, -1.2);
    frond(D * 0.86, D * 0.86, 0.18, D * 0.48, -1.6); frond(D * 0.79, D * 0.88, -0.12, D * 0.34, 1.2);
    // moss mound
    const top = (x) => D * 0.80 - 10 * Math.sin(x * 0.04) - 26 * bell(x, D * 0.22, 60) - 30 * bell(x, D * 0.78, 60);
    ctx.beginPath(); ctx.moveTo(0, D); for (let x = 0; x <= D; x += 4) ctx.lineTo(x, top(x)); ctx.lineTo(D, D); ctx.closePath();
    g = ctx.createLinearGradient(0, D * 0.72, 0, D * 0.92); g.addColorStop(0, '#93E35F'); g.addColorStop(1, '#2F8F3B');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 260; i++) {
      const x = rnd() * D, y = top(x) + rnd() * D * 0.16, rr = 1.5 + rnd() * 3;
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(200,255,150,0.55)' : 'rgba(20,90,30,0.45)';
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // tiny daisies on the moss
    for (const [x, s] of [[D * 0.30, 6], [D * 0.41, 5], [D * 0.62, 6], [D * 0.70, 5], [D * 0.52, 4]]) {
      const y = top(x) + 6;
      ctx.fillStyle = '#FFFFFF';
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.6, s * 0.6, s * 0.28, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = C.sun; ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    // a soft aqua glow on the inside of the glass
    g = ctx.createRadialGradient(r, r, r * 0.7, r, r, r);
    g.addColorStop(0, 'rgba(180,240,255,0)'); g.addColorStop(1, 'rgba(180,240,255,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, D, D);
  }, 1.25);
}
/** Only the soft aqua glow on the inside of the terrarium glass (behind the live splat interior). */
export function glassGlowCanvas(D) {
  return makeCanvas(D, D, (ctx) => {
    const r = D / 2;
    const g = ctx.createRadialGradient(r, r, r * 0.55, r, r, r * 0.965);
    g.addColorStop(0, 'rgba(180,240,255,0.05)'); g.addColorStop(1, 'rgba(180,240,255,0.30)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r, r, r * 0.965, 0, Math.PI * 2); ctx.fill();
  }, 1);
}
/** Atlas for billboards on the meadow: daisy, buttercup, mossy rock, grass tuft (256 px cells). A grass card replaces the tuft. */
export function atlasCanvas(grass) {
  return makeCanvas(1024, 256, (ctx) => {
    // daisy (head seen at a low angle, with a short stem)
    ctx.save(); ctx.translate(128, 0);
    ctx.strokeStyle = '#3E9B3A'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 256); ctx.quadraticCurveTo(6, 190, 0, 120); ctx.stroke();
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * Math.PI * 2;
      const g = ctx.createLinearGradient(0, 0, Math.cos(a) * 80, Math.sin(a) * 40);
      ctx.save(); ctx.translate(0, 100); ctx.scale(1, 0.62); ctx.rotate(a);
      ctx.fillStyle = k % 2 ? '#FFFFFF' : '#F3F8FF';
      ctx.beginPath(); ctx.ellipse(48, 0, 46, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const cg = ctx.createRadialGradient(-8, 90, 4, 0, 100, 30); cg.addColorStop(0, '#FFE98A'); cg.addColorStop(1, '#F2A51E');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, 100, 28, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // buttercup
    ctx.save(); ctx.translate(384, 0);
    ctx.strokeStyle = '#3E9B3A'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(0, 140); ctx.stroke();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.55; ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 30, 120 + Math.sin(a) * 24, 30, 22, a, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-14, 104, 10, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // mossy rock
    ctx.save(); ctx.translate(512, 0);
    let g = ctx.createLinearGradient(0, 80, 256, 256); g.addColorStop(0, '#B9C9D6'); g.addColorStop(1, '#5D7488');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(10, 256); ctx.bezierCurveTo(0, 150, 70, 80, 140, 84); ctx.bezierCurveTo(210, 88, 250, 160, 246, 256); ctx.closePath(); ctx.fill();
    g = ctx.createLinearGradient(0, 70, 0, 150); g.addColorStop(0, '#9BE564'); g.addColorStop(1, '#2F8F3B');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(18, 170); ctx.bezierCurveTo(40, 92, 90, 76, 140, 80); ctx.bezierCurveTo(200, 84, 236, 130, 240, 176);
    ctx.bezierCurveTo(200, 150, 170, 168, 130, 150); ctx.bezierCurveTo(90, 136, 60, 170, 18, 170); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(110, 96, 40, 9, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // grass tuft
    ctx.save(); ctx.translate(768, 0);
    if (grass) {
      const k = Math.min(248 / grass.width, 252 / grass.height);
      drawCard(ctx, grass, 128 + (grass.anchor[0] - 0.5) * grass.width * k, 256, grass.height * k);
      ctx.restore();
      return;
    }
    rseed = 41;
    for (let i = 0; i < 26; i++) {
      const x = 40 + rnd() * 176, h = 90 + rnd() * 150, lean = (rnd() - 0.5) * 90, w = 5 + rnd() * 5;
      g = ctx.createLinearGradient(0, 256 - h, 0, 256); g.addColorStop(0, rnd() < 0.5 ? '#B9EE62' : '#86DA4C'); g.addColorStop(1, '#23843A');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, 256); ctx.quadraticCurveTo(x + lean * 0.4, 256 - h * 0.6, x + lean, 256 - h); ctx.quadraticCurveTo(x + lean * 0.4 + 2, 256 - h * 0.6, x + w, 256); ctx.fill();
    }
    ctx.restore();
  }, 1);
}
