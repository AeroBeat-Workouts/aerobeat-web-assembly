import { FONT, T, rr, glyph, coverRect } from './kit.js';
import { state, cover, PLAYLISTS, LIBRARY } from './data.js';
import { nextPlaylists } from './screens-next-home.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { buildComingSoon } from './coming-soon.js';
import { demoAction } from './demo-picker.js';
import { palette, fillPanel } from './palette.js';
import { hoverTip, scrollFadeMask, panelSwitcher, isNarrow, narrowFramedScreens, NARROW } from './v2-common.js';
import { buildSearchV2 } from './screens-search-v2.js';

// All state here is review-local. No friend, ranking, goal or reaction service is called.
const uploaderIcon = new Image();
uploaderIcon.src = new URL('./art/beatsaver.png', import.meta.url).href;
export const homeV2State = {
  view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts',
  community: 'friends', feed: 'ready', friends: 'mixed', rowOffsets: [0, 0, 0],
  firstRow: 0, friendsOffset: 0, activityOffset: 0,
  points: 12345, level: 12, completedDays: 3, joined: null,
  reacted: new Set(), reactions: [
    { heart: 12, applause: 4, fire: 8 }, { heart: 5, applause: 2, fire: 3 }, { heart: 7, applause: 1, fire: 5 },
    { heart: 9, applause: 3, fire: 2 }, { heart: 4, applause: 2, fire: 6 },
  ],
};
const catalog = [...nextPlaylists, ...Object.values(PLAYLISTS), ...LIBRARY];
const rows = ['For You', 'Popular', 'Newest'];
const people = [
  { id: 'sam', name: 'Sam', activity: 'In Menu', online: true, ago: 0 },
  { id: 'rio', name: 'Rio', activity: 'Cloud Steps', online: true, ago: 1 },
  { id: 'juno', name: 'Juno', activity: 'Night Lights', online: false, ago: 60 },
  { id: 'pax', name: 'Pax', activity: 'Lagoon Drive', online: false, ago: 120 },
  { id: 'lee', name: 'Lee', activity: 'Morning Mix', online: false, ago: 1440 },
];
// One record per completed playlist. Competing outcomes deliberately exercise
// priority; matching a previous best is not a new all-time maximum.
export const homeV2Activity = [
  { name: 'Sam', title: 'Morning Mix', levelBefore: 18, levelAfter: 24, allTimeMaxBefore: 23, achievement: 'first-steps', highScore: true },
  { name: 'Rio', title: 'Cloud Steps', levelBefore: 18, levelAfter: 24, allTimeMaxBefore: 24, achievement: 'first-steps', highScore: true },
  { name: 'Juno', title: 'Night Lights', levelBefore: 18, levelAfter: 24, allTimeMaxBefore: 24, highScore: true },
  { name: 'Pax', title: 'Lagoon Drive', levelBefore: 18, levelAfter: 18, allTimeMaxBefore: 24 },
  { name: 'Lee', title: 'Morning Mix', levelBefore: 24, levelAfter: 24, allTimeMaxBefore: 24 },
];
const activity = homeV2Activity;
export function homeV2ActivityEvent(a) {
  if (a.levelAfter > a.allTimeMaxBefore && a.levelAfter > a.levelBefore) return `Level up ${a.levelBefore} → ${a.levelAfter}`;
  if (a.achievement) return 'Achievement earned';
  return a.highScore ? 'New High Score' : 'Finished playlist';
}
// Shared coloured-inner minimum. The glass outside the full-canvas fill is not padding.
const INNER = 24;
function rowBackground(g, W, H) {
  rr(g, 0, 0, W, H, 14); g.fillStyle = palette.rowFill; g.fill();
}
// Normalize actual ink bounds, not nominal emoji font size. Every icon occupies24px.
function reactionIcon(g, label, x, y, color) {
  g.save(); g.font = '32px sans-serif'; g.textBaseline = 'alphabetic';
  const m = g.measureText(label), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  g.translate(x, y); g.scale(24 / Math.max(1, w), 24 / Math.max(1, h));
  g.fillStyle = color; g.fillText(label, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2); g.restore();
}
let runtime = null, pointsPart = null;
const text = (g, s, x, y, opt = {}) => T(g, s, x, y, { color: palette.text, ...opt });
function clipped(g, value, max, size) {
  g.save(); g.font = `700 ${size}px ${FONT}`;
  let s = String(value); if (g.measureText(s).width > max) {
    while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1);
    s += '…';
  }
  g.restore(); return s;
}
export function compactPoints(value) {
  if (value < 1000) return String(value);
  const unit = value >= 999500000 ? 1e9 : value >= 999500 ? 1e6 : 1000;
  const n = value / unit;
  return `${n < 10 ? n.toFixed(1).replace(/\.0$/, '') : Math.round(n)}${unit === 1e9 ? 'B' : unit === 1e6 ? 'M' : 'K'}`;
}
function avatar(g, name, x, y, radius = 19) {
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fillStyle = palette.avatarFill; g.fill();
  text(g, name.slice(0, 1).toUpperCase(), x, y + radius * 0.35, { size: radius, align: 'center' });
}
function check(g, x, y, yes, radius = 10) {
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.strokeStyle = yes ? palette.highlight : palette.disabled; g.lineWidth = 2; g.stroke();
  if (yes) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x - 1, y + 4); g.lineTo(x + 6, y - 5); g.stroke(); }
}
function part(kit, name, x, y, w, h, draw, onSelect, extra = {}) {
  return kit.add({ kind: 'panel', name, x, y, w, h, depth: 1.8, draw: (g, W, H, it) => { if (!extra.noMat) fillPanel(g, W, H); draw?.(g, W, H, it); }, onSelect, ...extra });
}
function button(kit, name, x, y, w, h, label, onSelect, selected = false, tab = false) {
  return part(kit, name, x, y, w, h, (g, W, H) => {
    // Actions get the translucent row backing; in-panel tabs stay text-only (approved tab style).
    if (!tab) rowBackground(g, W, H);
    if (selected && !tab) { rr(g, 1, 1, W - 2, H - 2, 13); g.strokeStyle = palette.highlight; g.lineWidth = 2; g.stroke(); }
    text(g, label, W / 2, H / 2 + 6, { size: 18, align: 'center', color: selected ? palette.highlight : palette.text, max: W - 18 });
  }, onSelect, { kind: 'plate', noMat: true, depth: 1.69 });
}
const scrollMotions = new Set(), scrollParts = new Set();
function disableTarget(menu, it, disabled) {
  const changed = it.disabled !== disabled;
  it.disabled = disabled;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = disabled;
  if (disabled && it.target) { it.target.hover = false; it.target.arm = 0; }
  return changed;
}
// Each moving plate crops its actual texture to the fixed viewport(s). Partial
// plates cannot select: native hit meshes never claim the transparent crop area.
function movingPart({ menu }, it, viewports) {
  const draw = it.draw, origin = { x: it.x, y: it.y, base: it.base.clone() };
  let lastCrop = null;
  const ctx = menu.context, dx = ctx.worldAt(it.x + 1, it.y, it.depth).sub(it.base), dy = ctx.worldAt(it.x, it.y + 1, it.depth).sub(it.base);
  it.draw = (g, W, H, item) => {
    g.save(); g.beginPath();
    for (const v of viewports) g.rect(v.x - (item.x - W / 2), v.y - (item.y - H / 2), v.w, v.h);
    g.clip(); draw?.(g, W, H, item);
    const left = item.x - W / 2, top = item.y - H / 2;
    for (const v of viewports) {
      const local = { x: v.x - left, y: v.y - top, w: v.w, h: v.h };
      // Only crossed edges fade: a fully visible resting card/row stays opaque.
      // The existing clip and native full-visibility target guard remain intact.
      scrollFadeMask(g, W, H, local, { axis: 'x', start: left < v.x - 0.01, end: left + W > v.x + v.w + 0.01 });
      scrollFadeMask(g, W, H, local, { axis: 'y', start: top < v.y - 0.01, end: top + H > v.y + v.h + 0.01 });
    }
    g.restore();
  };
  scrollParts.add(it);
  return (x, y, busy = false) => {
    it.x = x; it.y = y;
    const ox = x - origin.x, oy = y - origin.y;
    it.base.set(origin.base.x + dx.x * ox + dy.x * oy, origin.base.y + dx.y * ox + dy.y * oy, origin.base.z + dx.z * ox + dy.z * oy);
    const left = x - it.w / 2, top = y - it.h / 2;
    it.hidden = !viewports.some(v => left < v.x + v.w && left + it.w > v.x && top < v.y + v.h && top + it.h > v.y);
    const full = viewports.some(v => left >= v.x - 0.01 && left + it.w <= v.x + v.w + 0.01 && top >= v.y - 0.01 && top + it.h <= v.y + v.h + 0.01);
    disableTarget(menu, it, busy || !full || it.hidden);
    // Inactive moving hit regions must not dim the scrolling artwork.
    it.fade = it.disabled ? 1 / 0.45 : 1;
    // Fully visible plates reuse their textures while translating; only an
    // actual changed edge crop needs a new canvas/texture.
    const crop = full ? 'full' : viewports.map(v => [Math.max(0, v.x - left), Math.max(0, v.y - top), Math.min(it.w, v.x + v.w - left), Math.min(it.h, v.y + v.h - top)].join(',')).join(';');
    if (!it.hidden && crop !== lastCrop) it.redraw();
    lastCrop = it.hidden ? null : crop;
    it.root.enabled = !it.hidden && it.show > 0.001;
    if (it.show >= 0.99) it.root.setPosition(it.base);
  };
}
// One bounded tween per viewport. Commit logical offsets immediately; physical
// positions ease between them for300ms. Controls are redrawn, never rebuilt.
function scrollMotion(menu, initial, limit, commit, apply) {
  const m = { value: initial, target: initial, busy: false, arrows: [], start: 0, from: initial,
    paint() {
      apply(m.value, m.busy);
      m.arrows.forEach((it, i) => {
        const disabled = m.busy || (i === 0 ? m.target === 0 : m.target === limit);
        if (disableTarget(menu, it, disabled)) it.redraw();
      });
    },
    move(delta) {
      if (m.busy) return;
      const next = Math.max(0, Math.min(limit, m.target + delta));
      if (next === m.target) return;
      m.from = m.value; m.target = next; m.start = performance.now(); m.busy = true;
      commit(next); m.paint();
    },
    tick(now) {
      if (!m.busy) return;
      const p = Math.min(1, Math.max(0, (now - m.start) / 300)), ease = p * p * (3 - 2 * p);
      m.value = m.from + (m.target - m.from) * ease;
      if (p === 1) m.busy = false;
      m.paint();
    },
  };
  scrollMotions.add(m); return m;
}
// One no-fill circle/chevron for every row and feed direction. Plate bounds are
// the actual hit region: unlike glass panels they add no padded slab geometry.
function chevron({ kit, menu }, name, x, y, direction, disabled, onSelect) {
  const it = kit.add({ kind: 'plate', noMat: true, name, x, y, w: 44, h: 44, depth: 1.69, disabled,
    draw: (g, W, H, item) => {
      const cx = W / 2, cy = H / 2;
      g.strokeStyle = item.disabled ? palette.disabled : palette.text; g.lineWidth = 2.5;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.arc(cx, cy, 18, 0, Math.PI * 2); g.stroke();
      const angle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[direction];
      g.save(); g.translate(cx, cy); g.rotate(angle);
      g.beginPath(); g.moveTo(-4, -7); g.lineTo(4, 0); g.lineTo(-4, 7); g.stroke(); g.restore();
    }, onSelect });
  disableTarget(menu, it, disabled); scrollParts.add(it);
  return it;
}
export { chevron as homeV2Chevron };
function enter(nav, panel = 'home') { homeV2State.panel = panel; nav.go('home-v2', { panel }); }
function demo({ kit, nav }) {
  const change = (name, label, fn, group) => demoAction({ kit, name, label, group, onSelect: () => { fn(); nav.refresh(); } });
  for (const view of ['three-rows', 'two-rows']) change(`v2-${view}`, view === 'three-rows' ? 'Three workout rows' : 'Two visible rows + scroll', () => { homeV2State.view = view; homeV2State.firstRow = 0; }, 'Home layout');
  // Derrick 21:34: the mobile panel-tab strip is the locked-in narrow design (no pan/rotate comparisons).
  for (const feed of ['ready', 'loading', 'empty', 'error']) change(`v2-feed-${feed}`, `Workouts: ${feed}`, () => { homeV2State.feed = feed; }, 'Workouts');
  for (const friends of ['mixed', 'offline', 'empty']) change(`v2-friends-${friends}`, `Friends: ${friends === 'mixed' ? 'online and offline' : friends}`, () => { homeV2State.friends = friends; homeV2State.friendsOffset = 0; }, 'Community');
  change('v2-goal-complete', 'Weekly goal reached', () => { homeV2State.completedDays = weeklyGoalState.days; }, 'Progress');
  change('v2-goal-start', 'New week', () => { homeV2State.completedDays = 0; }, 'Progress');
}
// Phone framing is taller than the1000px authoring frame. Keep the650px body
// and its frozen scroll geometry; use that extra height for four separated sections.
// Coloured surfaces have48px gaps (24px beyond the two12px glass rims). Common: v2-common NARROW.
const MOBILE_SECTIONS = { headerY: NARROW.headerY, tabsY: NARROW.sectionY, footerY: NARROW.footerY };
function header({ kit, nav, menu }, narrow) {
  const W = narrow ? 600 : 760, y = narrow ? MOBILE_SECTIONS.headerY : 114;
  // Keep account and utility hit regions disjoint; utilities do not switch input.
  const profileWidth = W - 256;
  const out = [part(kit, 'v2-header-bg', 800, y, W, 102),
    part(kit, 'v2-top-bar', 800 - W / 2 + profileWidth / 2, y, profileWidth, 102, (g, width) => {
      const account = state.account, name = account === 'guest' ? 'Guest' : state.handle.split('#')[0];
      avatar(g, name, 47, 51, 23); text(g, name, 84, 43, { size: 23, max: width - 92 });
      text(g, account === 'guest' ? 'Login To Save Progress' : account === 'premium' ? 'Pro Athlete' : 'Free Athlete', 84, 70, { size: narrow ? 14 : 16, color: palette.highlight, max: width - 92 });
    }, () => nav.go(state.account === 'guest' ? 'signin' : 'account', { from: nav.current || 'home-v2', fromParams: { ...nav.params } }), { kind: 'plate', noMat: true, depth: 1.79 })];
  const right = 800 + W / 2;
  const openSettings = route => { homeV2State.panel = 'settings'; nav.go(route, { from: 'home-v2', fromParams: { panel: 'settings' } }); };
  const utilities = [
    // Persistent root: input can change in Settings without rebuilding the bars.
    ['mode', null, () => {
      const action = menu.xr.active ? menu.xr.exit() : state.input === 'vr' ? menu.xr.enter()
        : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      action.catch(() => {});
    }],
    ['calibrate', 'calibrate', () => openSettings('home-v2-calibration')],
    ['sound', 'volume', () => openSettings('home-v2-audio')],
  ];
  utilities.forEach(([id, icon, on], i) => out.push(part(kit, `v2-utility-${id}`, right - 208 + i * 72, y, 64, 52,
    (g, w, h) => {
      if (id === 'calibrate') calibrateIcon(g, w / 2, h / 2, palette.text);
      else glyph(g, id === 'mode' ? menu.xr.active ? 'exitvr' : state.input === 'vr' ? 'headset' : 'fullscreen' : icon, w / 2, h / 2, 12, palette.text);
    }, on, { kind: 'plate', noMat: true, depth: 1.68 })));
  hoverTip(kit, out.find(it => it.key === 'v2-utility-calibrate'), 'Recalibrate', { width: 200, height: 52 });
  return out;
}
// T-pose figure inside a dashed frame: the calibration pose.
function calibrateIcon(g, x, y, ink) {
  g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2.2; g.lineCap = 'round';
  g.setLineDash([3, 3]); g.strokeRect(x - 14, y - 14, 28, 28); g.setLineDash([]);
  g.beginPath(); g.arc(x, y - 7, 3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - 9, y - 2); g.lineTo(x + 9, y - 2); g.moveTo(x, y - 3); g.lineTo(x, y + 4);
  g.moveTo(x, y + 4); g.lineTo(x - 4, y + 10); g.moveTo(x, y + 4); g.lineTo(x + 4, y + 10); g.stroke();
  g.restore();
}
function stats({ kit, nav }, x = 220) {
  const guest = state.account === 'guest', done = guest ? 0 : homeV2State.completedDays;
  const goal = weeklyGoalState.days, n = guest ? 0 : homeV2State.points;
  const out = [part(kit, 'v2-stats', x, 523, 360, 650, (g) => {
    g.save(); g.translate(20, 0);
    text(g, 'My Goal', 160, 48, { size: 25, align: 'center' });
    g.beginPath(); g.arc(160, 182, 105, 0, Math.PI * 2); g.strokeStyle = palette.progressTrack; g.lineWidth = 12; g.stroke();
    if (done) { g.beginPath(); g.arc(160, 182, 105, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, done / goal)); g.strokeStyle = palette.highlight; g.lineCap = 'round'; g.stroke(); }
    text(g, String(done), 111, 193, { size: 76, color: palette.highlight, align: 'center' });
    text(g, 'of', 163, 178, { size: 16, color: palette.mutedText, weight: 400, align: 'center' });
    text(g, String(goal), 211, 193, { size: 76, align: 'center' });
    text(g, 'DAYS', 160, 232, { size: 18, color: palette.mutedText, align: 'center' });
    text(g, 'LEVEL', 80, 330, { size: 16, color: palette.mutedText, align: 'center' });
    text(g, String(guest ? 0 : homeV2State.level), 80, 383, { size: 43, align: 'center' });
    text(g, 'POINTS', 234, 330, { size: 16, color: palette.mutedText, align: 'center' });
    ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach((day, i) => {
      const dx = 36 + i * 41;
      text(g, day, dx, 456, { size: 12, color: palette.mutedText, align: 'center' });
      check(g, dx, 487, !guest && i < done, 13);
    });
    g.restore();
  })];
  pointsPart = part(kit, 'v2-points', x + 74, 569, 142, 70, (g, W) => text(g, compactPoints(n), W / 2, 47, { size: 43, align: 'center', max: W - 12 }), () => {}, { kind: 'plate', noMat: true, depth: 1.7 });
  hoverTip(kit, pointsPart, () => `${(state.account === 'guest' ? 0 : homeV2State.points).toLocaleString('en-US')} points`);
  out.push(pointsPart);
  return out;
}
function playlistFor(row, absoluteIndex) {
  if (row === 0 && absoluteIndex === 0) return catalog.find(p => p.id === 'next-for-you') || catalog[0];
  return catalog[(absoluteIndex + row * 3) % catalog.length];
}
let workoutRowMotion = null;
function workouts(ctx, narrow = false, library = false) {
  const { kit, nav, menu } = ctx, width = narrow ? 600 : 760, count = narrow ? 2 : 3;
  // Widen only the coloured panel. R2 arrows/cards and their real24px gap stay fixed.
  const arrowX = narrow ? [548, 1052] : [468, 1132];
  const cardW = narrow ? 194 : 176, step = cardW + 20, total = 8;
  const out = [part(kit, 'v2-workouts', 800, 523, width, 650)];
  if (homeV2State.feed !== 'ready') {
    const title = { loading: 'Finding your next workout…', empty: 'Your next workout starts here', error: 'Workouts could not load' }[homeV2State.feed];
    out.push(part(kit, 'v2-feed-state', 800, 490, width, 480, (g, W) => {
      text(g, title, W / 2, 210, { size: 27, align: 'center', max: W - 60 });
      text(g, homeV2State.feed === 'empty' ? 'Explore Search or build your Library.' : homeV2State.feed === 'loading' ? 'This will only take a moment.' : 'Please try again.', W / 2, 259, { size: 18, color: palette.mutedText, align: 'center', max: W - 60 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    if (homeV2State.feed === 'error') out.push(button(kit, 'v2-retry', 800, 600, 200, 52, 'Try again', () => { homeV2State.feed = 'ready'; nav.refresh(); }));
    return out;
  }
  const two = homeV2State.view === 'two-rows', cardH = two ? 198 : 120, rowStep = two ? 305 : 210;
  const firstLeft = 800 - (count - 1) * step / 2 - cardW / 2, slots = [], rowParts = [[], [], []], motions = [];
  const viewports = Array.from({ length: two ? 2 : 3 }, (_, s) => ({ x: firstLeft, y: 270 + s * rowStep, w: count * cardW + (count - 1) * 20, h: cardH }));
  let vertical = null;
  const updateSlots = () => {
    slots.forEach(({ title, arrows }, slot) => {
      const r = (two ? homeV2State.firstRow : 0) + slot, m = motions[r];
      if (!vertical?.busy && title.rowIndex !== r) { title.redraw(); title.rowIndex = r; }
      arrows.forEach((it, i) => {
        const disabled = Boolean(vertical?.busy || m.busy || (i === 0 ? m.target === 0 : m.target === total - count));
        if (disableTarget(menu, it, disabled)) it.redraw();
      });
    });
    vertical?.arrows.forEach((it, i) => {
      const disabled = vertical.busy || motions.some(m => m.busy) || (i === 0 ? vertical.target === 0 : vertical.target === 1);
      if (disableTarget(menu, it, disabled)) it.redraw();
    });
  };
  const renderRow = r => {
    const m = motions[r];
    const y = 270 + (r - (two ? vertical?.value ?? homeV2State.firstRow : 0)) * rowStep + cardH / 2;
    rowParts[r].forEach(({ place, absolute }) => place(firstLeft + cardW / 2 + (absolute - m.value) * step, y, Boolean(m.busy || vertical?.busy)));
  };
  for (let r = 0; r < 3; r++) {
    const offset = Math.max(0, Math.min(total - count, homeV2State.rowOffsets[r])); homeV2State.rowOffsets[r] = offset;
    motions[r] = scrollMotion(menu, offset, total - count, n => { homeV2State.rowOffsets[r] = n; }, () => { renderRow(r); updateSlots(); });
    for (let absolute = 0; absolute < total; absolute++) {
      const p = library ? LIBRARY[(absolute + r) % LIBRARY.length] : playlistFor(r, absolute);
      const it = kit.add({ kind: 'plate', noMat: true, name: `v2-card-${r}-${absolute}`, x: 800, y: 330, w: cardW, h: cardH, depth: 1.7,
        draw: (g, W, H) => {
          g.save(); rr(g, 0, 0, W, H, 15); g.clip();
          coverRect(g, cover(p.cover), 0, 0, W, H);
          // Fixed dark scrim in every colour set (never themed), so titles read on any cover.
          const sc = palette.cover;
          g.fillStyle = sc.fill; g.globalAlpha = sc.alpha; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
          const strip = Math.max(28, H / 5); g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip);
          text(g, clipped(g, p.name, W - 24, 20), 12, H - strip - 15, { size: 20, max: W - 24, color: sc.text });
          const communityUpload = p.id.startsWith('next-public-') || p.source === 'community';
          const owner = p.id === 'next-for-you' ? 'AeroBeat' : p.owner;
          if (communityUpload && uploaderIcon.complete && uploaderIcon.naturalWidth) g.drawImage(uploaderIcon, 8, H - strip / 2 - 10, 20, 20);
          else avatar(g, owner, 18, H - strip / 2, 10);
          text(g, clipped(g, owner, W - 75, 13), 35, H - strip / 2 + 5, { size: 13, max: W - 75, color: sc.text });
          { const yes = state.account !== 'guest' && absolute % 3 === 0, cx = W - 19, cy = H - strip / 2;
            g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.strokeStyle = yes ? sc.check : sc.checkOff; g.lineWidth = 2; g.stroke();
            if (yes) { g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 1, cy + 4); g.lineTo(cx + 6, cy - 5); g.stroke(); } }
          g.restore();
        }, onSelect: () => nav.go(p.id.startsWith('next-') ? 'next-preview' : 'playlist', { id: p.id, from: 'home-v2', fromParams: { panel: library ? 'library' : 'home' } }) });
      out.push(it); rowParts[r].push({ absolute, place: movingPart(ctx, it, viewports) });
    }
  }
  viewports.forEach((v, slot) => {
    const title = part(kit, `v2-row-${slot}`, 800, 218 + slot * rowStep + (two ? 280 : 190) / 2, width, two ? 280 : 190, g => {
      const r = (two ? homeV2State.firstRow : 0) + slot;
      text(g, library ? ['Saved workouts', 'Recently played', 'Your playlists'][r] : rows[r], firstLeft - (800 - width / 2), 32, { size: 23 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
    // Leave projection margin beyond the24px real-target clearance, not just nominal metadata.
    const arrows = [
      chevron(ctx, `v2-row-prev-${slot}`, arrowX[0], v.y + cardH / 2, 'left', false, () => motions[(two ? homeV2State.firstRow : 0) + slot].move(-1)),
      chevron(ctx, `v2-row-next-${slot}`, arrowX[1], v.y + cardH / 2, 'right', false, () => motions[(two ? homeV2State.firstRow : 0) + slot].move(1)),
    ];
    slots.push({ title, arrows }); out.push(title, ...arrows);
  });
  if (two) {
    vertical = scrollMotion(menu, homeV2State.firstRow, 1, n => { homeV2State.firstRow = n; }, () => { for (let r = 0; r < 3; r++) renderRow(r); updateSlots(); });
    workoutRowMotion = vertical;
    vertical.arrows = [chevron(ctx, 'v2-rows-up', 764, 802, 'up', false, () => { if (!motions.some(m => m.busy)) vertical.move(-1); }),
      chevron(ctx, 'v2-rows-down', 836, 802, 'down', false, () => { if (!motions.some(m => m.busy)) vertical.move(1); })];
    out.push(...vertical.arrows); vertical.paint();
  } else { for (let r = 0; r < 3; r++) renderRow(r); updateSlots(); }
  return out;
}
function community(ctx, x = 1380) {
  const { kit, nav } = ctx;
  const out = [part(kit, 'v2-community', x, 523, 360, 650)];
  for (const [i, tab] of ['friends', 'activity'].entries()) out.push(button(kit, `v2-community-${tab}`, x - 77 + i * 154, 250, 144, 44, tab === 'friends' ? 'Friends' : 'Activity', () => { homeV2State.community = tab; nav.refresh(); }, homeV2State.community === tab, true));
  if (homeV2State.community === 'friends') {
    const friends = homeV2State.friends === 'empty' ? [] : people.map(p => ({ ...p, online: homeV2State.friends === 'offline' ? false : p.online })).sort((a, b) => Number(b.online) - Number(a.online) || a.ago - b.ago);
    if (!friends.length) out.push(part(kit, 'v2-friends-empty', x, 420, 282, 150, (g, W) => {
      text(g, 'Find your workout crew', W / 2, 65, { size: 20, align: 'center', max: W - 20 });
      text(g, 'Add friends to get started.', W / 2, 103, { size: 16, color: palette.mutedText, align: 'center', max: W - 20 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    const limit = Math.max(0, friends.length - 4);
    homeV2State.friendsOffset = Math.max(0, Math.min(limit, homeV2State.friendsOffset));
    const offset = homeV2State.friendsOffset, moving = [];
    const viewport = [{ x: x - 146, y: 285, w: 292, h: 402 }];
    const motion = scrollMotion(ctx.menu, offset, limit, n => { homeV2State.friendsOffset = n; }, (value, busy) => {
      moving.forEach(({ place, i, dx = 0, dy = 0 }) => place(x + dx, 330 + (i - value) * 104 + dy, busy));
    });
    friends.forEach((p, i) => {
      const y = 330 + (i - offset) * 104;
      const friend = part(kit, `v2-friend-${p.id}`, x, y, 292, 90, (g, W, H) => {
        rowBackground(g, W, H);
        avatar(g, p.name, 44, 45, 18); text(g, p.name, 70, 41, { size: 20, max: 112 });
        text(g, p.online ? clipped(g, p.activity, 112, 15) : p.ago < 60 ? 'Just now' : p.ago < 1440 ? `${Math.floor(p.ago / 60)}h ago` : '1 day ago', 70, 61, { size: 15, color: palette.mutedText, weight: 400, max: 112 });
        g.beginPath(); g.arc(53, 58, 5, 0, Math.PI * 2); g.fillStyle = p.online ? palette.highlight : palette.disabled; g.fill();
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
      out.push(friend); moving.push({ place: movingPart(ctx, friend, viewport), i });
      if (p.online) {
        const join = button(kit, `v2-join-${p.id}`, x + 90, y, 64, 36, 'JOIN', () => { homeV2State.joined = p.id; enter(nav, 'lobby'); }, true);
        out.push(join); moving.push({ place: movingPart(ctx, join, viewport), i, dx: 90 });
      }
    });
    motion.arrows = [chevron(ctx, 'v2-friends-up', x - 36, 794, 'up', false, () => motion.move(-1)),
      chevron(ctx, 'v2-friends-down', x + 36, 794, 'down', false, () => motion.move(1))];
    out.push(...motion.arrows); motion.paint();
  } else {
    const limit = Math.max(0, activity.length - 3);
    homeV2State.activityOffset = Math.max(0, Math.min(limit, homeV2State.activityOffset));
    const offset = homeV2State.activityOffset, moving = [];
    const viewport = [{ x: x - 146, y: 276, w: 292, h: 492 }];
    const motion = scrollMotion(ctx.menu, offset, limit, n => { homeV2State.activityOffset = n; }, (value, busy) => {
      moving.forEach(({ place, i, dx = 0, dy = 0 }) => place(x + dx, 354 + (i - value) * 168 + dy, busy));
    });
    activity.forEach((a, i) => {
      const y = 354 + (i - offset) * 168, event = homeV2ActivityEvent(a);
      const p = catalog.find(p => p.name === a.title) || playlistFor(0, i);
      const earned = event === 'Achievement earned';
      const entry = part(kit, `v2-activity-${i}`, x, y, 292, 156, (g, W, H) => {
        rowBackground(g, W, H);
        avatar(g, a.name, 41, 41, 17); text(g, a.name, 68, 47, { size: 20, max: 132 });
        const lead = event === 'New High Score' ? 'New High Score on' : event === 'Finished playlist' ? 'Finished' : event;
        text(g, lead, 24, 75, { size: 14, color: palette.mutedText, weight: 400, max: 176 });
        text(g, earned ? 'First Steps' : a.title, 24, 95, { size: 14, weight: 400, max: 176 });
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
      out.push(entry); moving.push({ place: movingPart(ctx, entry, viewport), i });
      const art = part(kit, earned ? `v2-activity-achievement-${i}` : `v2-activity-cover-${i}`, x + 94, y - 26, 56, 56,
        (g, W, H) => {
          if (earned) {
            rr(g, 0, 0, W, H, 12); g.fillStyle = palette.avatarFill; g.fill();
            reactionIcon(g, '★', W / 2, H / 2, palette.highlight);
          } else coverRect(g, cover(p.cover), 0, 0, W, H, 12);
        },
        () => {
          if (earned) {
            homeV2State.panel = 'settings';
            nav.go('home-v2-achievements', { achievementId: a.achievement, animateAchievement: true, from: 'home-v2', fromParams: { panel: 'home' } });
          } else nav.go(p.id.startsWith('next-') ? 'next-preview' : 'playlist', { id: p.id, from: 'home-v2', fromParams: { panel: 'home' } });
        }, { kind: 'plate', noMat: true, depth: 1.7 });
      out.push(art); moving.push({ place: movingPart(ctx, art, viewport), i, dx: 94, dy: -26 });
      ['heart', 'applause', 'fire'].forEach((type, k) => {
        const key = `${i}-${type}`, label = type === 'heart' ? '♥' : type === 'applause' ? '👏' : '🔥';
        const reaction = part(kit, `v2-react-${i}-${type}`, x - 80 + k * 80, y + 38, 72, 32, (g, W, H) => {
          const ink = homeV2State.reacted.has(key) ? palette.highlight : palette.text;
          reactionIcon(g, label, 23, H / 2, type === 'heart' ? palette.heart : ink);
          text(g, String(homeV2State.reactions[i][type]), 46, H / 2 + 6, { size: 18, color: ink });
        }, () => {
          if (homeV2State.reacted.has(key)) { homeV2State.reacted.delete(key); homeV2State.reactions[i][type]--; }
          else { homeV2State.reacted.add(key); homeV2State.reactions[i][type]++; }
          nav.refresh();
        }, { kind: 'plate', noMat: true, depth: 1.69 });
        out.push(reaction); moving.push({ place: movingPart(ctx, reaction, viewport), i, dx: -80 + k * 80, dy: 38 });
      });
    });
    motion.arrows = [chevron(ctx, 'v2-activity-up', x - 36, 794, 'up', false, () => motion.move(-1)),
      chevron(ctx, 'v2-activity-down', x + 36, 794, 'down', false, () => motion.move(1))];
    out.push(...motion.arrows); motion.paint();
  }
  return out;
}
function settings({ kit, nav }, narrow) {
  const width = narrow ? 600 : 760;
  const out = [part(kit, 'v2-settings', 800, 523, width, 650, (g) => text(g, 'Settings', INNER, 52, { size: 30 }))];
  const open = route => { homeV2State.panel = 'settings'; nav.go(route, { from: 'home-v2', fromParams: { panel: 'settings' } }); };
  const entries = [
    ['audio', 'Audio', () => open('home-v2-audio')],
    ['calibrate', 'Recalibrate', () => open('home-v2-calibration')],
    ['input', 'Input', () => open('settings-input')],
    ['theme', 'Theme', () => open('home-v2-theme')],
    ['multiplayer', 'Multiplayer', () => open('settings-multiplayer')],
    ['safety', 'Safety', () => open('settings-safety')],
    ['data', 'More', () => open('settings-data')],
    ['weekly', 'Weekly goal', () => nav.go('weekly-goal', { edit: true, from: 'home-v2', fromParams: { panel: 'settings' }, next: 'home-v2', nextParams: { panel: 'settings' } })],
    ['camera', 'Camera setup', () => nav.go('setup-webcam', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['options', 'Workout options', () => nav.go('next-options', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['themes', 'Themes & achievements', () => nav.go('next-themes', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['form', 'Form & Record', () => nav.go('next-form', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['ghosts', 'Ghosts', () => nav.go('next-ghosts', { from: 'home-v2', fromParams: { panel: 'settings' } })],
  ];
  // Two columns keep every native target visible without shrinking shared bars.
  // Rows keep the 92px pitch while they fit; more rows tighten it to stay inside the panel
  // (last row bottom at y813, 35px above the coloured inner edge).
  const cell = (width - INNER * 3) / 2, rowCount = Math.ceil(entries.length / 2);
  const pitch = Math.min(92, Math.floor((784 - 304) / Math.max(1, rowCount - 1)));
  entries.forEach(([id, label, on], i) => out.push(button(kit, `v2-settings-${id}`, 800 + (i % 2 ? 1 : -1) * (cell + INNER) / 2, 304 + Math.floor(i / 2) * pitch, cell, 58, label, on)));
  return out;
}
function bottom({ kit, nav }, narrow) {
  const items = [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library'], ['lobby', 'Lobby', 'friends'], ['settings', 'Settings', 'settings']];
  const y = narrow ? MOBILE_SECTIONS.footerY : 915;
  return [part(kit, 'v2-nav-bg', 800, y, narrow ? 600 : 760, 124), ...items.map(([id, label, icon], i) => part(kit, `v2-nav-${id}`, 800 + (i - 2) * (narrow ? 108 : 142), y, narrow ? 100 : 128, 76, (g, W) => {
    const panel = homeV2State.panel, ink = panel === id ? palette.highlight : palette.text;
    if (icon === 'home') {
      g.beginPath(); g.moveTo(W / 2 - 12, 24); g.lineTo(W / 2, 13); g.lineTo(W / 2 + 12, 24);
      g.moveTo(W / 2 - 9, 22); g.lineTo(W / 2 - 9, 35); g.lineTo(W / 2 + 9, 35); g.lineTo(W / 2 + 9, 22);
      g.strokeStyle = ink; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
    } else glyph(g, icon, W / 2, 24, 12, ink);
    text(g, label, W / 2, 60, { size: 18, align: 'center', color: panel === id ? palette.highlight : palette.text });
  }, () => enter(nav, id), { kind: 'plate', noMat: true, depth: 1.7 }))];
}
/** Existing bars only; the owning shell controls keep/reveal and redraw lifecycle. */
export function buildHomeV2Bars(ctx) {
  const narrow = isNarrow(ctx.menu);
  return [...header(ctx, narrow), ...bottom(ctx, narrow)];
}
function build(ctx) {
  scrollMotions.clear(); scrollParts.clear(); workoutRowMotion = null;
  resetCamera(); pointsPart = null;
  const { kit, nav, menu, params } = ctx;
  const narrow = isNarrow(menu);
  const panel = params.panel || homeV2State.panel; homeV2State.panel = panel;
  demo(ctx);
  const out = ctx.sharedBars ? [] : header(ctx, narrow);
  if (narrow && homeV2State.narrow === 'tabs' && panel === 'home') {
    // Common mobile panel switcher (v2-common): keys v2-tabs-bg / v2-tab-<key>.
    out.push(...panelSwitcher(ctx, { id: 'v2', selected: homeV2State.tab,
      tabs: [{ key: 'stats', label: 'My Progress' }, { key: 'workouts', label: 'Workouts' }, { key: 'community', label: 'Community' }],
      onSelect: tab => { homeV2State.tab = tab; nav.refresh(); } }));
    if (homeV2State.tab === 'stats') out.push(...stats(ctx, 800));
    else if (homeV2State.tab === 'community') out.push(...community(ctx, 800));
    else out.push(...workouts(ctx, true, panel === 'library'));
  } else if (panel === 'home') out.push(...stats(ctx), ...workouts(ctx, false), ...community(ctx));
  else if (panel === 'library') out.push(...workouts(ctx, narrow, true));
  else if (panel === 'settings') out.push(...settings(ctx, narrow));
  else if (panel === 'search') out.push(...buildSearchV2(ctx, narrow));
  else out.push(...buildComingSoon({ ...ctx, title: 'Lobby', name: `v2-${panel}`, x: 800, y: 523, w: narrow ? 560 : 720, h: 610, showBack: false, from: 'home-v2' }));
  if (!ctx.sharedBars) out.push(...bottom(ctx, narrow));
  return out;
}
export const homeV2Screens = { 'home-v2': { build, back: () => ['home-v2', { panel: 'home' }], strip: false } };
function resetCamera() {
  if (!runtime) return;
  runtime.menu.context.camera.setPosition(runtime.position);
  runtime.menu.context.camera.setRotation(runtime.rotation);
  const aspect = innerWidth / innerHeight;
  runtime.menu.context.camera.camera.fov = 2 * Math.atan(runtime.tanBase * Math.max(1, 1.6 / aspect)) * 180 / Math.PI;
}
/** Camera comparison uses a preview body position; it does not claim webcam tracking. */
export function attachHomeV2(menu, nav) {
  const camera = menu.context.camera;
  runtime = { menu, nav, position: camera.getPosition().clone(), rotation: camera.getRotation().clone(), active: false,
    tanBase: Math.tan(camera.camera.fov * Math.PI / 360) * Math.min(1, innerWidth / innerHeight / 1.6) };
  const tick = () => {
    // Home v2 plus every screen that adopted the common narrow panel switcher.
    const active = narrowFramedScreens.has(nav.current);
    if (!active) { if (runtime.active) resetCamera(); runtime.active = false; return; }
    runtime.active = true;
    if (nav.current === 'home-v2') {
      const now = performance.now();
      for (const motion of scrollMotions) motion.tick(now);
      // Keep content and arrow planes on their clipping coordinates, without the
      // kit's hover lift taking their pixels outside the stationary mask.
      for (const it of scrollParts) if (it.alive && it.show >= 0.99) it.root.setPosition(it.base);
    }
    // A framed screen resized back to wide (or a non-Home screen that does not reset on
    // build) returns to the normal full-frame camera once.
    if (!isNarrow(menu) && runtime.narrowed) { runtime.narrowed = false; resetCamera(); }
    if (isNarrow(menu)) {
      runtime.narrowed = true;
      // The shared runtime fits all1600px on phones. These comparisons intentionally
      // frame one panel instead, while leaving the same world and real targets intact.
      const mode = nav.current === 'home-v2' && homeV2State.panel === 'home' ? homeV2State.narrow : 'tabs';
      const viewWidth = mode === 'tabs' ? 640 : 800;
      camera.camera.fov = 2 * Math.atan(runtime.tanBase * (viewWidth / 1000) / (innerWidth / innerHeight)) * 180 / Math.PI;
      if (mode === 'pan') camera.setPosition(runtime.position.x + homeV2State.bodyX * 580 * menu.context.pxAt(1.8), runtime.position.y, runtime.position.z);
      else if (mode === 'rotate') {
        camera.setPosition(runtime.position); camera.setRotation(runtime.rotation);
        camera.rotateLocal(0, -homeV2State.bodyX * 29, 0);
      }
    }
  };
  const onKey = e => {
    if (nav.current !== 'home-v2' || !isNarrow(menu) || homeV2State.narrow === 'tabs' || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return;
    if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D', 'ArrowDown', 's', 'S'].includes(e.key)) {
      homeV2State.bodyX = ['ArrowLeft', 'a', 'A'].includes(e.key) ? -1 : ['ArrowRight', 'd', 'D'].includes(e.key) ? 1 : 0;
      e.preventDefault();
    }
  };
  const onResize = () => { if (narrowFramedScreens.has(nav.current)) nav.refresh(); };
  const onWheel = e => {
    if (nav.current !== 'home-v2' || homeV2State.view !== 'two-rows' || Math.abs(e.deltaY) < 10) return;
    if (![...scrollMotions].some(m => m !== workoutRowMotion && m.busy)) workoutRowMotion?.move(e.deltaY > 0 ? 1 : -1);
  };
  menu.app.on('update', tick); window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize); menu.canvas?.addEventListener('wheel', onWheel);
  uploaderIcon.addEventListener('load', () => { if (nav.current === 'home-v2') nav.refresh(); }, { once: true });
  return () => { menu.app.off('update', tick); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); menu.canvas?.removeEventListener('wheel', onWheel); resetCamera(); runtime = null; scrollMotions.clear(); scrollParts.clear(); workoutRowMotion = null; };
}
