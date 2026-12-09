// Home v2 Settings > Avatar (Derrick Dec 6 12:19, for discussion). Three panels:
//   left   — filter-style tabs like Search: "Avatar" (athlete model + suit/accent/glow colours) and
//            "Icon" (FREE, then PAID (crown + Premium tip), then ACHIEVEMENTS (earned / requirement)).
//   centre — your ghost: a stylised humanoid built from common-kit plates (palette-painted capsules and discs),
//            animated by a gentle idle/mirroring loop in this review.
//   right  — "What others see": the profile card other athletes see.
// Product intent (not built here): the ghost binds to the live pose — webcam landmarks (head,
// shoulders, elbows, wrists) on Webcam, or head + controller poses on VR — and mirrors the athlete.
// The review only animates a fixed loop. All art is stand-in canvas geometry; nothing is saved.
import { palette, panelSwitcher, isNarrow, narrowFramedScreens, NARROW, rr, glyph, crown, text, wrapLines,
  homeV2Chevron, fitText, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, onTokens, SWITCHED } from './tokens.js';
import { state, isPaid } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { listArrows, ARROW_ROW, searchV2Scroll } from './screens-search-v2.js';
import { drawMockAvatar } from './screens-account.js';
import { demoAction } from './demo-picker.js';
import { BAND, fit, panel, plate, redrawAll , twoLineBaselines } from './v2-panels.js';

const ROUTE = 'home-v2-avatar';
narrowFramedScreens.add(ROUTE);
const PAD = 24;
let GAP, HIT, PITCH, H, ROW0, CONTENT;
// Live profile tokens and centre band (src/tokens.js): H fills the band, ROW0 is the tab row, CONTENT the first row under it.
onTokens(() => { GAP = TARGET_GAP; HIT = TARGET_MIN; PITCH = HIT + GAP; H = SWITCHED.bottom - SWITCHED.top; ROW0 = SWITCHED.top + PAD; CONTENT = ROW0 + PITCH; });
/** Wide three-panel layout (20 between panels, like Search). Narrow: one 600 panel. */
const WIDE = { edit: { x: 285, w: 530 }, ghost: { x: 800, w: 460 }, profile: { x: 1315, w: 530 } };

// ---- Review-local state and catalogue -----------------------------------------------------------
export const AVATAR_MODELS = [['male', 'Male athlete'], ['female', 'Female athlete']];
export const AVATAR_COLOURS = {
  suit: { label: 'Suit', options: [['aqua', 'Aqua', '#2EC9CF'], ['navy', 'Navy', '#2B5C8A'], ['coral', 'Coral', '#FF7A6B']] },
  accent: { label: 'Accent', options: [['sun', 'Sun', '#FFC93C'], ['white', 'White', '#F6F9FC'], ['lime', 'Lime', '#8BE04E']] },
  glow: { label: 'Glow', options: [['cyan', 'Cyan', '#5FF2FF'], ['pink', 'Pink', '#FF6FD8'], ['gold', 'Gold', '#FFD166']] },
};
/** Icon sections, in this order: FREE, PAID, ACHIEVEMENTS. */
export const AVATAR_ICONS = {
  free: [['cat', 'Cat'], ['dog', 'Pup'], ['bolt', 'Bolt'], ['star', 'Star'], ['orb', 'Orb'], ['diamond', 'Gem'], ['leaf', 'Leaf'], ['flower', 'Bloom']],
  paid: [['rocket', 'Rocket'], ['planet', 'Planet'], ['flame', 'Flame'], ['moon', 'Moon']],
  achievements: [
    { id: 'first-steps', title: 'First Steps', badge: '1', earned: true, detail: 'Earned Nov 28' },
    { id: 'ten-down', title: 'Ten Down', badge: '10', earned: false, detail: 'Finish 10 workouts' },
    { id: 'full-week', title: 'Full Week', badge: '7', earned: false, detail: 'Work out 7 days in a row' },
    { id: 'high-flyer', title: 'High Flyer', badge: '25', earned: false, detail: 'Reach level 25' },
  ],
};
export const avatarV2State = {
  tab: 'avatar', narrowTab: 'edit', model: 'male', suit: 'aqua', accent: 'sun', glow: 'cyan', icon: 'cat', iconOffset: 0,
  /** Seconds: freezes the ghost loop at one pose (screenshots); null animates. */
  hold: null,
};
export function resetAvatarV2() {
  Object.assign(avatarV2State, { tab: 'avatar', narrowTab: 'edit', model: 'male', suit: 'aqua', accent: 'sun', glow: 'cyan', icon: 'cat', iconOffset: 0, hold: null });
}
const colour = key => AVATAR_COLOURS[key].options.find(([id]) => id === avatarV2State[key])?.[2] ?? AVATAR_COLOURS[key].options[0][2];
const paidIds = new Set(AVATAR_ICONS.paid.map(([id]) => id));
const achievement = id => AVATAR_ICONS.achievements.find(a => a.id === id);

// ---- Icon art (stand-in canvas geometry, the same family as the signup avatars) -----------------
/** Run shared avatar art (drawn at radius 40, then scaled to r) with every stroke kept at least the profile's
 * stroke floor once scaled (Derrick Quest 3 rule 2). The art itself stays in screens-account.js. */
export function strokeFloored(g, r, paint) {
  const floor = strokeWidth(0) * 40 / Math.max(1, r), desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'lineWidth');
  Object.defineProperty(g, 'lineWidth', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, Math.max(v, floor)); } });
  try { return paint(); } finally { delete g.lineWidth; }
}
/** Draws any icon id centred at (cx, cy), fitting radius r. */
export function drawAvatarIcon(g, id, cx, cy, r) {
  const a = achievement(id);
  if (a) return medal(g, a, cx, cy, r);
  if (!paidIds.has(id)) return strokeFloored(g, r, () => drawMockAvatar(g, cx, cy, r, id));
  g.save(); g.translate(cx, cy); g.scale(r / 40, r / 40);
  // The art is drawn at radius 40 and scaled: keep the drawn stroke at least the profile floor (rule 2).
  g.fillStyle = '#7C6CF0'; g.strokeStyle = '#0B4566'; g.lineWidth = Math.max(3, strokeWidth(0) * 40 / r); g.lineJoin = 'round'; g.lineCap = 'round';
  const shape = () => { g.fill(); g.stroke(); };
  if (id === 'rocket') {
    g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(18, -14, 14, 18); g.lineTo(-14, 18); g.quadraticCurveTo(-18, -14, 0, -36); shape();
    g.fillStyle = '#FFC93C'; g.beginPath(); g.moveTo(-10, 20); g.lineTo(0, 36); g.lineTo(10, 20); shape();
    g.fillStyle = '#F6F9FC'; g.beginPath(); g.arc(0, -8, 7, 0, 7); shape();
  } else if (id === 'planet') {
    g.beginPath(); g.arc(0, 0, 22, 0, 7); shape();
    g.fillStyle = 'transparent'; g.beginPath(); g.ellipse(0, 0, 36, 11, -0.35, 0, 7); g.stroke();
  } else if (id === 'wave') {
    g.beginPath(); g.moveTo(-34, 22); g.quadraticCurveTo(-26, -30, 6, -26); g.quadraticCurveTo(26, -22, 20, -4);
    g.quadraticCurveTo(8, -14, 0, 2); g.quadraticCurveTo(-6, 18, 34, 22); g.closePath(); shape();
  } else if (id === 'flame') {
    g.fillStyle = '#FF7A3C'; g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(30, -4, 22, 16); g.quadraticCurveTo(14, 36, 0, 34);
    g.quadraticCurveTo(-14, 36, -22, 16); g.quadraticCurveTo(-26, -6, 0, -36); shape();
    g.fillStyle = '#FFC93C'; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(14, 12, 8, 22); g.quadraticCurveTo(0, 30, -8, 22); g.quadraticCurveTo(-12, 10, 0, -6); shape();
  } else if (id === 'heart') {
    g.fillStyle = '#FF6F91'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-40, 2, -24, -34, 0, -14); g.bezierCurveTo(24, -34, 40, 2, 0, 30); shape();
  } else if (id === 'moon') {
    g.fillStyle = '#FFD166'; g.beginPath(); g.arc(0, 0, 30, 0.6, Math.PI * 2 - 0.6); g.arc(16, 0, 22, Math.PI * 2 - 0.9, 0.9, true); g.closePath(); shape();
  }
  g.restore();
}
function medal(g, a, cx, cy, r) {
  g.save();
  g.fillStyle = a.earned ? '#2EC9CF' : palette.disabled;
  g.beginPath(); g.moveTo(cx - r * 0.5, cy - r); g.lineTo(cx - r * 0.1, cy - r * 0.2); g.lineTo(cx + r * 0.1, cy - r * 0.2); g.lineTo(cx + r * 0.5, cy - r); g.closePath(); g.fill();
  g.beginPath(); g.arc(cx, cy + r * 0.12, r * 0.78, 0, 7); g.fillStyle = a.earned ? '#FFC93C' : palette.badgeOff; g.fill();
  g.lineWidth = strokeWidth(Math.max(2, r * 0.08)); g.strokeStyle = '#0B4566'; g.stroke();
  const size = Math.max(TEXT_MIN, Math.round(r * (a.badge.length > 1 ? 0.62 : 0.8)));
  text(g, a.badge, cx, cy + r * 0.12 + size * 0.36, { size, align: 'center', color: '#0B4566', max: r * 1.5 });
  g.restore();
}

// ---- Left: tabs, Avatar (model + colours) and Icon (sections) -----------------------------------
function tabs(ctx, x, inner) {
  const { nav } = ctx, s = avatarV2State, w = (inner - GAP) / 2;
  return [['avatar', 'Avatar'], ['icon', 'Icon']].map(([key, label], i) => plate(ctx.kit, `avatar-tab-${key}`, x - inner / 2 + w / 2 + i * (w + GAP), ROW0 + HIT / 2, w, HIT, (g, W, H) => {
    const on = s.tab === key, ink = on ? palette.highlight : palette.text;
    rr(g, 1, 1, W - 2, H - 2, 16);
    if (on) { g.fillStyle = palette.selectedFill; g.fill(); } else { g.strokeStyle = palette.divider; g.lineWidth = strokeWidth(2); g.stroke(); }
    text(g, label, W / 2, H / 2 + H3 * 0.36, { size: H3, align: 'center', color: ink, max: W - 16 });
  }, () => { if (s.tab !== key) { s.tab = key; nav.refresh(); } }, { depth: 1.69 }));
}
function selectedRing(g, W, H, r = 16) { rr(g, 1.5, 1.5, W - 3, H - 3, r - 1); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke(); }
function modelGlyph(g, cx, cy, female, ink) {
  g.save(); g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = strokeWidth(6);
  g.beginPath(); g.arc(cx, cy - 16, 8, 0, 7); g.fill();
  if (female) { g.beginPath(); g.arc(cx + 9, cy - 19, 4, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(cx - (female ? 9 : 12), cy - 3); g.lineTo(cx + (female ? 9 : 12), cy - 3);
  g.moveTo(cx, cy - 3); g.lineTo(cx, cy + 10); g.moveTo(cx, cy + 10); g.lineTo(cx - 7, cy + 22); g.moveTo(cx, cy + 10); g.lineTo(cx + 7, cy + 22); g.stroke();
  g.restore();
}
function avatarTab(ctx, x, inner, views) {
  const { kit, menu } = ctx, s = avatarV2State, out = [];
  // Two model rows, then three colour rows (label + three swatches): 75 tall on a 100 pitch.
  const stacked = modelRows() === 2, tileW = stacked ? inner : (inner - GAP) / 2;
  AVATAR_MODELS.forEach(([key, label], i) => out.push(plate(kit, `avatar-model-${key}`, stacked ? x : x - inner / 2 + tileW / 2 + i * (tileW + GAP),
    CONTENT + HIT / 2 + (stacked ? i * PITCH : 0), tileW, HIT, (g, W, H) => {
    const on = s.model === key, ink = on ? palette.highlight : palette.text;
    rr(g, 0, 0, W, H, 16); g.fillStyle = on ? palette.selectedFill : palette.rowFill; g.fill();
    if (on) { selectedRing(g, W, H); glyph(g, 'check', W - 38, H / 2, 11, palette.highlight); }
    modelGlyph(g, 40, H / 2, key === 'female', ink);
    fitText(g, stacked ? label : label.replace(/ athlete$/, ''), 76, H / 2 + BODY * 0.36, { size: BODY, color: ink, max: W - 76 - 64 });
  }, () => { if (s.model !== key) { s.model = key; views.rebuildFigure?.(); refresh(menu, views); } }, { depth: 1.69 })));
  const right = x + inner / 2;
  Object.entries(AVATAR_COLOURS).forEach(([key, { options }], row) => {
    const y = CONTENT + (modelRows() + row) * PITCH + HIT / 2;
    options.forEach(([id, name, hex], k) => out.push(plate(kit, `avatar-${key}-${id}`, right - HIT / 2 - (options.length - 1 - k) * PITCH, y, HIT, HIT, (g, W, H) => {
      const on = s[key] === id;
      rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
      g.beginPath(); g.arc(W / 2, H / 2, 25, 0, 7); g.fillStyle = hex; g.fill();
      g.lineWidth = strokeWidth(2); g.strokeStyle = 'rgba(11,69,102,0.45)'; g.stroke();
      if (on) { selectedRing(g, W, H); glyph(g, 'check', W / 2, H / 2, 9, '#0B4566'); }
    }, () => { if (s[key] !== id) { s[key] = id; refresh(menu, views); } }, { depth: 1.69 })));
  });
  return out;
}
/** Rows the two model choices take: two stacked rows, or one row of two tiles when the five rows would not fit the
 * band (compact MOBILE frames, kit 963bd68: e.g. 900x900, where the switched band holds four rows). */
const modelRows = () => CONTENT + 5 * PITCH - GAP <= SWITCHED.bottom - PAD ? 2 : 1;
/** Labels for the colour rows, drawn on the edit panel itself (panel-local coordinates). */
function drawColourLabels(g, W) {
  if (avatarV2State.tab !== 'avatar') return;
  const room = W - PAD * 2 - 3 * PITCH;
  Object.entries(AVATAR_COLOURS).forEach(([key, { label, options }], row) => {
    const top = CONTENT - SWITCHED.top + (modelRows() + row) * PITCH;
    fit(g, label, PAD, top + 33, BODY, room);
    fit(g, options.find(([id]) => id === avatarV2State[key])?.[1] ?? '', PAD, top + 64, TEXT_MIN, room, { weight: 400, color: palette.mutedText });
  });
}

// Icon tab: one clipped list of sections (kit movingPart/scrollMotion via the Search registries).
// Items scroll one at a time; Up/Down chevrons sit in the right column.
function iconTab(ctx, x, inner, owner, views) {
  const { kit, menu } = ctx, s = avatarV2State, { mover, motion, ensureTicker } = searchV2Scroll;
  ensureTicker(menu);
  // Derrick Dec 8 10:53: the Up/Down pair sits centred beneath the list (full panel width above it).
  const top = CONTENT, full = SWITCHED.bottom - PAD - top, listW = inner, left = x - inner / 2, lx = x;
  let h = full;
  const tiles = [];
  // Section headers are informational (no target), so the row under one may sit closer (12).
  const header = (key, label) => ({ h: 50, after: 12, make: (cx, cy, w) => [{ dx: 0, part: plate(kit, `avatar-sec-${key}`, cx, cy, w, 50, (g, W, H) => {
    const tw = text(g, label, 0, H / 2 + H3 * 0.36, { size: H3, color: palette.text, max: W - 50 });
    if (key === 'paid' && !isPaid()) {
      crown(g, tw + 28, H / 2, 14);
      text(g, 'With Premium', W - 4, H / 2 + TEXT_MIN * 0.36, { size: TEXT_MIN, weight: 400, align: 'right', color: palette.mutedText, max: W - tw - 60 });
    }
  }) }] });
  const COLS = 4;
  const grid = (ids, paid) => Array.from({ length: Math.ceil(ids.length / COLS) }, (_, r) => ({ h: HIT, make: (cx, cy) => ids.slice(r * COLS, r * COLS + COLS).map(([id], k) => {
    const dx = (k - (COLS - 1) / 2) * PITCH;
    const tile = plate(kit, `avatar-icon-${id}`, cx + dx, cy, HIT, HIT, (g, W, H) => {
      const on = s.icon === id;
      rr(g, 0, 0, W, H, 16); g.fillStyle = on ? palette.selectedFill : palette.rowFill; g.fill();
      if (on) selectedRing(g, W, H);
      // Paid tiles leave the kit's corner crown badge clear.
      if (paid && !isPaid()) drawAvatarIcon(g, id, W / 2 - 5, H / 2 + 6, 21); else drawAvatarIcon(g, id, W / 2, H / 2 + 1, 25);
    }, () => { s.icon = id; refresh(menu, views); }, { depth: 1.69, locked: paid && !isPaid() });
    tiles.push(tile);
    return { dx, part: tile };
  }) }));
  // Earned: selectable, with its date. Locked: not selectable; the requirement reads in full ink.
  const achievementRow = a => ({ h: HIT, make: (cx, cy, w) => {
    const row = plate(kit, `avatar-ach-${a.id}`, cx, cy, w, HIT, (g, W, H) => {
      const on = s.icon === a.id;
      rr(g, 0, 0, W, H, 16); g.fillStyle = on ? palette.selectedFill : palette.rowFill; g.fill();
      if (on) selectedRing(g, W, H);
      drawAvatarIcon(g, a.id, 42, H / 2, 25);
      const left = 84, room = W - left - 56;
      const [y1, y2] = twoLineBaselines(H);
      fit(g, a.title, left, y1, BODY, room, { color: a.earned ? palette.text : palette.mutedText });
      glyph(g, a.earned ? 'check' : 'lock', W - 30, H / 2, a.earned ? 10 : 11, a.earned ? palette.highlight : palette.mutedText);
      fit(g, a.detail, left, y2, TEXT_MIN, room, { weight: 400, color: a.earned ? palette.mutedText : palette.text });
    }, a.earned ? () => { s.icon = a.id; refresh(menu, views); } : undefined, { depth: 1.69, earned: a.earned });
    tiles.push(row);
    return [{ dx: 0, part: row }];
  } });
  const specs = [header('free', 'Free'), ...grid(AVATAR_ICONS.free, false), header('paid', 'Paid'), ...grid(AVATAR_ICONS.paid, true),
    header('achievements', 'Achievements'), ...AVATAR_ICONS.achievements.map(achievementRow)];
  const tops = []; let acc = 0;
  for (const sp of specs) { tops.push(acc); acc += sp.h + (sp.after ?? GAP); }
  const total = acc - (specs.at(-1).after ?? GAP);
  if (total > full + 0.5) h = full - ARROW_ROW();
  let limit = 0; while (limit < specs.length - 1 && total - tops[limit] > h + 0.5) limit++;
  const pos = v => { const i = Math.floor(v); return i >= limit ? tops[limit] : tops[i] + (tops[i + 1] - tops[i]) * (v - i); };
  const viewport = { x: left, y: top, w: listW, h };
  const entries = specs.flatMap((sp, i) => sp.make(lx, top + tops[i] + sp.h / 2, listW).map(e => ({ ...e, i, h: sp.h })));
  const places = entries.map(e => mover(menu, e.part, viewport));
  const m = motion(menu, owner, () => limit, n => { s.iconOffset = n; },
    (v, busy) => entries.forEach((e, k) => places[k](lx + e.dx, top + tops[e.i] + e.h / 2 - pos(v), busy)));
  m.arrows = listArrows(ctx, 'avatar-icons', x, top + h, d => m.move(d));
  m.reset(Math.min(limit, s.iconOffset));
  views.tiles = tiles;
  return [...entries.map(e => e.part), ...m.arrows];
}
function editPanel(ctx, x, w, views) {
  const inner = w - PAD * 2;
  const owner = panel(ctx.kit, 'avatar-edit', x, SWITCHED.top, w, H, (g, W) => drawColourLabels(g, W));
  views.edit = [owner];
  const body = avatarV2State.tab === 'icon' ? iconTab(ctx, x, inner, owner, views) : avatarTab(ctx, x, inner, views);
  views.editParts = body;
  return [owner, ...tabs(ctx, x, inner), ...body];
}

// ---- Centre: the ghost (common-kit plates posed every frame) --------------------------------------
const FIG_DEPTH = 1.7;
// The ghost, glow and floor ring were authored on the 650 band: head top at design y 343 (panel-local 145, under the
// title/subtitle) down to the floor ring's foot at local 626. They are anchored to the LIVE panel top and scaled to fit
// its height (Derrick Dec 8: compact MOBILE bands at 640–1024 wide must not run into the bottom nav). Never enlarged.
const FIG_TOP = 145, FIG_SPAN = 626 - 145, FIG_AUTHORED_TOP = 343;
const figScale = () => Math.min(1, (H - PAD - FIG_TOP) / FIG_SPAN);
/** Authored local y (panel top = 0) to the live, fitted local y. */
const figLocal = y => FIG_TOP + (y - FIG_TOP) * figScale();
/** Segment lengths/thickness in design px. Female: narrower shoulders, wider hips, ponytail. */
const BONES = { upper: [70, 28], fore: [64, 24], thigh: [110, 38], shin: [104, 32] };
function figureSpec(model) {
  const f = model === 'female';
  return { f, shoulder: f ? 44 : 54, hip: f ? 27 : 22, torso: [f ? 72 : 86, 168] };
}
/** One pose at time t (seconds): idle sway, a breathing bob and alternating mirrored arm sweeps. */
function pose(spec, t, cx) {
  const sway = Math.sin(t * 1.6) * 6, bob = Math.sin(t * 3.2) * 3, out = {};
  const dir = (side, deg) => { const a = deg * Math.PI / 180; return [side * Math.sin(a), Math.cos(a)]; };
  const add = (p, [dx, dy], L) => [p[0] + dx * L, p[1] + dy * L];
  out.head = [cx + sway, 382 + bob];
  out.hair = [cx + sway + (spec.f ? 30 : 0), 374 + bob];
  out.torso = [cx + sway * 0.7, 498 + bob, sway * 0.5];
  for (const side of [-1, 1]) {
    const k = side < 0 ? 'l' : 'r', ph = side < 0 ? 0 : Math.PI;
    const sh = [cx + sway * 0.7 + side * spec.shoulder, 438 + bob];
    const up = 20 + 55 * (0.5 - 0.5 * Math.cos(t * 1.8 + ph)), fore = up + 10 + 25 * (0.5 - 0.5 * Math.cos(t * 1.8 + ph + 0.7));
    const elbow = add(sh, dir(side, up), BONES.upper[0]), wrist = add(elbow, dir(side, fore), BONES.fore[0]);
    out[`upper-${k}`] = [sh, elbow]; out[`fore-${k}`] = [elbow, wrist]; out[`hand-${k}`] = wrist;
    // Two-bone leg: feet stay planted; the knee bends outward as the hips bob.
    const hip = [cx + sway * 0.5 + side * spec.hip, 568 + bob], foot = [cx + side * (spec.hip + 8), 772];
    const [a, b] = [BONES.thigh[0], BONES.shin[0]], dx = foot[0] - hip[0], dy = foot[1] - hip[1];
    const d = Math.min(a + b - 0.5, Math.hypot(dx, dy)), ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
    const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sa = Math.sqrt(1 - ca * ca);
    // Perpendicular to hip→foot, flipped to point outward (toward this side).
    let px = -uy, py = ux; if (px * side < 0) { px = -px; py = -py; }
    const knee = [hip[0] + a * (ux * ca + px * sa), hip[1] + a * (uy * ca + py * sa)];
    out[`thigh-${k}`] = [hip, knee]; out[`shin-${k}`] = [knee, foot]; out[`foot-${k}`] = [foot[0] + side * 10, 786];
  }
  return out;
}
function paintPill(g, W, H, fill, stripe) {
  const r = Math.min(W, H) / 2;
  rr(g, 0, 0, W, H, r); g.fillStyle = fill; g.fill();
  if (stripe) { g.save(); rr(g, 0, 0, W, H, r); g.clip(); g.fillStyle = stripe; g.fillRect(0, H * 0.3, W, H * 0.09); g.fillRect(W * 0.44, H * 0.3, W * 0.12, H * 0.55); g.restore(); }
  g.save(); rr(g, 0, 0, W, H, r); g.clip(); g.fillStyle = 'rgba(255,255,255,0.22)';
  if (W >= H) g.fillRect(0, 0, W, H * 0.32); else g.fillRect(0, 0, W * 0.3, H);
  g.restore();
}
function buildFigure(ctx, cx) {
  const { kit } = ctx, spec = figureSpec(avatarV2State.model), parts = {}, k = figScale();
  const pill = (key, w, h, paint, depth = FIG_DEPTH) => (parts[key] = kit.add({ kind: 'plate', noMat: true, name: `avatar-fig-${key}`,
    x: cx, y: 500, w: w * k, h: h * k, depth, draw: (g, W, H) => paint(g, W, H) }));
  const ball = (key, d, paint, depth = FIG_DEPTH) => (parts[key] = kit.add({ kind: 'plate', noMat: true, name: `avatar-fig-${key}`, x: cx, y: 500, w: d * k, h: d * k, depth,
    draw: (g, W) => paint(g, W) }));
  const suit = (g, W, H) => paintPill(g, W, H, colour('suit'));
  // Long limb pills along local x; the joint overlap hides seams.
  for (const k of ['l', 'r']) {
    for (const bone of ['upper', 'fore', 'thigh', 'shin']) pill(`${bone}-${k}`, BONES[bone][0] + BONES[bone][1] * 0.6, BONES[bone][1], suit, FIG_DEPTH - (bone === 'upper' || bone === 'fore' ? 0.02 : 0));
    ball(`hand-${k}`, 38, (g, W) => { g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.fillStyle = colour('accent'); g.fill(); }, FIG_DEPTH - 0.03);
    pill(`foot-${k}`, 58, 28, (g, W, H) => paintPill(g, W, H, colour('accent')), FIG_DEPTH - 0.01);
  }
  pill('torso', ...spec.torso, (g, W, H) => paintPill(g, W, H, colour('suit'), colour('accent')), FIG_DEPTH + 0.01);
  if (spec.f) ball('hair', 38, (g, W) => { g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.fillStyle = colour('accent'); g.fill(); }, FIG_DEPTH + 0.02);
  ball('head', 78, (g, W) => {
    g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.fillStyle = colour('suit'); g.fill();
    // Visor in the glow colour.
    rr(g, W * 0.2, W * 0.36, W * 0.6, W * 0.2, W * 0.1); g.fillStyle = colour('glow'); g.fill();
  }, FIG_DEPTH - 0.01);
  return { spec, parts, cx, k, top: SWITCHED.top };
}
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let figure = null, ticking = null;
function placeFigure(menu) {
  if (!figure) return;
  const { parts, spec, cx, k, top } = figure;
  if (!Object.values(parts).some(p => p.alive && !p.removing)) { figure = null; return; }
  const t = avatarV2State.hold ?? (reducedMotion() ? 0.6 : performance.now() / 1000);
  const p = pose(spec, t, cx), world = menu.context;
  // Authored design coordinates (head top at FIG_AUTHORED_TOP) to the live panel, scaled by k about the figure top.
  const map = (x, y) => [cx + (x - cx) * k, top + FIG_TOP + (y - FIG_AUTHORED_TOP) * k];
  const put = (it, ax, ay, deg = 0) => {
    if (!it?.alive || it.removing) return;
    const [x, y] = map(ax, ay);
    it.x = x; it.y = y; it.base.copy(world.worldAt(x, y, it.depth));
    it.inner.setLocalEulerAngles(0, 0, deg);
  };
  const seg = (it, [a, b]) => put(it, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI);
  put(parts.head, ...p.head);
  if (parts.hair) put(parts.hair, ...p.hair);
  put(parts.torso, p.torso[0], p.torso[1], p.torso[2]);
  for (const k of ['l', 'r']) {
    for (const bone of ['upper', 'fore', 'thigh', 'shin']) seg(parts[`${bone}-${k}`], p[`${bone}-${k}`]);
    put(parts[`hand-${k}`], ...p[`hand-${k}`]);
    put(parts[`foot-${k}`], ...p[`foot-${k}`]);
  }
}
function ghostPanel(ctx, x, w, views) {
  const { kit, menu } = ctx;
  const subtitle = () => state.input === 'vr' ? 'Follows your headset and controllers as you play.'
    : state.input === 'webcam' ? 'Mirrors your moves from the camera as you play.' : 'Mirrors your moves as you play.';
  const owner = panel(kit, 'avatar-ghost', x, SWITCHED.top, w, H, (g, W) => {
    fit(g, 'Your ghost', PAD, PAD + 45, H2, W - PAD * 2);
    wrapLines(g, subtitle(), W - PAD * 2, { size: TEXT_MIN, weight: 400 }).slice(0, 2)
      .forEach((line, i) => text(g, line, PAD, 104 + i * 32, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - PAD * 2 }));
    // Glow behind the figure and its floor ring, in the chosen glow colour.
    const cxl = W / 2, glow = colour('glow'), k = figScale(), y0 = figLocal(150), y1 = figLocal(610);
    const rg = g.createRadialGradient(cxl, figLocal(330), 10 * k, cxl, figLocal(330), 230 * k);
    rg.addColorStop(0, `${glow}88`); rg.addColorStop(1, `${glow}00`);
    g.fillStyle = rg; g.fillRect(0, y0, W, y1 - y0);
    g.beginPath(); g.ellipse(cxl, figLocal(600), 150 * k, 26 * k, 0, 0, 7); g.fillStyle = `${glow}55`; g.fill();
    g.lineWidth = strokeWidth(3); g.strokeStyle = glow; g.stroke();
  });
  figure = buildFigure(ctx, x);
  placeFigure(menu);
  views.ghost = [owner];
  views.figure = Object.values(figure.parts);
  views.rebuildFigure = () => {
    for (const it of views.figure) kit.remove(it);
    figure = buildFigure(ctx, x); placeFigure(menu);
    views.figure = Object.values(figure.parts);
    kit.reveal(views.figure, { delay: 0, stagger: 0 });
  };
  if (ticking !== menu) { ticking = menu; menu.app.on('update', () => placeFigure(menu)); }
  return [owner, ...views.figure];
}

// ---- Right: "What others see" ------------------------------------------------------------------
const RECENT = [['Finished Morning Mix', '2 hours ago'], ['New High Score · Cloud Steps', 'Yesterday'], ['Achievement earned · Aero', 'Dec 3']];
function profilePanel(ctx, x, w, views) {
  const owner = panel(ctx.kit, 'avatar-profile', x, SWITCHED.top, w, H, (g, W) => {
    const guest = state.account === 'guest', inner = W - PAD * 2;
    fit(g, 'What others see', PAD, PAD + 45, H2, inner);
    const top = 100, cardH = H - top - PAD;
    rr(g, PAD, top, inner, cardH, 18); g.fillStyle = palette.cardFill; g.fill();
    // Identity row: icon disc, handle and tier.
    const ix = PAD + 24 + 56, iy = top + 24 + 56;
    g.beginPath(); g.arc(ix, iy, 56, 0, 7); g.fillStyle = palette.rowFill; g.fill();
    g.lineWidth = strokeWidth(4); g.strokeStyle = colour('glow'); g.stroke();
    drawAvatarIcon(g, avatarV2State.icon, ix, iy, 40);
    const tx = ix + 56 + 24, room = PAD + inner - 24 - tx;
    fit(g, guest ? 'Guest' : state.handle.split('#')[0], tx, iy - 6, H3, room);
    fit(g, guest ? 'Guest Athlete' : isPaid() ? 'Pro Athlete' : 'Free Athlete', tx, iy + 30, TEXT_MIN, room, { weight: 400, color: palette.mutedText });
    // Level and points, then recent activity.
    const sy = top + 24 + 112 + 24;
    rr(g, PAD + 24, sy, inner - 48, 64, 14); g.fillStyle = palette.rowFill; g.fill();
    fit(g, `Level ${guest ? 1 : homeV2State.level}`, PAD + 44, sy + 45, BODY, (inner - 48) / 2 - 20, { color: palette.highlight });
    fit(g, `${guest ? 0 : homeV2State.points.toLocaleString('en-US')} points`, PAD + inner - 44, sy + 45, TEXT_MIN, (inner - 48) / 2 - 20, { weight: 400, color: palette.mutedText, align: 'right' });
    const ay = sy + 64 + 50;
    fit(g, 'Recent activity', PAD + 24, ay, H3, inner - 48);
    (guest ? [['No workouts shared yet', 'Sign in to share your progress']] : RECENT).forEach(([title, when], i) => {
      const y = ay + 46 + i * 66;
      fit(g, title, PAD + 24, y, TEXT_MIN + 5, inner - 48);
      fit(g, when, PAD + 24, y + 28, TEXT_MIN, inner - 48, { weight: 400, color: palette.mutedText });
    });
  });
  views.profile = [owner];
  return [owner];
}

// ---- Screen ------------------------------------------------------------------------------------
function refresh(menu, views) {
  redrawAll(menu, [...(views.edit ?? []), ...(views.editParts ?? []).filter(p => p.kind === 'plate'), ...(views.figure ?? []), ...(views.ghost ?? []), ...(views.profile ?? [])]);
}
function demo({ nav }) {
  demoAction({ name: 'avatar-reset', label: 'Avatar: default look', group: 'Avatar', onSelect: () => { resetAvatarV2(); nav.refresh(); } });
}
function build(ctx) {
  const { menu, nav } = ctx, s = avatarV2State;
  homeV2State.panel = 'settings';
  const views = {};
  demo(ctx);
  if (isNarrow(menu)) {
    const narrowTabs = [{ key: 'edit', label: 'Customise' }, { key: 'ghost', label: 'Ghost' }, { key: 'profile', label: 'Profile' }];
    if (!narrowTabs.some(t => t.key === s.narrowTab)) s.narrowTab = 'edit';
    const { x, width } = NARROW;
    const body = s.narrowTab === 'ghost' ? ghostPanel(ctx, x, width, views) : s.narrowTab === 'profile' ? profilePanel(ctx, x, width, views) : editPanel(ctx, x, width, views);
    return [...panelSwitcher(ctx, { id: 'avatar', tabs: narrowTabs, selected: s.narrowTab, onSelect: key => { s.narrowTab = key; nav.refresh(); } }), ...body];
  }
  return [...editPanel(ctx, WIDE.edit.x, WIDE.edit.w, views), ...ghostPanel(ctx, WIDE.ghost.x, WIDE.ghost.w, views), ...profilePanel(ctx, WIDE.profile.x, WIDE.profile.w, views)];
}
export const avatarV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'settings' }] } };
