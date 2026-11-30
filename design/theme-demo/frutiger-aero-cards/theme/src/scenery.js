// Scenery painting (canvas 2D), copied from the comp. Coordinates are design px on the
// 1600x1000 frame: the far-shore panorama, monorail and train, the mossy cliff, clouds,
// hot-air balloons, foreground leaves and grass blades, the terrarium interior and the
// meadow billboard atlas. Every painter reseeds the shared generator, so the art is stable.
//
// Scenery cards (assets/cards, made by tools/make-cards.mjs from approved concept images)
// replace single items. A card is { img, width, height, anchor: [u, v] }; the anchor is the
// card point that sits on the item's scene position (CARD_PLACE). An item without a card is
// painted procedurally as before.
import { C } from './palette.js';
import { makeCanvas } from './art.js';

const DEG = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** A canvas whose drawing coordinates are design pixels: rect = [x0, y0, x1, y1] in design px. */
export function sceneCanvas(rect, draw, S = 1.25) {
  const [x0, y0, x1, y1] = rect;
  return makeCanvas(x1 - x0, y1 - y0, (ctx) => { ctx.translate(-x0, -y0); draw(ctx); }, S);
}
let rseed = 7;
export const reseed = (s) => { rseed = s; };
export const rnd = () => { rseed = (rseed * 16807) % 2147483647; return rseed / 2147483647; };
export const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));


export function ridgePath(ctx, x0, x1, f, base) {
  ctx.beginPath(); ctx.moveTo(x0, base);
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, f(x));
  ctx.lineTo(x1, base); ctx.closePath();
}
export function glassTower(ctx, x, w, top, base, white = false) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  if (white) { g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.5, '#E9F2F9'); g.addColorStop(1, '#B9D3E8'); }
  else { g.addColorStop(0, '#F2FBFF'); g.addColorStop(0.32, '#B6E2FA'); g.addColorStop(1, '#5FA8E0'); }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, base); ctx.lineTo(x, top + w / 2); ctx.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, base); ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = white ? 'rgba(60,140,210,0.35)' : 'rgba(255,255,255,0.22)';
  for (let y = top + w; y < base; y += white ? 9 : 6) ctx.fillRect(x, y, w, white ? 3 : 1);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x + w * 0.18, top, Math.max(1.5, w * 0.12), base - top);
  ctx.restore();
}
export function treeBlob(ctx, x, y, r, dark) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, dark ? '#58C24A' : '#8DE05A'); g.addColorStop(1, dark ? '#1F7F3C' : '#2F9A45');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
export const PANO = [-60, 230, 1660, 660], PANO_SHORE = 534;

/**
 * Where each card goes, in design px: its anchor sits at (x, base) and it is h px tall (width
 * follows the card's aspect). These match the procedural items they replace.
 *  3 mountains: horizon strip in the panorama, tiled (alternately mirrored) to its full width
 *  4 city, 5 domes: in the panorama, on the far shore
 *  6 monorail (bridge and train in one card), 7 cliff (with its waterfall): own quads
 *  9 balloon: h per balloon is the procedural balloon's height (76 px x its scale)
 * 10 leaves: hung from each top corner (len = length along the spray), the right one mirrored
 * 11 grass: the meadow atlas's grass-tuft cell; 12 terrarium: inside the hero orb (h, base: share of D)
 * 18 fish: textured onto the existing under-water fish quads
 * haze: canvas filter for distance (aerial perspective) on the far-shore cards
 */
export const CARD_PLACE = {
  3: { x: 800, base: PANO_SHORE + 4, h: 160, haze: 'saturate(0.7) brightness(1.18) contrast(0.8)' },
  4: { x: 1205, base: PANO_SHORE + 2, h: 240, haze: 'saturate(0.9) brightness(1.06) contrast(0.92)' },
  5: { x: 1480, base: PANO_SHORE + 2, h: 104, haze: 'saturate(0.9) brightness(1.05) contrast(0.95)' },
  6: { x: 1300, base: 566, h: 92 },
  // fall: the card's own waterfall, in card units (u across, v down from the top), for the
  // animated water strip laid over it: centre u, lip v, foot v, width at the foot, top/foot width
  7: { x: 92, base: 612, h: 352, fall: { u: 0.488, top: 0.10, foot: 0.90, w: 0.085, topW: 0.45 } },
  9: { h: 76 },
  10: { x: -40, y: -40, len: 440, angle: -42 },
  12: { h: 0.62, base: 1.02 },
  18: { len: 0.2 },
};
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
/** A horizon strip: the card h px tall, repeated (every other copy mirrored) across [x0, x1], centred on x. */
function drawStrip(ctx, card, x0, x1, x, base, h, filter) {
  const w = h * card.width / card.height;
  if (filter) ctx.filter = filter;
  const first = Math.ceil((x - w / 2 - x0) / w);
  for (let i = -first, left = x - w / 2 - first * w; left < x1; i++, left += w) {
    ctx.save();
    if (i % 2) { ctx.translate(2 * left + w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(card.img, left, base - h, w, h);
    ctx.restore();
  }
  ctx.filter = 'none';
}

/** The far shore. cards: optional { 3, 4, 5 } (mountains, city, domes) replacing those items. */
export function paintPano(ctx, cards = {}) {
  // far mountains, hazy blue
  const far = (x) => 478 - 52 * bell(x, 1480, 120) - 40 * bell(x, 1270, 150) - 30 * bell(x, 1050, 120)
    - 70 * bell(x, 300, 230) - 30 * bell(x, 690, 110) - 22 * bell(x, 880, 90) + 5 * Math.sin(x * 0.05) + 3 * Math.sin(x * 0.17);
  let g;
  if (cards[3]) {
    const P = placeOf(3, cards[3]);
    drawStrip(ctx, cards[3], PANO[0], PANO[2], P.x, P.base, P.h, P.haze);
  } else {
    g = ctx.createLinearGradient(0, 400, 0, PANO_SHORE);
    g.addColorStop(0, '#93B3EE'); g.addColorStop(1, '#D8F0FC');
    ridgePath(ctx, PANO[0], PANO[2], far, PANO_SHORE); ctx.fillStyle = g; ctx.fill();
    // sunlit snow-light on the left faces of the peaks
    ctx.save(); ridgePath(ctx, PANO[0], PANO[2], far, PANO_SHORE); ctx.clip();
    for (const [px, w] of [[1480, 120], [1270, 150], [1050, 120], [300, 230], [690, 110]]) {
      const pk = far(px);
      const lg = ctx.createLinearGradient(px - w, pk, px, pk + 40);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(255,255,255,0.45)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(px, pk - 2); ctx.lineTo(px - w * 0.9, PANO_SHORE); ctx.lineTo(px - w * 0.15, PANO_SHORE); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // near hills, blue-green (part of the mountain range: a mountains card brings its own)
  if (!cards[3]) {
    const near = (x) => 512 - 10 * Math.sin(x * 0.007 + 1) - 7 * Math.sin(x * 0.019) - 16 * bell(x, 760, 80) - 10 * bell(x, 1180, 120);
    g = ctx.createLinearGradient(0, 490, 0, PANO_SHORE);
    g.addColorStop(0, '#6FC7A0'); g.addColorStop(1, '#A9E3C0');
    ridgePath(ctx, PANO[0], PANO[2], near, PANO_SHORE); ctx.fillStyle = g; ctx.fill();
  }
  // the glass city: slim towers, the tallest in the gaps between the recommendation bubbles
  if (cards[4]) { const P = placeOf(4, cards[4]); drawCard(ctx, cards[4], P.x, P.base, P.h, P.haze); } else paintCity(ctx);
  paintPavilion(ctx);
  if (cards[5]) { const P = placeOf(5, cards[5]); drawCard(ctx, cards[5], P.x, P.base, P.h, P.haze); } else paintDomes(ctx);
  paintShoreGreenery(ctx);
}
function paintCity(ctx) {
  const towers = [[1022, 20, 448], [1046, 16, 420], [1063, 28, 296], [1094, 18, 372], [1118, 24, 430], [1142, 14, 455],
    [1168, 30, 446], [1206, 18, 452], [1232, 22, 410], [1258, 16, 440], [1286, 20, 392], [1316, 30, 300], [1350, 18, 352], [1372, 14, 430]];
  towers.forEach(([x, w, top], i) => glassTower(ctx, x, w, top, PANO_SHORE, i % 4 === 2));
  // ring decks on the tallest towers
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5;
  for (const [x, w, top] of [[1063, 28, 296], [1316, 30, 300]]) {
    for (const yy of [top + 40, top + 90]) { ctx.beginPath(); ctx.ellipse(x + w / 2, yy, w * 0.85, 4, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
}
function paintPavilion(ctx) {
  let g;
  // white organic pavilion with a glass band
  ctx.fillStyle = '#7FD3F2';
  ctx.beginPath(); ctx.moveTo(852, PANO_SHORE); ctx.bezierCurveTo(860, 508, 900, 500, 940, 500); ctx.bezierCurveTo(985, 500, 1008, 512, 1012, PANO_SHORE); ctx.fill();
  g = ctx.createLinearGradient(0, 482, 0, 512); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D3E4F0');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(838, 514); ctx.bezierCurveTo(870, 486, 930, 478, 972, 484); ctx.bezierCurveTo(1004, 488, 1024, 500, 1030, 512);
  ctx.bezierCurveTo(1000, 502, 960, 497, 930, 500); ctx.bezierCurveTo(890, 503, 860, 510, 838, 514); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(880, 503, 2, 30); ctx.fillRect(930, 501, 2, 32); ctx.fillRect(980, 503, 2, 30);
}
function paintDomes(ctx) {
  // the ribbed greenhouse dome (and a small sister dome)
  for (const [cx, r] of [[1500, 86], [1400, 40]]) {
    const dg = ctx.createRadialGradient(cx - r * 0.4, PANO_SHORE - r * 0.75, r * 0.1, cx, PANO_SHORE, r);
    dg.addColorStop(0, '#F4FDFF'); dg.addColorStop(0.55, '#B9EAF8'); dg.addColorStop(1, '#6EC3E8');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(cx, PANO_SHORE, r, Math.PI, 0); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, PANO_SHORE, r, Math.PI, 0); ctx.clip();
    for (let k = 0; k < 4; k++) treeBlob(ctx, cx - r * 0.6 + k * r * 0.4, PANO_SHORE - 4, r * 0.22, k % 2 === 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = r > 60 ? 2 : 1.4;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.ellipse(cx, PANO_SHORE, r * k / 6, r, 0, Math.PI, 0); ctx.stroke(); }
    for (let k = 1; k < 4; k++) { const yy = PANO_SHORE - r * k / 4; const hw = Math.sqrt(r * r - (r * k / 4) ** 2); ctx.beginPath(); ctx.moveTo(cx - hw, yy); ctx.lineTo(cx + hw, yy); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r > 60 ? 3 : 2; ctx.beginPath(); ctx.arc(cx, PANO_SHORE, r, Math.PI, 0); ctx.stroke();
  }
}
function paintShoreGreenery(ctx) {
  // far-shore greenery and a thin beach
  rseed = 21;
  for (let x = PANO[0]; x < PANO[2]; x += 7 + rnd() * 8) {
    if (x > 1452 && x < 1590) continue;
    const r = 5 + rnd() * 8 + 6 * bell(x, 760, 70);
    treeBlob(ctx, x, PANO_SHORE - r * 0.55, r, rnd() < 0.5);
  }
  ctx.fillStyle = '#F6EED2'; ctx.fillRect(PANO[0], PANO_SHORE - 2.5, PANO[2] - PANO[0], 2.5);
}

// Monorail: a white sweeping bridge receding across the lagoon, with a painted reflection.
export const MID = [560, 470, 1680, 720];
export const railU = (x) => clamp01((x - 600) / 1080);
export const deckRow = (x) => { const u = railU(x); return 522 + 116 * Math.pow(1 - u, 1.7) - 12 * Math.sin(u * Math.PI); };
export const deckTh = (x) => 3 + 10 * Math.pow(1 - railU(x), 1.3);
export const pierH = (x) => 7 + 46 * Math.pow(1 - railU(x), 1.5);
export const waterRow = (x) => deckRow(x) + deckTh(x) + pierH(x);
export function paintMid(ctx) {
  const draw = (refl) => {
    const Y = (x, y) => refl ? 2 * waterRow(x) - y : y;
    ctx.globalAlpha = refl ? 0.26 : 1;
    // piers: slim white columns that fork under the deck
    for (let u = 0.02; u < 1; u += 0.075 * (1 - 0.55 * u)) {
      const x = 600 + u * 1080, top = deckRow(x) + deckTh(x), wr = waterRow(x), ph = pierH(x);
      const lw = 1.2 + 3.2 * (1 - u);
      ctx.strokeStyle = refl ? '#E9F7FF' : '#F4FAFF'; ctx.lineWidth = lw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, Y(x, wr)); ctx.lineTo(x, Y(x, top + ph * 0.42));
      ctx.quadraticCurveTo(x, Y(x, top + ph * 0.1), x - ph * 0.32, Y(x, top));
      ctx.moveTo(x, Y(x, top + ph * 0.42)); ctx.quadraticCurveTo(x, Y(x, top + ph * 0.1), x + ph * 0.32, Y(x, top));
      ctx.stroke();
    }
    // the deck
    ctx.beginPath();
    for (let x = 600; x <= 1680; x += 6) ctx.lineTo(x, Y(x, deckRow(x)));
    for (let x = 1680; x >= 600; x -= 6) ctx.lineTo(x, Y(x, deckRow(x) + deckTh(x)));
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 500, 0, 660); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#DCEAF4');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#4C9BE8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); for (let x = 600; x <= 1680; x += 6) ctx.lineTo(x, Y(x, deckRow(x) + deckTh(x) * 0.62)); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,180,205,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); for (let x = 600; x <= 1680; x += 6) ctx.lineTo(x, Y(x, deckRow(x) + deckTh(x))); ctx.stroke();
    ctx.globalAlpha = 1;
  };
  ctx.save(); ctx.filter = 'blur(1.2px)'; draw(true); ctx.restore();
  draw(false);
}
export function paintTrain(ctx) {
  const w = 120, h = 22;
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D5E4EF');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, [9, 18, 8, 6]); ctx.fill();
  ctx.fillStyle = '#2C78DA'; ctx.beginPath(); ctx.roundRect(8, 6, w - 26, 6, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(10, 3.5, w - 30, 1.5);
}

// Left framing: a mossy cliff with a waterfall into the lagoon.
export const CLIFF = [-80, 260, 260, 612];
export function paintCliff(ctx) {
  const rock = new Path2D();
  rock.moveTo(-80, 608); rock.lineTo(-80, 300);
  rock.bezierCurveTo(-30, 286, 20, 276, 60, 290); rock.bezierCurveTo(88, 298, 96, 318, 100, 336);
  rock.lineTo(150, 340); rock.bezierCurveTo(176, 356, 196, 400, 210, 448);
  rock.bezierCurveTo(222, 500, 238, 560, 246, 608); rock.closePath();
  let g = ctx.createLinearGradient(-80, 0, 246, 0); g.addColorStop(0, '#5F7A8E'); g.addColorStop(0.55, '#90A6B7'); g.addColorStop(1, '#6E869A');
  ctx.fillStyle = g; ctx.fill(rock);
  ctx.save(); ctx.clip(rock);
  rseed = 5;
  for (let i = 0; i < 26; i++) {            // rounded boulder facets, lit from the upper right
    const x = -70 + rnd() * 300, y = 300 + rnd() * 300, r = 18 + rnd() * 34;
    const fg = ctx.createRadialGradient(x + r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    fg.addColorStop(0, 'rgba(225,236,244,0.55)'); fg.addColorStop(1, 'rgba(70,92,110,0.0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // moss drapes hanging from the top edge and over the shoulders
  const drape = (x0, x1, yTop, depth) => {
    ctx.beginPath(); ctx.moveTo(x0, yTop - 20);
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, yTop + depth * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.09 + yTop))) * bell(x, (x0 + x1) / 2, (x1 - x0) * 0.55));
    ctx.lineTo(x1, yTop - 20); ctx.closePath();
    const mg = ctx.createLinearGradient(0, yTop - 10, 0, yTop + depth);
    mg.addColorStop(0, '#93E35F'); mg.addColorStop(1, '#2E8F3C');
    ctx.fillStyle = mg; ctx.fill();
  };
  drape(-80, 110, 292, 46); drape(96, 190, 340, 30);
  ctx.restore();
  // lush top: moss cap and round shrubs
  for (let x = -80; x < 110; x += 14) treeBlob(ctx, x, 292 - 8 * Math.sin(x * 0.03) + 4, 13 + 6 * Math.sin(x * 0.11 + 1), x % 28 === 0);
  for (const [x, y, r] of [[150, 344, 9], [170, 360, 8], [196, 410, 8]]) treeBlob(ctx, x, y, r, false);
  // the falls' wet streak and the mist pool at its foot
  g = ctx.createRadialGradient(126, 600, 4, 126, 600, 70);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(126, 598, 80, 26, 0, 0, Math.PI * 2); ctx.fill();
}

export function paintCloud(w, h, seed) {
  return makeCanvas(w, h, (ctx) => {
    rseed = seed;
    const puffs = [];
    for (let i = 0; i < 26; i++) {
      const x = w * (0.12 + 0.76 * rnd()), k = bell(x, w / 2, w * 0.34);
      const r = h * (0.14 + 0.19 * k + 0.07 * rnd());
      puffs.push([x, Math.max(r + 4, h * 0.84 - r * 0.8 - k * h * 0.20 * rnd()), r]);
    }
    ctx.filter = 'blur(1.5px)';
    for (const [x, y, r] of puffs) {
      const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.7, '#F4F9FF'); g.addColorStop(1, 'rgba(205,224,246,0.9)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, h * 0.45, 0, h);
    g.addColorStop(0, 'rgba(160,190,230,0)'); g.addColorStop(1, 'rgba(150,182,228,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, 1);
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
/** One glossy leaf with dew, from base (bx, by) at angle ang (radians), in design px. */
export function leaf(ctx, bx, by, ang, len, wid, bend, dew) {
  ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
  const pts = (side) => { const out = []; for (let i = 0; i <= 24; i++) { const t = i / 24; out.push([t * len, side * wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), 0.75) + bend * t * t * len]); } return out; };
  const top = pts(-1), bot = pts(1);
  const p = new Path2D(); p.moveTo(0, 0); top.forEach(([x, y]) => p.lineTo(x, y)); for (let i = bot.length - 1; i >= 0; i--) p.lineTo(bot[i][0], bot[i][1]); p.closePath();
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, '#16702F'); g.addColorStop(0.45, '#3DAE36'); g.addColorStop(1, '#A6E85A');
  ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  const sg = ctx.createLinearGradient(0, -wid / 2, 0, wid / 2);
  sg.addColorStop(0, 'rgba(255,255,230,0.28)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,40,10,0.30)');
  ctx.fillStyle = sg; ctx.fillRect(0, -wid, len, wid * 2 + bend * len);
  ctx.strokeStyle = 'rgba(210,250,160,0.55)'; ctx.lineWidth = 2.2;      // midrib
  ctx.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24; ctx.lineTo(t * len, bend * t * t * len); } ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(200,245,150,0.30)';      // veins
  for (let t = 0.12; t < 0.9; t += 0.09) for (const s of [-1, 1]) {
    const x = t * len, y = bend * t * t * len;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * 0.06, y + s * wid * 0.2, x + len * 0.12, y + s * wid * 0.36); ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < dew; i++) {
    const t = 0.25 + 0.65 * rnd(), x = t * len, y = bend * t * t * len + (rnd() - 0.5) * wid * 0.5, r = 2.5 + rnd() * 5;
    const dg = ctx.createRadialGradient(x + r * 0.2, y + r * 0.3, r * 0.1, x, y, r);
    dg.addColorStop(0, 'rgba(230,255,220,0.35)'); dg.addColorStop(0.8, 'rgba(20,90,30,0.30)'); dg.addColorStop(1, 'rgba(10,60,20,0.55)');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export const LEAVES_L = [-70, -60, 380, 320], LEAVES_R = [1330, -60, 1680, 320];
export function paintLeavesL(ctx) {
  rseed = 3; ctx.filter = 'blur(1px)';
  leaf(ctx, -40, -30, 84 * DEG, 270, 70, 0.10, 2);
  leaf(ctx, -40, -30, 68 * DEG, 300, 92, 0.12, 4);
  leaf(ctx, -50, -20, 47 * DEG, 290, 104, 0.10, 4);
  leaf(ctx, -30, -40, 30 * DEG, 330, 100, 0.08, 5);
  leaf(ctx, -40, -40, 14 * DEG, 360, 88, 0.06, 3);
  leaf(ctx, 200, -50, 60 * DEG, 160, 56, 0.10, 2);
}
export function paintLeavesR(ctx) {
  rseed = 9; ctx.filter = 'blur(1px)';
  ctx.translate(1600, 0); ctx.scale(-1, 1);       // mirrored: draw as if from the top-left corner
  leaf(ctx, -40, -30, 78 * DEG, 250, 70, 0.10, 2);
  leaf(ctx, -40, -30, 55 * DEG, 210, 84, 0.12, 3);
  leaf(ctx, -40, -40, 34 * DEG, 240, 90, 0.08, 4);
  leaf(ctx, -40, -40, 15 * DEG, 270, 76, 0.06, 2);
}
/** Leaves card hung from the top-left corner (the right side uses the same painter, mirrored). */
export const LEAVES_CARD_L = [-80, -80, 560, 480], LEAVES_CARD_R = [1040, -80, 1680, 480];
export function paintLeavesCard(ctx, card, mirrored) {
  const P = placeOf(10, card);
  if (mirrored) { ctx.translate(1600, 0); ctx.scale(-1, 1); }
  ctx.translate(P.x, P.y); ctx.rotate(P.angle * DEG);
  drawCard(ctx, card, 0, 0, P.len);
}
export const BLADES = [-80, 880, 1680, 1010];
export function paintBlades(ctx) {
  rseed = 33; ctx.filter = 'blur(1.4px)';
  const zones = [[-80, 112], [548, 1176], [1566, 1680]];
  for (const [a, b] of zones) for (let i = 0; i < (b - a) / 7; i++) {
    const x = a + rnd() * (b - a), h = 30 + rnd() * 70, lean = (rnd() - 0.5) * 40, w = 3 + rnd() * 4;
    const g = ctx.createLinearGradient(0, 1010 - h, 0, 1010);
    g.addColorStop(0, rnd() < 0.5 ? '#B5EC5C' : '#7FD84A'); g.addColorStop(1, '#1F7F34');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w, 1010); ctx.quadraticCurveTo(x + lean * 0.4, 1010 - h * 0.6, x + lean, 1010 - h); ctx.quadraticCurveTo(x + lean * 0.4 + w * 0.3, 1010 - h * 0.6, x + w, 1010); ctx.fill();
  }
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

/** The one shoreline (design px): grass below this row, lagoon above it. Shared with the shaders (COMMON.shoreY). */
export const shoreY = (x) => 598 + 42 * (x / 1600) + 230 * Math.exp(-(((x - 1000) / 260) ** 2)) + 8 * Math.sin(x * 0.013);
