/*
 * Static extraction of Layouts 25d86124350f47f81d7646d5328d8ebcd0df9e41:
 * design/menu-layouts/src/screens-home-v2.js: part (87–89), chevron (174–187),
 * workouts (261–342); kit.js: rr/T (33–45), centre-coordinate add (217–219).
 * Specialize workouts to ready / three-rows / wide / offsets zero. Keep the
 * actual panel, card plates, title plates and chevron plates, their coordinates,
 * sizes, depths, radii and text baselines. Offscreen cards, scrolling, navigation
 * and WebGL lifecycle are omitted, not replaced with a new layout.
 * Allowed review changes: tokenized edge paint, shared dark-alpha title mats, common scenic
 * covers and a music mark in the original uploader/avatar slot (no people).
 * Materials below are flat canvas studies, NOT the source WebGL glass shader.
 */
export const PANEL_SOURCE = 'menu-layouts@25d86124350f47f81d7646d5328d8ebcd0df9e41';
export const PANEL_GEOMETRY = Object.freeze({
  x: 800, y: 523, w: 760, h: 650, left: 420, top: 198,
  inset: 24, arrowX: [468, 1132], cardW: 176, cardH: 120,
  cardGap: 20, rowStep: 210, firstLeft: 516, cardTop: 270,
});
// Paint update sourced verbatim from Layouts eb43f51741c951a901cc9048802691b78c498463,
// src/palette.js COVER_SCRIM and screens-home-v2.js309–320. Geometry pin above
// remains unchanged. Full-card dark translucent scrim/opaque footer, no title pill.
export const COVER_SCRIM = Object.freeze({ fill: '#0B4566', alpha: 0.75,
  strip: '#0B4566', text: '#F6F9FC', mutedText: '#B4C5CF', check: '#FFD978', checkOff: '#A6BAC6' });
// Public pixel-test contract: rect/text coordinates are card-local.
export const TITLE_BACKING = Object.freeze({ ...COVER_SCRIM, color: COVER_SCRIM.fill,
  css: 'rgba(11,69,102,0.75)', x: 0, y: 0, w: 176, h: 120, radius: 15,
  textX: 12, baseline: 77 });
export const BORDER_STYLES = Object.freeze(['glass-bubble', 'christmas-lights',
  'peppermint', 'gold-sparkle', 'confetti', 'white-lacquer', 'chrome-cobalt']);
const FONT = '"Aqua Sans", sans-serif';
const rows = ['For You', 'Popular', 'Newest'];
const titles = [
  ['Morning Mix', 'Cloud Steps', 'Night Lights'],
  ['Lagoon Drive', 'Sunlit Coast', 'Ocean Bloom'],
  ['Golden Hour', 'Crystal Sky', 'Evening Glow'],
];
const defaults = {
  surface: '#0B4566', text: '#F4FAFF', muted: '#B7CEDA', accent: '#FFC93C',
  border: '#88C9DB', material: 'glass', borderStyle: 'glass-bubble', backing: '#092C42',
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
// All ornament is clipped to the existing rounded silhouette minus its10px
// inset. No geometry, text plane, clearance or interior surface color changes.
function edgePaint(g, W, H, t) {
  g.save(); rr(g, 0, 0, W, H, 18); g.clip();
  g.beginPath(); g.rect(0, 0, W, H);
  g.roundRect(10, 10, W - 20, H - 20, 8); g.clip('evenodd');
  const rim = (color, width, inset = width / 2) => {
    rr(g, inset, inset, W - inset * 2, H - inset * 2, 18 - inset);
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  };
  const gradient = stops => {
    const paint = g.createLinearGradient(0, 0, 0, H);
    stops.forEach(([position, color]) => paint.addColorStop(position, color));
    return paint;
  };
  // Equally spaced ornaments on each side. Corners share the same edge clip.
  const ornaments = (spacing, draw) => {
    let index = 0;
    for (let x = 20; x <= W - 20; x += spacing) {
      draw(x, 5, index++, 0); draw(x, H - 5, index++, Math.PI);
    }
    for (let y = 20; y <= H - 20; y += spacing) {
      draw(5, y, index++, -Math.PI / 2); draw(W - 5, y, index++, Math.PI / 2);
    }
  };
  const star = (x, y, radius) => {
    g.beginPath(); g.moveTo(x - radius, y); g.lineTo(x + radius, y);
    g.moveTo(x, y - radius); g.lineTo(x, y + radius); g.stroke();
  };
  switch (t.borderStyle) {
    case 'christmas-lights': {
      rim('#0B522E', 3, 5); // Continuous visible green wire.
      const bulbs = ['#FF4051', '#61EC78', '#FFD65C'];
      ornaments(27, (x, y, i, angle) => {
        const glow = .56 + .44 * (.5 + .5 * Math.sin(t.seconds * 2.8 + i * 1.7));
        g.save(); g.translate(x, y); g.rotate(angle);
        g.fillStyle = '#18442C'; g.fillRect(-2, -4, 4, 3);
        g.globalAlpha = glow; g.fillStyle = bulbs[i % 3];
        g.beginPath(); g.ellipse(0, 1, 3.6, 4.2, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = .7 * glow; g.fillStyle = '#FFFFFF';
        g.beginPath(); g.arc(-1, -.5, 1.1, 0, Math.PI * 2); g.fill(); g.restore();
      });
      break;
    }
    case 'peppermint':
      g.fillStyle = '#FFF7E8'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#D32242'; g.lineWidth = 10;
      for (let x = -H; x < W + H; x += 25) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke();
      }
      rim('#FFFFFF', 1.4, 1.2); rim('#A51A32', 1, 9.3);
      break;
    case 'gold-sparkle':
      rim(gradient([[0, '#FFF0AD'], [.22, '#BC7D1F'], [.5, '#FFE8A0'], [.8, '#C9932E'], [1, '#FFE7A0']]), 9, 5);
      rim('#8C5D18', 1, 9); rim('#FFF4BF', 1, 1.2);
      ornaments(25, (x, y, i) => {
        // Repeating gold loops read as filigree, not a plain metallic hairline.
        g.strokeStyle = '#8C5D18'; g.lineWidth = .9;
        g.beginPath(); g.ellipse(x, y, 6, 2.7, i % 2 ? .45 : -.45, 0, Math.PI * 2); g.stroke();
        if (i % 3 === 0) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.3; star(x, y, 4); }
      });
      break;
    case 'confetti': {
      rim('#101B3A', 10, 5);
      const colors = ['#FFD05F', '#F26DAE', '#64DFD2', '#9A9AFF', '#FFFFFF'];
      ornaments(14, (x, y, i, angle) => {
        g.save(); g.translate(x, y); g.rotate(angle + (i % 3 - 1) * .6);
        g.fillStyle = colors[i % colors.length];
        if (i % 4 === 0) {
          g.strokeStyle = colors[i % colors.length]; g.lineWidth = 1.5; star(0, 0, 3.5);
        } else g.fillRect(-2, -3.5, 4, 7);
        g.restore();
      });
      break;
    }
    case 'white-lacquer':
      rim('#B1BED1', 10, 5);
      rim(gradient([[0, '#FFFFFF'], [.4, '#FFFFFF'], [.55, '#E2E8EF'], [.7, '#FFFFFF'], [1, '#B9C8DB']]), 7, 4.5);
      rim('#FFFFFF', 2, 1.5); rim('#899EBB', 1, 9.2);
      break;
    case 'chrome-cobalt':
      rim('#1647BC', 10, 5);
      rim(gradient([[0, '#FFFFFF'], [.12, '#BBC9DE'], [.24, '#526783'], [.35, '#F4FAFF'], [.49, '#9CADC4'], [.5, '#283F62'], [.61, '#FFFFFF'], [.8, '#8296B2'], [1, '#F8FCFF']]), 6, 4);
      rim('#2156DA', 2.5, 8.5); rim('#DDEAFF', 1, 1);
      break;
    case 'glass-bubble':
    default:
      rim(gradient([[0, '#ECFDFF'], [.18, '#7DBED7'], [.48, '#315F89'], [.73, '#A8ECF5'], [1, '#E4FBFF']]), 10, 5);
      rim('rgba(255,255,255,.9)', 2.2, 2);
      rim('rgba(193,245,255,.6)', 1.5, 8.3);
      // Bright curved caustic traces follow the same rounded bubble rim.
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(24, 5); g.lineTo(W * .38, 5); g.stroke();
      g.beginPath(); g.moveTo(W - 5, H * .69); g.lineTo(W - 5, H - 24); g.stroke();
      break;
  }
  g.restore();
}
function surface(g, W, H, t) {
  const bottom = t.surfaceBottom ?? t.surface;
  let paint = t.surface;
  if (bottom !== t.surface) {
    paint = g.createLinearGradient(0, 0, 0, H);
    paint.addColorStop(0, t.surface); paint.addColorStop(1, bottom);
  }
  rr(g, 0, 0, W, H, 18); g.fillStyle = paint; g.fill();
  if (!t.noFrame) edgePaint(g, W, H, t);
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
function check(g, x, y, yes) {
  g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2);
  g.strokeStyle = yes ? COVER_SCRIM.check : COVER_SCRIM.checkOff; g.lineWidth = 2; g.stroke();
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
          // Actual current owner paint: same full-cover scrim in EVERY theme.
          const sc = COVER_SCRIM;
          g.fillStyle = sc.fill; g.globalAlpha = sc.alpha; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
          g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip);
          text(g, titles[r][absolute], 12, H - strip - 15, { size: 20, color: sc.text, max: W - 24 });
          // Music mark replaces only the original18px-centred avatar/uploader.
          g.strokeStyle = sc.mutedText; g.lineWidth = 1.8;
          g.beginPath(); g.moveTo(16, H - strip / 2 + 3); g.lineTo(16, H - strip / 2 - 7);
          g.lineTo(23, H - strip / 2 - 9); g.lineTo(23, H - strip / 2 + 1); g.stroke();
          g.beginPath(); g.ellipse(13, H - strip / 2 + 4, 3, 2, 0, 0, Math.PI * 2);
          g.ellipse(20, H - strip / 2 + 2, 3, 2, 0, 0, Math.PI * 2); g.fillStyle = sc.mutedText; g.fill();
          text(g, 'AeroBeat', 35, H - strip / 2 + 5, { size: 13, color: sc.text, max: W - 75 });
          check(g, W - 19, H - strip / 2, absolute % 3 === 0);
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
/** renderPanel(canvas, tokens, seconds=0): one component for every border option.
 * Set canvas dimensions760×650 (or proportional high-DPI dimensions); drawing
 * scales uniformly. Await document.fonts.ready. Parent owns animation scheduling:
 * pass elapsed seconds each frame for deterministic Christmas-bulb twinkling.
 * tokens.borderStyle is one of BORDER_STYLES. Optional surfaceBottom defaults
 * to surface; when different, the common mat gradients vertically from surface
 * at0 to surfaceBottom at650. Other palette tokens are unchanged.
 * Opaque surface/backing protect row labels/arrows. COVER_SCRIM fixes all card
 * paint (full-cover alpha overlay, dark footer, light title/owner) across themes.
 * TITLE_BACKING documents that full-card rect. No separate title/row pill exists.
 * Returns19 source-coordinate parts for geometry checks, not hit targets.
 */
export function renderPanel(canvas, tokens = {}, seconds = 0) {
  const t = { ...defaults, ...tokens, seconds: Number.isFinite(seconds) ? seconds : 0 }, parts = [];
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
