import { rr, coverRect, palette, hoverTip, panelSwitcher, isNarrow, narrowFramedScreens,
  INNER, text, clipped, avatar, check, rowBackground, part, button, chevron as kitChevron, header as kitHeader,
  disableTarget, movingPart as kitMovingPart, scrollMotion as kitScrollMotion, glyph, FONT, MOBILE_SECTIONS,
  wrapLines, TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
import { state, cover, PLAYLISTS, LIBRARY } from './data.js';
import { nextPlaylists } from './screens-next-home.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { buildComingSoon } from './coming-soon.js';
import { demoAction } from './demo-picker.js';
import { buildSearchV2 } from './screens-search-v2.js';

// All state here is review-local. No friend, ranking, goal or reaction service is called.
const uploaderIcon = new Image();
uploaderIcon.src = new URL('./art/beatsaver.png', import.meta.url).href;
export const homeV2State = {
  view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts',
  community: 'friends', feed: 'ready', friends: 'mixed', rowOffsets: [0, 0, 0],
  firstRow: 0, friendsOffset: 0, activityOffset: 0, settingsOffset: 0, navOption: 'a',
  points: 12345, level: 12, completedDays: 3, joined: null,
  reacted: new Set(), reactions: [
    { heart: 12, applause: 4, fire: 8 }, { heart: 5, applause: 2, fire: 3 }, { heart: 7, applause: 1, fire: 5 },
    { heart: 9, applause: 3, fire: 2 }, { heart: 4, applause: 2, fire: 6 },
  ],
};
// Every card opens the free Home v2 Playlist preview (Derrick 08:06: no lock on browsing or playing).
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
// Normalize actual ink bounds, not nominal emoji font size. Every icon occupies24px.
function reactionIcon(g, label, x, y, color) {
  g.save(); g.font = '32px sans-serif'; g.textBaseline = 'alphabetic';
  const m = g.measureText(label), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  g.translate(x, y); g.scale(24 / Math.max(1, w), 24 / Math.max(1, h));
  g.fillStyle = color; g.fillText(label, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2); g.restore();
}
let runtime = null, pointsPart = null;
export function compactPoints(value) {
  if (value < 1000) return String(value);
  const unit = value >= 999500000 ? 1e9 : value >= 999500 ? 1e6 : 1000;
  const n = value / unit;
  return `${n < 10 ? n.toFixed(1).replace(/\.0$/, '') : Math.round(n)}${unit === 1e9 ? 'B' : unit === 1e6 ? 'M' : 'K'}`;
}
// Host-owned scroll registries for the shared kit tween/crop (ticked by attachHomeV2).
const scrollMotions = new Set(), scrollParts = new Set();
const movingPart = (ctx, it, viewports) => kitMovingPart(ctx, it, viewports, scrollParts);
const scrollMotion = (menu, initial, limit, commit, apply) => kitScrollMotion(menu, initial, limit, commit, apply, scrollMotions);
// Arrow planes also stay on their clip coordinates (no hover lift outside the panel band).
function chevron(ctx, ...args) { const it = kitChevron(ctx, ...args); scrollParts.add(it); return it; }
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
// Largest size in [preferred .. TEXT_MIN] at which a bold label fits maxW (never below TEXT_MIN).
function fitSize(label, maxW, preferred = BODY) {
  for (let size = preferred; size > TEXT_MIN; size -= 1) if (labelWidth(label, size) <= maxW) return size;
  return TEXT_MIN;
}
function wrapped(g, value, cx, y, maxW, size, opts = {}) {
  const lines = wrapLines(g, value, maxW, { size, weight: opts.weight ?? 700 });
  lines.forEach((line, i) => text(g, line, cx, y + i * size * 1.25, { size, align: 'center', max: maxW, ...opts }));
}
// Stats: My Goal ring, LEVEL/POINTS and the weekday checks (H2 title, numbers 45+, labels TEXT_MIN).
function stats({ kit }, x = 220, W = 360) {
  const guest = state.account === 'guest', done = guest ? 0 : homeV2State.completedDays;
  const goal = weeklyGoalState.days, n = guest ? 0 : homeV2State.points;
  const cx = W / 2, col = W > 400 ? 150 : 80, wide = W > 400;
  const days = wide ? ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const out = [part(kit, 'v2-stats', x, 523, W, 650, (g) => {
    text(g, 'My Goal', cx, 72, { size: H2, align: 'center' });
    g.beginPath(); g.arc(cx, 205, 92, 0, Math.PI * 2); g.strokeStyle = palette.progressTrack; g.lineWidth = 14; g.stroke();
    if (done) { g.beginPath(); g.arc(cx, 205, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, done / goal)); g.strokeStyle = palette.highlight; g.lineCap = 'round'; g.stroke(); }
    text(g, String(done), cx - 46, 228, { size: 72, color: palette.highlight, align: 'center' });
    text(g, 'of', cx, 218, { size: TEXT_MIN, color: palette.mutedText, weight: 400, align: 'center' });
    text(g, String(goal), cx + 46, 228, { size: 72, align: 'center' });
    text(g, 'DAYS', cx, 268, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    text(g, 'LEVEL', cx - col, 370, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    text(g, String(guest ? 0 : homeV2State.level), cx - col, 430, { size: H2, align: 'center' });
    text(g, 'POINTS', cx + col, 370, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    days.forEach((day, i) => {
      const dx = 40 + i * (W - 80) / 6;
      text(g, day, dx, 510, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
      check(g, dx, 555, !guest && i < done, 16);
    });
  })];
  // Hover plate is a live target: >= TARGET_MIN tall; number baseline matches LEVEL (design y 628).
  pointsPart = part(kit, 'v2-points', x - W / 2 + cx + col, 610, 150, 80, (g, PW) => text(g, compactPoints(n), PW / 2, 58, { size: H2, align: 'center', max: PW - 12 }), () => {}, { kind: 'plate', noMat: true, depth: 1.7 });
  hoverTip(kit, pointsPart, () => `${(state.account === 'guest' ? 0 : homeV2State.points).toLocaleString('en-US')} points`);
  out.push(pointsPart);
  return out;
}
function playlistFor(row, absoluteIndex) {
  if (row === 0 && absoluteIndex === 0) return catalog.find(p => p.id === 'next-for-you') || catalog[0];
  return catalog[(absoluteIndex + row * 3) % catalog.length];
}
let workoutRowMotion = null;
// Row arrows stay at their R2 positions; cards fill the space between them with TARGET_GAP+1
// clearance: two cards per row on wide, one on narrow (more scrolling, never smaller text).
const CARD_GAP = TARGET_GAP;
export function workoutGeometry(narrow, two) {
  const arrowX = narrow ? [548, 1052] : [468, 1132], count = narrow ? 1 : 2;
  const left = arrowX[0] + TARGET_MIN / 2 + TARGET_GAP + 1, right = arrowX[1] - TARGET_MIN / 2 - TARGET_GAP - 1;
  const cardW = (right - left - (count - 1) * CARD_GAP) / count;
  const cardH = two ? 170 : 120, rowStep = two ? 290 : 210;
  return { arrowX, count, cardW, cardH, rowStep, step: cardW + CARD_GAP, firstLeft: left, viewW: right - left };
}
function workouts(ctx, narrow = false, library = false) {
  const { kit, nav, menu } = ctx, width = narrow ? 600 : 760, total = 8;
  const out = [part(kit, 'v2-workouts', 800, 523, width, 650)];
  if (homeV2State.feed !== 'ready') {
    const title = { loading: 'Finding your next workout…', empty: 'Your next workout starts here', error: 'Workouts could not load' }[homeV2State.feed];
    out.push(part(kit, 'v2-feed-state', 800, 490, width, 480, (g, W) => {
      wrapped(g, title, W / 2, 170, W - 80, H3);
      wrapped(g, homeV2State.feed === 'empty' ? 'Explore Search or build your Library.' : homeV2State.feed === 'loading' ? 'This will only take a moment.' : 'Please try again.', W / 2, 290, W - 80, 30, { color: palette.mutedText, weight: 400 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    if (homeV2State.feed === 'error') out.push(button(kit, 'v2-retry', 800, 650, 240, TARGET_MIN, 'Try again', () => { homeV2State.feed = 'ready'; nav.refresh(); }));
    return out;
  }
  const two = homeV2State.view === 'two-rows';
  const { arrowX, count, cardW, cardH, rowStep, step, firstLeft, viewW } = workoutGeometry(narrow, two);
  const slots = [], rowParts = [[], [], []], motions = [];
  const viewports = Array.from({ length: two ? 2 : 3 }, (_, s) => ({ x: firstLeft, y: 270 + s * rowStep, w: viewW, h: cardH }));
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
          const strip = 44; g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip);
          text(g, clipped(g, p.name, W - 28, 30), 14, H - strip - 14, { size: 30, color: sc.text });
          const communityUpload = p.id.startsWith('next-public-') || p.source === 'community';
          const owner = p.id === 'next-for-you' ? 'AeroBeat' : p.owner;
          if (communityUpload && uploaderIcon.complete && uploaderIcon.naturalWidth) g.drawImage(uploaderIcon, 10, H - strip / 2 - 12, 24, 24);
          else avatar(g, owner, 24, H - strip / 2, 14);
          text(g, clipped(g, owner, W - 94, TEXT_MIN), 46, H - strip / 2 + 9, { size: TEXT_MIN, color: sc.text });
          { const yes = state.account !== 'guest' && absolute % 3 === 0, cx = W - 24, cy = H - strip / 2;
            g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.strokeStyle = yes ? sc.check : sc.checkOff; g.lineWidth = 2.4; g.stroke();
            if (yes) { g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx - 1.5, cy + 5); g.lineTo(cx + 7, cy - 6); g.stroke(); } }
          g.restore();
        }, onSelect: () => nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: library ? 'library' : 'home' } }) });
      out.push(it); rowParts[r].push({ absolute, place: movingPart(ctx, it, viewports) });
    }
  }
  viewports.forEach((v, slot) => {
    const title = part(kit, `v2-row-${slot}`, 800, 218 + slot * rowStep + (rowStep - 20) / 2, width, rowStep - 20, g => {
      const r = (two ? homeV2State.firstRow : 0) + slot;
      text(g, library ? ['Saved workouts', 'Recently played', 'Your playlists'][r] : rows[r], firstLeft - (800 - width / 2), 36, { size: 34 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
    const arrows = [
      chevron(ctx, `v2-row-prev-${slot}`, arrowX[0], v.y + cardH / 2, 'left', false, () => motions[(two ? homeV2State.firstRow : 0) + slot].move(-1)),
      chevron(ctx, `v2-row-next-${slot}`, arrowX[1], v.y + cardH / 2, 'right', false, () => motions[(two ? homeV2State.firstRow : 0) + slot].move(1)),
    ];
    slots.push({ title, arrows }); out.push(title, ...arrows);
  });
  if (two) {
    vertical = scrollMotion(menu, homeV2State.firstRow, 1, n => { homeV2State.firstRow = n; }, () => { for (let r = 0; r < 3; r++) renderRow(r); updateSlots(); });
    workoutRowMotion = vertical;
    // Below the second visible row, TARGET_GAP apart and clear of its cards.
    const y = 270 + rowStep + cardH + TARGET_GAP + TARGET_MIN / 2 + 3;
    vertical.arrows = [chevron(ctx, 'v2-rows-up', 800 - 50, y, 'up', false, () => { if (!motions.some(m => m.busy)) vertical.move(-1); }),
      chevron(ctx, 'v2-rows-down', 800 + 50, y, 'down', false, () => { if (!motions.some(m => m.busy)) vertical.move(1); })];
    out.push(...vertical.arrows); vertical.paint();
  } else { for (let r = 0; r < 3; r++) renderRow(r); updateSlots(); }
  return out;
}
// Community scroll windows (also used by tools/shots.mjs): x = panel x - rowW/2, width rowW.
export const COMMUNITY_VIEW = { friends: { top: 316, h: 358 }, activity: { top: 312, h: 420 }, arrowsY: 796 };
function community(ctx, x = 1380, W = 360) {
  const { kit, nav } = ctx, rowW = W - INNER * 2, wide = rowW < 400;
  const out = [part(kit, 'v2-community', x, 523, W, 650)];
  const tabW = (rowW - TARGET_GAP) / 2;
  for (const [i, tab] of ['friends', 'activity'].entries()) {
    const label = tab === 'friends' ? 'Friends' : 'Activity', on = homeV2State.community === tab;
    out.push(part(kit, `v2-community-${tab}`, x + (i ? 1 : -1) * (tabW + TARGET_GAP) / 2, 262, tabW, TARGET_MIN, (g, PW, PH) => {
      const size = fitSize('Activity', PW - 16, H3);
      text(g, label, PW / 2, PH / 2 + size * 0.36, { size, align: 'center', color: on ? palette.highlight : palette.text, max: PW - 8 });
    }, () => { homeV2State.community = tab; nav.refresh(); }, { kind: 'plate', noMat: true, depth: 1.69 }));
  }
  const arrowsY = COMMUNITY_VIEW.arrowsY;
  if (homeV2State.community === 'friends') {
    const friends = homeV2State.friends === 'empty' ? [] : people.map(p => ({ ...p, online: homeV2State.friends === 'offline' ? false : p.online })).sort((a, b) => Number(b.online) - Number(a.online) || a.ago - b.ago);
    if (!friends.length) out.push(part(kit, 'v2-friends-empty', x, 450, rowW, 240, (g, PW) => {
      wrapped(g, 'Find your workout crew', PW / 2, 80, PW - 20, wide ? 34 : H3);
      wrapped(g, 'Add friends to get started.', PW / 2, wide ? 180 : 150, PW - 20, 30, { color: palette.mutedText, weight: 400 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    // Three 114-tall rows: name + status keep 24px inside the row background; JOIN targets 47px apart.
    const rowH = 114, pitch = 122, { top, h } = COMMUNITY_VIEW.friends, visible = 3, joinW = 84;
    const limit = Math.max(0, friends.length - visible);
    homeV2State.friendsOffset = Math.max(0, Math.min(limit, homeV2State.friendsOffset));
    const offset = homeV2State.friendsOffset, moving = [];
    const viewport = [{ x: x - rowW / 2, y: top, w: rowW, h }];
    const rowY = (i, value) => top + rowH / 2 + (i - value) * pitch;
    const motion = scrollMotion(ctx.menu, offset, limit, n => { homeV2State.friendsOffset = n; }, (value, busy) => {
      moving.forEach(({ place, i, dx = 0 }) => place(x + dx, rowY(i, value), busy));
    });
    const joinDX = rowW / 2 - INNER - joinW / 2;
    friends.forEach((p, i) => {
      const y = rowY(i, offset);
      const friend = part(kit, `v2-friend-${p.id}`, x, y, rowW, rowH, (g, RW, RH) => {
        rowBackground(g, RW, RH);
        const max = (p.online ? RW - INNER - joinW - 12 : RW - INNER) - 76;
        avatar(g, p.name, 44, RH / 2, 20);
        text(g, clipped(g, p.name, max, 30), 76, 50, { size: 30 });
        const status = p.online ? p.activity : p.ago < 60 ? 'Just now' : p.ago < 1440 ? `${Math.floor(p.ago / 60)}h ago` : '1 day ago';
        text(g, clipped(g, status, max, TEXT_MIN), 76, 83, { size: TEXT_MIN, color: palette.mutedText });
        g.beginPath(); g.arc(58, RH / 2 + 15, 6, 0, Math.PI * 2); g.fillStyle = p.online ? palette.highlight : palette.disabled; g.fill();
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
      out.push(friend); moving.push({ place: movingPart(ctx, friend, viewport), i });
      if (p.online) {
        const join = part(kit, `v2-join-${p.id}`, x + joinDX, y, joinW, TARGET_MIN, (g, JW, JH) => {
          rr(g, 1.5, (JH - 46) / 2, JW - 3, 46, 23); g.fillStyle = palette.rowFill; g.fill();
          g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke();
          text(g, 'JOIN', JW / 2, JH / 2 + 9, { size: TEXT_MIN, align: 'center', color: palette.highlight, max: JW - 14 });
        }, () => { homeV2State.joined = p.id; enter(nav, 'lobby'); }, { kind: 'plate', noMat: true, depth: 1.69 });
        out.push(join); moving.push({ place: movingPart(ctx, join, viewport), i, dx: joinDX });
      }
    });
    motion.arrows = [chevron(ctx, 'v2-friends-up', x - 50, arrowsY, 'up', false, () => motion.move(-1)),
      chevron(ctx, 'v2-friends-down', x + 50, arrowsY, 'down', false, () => motion.move(1))];
    out.push(...motion.arrows); motion.paint();
  } else {
    // Wide (312 rows): one entry fills the window (art top-right, lead/title full width, reactions
    // at the foot). Narrow (552 rows): art left of the copy, two entries per page.
    const { top, h } = COMMUNITY_VIEW.activity;
    const entryH = wide ? h : 206, pitch = wide ? h + 14 : 214, visible = wide ? 1 : 2;
    const limit = Math.max(0, activity.length - visible);
    homeV2State.activityOffset = Math.max(0, Math.min(limit, homeV2State.activityOffset));
    const offset = homeV2State.activityOffset, moving = [];
    const viewport = [{ x: x - rowW / 2, y: top, w: rowW, h }];
    const entryY = (i, value) => top + entryH / 2 + (i - value) * pitch;
    const motion = scrollMotion(ctx.menu, offset, limit, n => { homeV2State.activityOffset = n; }, (value, busy) => {
      moving.forEach(({ place, i, dx = 0, dy = 0 }) => place(x + dx, entryY(i, value) + dy, busy));
    });
    const art = { dx: wide ? rowW / 2 - INNER - TARGET_MIN / 2 : INNER + TARGET_MIN / 2 - rowW / 2, dy: INNER + TARGET_MIN / 2 - entryH / 2 };
    const reactY = (wide ? entryH - INNER - TARGET_MIN / 2 : 167.5) - entryH / 2;
    const reactX = k => (wide ? rowW / 2 + (k - 1) * 100 : 160.5 + k * 100) - rowW / 2;
    activity.forEach((a, i) => {
      const y = entryY(i, offset), event = homeV2ActivityEvent(a);
      const p = catalog.find(p => p.name === a.title) || playlistFor(0, i);
      const earned = event === 'Achievement earned';
      const entry = part(kit, `v2-activity-${i}`, x, y, rowW, entryH, (g, EW, EH) => {
        rowBackground(g, EW, EH);
        const lead = event === 'New High Score' ? 'New High Score on' : event === 'Finished playlist' ? 'Finished' : event;
        const title = earned ? 'First Steps' : a.title;
        if (wide) {
          avatar(g, a.name, 42, 48, 18); text(g, clipped(g, a.name, EW - INNER - TARGET_MIN - 12 - 70, 30), 70, 58, { size: 30 });
          text(g, lead, INNER, 176, { size: TEXT_MIN, color: palette.mutedText, weight: 400, max: EW - INNER * 2 });
          wrapLines(g, title, EW - INNER * 2, { size: 30, weight: 700 }).slice(0, 2).forEach((line, n) =>
            text(g, line, INNER, 222 + n * 38, { size: 30, max: EW - INNER * 2 }));
        } else {
          avatar(g, a.name, 141, 42, 18); text(g, clipped(g, a.name, EW - INNER - 169, 30), 169, 52, { size: 30 });
          text(g, lead, 123, 88, { size: TEXT_MIN, color: palette.mutedText, weight: 400, max: EW - INNER - 123 });
          text(g, clipped(g, title, EW - INNER - 123, TEXT_MIN), 123, 120, { size: TEXT_MIN });
        }
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
      out.push(entry); moving.push({ place: movingPart(ctx, entry, viewport), i });
      const artPart = part(kit, earned ? `v2-activity-achievement-${i}` : `v2-activity-cover-${i}`, x + art.dx, y + art.dy, TARGET_MIN, TARGET_MIN,
        (g, W, H) => {
          if (earned) {
            rr(g, 0, 0, W, H, 14); g.fillStyle = palette.avatarFill; g.fill();
            reactionIcon(g, '★', W / 2, H / 2, palette.highlight);
          } else coverRect(g, cover(p.cover), 0, 0, W, H, 14);
        },
        () => {
          if (earned) {
            homeV2State.panel = 'settings';
            nav.go('home-v2-achievements', { achievementId: a.achievement, animateAchievement: true, from: 'home-v2', fromParams: { panel: 'home' } });
          } else nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: 'home' } });
        }, { kind: 'plate', noMat: true, depth: 1.7 });
      out.push(artPart); moving.push({ place: movingPart(ctx, artPart, viewport), i, dx: art.dx, dy: art.dy });
      ['heart', 'applause', 'fire'].forEach((type, k) => {
        const key = `${i}-${type}`, label = type === 'heart' ? '♥' : type === 'applause' ? '👏' : '🔥';
        const reaction = part(kit, `v2-react-${i}-${type}`, x + reactX(k), y + reactY, TARGET_MIN, TARGET_MIN, (g, W, H) => {
          const ink = homeV2State.reacted.has(key) ? palette.highlight : palette.text;
          reactionIcon(g, label, W / 2 - 16, H / 2, type === 'heart' ? palette.heart : ink);
          text(g, String(homeV2State.reactions[i][type]), W / 2 + 2, H / 2 + 9, { size: TEXT_MIN, color: ink });
        }, () => {
          if (homeV2State.reacted.has(key)) { homeV2State.reacted.delete(key); homeV2State.reactions[i][type]--; }
          else { homeV2State.reacted.add(key); homeV2State.reactions[i][type]++; }
          nav.refresh();
        }, { kind: 'plate', noMat: true, depth: 1.69 });
        out.push(reaction); moving.push({ place: movingPart(ctx, reaction, viewport), i, dx: reactX(k), dy: reactY });
      });
    });
    motion.arrows = [chevron(ctx, 'v2-activity-up', x - 50, arrowsY, 'up', false, () => motion.move(-1)),
      chevron(ctx, 'v2-activity-down', x + 50, arrowsY, 'down', false, () => motion.move(1))];
    out.push(...motion.arrows); motion.paint();
  }
  return out;
}
// Settings: H2 title with Up/Down beside it, then five visible rows of 75px buttons, 25px apart
// (two columns wide, one narrow) scrolling through all thirteen entries.
function settings(ctx, narrow) {
  const { kit, nav, menu } = ctx;
  const width = narrow ? 600 : 760, inner = width - INNER * 2, cols = narrow ? 1 : 2;
  const headY = 198 + INNER + TARGET_MIN / 2;
  const out = [part(kit, 'v2-settings', 800, 523, width, 650, (g) => text(g, 'Settings', INNER, headY - 198 + 16, { size: H2 }))];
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
  const cell = (inner - TARGET_GAP * (cols - 1)) / cols, pitch = TARGET_MIN + TARGET_GAP, visible = 5;
  const top = headY + TARGET_MIN / 2 + TARGET_GAP, rowsN = Math.ceil(entries.length / cols);
  const limit = Math.max(0, rowsN - visible);
  homeV2State.settingsOffset = Math.max(0, Math.min(limit, homeV2State.settingsOffset ?? 0));
  const viewport = [{ x: 800 - inner / 2, y: top, w: inner, h: visible * pitch - TARGET_GAP }];
  const size = Math.min(...entries.map(([, label]) => fitSize(label, cell - 36, BODY)));
  const moving = [];
  const motion = scrollMotion(menu, homeV2State.settingsOffset, limit, n => { homeV2State.settingsOffset = n; }, (value, busy) => {
    moving.forEach(({ place, x, row }) => place(x, top + TARGET_MIN / 2 + (row - value) * pitch, busy));
  });
  entries.forEach(([id, label, on], i) => {
    const row = Math.floor(i / cols), x = 800 - inner / 2 + cell / 2 + (i % cols) * (cell + TARGET_GAP);
    const it = part(kit, `v2-settings-${id}`, x, top + TARGET_MIN / 2 + (row - homeV2State.settingsOffset) * pitch, cell, TARGET_MIN, (g, W, H) => {
      rowBackground(g, W, H);
      text(g, label, W / 2, H / 2 + size * 0.36, { size, align: 'center', max: W - 24 });
    }, on, { kind: 'plate', noMat: true, depth: 1.69 });
    out.push(it); moving.push({ place: movingPart(ctx, it, viewport), x, row });
  });
  const ax = 800 + inner / 2 - TARGET_MIN / 2;
  motion.arrows = [chevron(ctx, 'v2-settings-up', ax - TARGET_MIN - TARGET_GAP, headY, 'up', false, () => motion.move(-1)),
    chevron(ctx, 'v2-settings-down', ax, headY, 'down', false, () => motion.move(1))];
  out.push(...motion.arrows); motion.paint();
  return out;
}
const modeIcon = menu => menu.xr.active ? 'exitvr' : state.input === 'vr' ? 'headset' : 'fullscreen';
// Bottom navigation (Derrick Dec 6 00:30, minimums 00:40; comparison 08:46). Two options, chosen in
// Demo → Navigation: A = Home · Search · Library · Settings · More (More: Create, Recordings, Lobby);
// B = Home · Search · Recordings · Settings · More (More: Library, Create, Lobby). Five labelled items
// at H3 (40) do not fit the 760 bar, so the bar widens (as Pause went to 900) to the width the longer
// option needs, and BOTH options use that same width: 960 wide (VR and flat). Phones use the largest
// label size >= TEXT_MIN that fits; at 25 the five items need ~610, so the phone bar is ~610 wide.
// Targets >= 75x75, >= 25px apart. See docs/create-recordings-proposal.md.
const item = ([key, label, icon]) => ({ key, label, icon });
export const NAV_OPTIONS = {
  a: { label: 'Nav A', items: [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library'], ['settings', 'Settings', 'settings'], ['more', 'More', 'more']].map(item),
    more: [['create', 'Create', 'create'], ['recordings', 'Recordings', 'record'], ['lobby', 'Lobby', 'friends']].map(item) },
  b: { label: 'Nav B', items: [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['recordings', 'Recordings', 'record'], ['settings', 'Settings', 'settings'], ['more', 'More', 'more']].map(item),
    more: [['library', 'Library', 'library'], ['create', 'Create', 'create'], ['lobby', 'Lobby', 'friends']].map(item) },
};
const navOption = () => NAV_OPTIONS[homeV2State.navOption] ?? NAV_OPTIONS.a;
/** The current option's More contents (exported for E2E/shots). */
export const navMore = () => navOption().more;
const moreKeys = () => new Set(navMore().map(i => i.key));
const NAV_LABEL = { wide: H3, narrow: TEXT_MIN };
// Phones drop the label padding so five items at TEXT_MIN need only ~610 (the 600 panel still fills >= 90%).
const NAV_PAD = { wide: 16, narrow: 0 };
function navIcon(g, icon, cx, cy, ink) {
  g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
  if (icon === 'home') {
    g.beginPath(); g.moveTo(cx - 12, cy); g.lineTo(cx, cy - 11); g.lineTo(cx + 12, cy);
    g.moveTo(cx - 9, cy - 2); g.lineTo(cx - 9, cy + 11); g.lineTo(cx + 9, cy + 11); g.lineTo(cx + 9, cy - 2); g.stroke();
  } else if (icon === 'more') { for (const dx of [-10, 0, 10]) { g.beginPath(); g.arc(cx + dx, cy, 3.2, 0, Math.PI * 2); g.fill(); } }
  else if (icon === 'create') {
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx + 6, cy); g.moveTo(cx, cy - 6); g.lineTo(cx, cy + 6); g.stroke();
  } else if (icon === 'record') {
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
  } else glyph(g, icon, cx, cy, 12, ink);
  g.restore();
}
let measureCanvas = null;
function labelWidth(label, size) {
  measureCanvas ??= document.createElement('canvas').getContext('2d');
  measureCanvas.font = `700 ${size}px ${FONT}`;
  return measureCanvas.measureText(label).width;
}
/** Each item is its label plus padding (never under TARGET_MIN), TARGET_GAP apart; spare width is shared.
 * The bar width is the same for both options: the longer option's need at the label size, rounded to 20. */
export function navLayout(narrow) {
  const pad = narrow ? NAV_PAD.narrow : NAV_PAD.wide;
  const widthsAt = (items, size) => items.map(i => Math.max(TARGET_MIN, Math.ceil(labelWidth(i.label, size)) + pad));
  const need = (items, size) => widthsAt(items, size).reduce((a, w) => a + w, 0) + TARGET_GAP * (items.length - 1);
  const needAll = size => Math.max(...Object.values(NAV_OPTIONS).map(o => need(o.items, size)));
  let size = NAV_LABEL.wide;
  // Phones: the 600 column first; step the label down (never below TEXT_MIN) until the longer option fits.
  if (narrow) while (size > NAV_LABEL.narrow && needAll(size) > 600 - INNER * 2) size--;
  const W = narrow ? Math.max(600, Math.ceil(needAll(size) + INNER * 2)) : Math.max(760, Math.ceil((needAll(size) + INNER * 2) / 20) * 20), inner = W - INNER * 2;
  const NAV_ITEMS = navOption().items, widths = widthsAt(NAV_ITEMS, size);
  const spare = inner - widths.reduce((a, w) => a + w, 0) - TARGET_GAP * (NAV_ITEMS.length - 1);
  const items = []; let x = 800 - inner / 2;
  NAV_ITEMS.forEach((item, i) => {
    const w = widths[i] + spare / NAV_ITEMS.length;
    items.push({ ...item, x: x + w / 2, w }); x += w + TARGET_GAP;
  });
  return { W, size, gap: TARGET_GAP, items };
}
const more = { parts: [], muted: [] };
function closeMore(menu) {
  for (const it of more.parts) if (it.alive && !it.removing) runtimeKit?.remove(it);
  for (const t of more.muted) if (menu.hands.targets.includes(t)) t.disabled = false;
  more.parts = []; more.muted = [];
}
let runtimeKit = null;
const moreOpen = () => more.parts.some(it => it.alive && !it.removing);
function openMore(ctx, anchor, narrow, onPick) {
  const { kit, menu } = ctx; runtimeKit = kit;
  closeMore(menu);
  const NAV_MORE = navMore(), barW = navLayout(narrow).W;
  const w = 380, h = INNER * 2 + NAV_MORE.length * TARGET_MIN + (NAV_MORE.length - 1) * TARGET_GAP;
  const barTop = (narrow ? MOBILE_SECTIONS.footerY : 915) - 62;
  const x = Math.min(anchor.x, 800 + barW / 2 - w / 2), y = barTop - 20 - h / 2;
  const front = it => { for (const m of it.mats) { m.depthTest = false; m.depthWrite = false; m.update(); } return it; };
  const box = front(part(kit, 'v2-more-menu', x, y, w, h, undefined, undefined, { depth: 1.3, order: 480 }));
  const rows = NAV_MORE.map(({ key, label, icon }, i) => front(part(kit, `v2-more-${key}`, x, y - h / 2 + INNER + TARGET_MIN / 2 + i * (TARGET_MIN + TARGET_GAP), w - INNER * 2, TARGET_MIN, (g, W, H) => {
    const on = homeV2State.panel === key, ink = on ? palette.highlight : palette.text;
    rowBackground(g, W, H);
    if (on) { g.beginPath(); g.roundRect(1.5, 1.5, W - 3, H - 3, 13); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
    navIcon(g, icon, 46, H / 2, ink);
    text(g, label, 82, H / 2 + H3 * 0.36, { size: H3, color: ink, max: W - 100 });
  }, () => { closeMore(menu); onPick(key); }, { kind: 'plate', noMat: true, depth: 1.25, order: 490 })));
  more.parts = [box, ...rows];
  const own = new Set([...rows.map(r => r.id), anchor.id]);
  more.muted = menu.hands.targets.filter(t => !t.disabled && !own.has(t.name));
  for (const t of more.muted) t.disabled = true;
  kit.reveal(more.parts, { delay: 0 });
}
function navBar(ctx, narrow, navigation) {
  const { kit } = ctx, y = narrow ? MOBILE_SECTIONS.footerY : 915, { W, size, items } = navLayout(narrow);
  const selected = key => navigation.selected === key || (key === 'more' && moreKeys().has(navigation.selected));
  const out = [part(kit, 'v2-nav-bg', 800, y, W, 124)];
  for (const item of items) {
    const it = part(kit, `v2-nav-${item.key}`, item.x, y, item.w, 92, (g, PW) => {
      const ink = selected(item.key) || (item.key === 'more' && moreOpen()) ? palette.highlight : palette.text;
      navIcon(g, item.icon, PW / 2, 24, ink);
      // Baseline keeps descenders (Settings) >= 24px inside the bar's coloured inner edge.
      text(g, item.label, PW / 2, 73, { size, align: 'center', color: ink });
    }, () => {
      if (item.key !== 'more') { closeMore(ctx.menu); navigation.onSelect(item.key); return; }
      if (moreOpen()) closeMore(ctx.menu); else openMore(ctx, it, narrow, navigation.onSelect);
      it.redraw();
    }, { kind: 'plate', noMat: true, depth: 1.7 });
    out.push(it);
  }
  return out;
}
/** Shared header (kit) plus the review's seven-section footer, fed with review-local copy and actions. */
export function buildHomeV2Bars(ctx) {
  const { nav, menu, kit } = ctx;
  const name = () => state.account === 'guest' ? 'Guest' : state.handle.split('#')[0];
  // Getters: the persistent bars redraw in place, so copy is read at draw time.
  const account = {
    get label() { return name(); },
    get initial() { return name().slice(0, 1).toUpperCase(); },
    get subLabel() { return state.account === 'guest' ? 'Login To Save Progress' : state.account === 'premium' ? 'Pro Athlete' : 'Free Athlete'; },
    onSelect: () => nav.go(state.account === 'guest' ? 'signin' : 'account', { from: nav.current || 'home-v2', fromParams: { ...nav.params } }),
  };
  const openSettings = route => { homeV2State.panel = 'settings'; nav.go(route, { from: 'home-v2', fromParams: { panel: 'settings' } }); };
  const utilities = [
    { id: 'mode', icon: modeIcon(menu), onSelect: () => {
      const action = menu.xr.active ? menu.xr.exit() : state.input === 'vr' ? menu.xr.enter()
        : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      action.catch(() => {});
    } },
    { id: 'calibrate', icon: 'calibrate', tip: 'Recalibrate', onSelect: () => openSettings('home-v2-calibration') },
    { id: 'sound', icon: 'volume', onSelect: () => openSettings('home-v2-audio') },
  ];
  const narrow = isNarrow(menu);
  const navigation = { selected: homeV2State.panel, onSelect: key => {
    if (key === 'create' || key === 'recordings') { homeV2State.panel = key; nav.go(`home-v2-${key}`, { panel: key }); }
    else enter(nav, key);
  } };
  const header = kitHeader(ctx, narrow, { account, utilities });
  // Kit gap: the shared header draws its account label at BODY on a 102-tall bar, so its ink sits
  // 22px from the bar edge. Same avatar/copy, metrics that keep >= 24px padding and >= 25px text.
  const topBar = header.find(it => it.key === 'v2-top-bar');
  if (topBar) topBar.redraw((g, W, H) => {
    g.beginPath(); g.arc(47, H / 2, 23, 0, Math.PI * 2); g.fillStyle = palette.avatarFill; g.fill();
    text(g, account.initial, 47, H / 2 + 12, { size: 33, align: 'center' });
    // Name 30 (cap top >= 24 from the bar edge), status 25; underscore/descenders clear the status line.
    text(g, clipped(g, account.label, W - 92, 30), 84, 46, { size: 30, max: W - 92 });
    text(g, clipped(g, account.subLabel, W - 92, TEXT_MIN), 84, 73, { size: TEXT_MIN, color: palette.highlight, max: W - 92 });
  });
  // The Recalibrate tooltip needs a wider plate than the kit's 180 default for its 25px label.
  const calibrate = header.find(it => it.key === 'v2-utility-calibrate');
  if (calibrate) hoverTip(kit, calibrate, 'Recalibrate', { width: 240 });
  const bars = [...header, ...navBar(ctx, narrow, navigation)];
  return Object.assign(bars, {
    // Only existing IDs change ink/actions; original targets, tips and geometry stay fixed.
    update(patch = {}) {
      if (Object.hasOwn(patch, 'selected')) navigation.selected = patch.selected;
      for (const utility of patch.utilities ?? []) {
        const live = utilities.find(item => item.id === utility.id);
        if (live && Object.hasOwn(utility, 'icon')) live.icon = utility.icon;
      }
      for (const item of bars) if (item.alive && !item.removing) item.redraw();
    },
  });
}
/** Redraw the persistent shared bars in place for the current panel, input and XR mode. */
export function refreshHomeV2Bars(bars, { menu }) {
  if (!moreOpen()) {
    for (const t of more.muted) if (menu.hands.targets.includes(t)) t.disabled = false;
    more.parts = []; more.muted = [];
  }
  bars.update({ selected: homeV2State.panel, utilities: [{ id: 'mode', icon: modeIcon(menu) }] });
}
function build(ctx) {
  scrollMotions.clear(); scrollParts.clear(); workoutRowMotion = null;
  resetCamera(); pointsPart = null;
  const { kit, nav, menu, params } = ctx;
  const narrow = isNarrow(menu);
  const panel = params.panel || homeV2State.panel; homeV2State.panel = panel;
  demo(ctx);
  // Standalone (non-shell) use builds the shared bars with the body; the shell keeps them persistent.
  const bars = ctx.sharedBars ? [] : buildHomeV2Bars(ctx);
  const out = bars.filter(it => !it.key?.startsWith('v2-nav-'));
  if (narrow && homeV2State.narrow === 'tabs' && panel === 'home') {
    // Common mobile panel switcher (v2-common): keys v2-tabs-bg / v2-tab-<key>.
    out.push(...panelSwitcher(ctx, { id: 'v2', selected: homeV2State.tab,
      tabs: [{ key: 'stats', label: 'Progress' }, { key: 'workouts', label: 'Workouts' }, { key: 'community', label: 'Community' }],
      onSelect: tab => { homeV2State.tab = tab; nav.refresh(); } }));
    // Each selected tab panel is the full NARROW.width (600) centre panel.
    if (homeV2State.tab === 'stats') out.push(...stats(ctx, 800, 600));
    else if (homeV2State.tab === 'community') out.push(...community(ctx, 800, 600));
    else out.push(...workouts(ctx, true, panel === 'library'));
  } else if (panel === 'home') out.push(...stats(ctx), ...workouts(ctx, false), ...community(ctx));
  else if (panel === 'library') out.push(...workouts(ctx, narrow, true));
  else if (panel === 'settings') out.push(...settings(ctx, narrow));
  else if (panel === 'search') out.push(...buildSearchV2(ctx, narrow));
  else out.push(...buildComingSoon({ ...ctx, title: 'Lobby', name: `v2-${panel}`, x: 800, y: 523, w: narrow ? 600 : 760, h: 650, showBack: false, from: 'home-v2' }));
  out.push(...bars.filter(it => it.key?.startsWith('v2-nav-')));
  return out;
}
export const homeV2Screens = { 'home-v2': { build, back: () => ['home-v2', { panel: 'home' }], strip: false } };
function resetCamera() {
  if (!runtime) return;
  // Flat zoom belongs to the continuous fit framing (framing-fit.js); only pose is restored here.
  runtime.menu.context.camera.setPosition(runtime.position);
  runtime.menu.context.camera.setRotation(runtime.rotation);
}
/** Camera comparison uses a preview body position; it does not claim webcam tracking. */
export function attachHomeV2(menu, nav) {
  const camera = menu.context.camera;
  runtime = { menu, nav, position: camera.getPosition().clone(), rotation: camera.getRotation().clone(), active: false };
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
  };
  const onWheel = e => {
    if (nav.current !== 'home-v2' || homeV2State.view !== 'two-rows' || Math.abs(e.deltaY) < 10) return;
    if (![...scrollMotions].some(m => m !== workoutRowMotion && m.busy)) workoutRowMotion?.move(e.deltaY > 0 ? 1 : -1);
  };
  menu.app.on('update', tick); menu.canvas?.addEventListener('wheel', onWheel);
  uploaderIcon.addEventListener('load', () => { if (nav.current === 'home-v2') nav.refresh(); }, { once: true });
  return () => { menu.app.off('update', tick); menu.canvas?.removeEventListener('wheel', onWheel); resetCamera(); runtime = null; scrollMotions.clear(); scrollParts.clear(); workoutRowMotion = null; };
}
