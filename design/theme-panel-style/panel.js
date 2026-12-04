/*
 * Static extraction of Layouts 25d86124350f47f81d7646d5328d8ebcd0df9e41:
 * design/menu-layouts/src/screens-home-v2.js: part (87–89), chevron (174–187),
 * workouts (261–342); kit.js: rr/T (33–45), centre-coordinate add (217–219).
 * Specialize workouts to ready / three-rows / wide / offsets zero. Keep the
 * actual panel, card plates, title plates and chevron plates, their coordinates,
 * sizes, depths, radii and text baselines. Offscreen cards, scrolling, navigation
 * and WebGL lifecycle are omitted, not replaced with a new layout.
 * Allowed review changes: tokenized paint, opaque ink backings, common scenic
 * covers and a music mark in the original uploader/avatar slot (no people).
 * Materials below are flat canvas studies, NOT the source WebGL glass shader.
 */
export const PANEL_SOURCE = 'menu-layouts@25d86124350f47f81d7646d5328d8ebcd0df9e41';
export const PANEL_GEOMETRY = Object.freeze({
  x: 800, y: 523, w: 760, h: 650, left: 420, top: 198,
  inset: 24, arrowX: [468, 1132], cardW: 176, cardH: 120,
  cardGap: 20, rowStep: 210, firstLeft: 516, cardTop: 270,
});
const FONT = '"Aqua Sans", sans-serif';
const rows = ['For You', 'Popular', 'Newest'];
const titles = [
  ['Morning Mix', 'Cloud Steps', 'Night Lights'],
  ['Lagoon Drive', 'Sunlit Coast', 'Ocean Bloom'],
  ['Golden Hour', 'Crystal Sky', 'Evening Glow'],
];
const defaults = {
  surface: '#0B4566', text: '#F4FAFF', muted: '#B7CEDA', accent: '#FFC93C',
  border: '#88C9DB', material: 'glass', row: '#174E68', backing: '#092C42',
};
const rr = (g, x, y, w, h, r) => {
  g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
// The source kit T helper's alphabetic baseline and ellipsis behavior.
function text(g, value, x, y, { size = 20, color, max = 9999 } = {}) {
  g.save(); g.font = `700 ${size}px ${FONT}`;
  let s = String(value);
  if (g.measureText(s).width > max) {
    while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1);
    s += '…';
  }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  g.fillText(s, x, y); g.restore();
}
function backing(g, x, y, w, h, fill, radius = 5) {
  rr(g, x, y, w, h, radius); g.fillStyle = fill; g.fill();
}
function surface(g, W, H, t) {
  rr(g, 0, 0, W, H, 18); g.fillStyle = t.surface; g.fill();
  // One common silhouette; only the material's lighting/outline paint varies.
  g.save(); rr(g, 0, 0, W, H, 18); g.clip();
  const sheen = g.createLinearGradient(0, 0, t.material === 'metal' ? W : 0, H);
  if (t.material === 'metal') {
    sheen.addColorStop(0, 'rgba(255,255,255,.22)');
    sheen.addColorStop(.35, 'rgba(255,255,255,.02)');
    sheen.addColorStop(.5, 'rgba(255,255,255,.16)');
    sheen.addColorStop(1, 'rgba(0,0,0,.14)');
  } else {
    sheen.addColorStop(0, t.material === 'frost' ? 'rgba(255,255,255,.20)' : 'rgba(255,255,255,.14)');
    sheen.addColorStop(.48, 'rgba(255,255,255,.02)');
    sheen.addColorStop(1, 'rgba(0,0,0,.08)');
  }
  g.fillStyle = sheen; g.fillRect(0, 0, W, H); g.restore();
  rr(g, 1, 1, W - 2, H - 2, 18); g.strokeStyle = t.border; g.lineWidth = 2; g.stroke();
}
// Deliberately identical art for every token variant. Abstract coast, no figures.
function scenicCover(g, W, H, index) {
  const skies = [['#79C6E1', '#D6EEEA'], ['#769CD5', '#D5CDE8'], ['#243B76', '#8C88BB']];
  const colors = skies[index % skies.length];
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, colors[0]); sky.addColorStop(1, colors[1]);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.beginPath(); g.arc(W * .76, H * .25, 13, 0, Math.PI * 2); g.fillStyle = '#FFF1B8'; g.fill();
  g.beginPath(); g.moveTo(0, H * .60);
  g.bezierCurveTo(W * .20, H * .25, W * .34, H * .80, W * .61, H * .48);
  g.bezierCurveTo(W * .80, H * .32, W * .94, H * .51, W, H * .43);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = '#397F8D'; g.fill();
  g.beginPath(); g.moveTo(0, H * .77);
  g.bezierCurveTo(W * .45, H * .52, W * .57, H * .90, W, H * .61);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = '#175D75'; g.fill();
}
// Accent is decorative gold on the light enamel palette, not automatically ink.
// Use the supplied text ink when the accent cannot contrast with its backing.
function accentInk(t) {
  const luminance = color => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return null;
    const channels = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
      .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  const a = luminance(t.accent), b = luminance(t.backing);
  return a !== null && b !== null && (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5
    ? t.accent : t.text;
}
function check(g, x, y, yes, t) {
  g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2);
  g.strokeStyle = yes ? accentInk(t) : t.muted; g.lineWidth = 2; g.stroke();
  if (yes) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x - 1, y + 4); g.lineTo(x + 6, y - 5); g.stroke(); }
}
function chevron(kit, name, x, y, direction, disabled, t) {
  return kit.add({ kind: 'plate', noMat: true, name, x, y, w: 44, h: 44, depth: 1.69, disabled,
    draw(g, W, H, item) {
      const cx = W / 2, cy = H / 2;
      // Opaque backing is the approved contrast change; original circle stays18px.
      g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fillStyle = t.backing; g.fill();
      g.strokeStyle = item.disabled ? t.muted : t.text; g.lineWidth = 2.5;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.arc(cx, cy, 18, 0, Math.PI * 2); g.stroke();
      const angle = direction === 'left' ? Math.PI : 0;
      g.save(); g.translate(cx, cy); g.rotate(angle);
      g.beginPath(); g.moveTo(-4, -7); g.lineTo(4, 0); g.lineTo(-4, 7); g.stroke(); g.restore();
    } });
}
// Source part wrapper, using the canvas material study instead of dark/WebGL.
function part(kit, name, x, y, w, h, draw, t, extra = {}) {
  return kit.add({ kind: 'panel', name, x, y, w, h, depth: 1.8,
    draw(g, W, H, it) { if (!extra.noMat) surface(g, W, H, t); draw?.(g, W, H, it); }, ...extra });
}
function workouts(kit, t) {
  const width = 760, count = 3, arrowX = [468, 1132];
  const cardW = 176, step = cardW + 20, cardH = 120, rowStep = 210;
  part(kit, 'v2-workouts', 800, 523, width, 650, null, t);
  const firstLeft = 800 - (count - 1) * step / 2 - cardW / 2;
  for (let r = 0; r < 3; r++) {
    for (let absolute = 0; absolute < count; absolute++) {
      kit.add({ kind: 'plate', noMat: true, name: `v2-card-${r}-${absolute}`,
        x: firstLeft + cardW / 2 + absolute * step, y: 270 + r * rowStep + cardH / 2,
        w: cardW, h: cardH, depth: 1.7,
        draw(g, W, H) {
          g.save(); rr(g, 0, 0, W, H, 15); g.clip();
          scenicCover(g, W, H, r * count + absolute);
          const strip = Math.max(28, H / 5);
          // Original title baseline/strip bounds, with an opaque title backing.
          backing(g, 6, H - strip - 38, W - 12, 30, t.backing);
          g.fillStyle = t.backing; g.fillRect(0, H - strip, W, strip);
          text(g, titles[r][absolute], 12, H - strip - 15, { size: 20, color: t.text, max: W - 24 });
          // Music mark replaces only the original18px-centred avatar/uploader.
          g.strokeStyle = t.muted; g.lineWidth = 1.8;
          g.beginPath(); g.moveTo(16, H - strip / 2 + 3); g.lineTo(16, H - strip / 2 - 7);
          g.lineTo(23, H - strip / 2 - 9); g.lineTo(23, H - strip / 2 + 1); g.stroke();
          g.beginPath(); g.ellipse(13, H - strip / 2 + 4, 3, 2, 0, 0, Math.PI * 2);
          g.ellipse(20, H - strip / 2 + 2, 3, 2, 0, 0, Math.PI * 2); g.fillStyle = t.muted; g.fill();
          text(g, 'AeroBeat', 35, H - strip / 2 + 5, { size: 13, color: t.muted, max: W - 75 });
          check(g, W - 19, H - strip / 2, absolute % 3 === 0, t);
          g.restore();
        } });
    }
    part(kit, `v2-row-${r}`, 800, 218 + r * rowStep + 190 / 2, width, 190, g => {
      // Original title part/text placement; no added row slab or new spacing.
      const x = firstLeft - (800 - width / 2);
      // The entire common panel is opaque; no per-line title blobs are needed.
      text(g, rows[r], x, 32, { size: 23, color: t.text });
    }, t, { kind: 'plate', noMat: true, depth: 1.75 });
    chevron(kit, `v2-row-prev-${r}`, arrowX[0], 270 + r * rowStep + cardH / 2, 'left', true, t);
    chevron(kit, `v2-row-next-${r}`, arrowX[1], 270 + r * rowStep + cardH / 2, 'right', false, t);
  }
}
/** Draw all styles with this component. Canvas defaults to760×650; higher pixel
 * dimensions scale uniformly. Await document.fonts.ready before calling.
 * Supply opaque CSS colors for text, muted, accent, backing and row.
 * Returns source-coordinate parts for review geometry checks (not hit targets).
 */
export function renderPanel(canvas, tokens = {}) {
  const t = { ...defaults, ...tokens }, parts = [];
  if (!canvas.width) canvas.width = 760;
  if (!canvas.height) canvas.height = 650;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('A 2D canvas is required');
  const kit = { add(item) { parts.push(item); return item; } };
  workouts(kit, t);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / 760, canvas.height / 650);
  g.translate((canvas.width - 760 * scale) / 2, (canvas.height - 650 * scale) / 2);
  g.scale(scale, scale);
  // Match source depth order, rather than source creation order (titles behind cards).
  for (const item of [...parts].sort((a, b) => b.depth - a.depth)) {
    g.save(); g.translate(item.x - item.w / 2 - 420, item.y - item.h / 2 - 198);
    item.draw?.(g, item.w, item.h, item); g.restore();
  }
  g.restore();
  return parts.map(({ draw, ...geometry }) => geometry);
}
