// @ts-check
// Canvas helpers extracted from the approved menu kit; tokens and diagnostics belong to one kit.
export function createDrawing(tokens) {
  const palette = tokens.palette;
  const typeface = tokens.typeface;
  const TEXT_BOX = { current: null };
  const overflow = [];

  function makeCanvas(w, h, draw, S = 2) {
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.ceil(w * S)); c.height = Math.max(2, Math.ceil(h * S));
    const g = c.getContext('2d'); g.scale(S, S); draw(g, w, h);
    return c;
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  /** Text in the kit typeface; returns its width. Ellipsises past `max`. */
  function T(g, s, x, y, { size = 20, weight = 700, color = palette.ink, align = 'left', max = 9999, font = typeface, inkCenter = false, onBounds } = {}) {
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
    // Record clipping in this kit's diagnostics rather than shared global state.
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const box = TEXT_BOX.current;
    // round parts (bubbles, rings): every corner of the text must sit inside the white disc
    const r0 = box?.round ? box.w / 2 - 3 : 0, top = y - size * 0.72, bot = y + size * 0.2;
    const outOfDisc = box?.round && [[left, top], [left + w, top], [left, bot], [left + w, bot]].some(([px, py]) => Math.hypot(px - box.w / 2, py - box.h / 2) > r0);
    if (box && (full > max + 0.5 || outOfDisc || left < -0.5 || left + w > box.w + 0.5 || y - size * 0.8 < -0.5 || y + size * 0.25 > box.h + 0.5)) {
      overflow.push({ part: box.name, text: String(s), cut: full > max + 0.5, x: Math.round(left), w: Math.round(w), boxW: Math.round(box.w), boxH: Math.round(box.h), y: Math.round(y) });
    }
    return w;
  }
  /** Word wrap into lines of at most maxW. */
  function wrapLines(g, text, maxW, { size = 20, weight = 400 } = {}) {
    g.save(); g.font = `${weight} ${size}px ${typeface}`;
    const out = []; let cur = '';
    for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (!cur || g.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; } }
    if (cur) out.push(cur); g.restore();
    return out;
  }
  /** The theme's white mat with an ink hairline. */
  function mat(g, x, y, w, h, r) {
    rr(g, x, y, w, h, r); g.fillStyle = palette.cloud; g.fill();
    g.lineWidth = 1.6; g.strokeStyle = tokens.hairline; rr(g, x + 0.5, y + 0.5, w - 1, h - 1, r); g.stroke();
  }
  /** The theme's cue pill: sunlight with ink type. */
  function sunPill(g, s, x, y, size = 16, { align = 'left', fill = palette.sun } = {}) {
    g.save(); g.font = `700 ${size}px ${typeface}`;
    const w = g.measureText(s).width + size * 1.3, h = Math.round(size * 1.8), left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    rr(g, left, y, w, h, h / 2); g.fillStyle = fill; g.fill(); g.restore();
    T(g, s, left + w / 2, y + h / 2 + size * 0.36, { size, align: 'center' });
    return w;
  }
  function hairline(g, x, y, w) { g.fillStyle = 'rgba(11,69,102,0.16)'; g.fillRect(x, y, w, 1.2); }
  function coverDisc(g, img, cx, cy, r) {
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
    if (img) { const k = Math.max(2 * r / img.width, 2 * r / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); }
    else { g.fillStyle = palette.lagoon; g.fill(); }
    g.restore();
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.30)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  }
  function coverRect(g, img, x, y, w, h, r = 14) {
    g.save(); rr(g, x, y, w, h, r); g.clip();
    if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); }
    else { g.fillStyle = palette.lagoon; g.fillRect(x, y, w, h); }
    g.restore();
  }
  /** A two-tone toggle switch, drawn. */
  function toggle(g, x, y, on, { locked = false } = {}) {
    rr(g, x, y, 54, 30, 15); g.fillStyle = locked ? 'rgba(11,69,102,0.12)' : on ? palette.lagoon : 'rgba(11,69,102,0.18)'; g.fill();
    g.beginPath(); g.arc(on ? x + 39 : x + 15, y + 15, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.4)'; g.stroke();
  }

  /** Icons: ink strokes centred on (cx, cy), half-size u. */
  function glyph(g, kind, cx, cy, u, ink = palette.ink) {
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
    else if (kind === 'options') { g.lineWidth = u * 0.2; for (const [y, k] of [[-0.6, -0.3], [0, 0.4], [0.6, -0.1]]) { line(-1, y, 1, y); g.beginPath(); g.arc(cx + k * u, cy + y * u, u * 0.22, 0, 7); g.fillStyle = palette.cloud; g.fill(); g.stroke(); } }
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
  /** Approved common crown gold (810b438 kit.js166), not the theme's sunlight fill. */
  function crown(g, cx, cy, u) {
    g.save();
    g.beginPath();
    g.moveTo(cx - u, cy + u * 0.6); g.lineTo(cx - u, cy - u * 0.35); g.lineTo(cx - u * 0.45, cy + u * 0.05); g.lineTo(cx, cy - u * 0.7);
    g.lineTo(cx + u * 0.45, cy + u * 0.05); g.lineTo(cx + u, cy - u * 0.35); g.lineTo(cx + u, cy + u * 0.6); g.closePath();
    g.fillStyle = '#FFC93C'; g.fill(); g.lineWidth = Math.max(1.2, u * 0.14); g.lineJoin = 'round'; g.strokeStyle = palette.ink; g.stroke();
    g.restore();
  }
  /** A crown badge: white disc with the crown, for the corner of a locked item. */
  function crownBadge(g, cx, cy, r) {
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = tokens.hairline; g.stroke();
    crown(g, cx, cy + r * 0.05, r * 0.58);
  }

  return { makeCanvas, rr, T, wrapLines, mat, sunPill, hairline, coverDisc, coverRect, toggle, glyph, crown, crownBadge, TEXT_BOX, overflow };
}
