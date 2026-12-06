import { rr, coverRect, palette, hoverTip, panelSwitcher, isNarrow, narrowFramedScreens,
  INNER, text, clipped, avatar, check, rowBackground, part, button, chevron as kitChevron, header as kitHeader,
  disableTarget, movingPart as kitMovingPart, scrollMotion as kitScrollMotion, glyph, FONT, MOBILE_SECTIONS,
  TEXT_MIN, BODY, H3, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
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
const modeIcon = menu => menu.xr.active ? 'exitvr' : state.input === 'vr' ? 'headset' : 'fullscreen';
// Bottom navigation (Derrick Dec 6 00:30): seven sections under the VR legibility minimums
// (labels >= 32 design px, targets >= 75x75, >= 25px apart). Seven labelled items cannot fit
// the 760 bar (Recordings alone is ~178px at 32px), so four direct items plus More, whose small
// themed menu lists Create, Recordings and Lobby. See docs/create-recordings-proposal.md.
const NAV_ITEMS = [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library'], ['settings', 'Settings', 'settings'], ['more', 'More', 'more']]
  .map(([key, label, icon]) => ({ key, label, icon }));
export const NAV_MORE = [['create', 'Create', 'create'], ['recordings', 'Recordings', 'record'], ['lobby', 'Lobby', 'friends']]
  .map(([key, label, icon]) => ({ key, label, icon }));
const MORE_KEYS = new Set(NAV_MORE.map(i => i.key));
// Brief floor (32) in VR/flat; the flat phone bar uses the 22px floor so five items keep 25px gaps.
const NAV_LABEL = { wide: 32, narrow: 22 };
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
/** Each item is its label plus 16px (never under TARGET_MIN), TARGET_GAP apart; spare width is shared. */
export function navLayout(narrow) {
  const W = narrow ? 600 : 760, inner = W - INNER * 2, size = narrow ? NAV_LABEL.narrow : NAV_LABEL.wide;
  const widths = NAV_ITEMS.map(i => Math.max(TARGET_MIN, Math.ceil(labelWidth(i.label, size)) + 16));
  const spare = inner - widths.reduce((a, w) => a + w, 0) - TARGET_GAP * (NAV_ITEMS.length - 1);
  const gap = spare >= 0 ? TARGET_GAP : Math.max(0, TARGET_GAP + spare / (NAV_ITEMS.length - 1));
  const items = []; let x = 800 - inner / 2;
  NAV_ITEMS.forEach((item, i) => {
    const w = widths[i] + Math.max(0, spare) / NAV_ITEMS.length;
    items.push({ ...item, x: x + w / 2, w }); x += w + gap;
  });
  return { W, size, gap, items };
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
  const w = 380, h = INNER * 2 + NAV_MORE.length * TARGET_MIN + (NAV_MORE.length - 1) * TARGET_GAP;
  const barTop = (narrow ? MOBILE_SECTIONS.footerY : 915) - 62;
  const x = Math.min(anchor.x, 800 + (narrow ? 300 : 380) - w / 2), y = barTop - 20 - h / 2;
  const front = it => { for (const m of it.mats) { m.depthTest = false; m.depthWrite = false; m.update(); } return it; };
  const box = front(part(kit, 'v2-more-menu', x, y, w, h, undefined, undefined, { depth: 1.3, order: 480 }));
  const rows = NAV_MORE.map(({ key, label, icon }, i) => front(part(kit, `v2-more-${key}`, x, y - h / 2 + INNER + TARGET_MIN / 2 + i * (TARGET_MIN + TARGET_GAP), w - INNER * 2, TARGET_MIN, (g, W, H) => {
    const on = homeV2State.panel === key, ink = on ? palette.highlight : palette.text;
    rowBackground(g, W, H);
    if (on) { g.beginPath(); g.roundRect(1.5, 1.5, W - 3, H - 3, 13); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
    navIcon(g, icon, 46, H / 2, ink);
    text(g, label, 82, H / 2 + BODY * 0.36, { size: BODY, color: ink, max: W - 100 });
  }, () => { closeMore(menu); onPick(key); }, { kind: 'plate', noMat: true, depth: 1.25, order: 490 })));
  more.parts = [box, ...rows];
  const own = new Set([...rows.map(r => r.id), anchor.id]);
  more.muted = menu.hands.targets.filter(t => !t.disabled && !own.has(t.name));
  for (const t of more.muted) t.disabled = true;
  kit.reveal(more.parts, { delay: 0 });
}
function navBar(ctx, narrow, navigation) {
  const { kit } = ctx, y = narrow ? MOBILE_SECTIONS.footerY : 915, { W, size, items } = navLayout(narrow);
  const selected = key => navigation.selected === key || (key === 'more' && MORE_KEYS.has(navigation.selected));
  const out = [part(kit, 'v2-nav-bg', 800, y, W, 124)];
  for (const item of items) {
    const it = part(kit, `v2-nav-${item.key}`, item.x, y, item.w, TARGET_MIN + 1, (g, PW) => {
      const ink = selected(item.key) || (item.key === 'more' && moreOpen()) ? palette.highlight : palette.text;
      navIcon(g, item.icon, PW / 2, 20, ink);
      text(g, item.label, PW / 2, size === NAV_LABEL.wide ? 64 : 62, { size, align: 'center', color: ink });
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
  const { nav, menu } = ctx;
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
  const bars = [...kitHeader(ctx, narrow, { account, utilities }), ...navBar(ctx, narrow, navigation)];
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
  out.push(...bars.filter(it => it.key?.startsWith('v2-nav-')));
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
