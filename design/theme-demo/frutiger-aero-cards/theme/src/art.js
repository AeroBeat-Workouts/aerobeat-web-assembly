// Content drawings (canvas 2D), copied unchanged from the comp: every cover and label sits
// on a white mat in deep ink; pods get a white pill mat, the Play gel gets white type. Type is Selawik.
import { C, FONT } from './palette.js';

export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const ctx = c.getContext('2d');
  ctx.scale(S, S);
  draw(ctx);
  return c;
}

// --- content art (every piece sits on a white mat) --------------------------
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
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(11,52,112,0.30)';
  ctx.beginPath(); ctx.arc(cx, cy, artR, 0, Math.PI * 2); ctx.stroke();
}
export function drawMat(ctx, r) {
  const g = ctx.createLinearGradient(0, 0, 0, r * 2);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EEF6FC');
  ctx.beginPath(); ctx.arc(r, r, r - 1.5, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(11,52,112,0.45)';
  ctx.beginPath(); ctx.arc(r, r, r - 2, 0, Math.PI * 2); ctx.stroke();
}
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
/** The orb's disc: cover, name and two info lines on one mat. cueLine is drawn on a sun-gold pill. */
export function infoCanvas(imgs, title, lines, cueLine = -1) {
  const D = 350, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const line = (text, y, i) => {
      ctx.font = `${i === cueLine ? 700 : 400} 31px ${FONT}`;
      if (i === cueLine) {
        const w = ctx.measureText(text).width + 36;
        ctx.fillStyle = C.sun; ctx.beginPath(); ctx.roundRect(r - w / 2, y - 32, w, 44, 22); ctx.fill();
      }
      ctx.fillStyle = C.ink; ctx.fillText(text, r, y);
    };
    if (imgs) {
      drawArt(ctx, imgs, r, 104, 80);
      ctx.fillStyle = C.ink; fitFont(ctx, title, 700, 46, 292); ctx.fillText(title, r, 238);
      lines.forEach((l, i) => line(l, 279 + i * 38, i));
    } else {
      ctx.fillStyle = C.ink; fitFont(ctx, title, 700, 62, 292); ctx.fillText(title, r, 168);
      lines.forEach((l, i) => line(l, 220 + i * 38, i));
    }
  }, 2);
}
export function songCanvas(img, name) {
  const D = 172, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center';
    let size = 28, lines;
    for (; size >= 25; size--) { ctx.font = `700 ${size}px ${FONT}`; lines = wrap(ctx, name, size === 28 ? 148 : 152, 3); if (lines.length <= 2) break; }
    if (lines.length <= 2) {
      drawArt(ctx, [img], r, 46, 30);
      ctx.fillStyle = C.ink; ctx.font = `700 ${Math.max(size, 25)}px ${FONT}`;
      lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 121 : 109) + i * 29));
    } else {
      drawArt(ctx, [img], r, 34, 22);
      ctx.fillStyle = C.ink; ctx.font = `700 25px ${FONT}`;
      lines = wrap(ctx, name, 146, 3);
      lines.forEach((l, i) => ctx.fillText(l, r, 88 + i * 27));
    }
  }, 2);
}
export function recCanvas(imgs, name) {
  const D = 172, r = D / 2;
  return makeCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    drawArt(ctx, imgs, r, 50, 37);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 29px ${FONT}`;
    const lines = wrap(ctx, name, 142, 2);
    lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 131 : 117) + i * 30));
  }, 2);
}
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
/** Pod label: a white pill mat with a bold title and optional sub-line; the gel pod gets white type instead. */
export function podLabelCanvas(w, h, title, sub, icon = null, gel = false) {
  return makeCanvas(w, h, (ctx) => {
    const mw = w * 0.80, mh = h * 0.64;
    if (!gel) {
      const g = ctx.createLinearGradient(0, (h - mh) / 2, 0, (h + mh) / 2);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EDF5FB');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect((w - mw) / 2, (h - mh) / 2, mw, mh, mh / 2); ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(11,52,112,0.42)'; ctx.stroke();
    }
    const fg = gel ? '#FFFFFF' : C.ink;
    if (gel) { ctx.shadowColor = 'rgba(4,24,90,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
    ctx.fillStyle = fg; ctx.strokeStyle = fg; ctx.textBaseline = 'alphabetic';
    const size = h >= 196 ? 46 : 44;
    const ty = sub ? h / 2 + 4 : h / 2 + 15;
    ctx.font = `700 ${size}px ${FONT}`;
    const tw = ctx.measureText(title).width, iw = icon ? 28 : 0, gap = icon ? 14 : 0;
    const x0 = (w - tw - iw - gap) / 2;
    if (icon === 'play') {
      ctx.beginPath(); ctx.moveTo(x0 + 2, ty - 32); ctx.lineTo(x0 + 28, ty - 16); ctx.lineTo(x0 + 2, ty); ctx.closePath(); ctx.fill();
    } else if (icon === 'back') {
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x0 + 22, ty - 31); ctx.lineTo(x0 + 6, ty - 15); ctx.lineTo(x0 + 22, ty + 1); ctx.stroke();
    }
    ctx.textAlign = 'left'; ctx.fillText(title, x0 + iw + gap, ty);
    if (sub) {
      ctx.textAlign = 'center';
      fitFont(ctx, sub, gel ? 600 : 400, 28, mw * 0.86);
      ctx.globalAlpha = gel ? 0.95 : 1;
      ctx.fillText(sub, w / 2, ty + 36);
    }
  });
}
