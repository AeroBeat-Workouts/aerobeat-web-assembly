// Content drawings (canvas 2D), copied unchanged from the comp: every piece of art and
// text sits on a white mat with an ink hairline; type is Aqua Sans (TeX Gyre Heros).
import { C, FONT } from './palette.js';

export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const ctx = c.getContext('2d');
  ctx.scale(S, S);
  draw(ctx);
  return c;
}
/** Draw playlist art clipped to a circle: one cover, or a 2x2 grid of member covers. */
export function drawArt(ctx, imgs, cx, cy, artR) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, artR, 0, Math.PI * 2); ctx.clip();
  const cover = (img, x, y, w, h) => {
    if (!img) { ctx.fillStyle = C.lagoon; ctx.fillRect(x, y, w, h); return; }
    const s = Math.max(w / img.width, h / img.height);
    const iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  };
  const x0 = cx - artR, y0 = cy - artR, size = artR * 2;
  if (imgs.length === 1) cover(imgs[0], x0, y0, size, size);
  else {
    const g = 3, h = (size - g) / 2;
    imgs.slice(0, 4).forEach((img, i) => cover(img, x0 + (i % 2) * (h + g), y0 + Math.floor(i / 2) * (h + g), h, h));
  }
  ctx.restore();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(11,69,102,0.30)';
  ctx.beginPath(); ctx.arc(cx, cy, artR, 0, Math.PI * 2); ctx.stroke();
}
/** The white mat every bubble's content sits on, with an ink hairline. */
export function drawMat(ctx, r) {
  ctx.beginPath(); ctx.arc(r, r, r - 1.5, 0, Math.PI * 2); ctx.fillStyle = C.cloud; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(11,69,102,0.55)';
  ctx.beginPath(); ctx.arc(r, r, r - 2, 0, Math.PI * 2); ctx.stroke();
}
/** Greedy word wrap into at most maxLines lines; the last line is ellipsised if text remains. */
export function wrap(ctx, text, maxW, maxLines) {
  const words = text.trim().split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  const cut = lines.length > maxLines;
  lines.length = Math.min(lines.length, maxLines);
  return lines.map((l, i) => {
    const needDots = cut && i === lines.length - 1;
    if (!needDots && ctx.measureText(l).width <= maxW) return l;
    while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
    return l.trimEnd() + '…';
  });
}
export function fitFont(ctx, text, weight, size, maxW) {
  for (; size > 20; size -= 2) { ctx.font = `${weight} ${size}px ${FONT}`; if (ctx.measureText(text).width <= maxW) break; }
  return size;
}
/** The disc inside the ring: cover, name and info lines on one mat (1:1 with the 350 px disc).
 *  cueLine marks a line drawn on a sunlight pill (the hero's "Keep holding"). */
export function infoCanvas(imgs, title, lines, cueLine = -1) {
  const D = 350, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const line = (text, y, i) => {
      ctx.font = `${i === cueLine ? 700 : 400} 30px ${FONT}`;
      if (i === cueLine) {
        const w = ctx.measureText(text).width + 34;
        ctx.fillStyle = C.sun; ctx.beginPath(); ctx.roundRect(r - w / 2, y - 31, w, 42, 21); ctx.fill();
      }
      ctx.fillStyle = C.ink; ctx.fillText(text, r, y);
    };
    if (imgs) {
      drawArt(ctx, imgs, r, 106, 80);
      ctx.fillStyle = C.ink; fitFont(ctx, title, 700, 44, 290); ctx.fillText(title, r, 238);
      lines.forEach((l, i) => line(l, 278 + i * 38, i));
    } else {
      ctx.fillStyle = C.ink; fitFont(ctx, title, 700, 60, 290); ctx.fillText(title, r, 168);
      lines.forEach((l, i) => line(l, 220 + i * 38, i));
    }
  }, 2);
}
/** A song bubble's content: its cover in a small disc, the song name underneath (1:1 with the 172 px disc).
 *  Two lines at 27 down to 25 px; only a very long name gets three lines and a smaller cover. */
export function songCanvas(img, name) {
  const D = 172, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center';
    let size = 27, lines;
    for (; size >= 25; size--) { ctx.font = `700 ${size}px ${FONT}`; lines = wrap(ctx, name, size === 27 ? 150 : 152, 3); if (lines.length <= 2) break; }
    if (lines.length <= 2) {
      drawArt(ctx, [img], r, 46, 30);
      ctx.fillStyle = C.ink; ctx.font = `700 ${Math.max(size, 25)}px ${FONT}`;
      lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 120 : 108) + i * 29));
    } else {
      drawArt(ctx, [img], r, 34, 22);
      ctx.fillStyle = C.ink; ctx.font = `700 25px ${FONT}`;
      lines = wrap(ctx, name, 146, 3);
      lines.forEach((l, i) => ctx.fillText(l, r, 88 + i * 27));
    }
  }, 2);
}
/** A recommendation sphere's content: cover on top, playlist name underneath (1:1 with its 172 px disc). */
export function recCanvas(imgs, name) {
  const D = 172, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    drawArt(ctx, imgs, r, 50, 37);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 28px ${FONT}`;
    const lines = wrap(ctx, name, 140, 2);
    lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 130 : 116) + i * 30));
  }, 2);
}
/** A label bubble's content (placeholder screens and the "more songs" bubble), 1:1 with the 172 px disc. */
export function labelCanvas(title, sub = null) {
  const D = 172, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 30px ${FONT}`;
    const lines = wrap(ctx, title, 128, 2);
    const y0 = r + 10 - (lines.length - 1) * 16 - (sub ? 16 : 0);
    lines.forEach((l, i) => ctx.fillText(l, r, y0 + i * 32));
    if (sub) { ctx.font = `400 28px ${FONT}`; ctx.fillText(sub, r, y0 + (lines.length - 1) * 32 + 34); }
  }, 2);
}
/** Dome label: bold word with an optional ink glyph (back arrow, play triangle), optional sub-line. */
export function domeLabelCanvas(R, title, sub, icon = null) {
  const lw = R * 1.8, lh = R * 0.9, size = R >= 200 ? 46 : 44;
  return makeCanvas(lw, lh, (ctx) => {
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink; ctx.textBaseline = 'alphabetic';
    const ty = sub ? lh - 82 : lh - 50;
    ctx.font = `700 ${size}px ${FONT}`;
    const tw = ctx.measureText(title).width, iw = icon ? 30 : 0, gap = icon ? 14 : 0;
    const x0 = (lw - tw - iw - gap) / 2;
    if (icon === 'play') {
      ctx.beginPath(); ctx.moveTo(x0 + 2, ty - 33); ctx.lineTo(x0 + 28, ty - 16); ctx.lineTo(x0 + 2, ty + 1); ctx.closePath(); ctx.fill();
    } else if (icon === 'back') {
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x0 + 22, ty - 32); ctx.lineTo(x0 + 6, ty - 16); ctx.lineTo(x0 + 22, ty); ctx.stroke();
    }
    ctx.textAlign = 'left'; ctx.fillText(title, x0 + iw + gap, ty);
    if (sub) {
      ctx.textAlign = 'center';
      fitFont(ctx, sub, 400, 30, lw * 0.82);
      ctx.fillText(sub, lw / 2, lh - 36);
    }
  });
}
