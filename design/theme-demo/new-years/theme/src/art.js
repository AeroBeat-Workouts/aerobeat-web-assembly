// Content drawings (canvas 2D), from frutiger-aqua's art: every piece of art and text sits on a
// champagne mat edged in gold; type is Aqua Sans (TeX Gyre Heros). Recoloured for the night:
// midnight-blue ink on champagne, the gold cue pill. The domes' labels get their own champagne pill
// mat (worldUi.textBacking "mat"): ink straight on night glass would be unreadable.
//
// Every text line drawn here is recorded on its canvas (canvas.__texts: box in canvas design px,
// colour, size, weight). In probe mode (?probe=1) each canvas also gets a copy drawn without any
// text (canvas.__bg), so tools/contrast.mjs can photograph the real background under every line.
import { C, FONT } from './palette.js';

let probeMode = null;
/** Probe mode (tools/contrast.mjs, tools/goldens.mjs): ?probe=1. */
export function probeOn() {
  if (probeMode === null) probeMode = globalThis.location ? new URLSearchParams(globalThis.location.search).get('probe') === '1' : false;
  return probeMode;
}

const INK_HAIR = (a) => `rgba(14,27,61,${a})`;

export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const ctx = c.getContext('2d');
  ctx.scale(S, S);
  draw(ctx);
  return c;
}
/**
 * A content canvas whose text lines are recorded (fillText is wrapped while `draw` runs); in probe
 * mode the same drawing runs again with text switched off, into canvas.__bg.
 */
function textCanvas(w, h, draw, S = 2) {
  const texts = [];
  const run = (record) => makeCanvas(w, h, (g) => {
    const fill = g.fillText.bind(g);
    g.fillText = (s, x, y) => {
      const m = g.measureText(s), a = g.textAlign, wd = m.width;
      const left = a === 'center' ? x - wd / 2 : a === 'right' || a === 'end' ? x - wd : x;
      const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(g.font)?.[1] ?? '20'), weight = parseInt(/^(\d{3})/.exec(g.font)?.[1] ?? '400', 10);
      const asc = m.actualBoundingBoxAscent || size * 0.72, desc = m.actualBoundingBoxDescent || size * 0.2;
      if (record) texts.push({ label: s, text: s, x: left, y: y - asc, w: wd, h: asc + desc, color: String(g.fillStyle), size, weight });
      if (record) fill(s, x, y);
    };
    draw(g);
  }, S);
  const c = run(true);
  c.__texts = texts;
  c.__size = [w, h];
  if (probeOn()) c.__bg = run(false);
  return c;
}

/** Draw playlist art clipped to a circle: one cover, or a 2x2 grid of member covers. */
export function drawArt(ctx, imgs, cx, cy, artR) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, artR, 0, Math.PI * 2); ctx.clip();
  const cover = (img, x, y, w, h) => {
    if (!img) { ctx.fillStyle = C.harbour; ctx.fillRect(x, y, w, h); return; }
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
  ctx.lineWidth = 1.2; ctx.strokeStyle = INK_HAIR(0.35);
  ctx.beginPath(); ctx.arc(cx, cy, artR, 0, Math.PI * 2); ctx.stroke();
}
/**
 * The champagne mat every bubble's content sits on, edged with a thin gold ring (it separates the
 * mat from the night glass). No dark hairline inside it: the long last lines of a round mat reach
 * the edge, and ink text must only ever sit on champagne (tools/contrast.mjs measures it).
 */
export function drawMat(ctx, r) {
  ctx.beginPath(); ctx.arc(r, r, r - 1.5, 0, Math.PI * 2); ctx.fillStyle = C.champagne; ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = C.gold;
  ctx.beginPath(); ctx.arc(r, r, r - 2.5, 0, Math.PI * 2); ctx.stroke();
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
/** `text` cut at the end with an ellipsis so it fits maxW (as wrap() cuts its last line). */
export function ellipsise(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let l = text;
  while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
  return l.trimEnd() + '…';
}
/**
 * One line of text in at most maxW: sets ctx.font to the largest size from `size` down to `min` (2 px
 * steps) at which it fits. If it still does not fit at `min`, it is ellipsised there, never drawn past
 * maxW. Returns the string to draw (the font is left set).
 */
export function fitLine(ctx, text, weight, size, maxW, min = 20) {
  for (; ; size -= 2) {
    if (size < min) size = min;
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= maxW || size === min) break;
  }
  return ellipsise(ctx, text, maxW);
}
/**
 * The widest a line can be on a round mat of radius r (centre r, r) with its baseline at y, in font size
 * `size`: the chord at its glyph box's farther edge (size * 0.72 above, size * 0.2 below the baseline),
 * 4 px inside the mat's edge.
 */
const discWidth = (r, y, size) => {
  const dy = Math.max(Math.abs(y - size * 0.72 - r), Math.abs(y + size * 0.2 - r)), R = r - 4;
  return dy >= R ? 0 : 2 * Math.sqrt(R * R - dy * dy);
};
/** The disc inside the ring: cover, name and info lines on one mat (1:1 with the 350 px disc).
 *  cueLine marks a line drawn on a gold pill (the hero's "Keep holding"). */
export function infoCanvas(imgs, title, lines, cueLine = -1) {
  const D = 350, r = D / 2;
  return textCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const line = (text, y, i) => {
      // info lines (owner, song count, the cue) fit the mat at their height: 30 px down to 22, then an ellipsis
      text = fitLine(ctx, text, i === cueLine ? 700 : 400, 30, discWidth(r, y, 30) - (i === cueLine ? 40 : 0), 22);
      if (i === cueLine) {
        const w = ctx.measureText(text).width + 34;
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.roundRect(r - w / 2, y - 31, w, 42, 21); ctx.fill();
      }
      ctx.fillStyle = C.ink; ctx.fillText(text, r, y);
    };
    if (imgs) {
      drawArt(ctx, imgs, r, 106, 80);
      ctx.fillStyle = C.ink; ctx.fillText(fitLine(ctx, title, 700, 44, Math.min(290, discWidth(r, 238, 44))), r, 238);
      lines.forEach((l, i) => line(l, 278 + i * 38, i));
    } else {
      ctx.fillStyle = C.ink; ctx.fillText(fitLine(ctx, title, 700, 60, Math.min(290, discWidth(r, 168, 60))), r, 168);
      lines.forEach((l, i) => line(l, 220 + i * 38, i));
    }
  }, 2);
}
// Text on the small round mats stays inside the middle of the disc (within about 70 of its 86 px
// radius): the glass sphere's rim darkens the mat's outer edge, so text there would lose contrast.
/** A song bubble's content: its cover in a small disc, the song name underneath (1:1 with the 172 px disc).
 *  Two lines at 26 down to 24 px; only a very long name gets three lines and a smaller cover. */
export function songCanvas(img, name) {
  const D = 172, r = D / 2;
  return textCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center';
    let size = 26, lines;
    for (; size >= 24; size--) { ctx.font = `700 ${size}px ${FONT}`; lines = wrap(ctx, name, 124, 3); if (lines.length <= 2) break; }
    if (lines.length <= 2) {
      drawArt(ctx, [img], r, 44, 28);
      ctx.fillStyle = C.ink; ctx.font = `700 ${Math.max(size, 24)}px ${FONT}`;
      lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 114 : 102) + i * 27));
    } else {
      drawArt(ctx, [img], r, 32, 18);
      ctx.fillStyle = C.ink; ctx.font = `700 23px ${FONT}`;
      lines = wrap(ctx, name, 124, 3);
      lines.forEach((l, i) => ctx.fillText(l, r, 80 + i * 25));
    }
  }, 2);
}
/** A recommendation sphere's content: cover on top, playlist name underneath (1:1 with its 172 px disc). */
export function recCanvas(imgs, name) {
  const D = 172, r = D / 2;
  return textCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    drawArt(ctx, imgs, r, 46, 31);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 26px ${FONT}`;
    const lines = wrap(ctx, name, 120, 2);
    lines.forEach((l, i) => ctx.fillText(l, r, (lines.length === 1 ? 116 : 104) + i * 27));
  }, 2);
}
/** A label bubble's content (placeholder screens and the "more songs" bubble), 1:1 with the 172 px disc. */
export function labelCanvas(title, sub = null) {
  const D = 172, r = D / 2;
  return textCanvas(D, D, (ctx) => {
    drawMat(ctx, r);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 30px ${FONT}`;
    const lines = wrap(ctx, title, 120, 2);
    const y0 = r + 8 - (lines.length - 1) * 16 - (sub ? 14 : 0);
    lines.forEach((l, i) => ctx.fillText(l, r, y0 + i * 32));
    if (sub) ctx.fillText(fitLine(ctx, sub, 400, 26, 120), r, y0 + (lines.length - 1) * 32 + 31);
  }, 2);
}
/** Dome label on a champagne pill mat: bold word with an optional ink glyph (back arrow, play triangle), optional sub-line. */
export function domeLabelCanvas(R, title, sub, icon = null) {
  const lw = R * 1.8, lh = R * 0.9, size = R >= 200 ? 46 : 44;
  return textCanvas(lw, lh, (ctx) => {
    // the mat: a pill wide enough for the title and sub-line, edged with a gold ring
    ctx.font = `700 ${size}px ${FONT}`;
    const tw = ctx.measureText(title).width, iw = icon ? 30 : 0, gap = icon ? 14 : 0;
    let mw = tw + iw + gap + 48, subLine = null;
    if (sub) { subLine = fitLine(ctx, sub, 400, 28, lw * 0.74); mw = Math.max(mw, ctx.measureText(subLine).width + 40); }
    mw = Math.min(lw * 0.84, mw);
    const mh = sub ? lh - 14 : lh - 50, my = sub ? 7 : 32;
    ctx.beginPath(); ctx.roundRect((lw - mw) / 2, my, mw, mh, Math.min(mh / 2, 34)); ctx.fillStyle = C.champagne; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = C.gold; ctx.stroke();
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink; ctx.textBaseline = 'alphabetic';
    const ty = sub ? lh - 82 : lh - 50;
    ctx.font = `700 ${size}px ${FONT}`;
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
      ctx.fillText(fitLine(ctx, sub, 400, 28, lw * 0.74), lw / 2, lh - 36);
    }
  });
}
