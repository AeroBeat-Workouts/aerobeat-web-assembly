import { rr, coverRect, palette, hoverTip, panelSwitcher, isNarrow, narrowFramedScreens, INNER, text, clipped, avatar,
  check, rowBackground, part, button, chevron as kitChevron, buildHomeV2Bars as kitBars, NAV_OPTIONS, disableTarget,
  movingPart as kitMovingPart, scrollMotion as kitScrollMotion, FONT, wrapLines, strokeWidth, scrollViewport } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, onTokens, CENTRE, SWITCHED, LAYOUT, PROFILE, LABEL_SM } from './tokens.js';
import { state, cover, PLAYLISTS, LIBRARY } from './data.js';
import { nextPlaylists } from './screens-next-home.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { buildComingSoon } from './coming-soon.js';
import { demoAction } from './demo-picker.js';
import { buildSearchV2, fitArrows, rowsThatFit, trackMover } from './screens-search-v2.js';

// All state here is review-local. No friend, ranking, goal or reaction service is called.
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
// The first three are the authored rows; a taller centre band (tablet portrait, VR) shows further rows so the
// list fills its panel (Derrick Dec 7 18:46 rule 5) instead of leaving the lower half empty.
const rows = ['For You', 'Popular', 'Newest', 'Top Rated', 'New To You', 'Athlete Favourites', 'Quick Workouts', 'Low Impact'];
const libraryRows = ['Saved workouts', 'Recently played', 'Your playlists', 'Favourites', 'Shared with you', 'Most played', 'Short sessions', 'Long sessions'];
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
// Live centre band (kit.layout.centre, src/tokens.js): Home panels were authored on the fixed 198–848 band.
// band() gives the panel top/height for this build (below the phone switcher when it shows) and dy, the shift
// applied to every authored y; panel content keeps its authored offsets inside the band.
let BAND_TOP = 198, BAND_H = 650, dy = 0;
const bandFor = switched => { const b = switched ? SWITCHED : CENTRE; BAND_TOP = b.top; BAND_H = b.bottom - b.top; dy = BAND_TOP - 198; };
const bandMid = () => BAND_TOP + BAND_H / 2;
// Host-owned scroll registries for the shared kit tween/crop (ticked by attachHomeV2).
const scrollMotions = new Set(), scrollParts = new Set();
/** True while any Home v2 row/feed tween runs (e2e waits on it before the next click). */
export const homeScrollBusy = () => [...scrollMotions].some(m => m.busy);
// it.scrollViewports: the live clip windows, for the e2e scroll probes (they read the real viewport, not constants).
const movingPart = (ctx, it, viewports) => trackMover(it, kitMovingPart(ctx, it, viewports, scrollParts), viewports);
// fitArrows (rule 5): chevrons are hidden whenever the list's items all fit.
const scrollMotion = (menu, initial, limit, commit, apply) => fitArrows(menu, kitScrollMotion(menu, initial, limit, commit, apply, scrollMotions));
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
let measureCanvas = null;
function labelWidth(label, size) {
  measureCanvas ??= document.createElement('canvas').getContext('2d');
  measureCanvas.font = `700 ${size}px ${FONT}`;
  return measureCanvas.measureText(label).width;
}
// Largest size in [preferred .. TEXT_MIN] at which a bold label fits maxW (never below TEXT_MIN); used
// to pick one shared labelSize for kit buttons before they draw.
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
  const out = [part(kit, 'v2-stats', x, bandMid(), W, BAND_H, (g) => {
    text(g, 'My Goal', cx, 72, { size: H2, align: 'center' });
    g.beginPath(); g.arc(cx, 205, 92, 0, Math.PI * 2); g.strokeStyle = palette.progressTrack; g.lineWidth = strokeWidth(14); g.stroke();
    if (done) { g.beginPath(); g.arc(cx, 205, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, done / goal)); g.strokeStyle = palette.highlight; g.lineCap = 'round'; g.stroke(); }
    text(g, String(done), cx - 46, 228, { size: 72, color: palette.highlight, align: 'center' });
    text(g, 'of', cx, 218, { size: TEXT_MIN, color: palette.mutedText, weight: 400, align: 'center' });
    text(g, String(goal), cx + 46, 228, { size: 72, align: 'center' });
    text(g, 'DAYS', cx, 268, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    text(g, 'LEVEL', cx - col, 370, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    text(g, String(guest ? 0 : homeV2State.level), cx - col, 430, { size: H2, align: 'center' });
    text(g, 'POINTS', cx + col, 370, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
    // Derrick Dec 8 item 7: every day marker (label and check) keeps the panel's INNER padding on any profile.
    const half = Math.max(...days.map(d => labelWidth(d, TEXT_MIN))) / 2, mark = Math.max(half, 16 + strokeWidth(2) / 2) + 2;
    days.forEach((day, i) => {
      const dx = INNER + mark + i * (W - 2 * (INNER + mark)) / 6;
      text(g, day, dx, 510, { size: TEXT_MIN, color: palette.mutedText, align: 'center' });
      check(g, dx, 555, !guest && i < done, 16);
    });
  })];
  // Hover plate is a live target: >= TARGET_MIN tall; number baseline matches LEVEL (design y 628).
  pointsPart = part(kit, 'v2-points', x - W / 2 + cx + col, 610 + dy, 150, 80, (g, PW) => text(g, compactPoints(n), PW / 2, 58, { size: H2, align: 'center', max: PW - 12 }), () => {}, { kind: 'plate', noMat: true, depth: 1.7 });
  hoverTip(kit, pointsPart, () => `${(state.account === 'guest' ? 0 : homeV2State.points).toLocaleString('en-US')} points`);
  out.push(pointsPart);
  return out;
}
function playlistFor(row, absoluteIndex) {
  if (row === 0 && absoluteIndex === 0) return catalog.find(p => p.id === 'next-for-you') || catalog[0];
  return catalog[(absoluteIndex + row * 3) % catalog.length];
}
let workoutRowMotion = null;
// Row arrows sit 48 inside the panel edges (the R2 positions on the authored 760/600 panels). The row window starts
// TARGET_GAP+1 past the arrow target plus CARD_GAP: the kit scrollViewport peek (kit 8c93bfb, CARD_GAP + 16) then
// shows 16 px of a hidden neighbour under the kit edge fade, inside the arrow clearance and never under the arrow.
// Derrick Dec 8 items 2/3: the column count follows the live panel width (more playlists on a wider panel, never
// bigger tiles); tiles are at least 1.3x as wide as tall and wide enough for a ~9-character name at TEXT_MIN.
let CARD_GAP; onTokens(() => { CARD_GAP = TARGET_GAP; }); // live profile gap (src/tokens.js)
export function workoutGeometry(narrow, two, width = narrow ? 600 : 760) {
  const arrowX = [800 - width / 2 + 48, 800 + width / 2 - 48], peek = CARD_GAP + 16;
  const left = arrowX[0] + TARGET_MIN / 2 + TARGET_GAP + 1 + CARD_GAP, right = arrowX[1] - TARGET_MIN / 2 - TARGET_GAP - 1 - CARD_GAP;
  const cardH = two ? 170 : 120, rowStep = two ? 290 : 210, viewW = right - left;
  const minW = Math.max(cardH * 1.3, TEXT_MIN * 9);
  const count = Math.max(1, Math.floor((viewW + CARD_GAP) / (minW + CARD_GAP)));
  const cardW = (viewW - (count - 1) * CARD_GAP) / count;
  return { arrowX, count, cardW, cardH, rowStep, step: cardW + CARD_GAP, firstLeft: left, viewW, peek };
}
/** Wide Home panel slots. Flat (Derrick Dec 8 item 2; kit 8c93bfb): kit.layout.columns places Progress · Workouts ·
 * Community across the live frame with layout.columnGutter between them (the same visible gap as the bars) and the
 * frame inset at both sides; the extra width goes to Workouts (more playlists per row), and the kit shrinks all three
 * proportionally when the frame is narrower than 360 + 760 + 360. VR keeps its authored projected placement. */
export function homeGroup(kit) {
  // kit.layout, not the token snapshot: a wider window at the same height changes only the layout width.
  const l = kit.layout, width = l.width;
  if (PROFILE === 'vr') return { width, slots: [{ x: 220, w: 360 }, { x: 800, w: 760 }, { x: 1380, w: 360 }] };
  return { width, slots: l.columns([360, Math.max(760, width - 2 * l.inset - 2 * l.columnGutter - 720), 360]) };
}
function workouts(ctx, narrow = false, library = false, width = narrow ? 600 : 760) {
  const { kit, nav, menu } = ctx;
  const out = [part(kit, 'v2-workouts', 800, bandMid(), width, BAND_H)];
  if (homeV2State.feed !== 'ready') {
    const title = { loading: 'Finding your next workout…', empty: 'Your next workout starts here', error: 'Workouts could not load' }[homeV2State.feed];
    // Live profile sizes (VR legibility, critic r1 129–131): title H2, subtitle BODY in the readable muted text colour,
    // Try again at a BODY label; the block sits in the middle of the live band.
    const sub = homeV2State.feed === 'empty' ? 'Explore Search or build your Library.' : homeV2State.feed === 'loading' ? 'This will only take a moment.' : 'Please try again.';
    out.push(part(kit, 'v2-feed-state', 800, bandMid() - 60, width, 300, (g, W) => {
      wrapped(g, title, W / 2, 110, W - 80, H2);
      wrapped(g, sub, W / 2, 110 + H2 * 1.25 * Math.min(2, wrapLines(g, title, W - 80, { size: H2, weight: 700 }).length) + BODY * 0.6, W - 80, BODY, { color: palette.text, weight: 400 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    if (homeV2State.feed === 'error') out.push(button(kit, 'v2-retry', 800, bandMid() + 90 + TARGET_MIN / 2, 320, TARGET_MIN, 'Try again', () => { homeV2State.feed = 'ready'; nav.refresh(); }, false, false, { labelSize: fitSize('Try again', 320 - 48, BODY) }));
    return out;
  }
  const two = homeV2State.view === 'two-rows';
  const { arrowX, count, cardW, cardH, rowStep: authoredStep, step, firstLeft, viewW, peek } = workoutGeometry(narrow, two, width);
  const total = Math.max(8, count * 2);
  out[0].columns = count; // e2e: the live column count
  const slots = [], rowParts = rows.map(() => []), motions = [];
  // Two-row view: as many of the three rows as fit the live band (rule 5); all three on a tall band, which then
  // needs no up/down chevrons (fitArrows hides them).
  const floor = BAND_TOP + BAND_H - INNER;
  // A band too short for the three authored rows (compact MOBILE frames, e.g. a 768x1024 tablet below the switcher)
  // scrolls them vertically with a tighter 190 pitch (title clear of the card above), so two rows still show.
  const compact = !two && 270 + dy + 2 * authoredStep + cardH > floor, rowStep = compact ? 190 : authoredStep;
  const cardBottom = s => 270 + dy + s * rowStep + cardH;
  // Three-row view: every whole row that fits the band (more than the authored three on a tall band). A band too
  // short for the three (compact MOBILE frames, e.g. a 768x1024 tablet) scrolls the rows like the two-row view.
  const vScroll = two || compact;
  const rowCount = vScroll ? 3 : rows.filter((_, s) => cardBottom(s) <= floor).length;
  const shown = !vScroll ? rowCount : cardBottom(2) <= floor ? 3 : Math.max(1, [0, 1, 2].filter(s => cardBottom(s) + TARGET_GAP + TARGET_MIN + 3 <= floor).length);
  const viewports = Array.from({ length: shown }, (_, s) => ({ x: firstLeft, y: 270 + dy + s * rowStep, w: viewW, h: cardH }));
  // Decorative windows including both peek bands (the movers' clip/visibility; a peeking tile is partial, so disabled).
  const peekViewports = viewports.map(v => ({ ...v, x: v.x - peek, w: v.w + 2 * peek }));
  let vertical = null;
  const updateSlots = () => {
    slots.forEach(({ title, arrows }, slot) => {
      const r = (vScroll ? homeV2State.firstRow : 0) + slot, m = motions[r];
      if (!vertical?.busy && title.rowIndex !== r) { title.redraw(); title.rowIndex = r; }
      arrows.forEach((it, i) => {
        const disabled = Boolean(vertical?.busy || m.busy || (i === 0 ? m.target === 0 : m.target === total - count));
        if (disableTarget(menu, it, disabled)) it.redraw();
      });
    });
    vertical?.arrows.forEach((it, i) => {
      const disabled = vertical.busy || motions.some(m => m.busy) || (i === 0 ? vertical.target === 0 : vertical.target >= vertical.limit());
      if (disableTarget(menu, it, disabled)) it.redraw();
    });
  };
  const renderRow = r => {
    const m = motions[r];
    const y = 270 + dy + (r - (vScroll ? vertical?.value ?? homeV2State.firstRow : 0)) * rowStep + cardH / 2;
    rowParts[r].forEach(({ place, absolute, it }) => {
      const x = firstLeft + cardW / 2 + (absolute - m.value) * step;
      place(x, y, Boolean(m.busy || vertical?.busy));
      // The mover repaints only when its crop window changes; the scrollViewport peek/fade also depends on the input
      // window, so repaint every visible tile that is not wholly inside it.
      if (!it.hidden && (x - cardW / 2 < firstLeft - 0.01 || x + cardW / 2 > firstLeft + viewW + 0.01)) it.redraw();
    });
  };
  for (let r = 0; r < rowCount; r++) {
    const offset = Math.max(0, Math.min(total - count, homeV2State.rowOffsets[r] ?? 0)); homeV2State.rowOffsets[r] = offset;
    motions[r] = scrollMotion(menu, offset, total - count, n => { homeV2State.rowOffsets[r] = n; }, () => { renderRow(r); updateSlots(); });
    for (let absolute = 0; absolute < total; absolute++) {
      const p = library ? LIBRARY[(absolute + r) % LIBRARY.length] : playlistFor(r, absolute);
      const drawCard = (g, W, H) => {
          // Derrick Dec 8 item 3: full-brightness artwork; a dark strip only behind the playlist name (fixed cover
          // scrim colour in every colour set, so the name reads on any cover).
          g.save(); rr(g, 0, 0, W, H, 15); g.clip();
          coverRect(g, cover(p.cover), 0, 0, W, H);
          const sc = palette.cover, strip = Math.max(44, TEXT_MIN * 2 + 8), size = fitSize(p.name, W - 24, BODY);
          g.fillStyle = sc.strip; g.fillRect(0, H - strip, W, strip);
          text(g, clipped(g, p.name, W - 24, size), 12, H - strip / 2 + size * 0.36, { size, color: sc.text });
          { const yes = state.account !== 'guest' && absolute % 3 === 0, cx = W - 22, cy = 22;
            g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fillStyle = sc.fill; g.globalAlpha = sc.alpha; g.fill(); g.globalAlpha = 1;
            g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.strokeStyle = yes ? sc.check : sc.checkOff; g.lineWidth = strokeWidth(2.4); g.stroke();
            if (yes) { g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx - 1.5, cy + 5); g.lineTo(cx + 7, cy - 6); g.stroke(); } }
          g.restore();
      };
      const it = kit.add({ kind: 'plate', noMat: true, name: `v2-card-${r}-${absolute}`, x: 800, y: 330 + dy, w: cardW, h: cardH, depth: 1.7,
        draw: drawCard, onSelect: () => nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: library ? 'library' : 'home' } }) });
      it.scrollList = 0; // card grid: horizontal per-row lists plus the vertical row list (e2e checks it separately)
      it.playlist = p; hoverCards.add(it);
      const place = movingPart(ctx, it, peekViewports), clipDraw = it.draw;
      // Kit scrollViewport on the row's content coordinates (tile k at k·step): clip to the input window plus the
      // peek bands where hidden tiles remain, fading only those edges. Mid vertical scroll (a tile between two row
      // windows) keeps the mover's multi-window clip.
      it.draw = (g, W, H, item) => {
        const left = item.x - W / 2, top = item.y - H / 2;
        const v = viewports.find(v => top >= v.y - 0.01 && top + H <= v.y + v.h + 0.01);
        if (!v) return clipDraw(g, W, H, item);
        scrollViewport(g, W, H, { x: v.x - left, y: v.y - top, w: v.w, h: v.h },
          { axis: 'x', offset: motions[r].value * step, contentSize: total * step - CARD_GAP, peek },
          gc => { gc.translate(absolute * step, top - v.y); drawCard(gc, W, H); });
      };
      out.push(it); rowParts[r].push({ absolute, place, it });
    }
  }
  playlistCard = { kit, part: kit.add({ kind: 'plate', name: 'v2-playlist-card', x: 800, y: 500, w: 400, h: 200, depth: 1.55, order: 500,
    noMat: true, hidden: true, panel: false, overlay: true, draw: drawPlaylistCard }), alpha: 0, source: null, at: null };
  viewports.forEach((v, slot) => {
    const title = part(kit, `v2-row-${slot}`, 800, 218 + dy + slot * rowStep + (rowStep - 20) / 2, width, rowStep - 20, g => {
      const r = (vScroll ? homeV2State.firstRow : 0) + slot;
      text(g, library ? libraryRows[r] : rows[r], firstLeft - (800 - width / 2), 36, { size: 34 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
    const arrows = [
      chevron(ctx, `v2-row-prev-${slot}`, arrowX[0], v.y + cardH / 2, 'left', false, () => motions[(vScroll ? homeV2State.firstRow : 0) + slot].move(-1)),
      chevron(ctx, `v2-row-next-${slot}`, arrowX[1], v.y + cardH / 2, 'right', false, () => motions[(vScroll ? homeV2State.firstRow : 0) + slot].move(1)),
    ];
    slots.push({ title, arrows }); out.push(title, ...arrows);
  });
  if (vScroll) {
    homeV2State.firstRow = Math.min(homeV2State.firstRow, 3 - shown);
    vertical = scrollMotion(menu, homeV2State.firstRow, 3 - shown, n => { homeV2State.firstRow = n; }, () => { for (let r = 0; r < rowCount; r++) renderRow(r); updateSlots(); });
    workoutRowMotion = vertical;
    // Below the last visible row, TARGET_GAP apart and clear of its cards.
    const y = 270 + dy + (shown - 1) * rowStep + cardH + TARGET_GAP + TARGET_MIN / 2 + 3;
    vertical.arrows = [chevron(ctx, 'v2-rows-up', 800 - 50, y, 'up', false, () => { if (!motions.some(m => m.busy)) vertical.move(-1); }),
      chevron(ctx, 'v2-rows-down', 800 + 50, y, 'down', false, () => { if (!motions.some(m => m.busy)) vertical.move(1); })];
    out.push(...vertical.arrows); vertical.paint();
  } else { for (let r = 0; r < rowCount; r++) renderRow(r); updateSlots(); }
  return out;
}
// Playlist hover card (Derrick Dec 8 item 8): pointer or VR-ray hover over a fully visible tile shows the playlist
// name, its song count and total length, then one row per song (name + length), ending '# more songs' when long.
// Kit tooltip colours (tooltipFill/Outline/Text) at the live profile's sizes; placed beside the tile (else below or
// above it) and clamped inside the frame. Informational only: no target, never part of the framing fit (order 500).
const hoverCards = new Set();
let playlistCard = null;
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
/** Hover-card copy for playlist p with at most maxRows song/more rows (exported for E2E). */
export function playlistCardLines(p, maxRows = 6) {
  const songs = p.songs ?? [], total = songs.reduce((a, s) => a + (s.sec ?? 0), 0);
  const fits = songs.length <= maxRows, shown = fits ? songs : songs.slice(0, Math.max(1, maxRows - 1));
  return { name: p.name, length: `${songs.length} songs · ${clock(total)}`, rows: shown.map(s => [s.title, s.length ?? clock(s.sec ?? 0)]),
    more: fits ? 0 : songs.length - shown.length };
}
const cardMetrics = () => ({ pad: INNER, nameH: Math.round(H3 * 1.3), subH: Math.round(LABEL_SM * 1.4) + 8, rowH: Math.round(LABEL_SM * 1.5) });
function drawPlaylistCard(g, W, H) {
  const lines = playlistCard?.lines;
  if (!lines) return;
  rr(g, 0, 0, W, H, 16); g.fillStyle = palette.tooltipFill; g.fill();
  const stroke = strokeWidth(2), m = cardMetrics(), inner = W - 2 * m.pad, ink = palette.tooltipText;
  rr(g, stroke / 2, stroke / 2, W - stroke, H - stroke, 15); g.strokeStyle = palette.tooltipOutline; g.lineWidth = stroke; g.stroke();
  text(g, clipped(g, lines.name, inner, H3), m.pad, m.pad + H3, { size: H3, color: ink });
  text(g, lines.length, m.pad, m.pad + m.nameH + LABEL_SM, { size: LABEL_SM, weight: 400, color: ink, max: inner });
  const rowY = k => m.pad + m.nameH + m.subH + k * m.rowH + LABEL_SM * 1.05;
  lines.rows.forEach(([title, length], k) => {
    const lw = labelWidth(length, LABEL_SM);
    text(g, clipped(g, title, inner - lw - 16, LABEL_SM), m.pad, rowY(k), { size: LABEL_SM, color: ink });
    text(g, length, W - m.pad, rowY(k), { size: LABEL_SM, align: 'right', color: ink });
  });
  if (lines.more) text(g, `${lines.more} more songs`, m.pad, rowY(lines.rows.length), { size: LABEL_SM, weight: 400, color: ink });
}
function updatePlaylistCard(now) {
  const card = playlistCard, it = card?.part;
  if (!it?.alive || it.removing) return;
  const dt = card.at === null ? 0 : Math.min(0.1, (now - card.at) / 1000); card.at = now;
  let src = null;
  for (const c of hoverCards) if (c.alive && !c.removing && !c.hidden && !c.disabled && c.show >= 0.99 && c.want === 1 && c.target?.hover && c.target?.live) { src = c; break; }
  if (src) {
    // Inside the kit frame and, flat, the camera's visible area (fit framing may zoom in past the frame edge).
    const L = card.kit.layout, menu = runtime.menu;
    let vx = Infinity, vy = Infinity;
    if (!menu.xr.active) {
      // framing-fit.js: fov = 2·atan(pxAt(1)·half), half = the visible design half-height.
      vy = Math.tan(menu.context.camera.camera.fov * Math.PI / 360) / menu.context.pxAt(1); vx = vy * innerWidth / Math.max(1, innerHeight);
    }
    const left = Math.max(L.left, 800 - vx) + INNER, right = Math.min(L.right, 800 + vx) - INNER;
    const top = Math.max(L.top, 500 - vy) + INNER, bottom = Math.min(L.bottom, 500 + vy) - INNER;
    const m = cardMetrics(), fixed = m.pad * 2 + m.nameH + m.subH;
    const maxRows = Math.max(2, Math.min(6, Math.floor((bottom - top - fixed) / m.rowH)));
    if (card.source !== src || card.maxRows !== maxRows) {
      card.source = src; card.maxRows = maxRows; card.lines = playlistCardLines(src.playlist, maxRows);
      const w = Math.min(right - left, Math.max(360, BODY * 16)), h = fixed + (card.lines.rows.length + (card.lines.more ? 1 : 0)) * m.rowH;
      it.w = w; it.h = h; it.plateSize = [w, h]; it.plate.setLocalScale(w, h, 1); it.redraw();
    }
    const w = it.w, h = it.h, gap = TARGET_GAP, half = { x: src.w / 2, y: src.h / 2 };
    let x = src.x + half.x + gap + w / 2, y = src.y;
    if (x + w / 2 > right) x = src.x - half.x - gap - w / 2;
    if (x - w / 2 < left) {
      // Neither side fits (phones): below the tile, else above it.
      x = src.x; y = src.y + half.y + gap + h / 2;
      if (y + h / 2 > bottom) y = src.y - half.y - gap - h / 2;
    }
    x = Math.max(left + w / 2, Math.min(right - w / 2, x)); y = Math.max(top + h / 2, Math.min(bottom - h / 2, y));
    it.x = x; it.y = y; it.base.copy(runtime.menu.context.worldAt(x, y, it.depth));
  }
  card.alpha = src ? Math.min(1, card.alpha + dt / 0.08) : Math.max(0, card.alpha - dt / 0.08);
  if (src && !dt) card.alpha = Math.max(card.alpha, 0.01);
  it.fade = card.alpha; it.hidden = card.alpha <= 0.001; it.root.enabled = !it.hidden && it.show > 0.001;
  it.root.setPosition(it.base);
  for (const mat of it.mats) mat.setParameter('uAlpha', card.alpha * Math.min(1, it.show * 1.4));
}
// Community scroll windows (also used by tools/shots.mjs): x = panel x - rowW/2, width rowW.
export const COMMUNITY_VIEW = { friends: { top: 316, h: 358 }, activity: { top: 312, h: 420 }, arrowsY: 796 };
/** The live clip windows for the current build (authored windows shifted onto the live band). */
// Rule 5 (Derrick Dec 7 18:46): the lists fill the panel down to the chevrons (as many whole rows as fit); when
// every item fits without them, the chevrons hide and the window runs to the panel's inner padding.
// count: items in the list; rowH/pitch: one item and its step. Wide Activity keeps its authored 420 entry.
export const communityView = ({ friends: nf = 5, activity: na = 5, narrow = false } = {}) => {
  const bottom = BAND_TOP + BAND_H, arrowsY = bottom - (848 - COMMUNITY_VIEW.arrowsY);
  const list = (top, n, rowH, pitch) => {
    const all = n * pitch - (pitch - rowH);
    if (all <= bottom - INNER - top + 0.5) return { top, h: Math.max(rowH, all), visible: n, scroll: false };
    const visible = rowsThatFit(arrowsY - TARGET_MIN / 2 - TARGET_GAP - top, pitch, pitch - rowH);
    return { top, h: visible * pitch - (pitch - rowH), visible, scroll: true };
  };
  const wideEntry = COMMUNITY_VIEW.activity.h;
  return { friends: list(COMMUNITY_VIEW.friends.top + dy, nf, 114, 122),
    activity: narrow ? list(COMMUNITY_VIEW.activity.top + dy, na, 206, 214) : list(COMMUNITY_VIEW.activity.top + dy, na, wideEntry, wideEntry + 14),
    arrowsY };
};
function community(ctx, x = 1380, W = 360) {
  const { kit, nav } = ctx, rowW = W - INNER * 2, wide = rowW < 400;
  const out = [part(kit, 'v2-community', x, bandMid(), W, BAND_H)];
  const friendsN = homeV2State.friends === 'empty' ? 0 : people.length;
  const view = communityView({ friends: friendsN, activity: activity.length, narrow: !wide });
  const tabW = (rowW - TARGET_GAP) / 2;
  for (const [i, tab] of ['friends', 'activity'].entries()) {
    const label = tab === 'friends' ? 'Friends' : 'Activity', on = homeV2State.community === tab;
    // Kit text-only tab (button tab=true) at the largest size <= H3 where "Activity" fits.
    out.push(button(kit, `v2-community-${tab}`, x + (i ? 1 : -1) * (tabW + TARGET_GAP) / 2, 262 + dy, tabW, TARGET_MIN, label,
      () => { homeV2State.community = tab; nav.refresh(); }, on, true, { labelSize: fitSize('Activity', tabW - 18, H3) }));
  }
  const arrowsY = view.arrowsY;
  if (homeV2State.community === 'friends') {
    const friends = homeV2State.friends === 'empty' ? [] : people.map(p => ({ ...p, online: homeV2State.friends === 'offline' ? false : p.online })).sort((a, b) => Number(b.online) - Number(a.online) || a.ago - b.ago);
    if (!friends.length) out.push(part(kit, 'v2-friends-empty', x, 450 + dy, rowW, 240, (g, PW) => {
      wrapped(g, 'Find your workout crew', PW / 2, 80, PW - 20, wide ? 34 : H3);
      wrapped(g, 'Add friends to get started.', PW / 2, wide ? 180 : 150, PW - 20, 30, { color: palette.mutedText, weight: 400 });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    // Three 114-tall rows: name + status keep 24px inside the row background; JOIN targets 47px apart.
    const rowH = 114, pitch = 122, { top, h, visible } = view.friends, joinW = 84;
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
        avatar(g, p.name, 44, RH / 2, Math.max(20, TEXT_MIN));
        text(g, clipped(g, p.name, max, 30), 76, 50, { size: 30 });
        const status = p.online ? p.activity : p.ago < 60 ? 'Just now' : p.ago < 1440 ? `${Math.floor(p.ago / 60)}h ago` : '1 day ago';
        text(g, clipped(g, status, max, TEXT_MIN), 76, 83, { size: TEXT_MIN, color: palette.mutedText });
        g.beginPath(); g.arc(58, RH / 2 + 15, 6, 0, Math.PI * 2); g.fillStyle = p.online ? palette.highlight : palette.disabled; g.fill();
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 });
      out.push(friend); moving.push({ place: movingPart(ctx, friend, viewport), i });
      if (p.online) {
        const join = part(kit, `v2-join-${p.id}`, x + joinDX, y, joinW, TARGET_MIN, (g, JW, JH) => {
          rr(g, 1.5, (JH - 46) / 2, JW - 3, 46, 23); g.fillStyle = palette.rowFill; g.fill();
          g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke();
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
    const { top, h, visible } = view.activity;
    const entryH = wide ? COMMUNITY_VIEW.activity.h : 206, pitch = entryH + (wide ? 14 : 8);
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
          avatar(g, a.name, 42, 48, Math.max(18, TEXT_MIN)); text(g, clipped(g, a.name, EW - INNER - TARGET_MIN - 12 - 70, 30), 70, 58, { size: 30 });
          // Lead at BODY and title at H2 (critic r1 132: the 420 entry read as large gaps around small copy); the
          // block sits between the name row and the reactions.
          // Each steps down only as far as needed to fit the row (never below TEXT_MIN), so nothing ellipsises.
          const room = EW - INNER * 2, fits = (str, sz, w) => { g.save(); g.font = `${w} ${sz}px ${FONT}`; const ok = g.measureText(str).width <= room; g.restore(); return ok; };
          let leadSize = BODY; while (leadSize > TEXT_MIN && !fits(lead, leadSize, 400)) leadSize--;
          let titleSize = H2; while (titleSize > 30 && !title.split(' ').every(w => fits(w, titleSize, 700))) titleSize--;
          text(g, lead, INNER, 150, { size: leadSize, color: palette.mutedText, weight: 400, max: room });
          wrapLines(g, title, room, { size: titleSize, weight: 700 }).slice(0, 2).forEach((line, n) =>
            text(g, line, INNER, 150 + titleSize + 18 + n * Math.round(titleSize * 1.25), { size: titleSize, max: room }));
        } else {
          avatar(g, a.name, 141, 42, Math.max(18, TEXT_MIN)); text(g, clipped(g, a.name, EW - INNER - 169, 30), 169, 52, { size: 30 });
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
// (two columns wide, one narrow) scrolling through all fourteen entries.
/** Extra Settings rows supplied by other review modules (e.g. Family for a parent with linked children).
 * provider(ctx) returns [[id, label, onSelect], ...]; rows appear first, before Audio. */
const settingsProviders = new Set();
export function registerSettingsEntries(provider) { settingsProviders.add(provider); return () => settingsProviders.delete(provider); }
function settings(ctx, narrow) {
  const { kit, nav, menu } = ctx;
  // The page spans the live centre width (kit.layout.centre: 760 flat, the wider centre in VR); columns of at least
  // 360 so wide VR pages use three columns instead of stretching two.
  const width = narrow ? 600 : CENTRE.w, inner = width - INNER * 2, cols = narrow ? 1 : Math.max(2, Math.floor((inner + TARGET_GAP) / (360 + TARGET_GAP)));
  const headY = BAND_TOP + INNER + TARGET_MIN / 2;
  const out = [part(kit, 'v2-settings', 800, bandMid(), width, BAND_H, (g) => text(g, 'Settings', INNER, headY - BAND_TOP + 16, { size: H2 }))];
  const open = route => { homeV2State.panel = 'settings'; nav.go(route, { from: 'home-v2', fromParams: { panel: 'settings' } }); };
  const entries = [
    ...[...settingsProviders].flatMap(provider => provider(ctx) ?? []),
    ['audio', 'Audio', () => open('home-v2-audio')],
    ['calibrate', 'Recalibrate', () => open('home-v2-calibration')],
    ['input', 'Input', () => open('settings-input')],
    ['theme', 'Theme', () => open('home-v2-theme')],
    ['avatar', 'Avatar', () => open('home-v2-avatar')],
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
  const cell = (inner - TARGET_GAP * (cols - 1)) / cols, pitch = TARGET_MIN + TARGET_GAP;
  // As many whole rows as the live band holds below the header (5 on the 650 band; more in VR's taller centre).
  const visible = Math.max(1, Math.floor((BAND_TOP + BAND_H - INNER - (headY + TARGET_MIN / 2 + TARGET_GAP) + TARGET_GAP) / pitch));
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
    const it = button(kit, `v2-settings-${id}`, x, top + TARGET_MIN / 2 + (row - homeV2State.settingsOffset) * pitch, cell, TARGET_MIN, label, on, false, false, { labelSize: size });
    out.push(it); moving.push({ place: movingPart(ctx, it, viewport), x, row });
  });
  const ax = 800 + inner / 2 - TARGET_MIN / 2;
  motion.arrows = [chevron(ctx, 'v2-settings-up', ax - TARGET_MIN - TARGET_GAP, headY, 'up', false, () => motion.move(-1)),
    chevron(ctx, 'v2-settings-down', ax, headY, 'down', false, () => motion.move(1))];
  out.push(...motion.arrows); motion.paint();
  return out;
}
const modeIcon = menu => menu.xr.active ? 'exitvr' : state.input === 'vr' ? 'headset' : 'fullscreen';
// Bottom navigation (Derrick Dec 6 00:30; comparison 08:46; Quest 3 review Dec 7 12:22 item 16): the kit's
// measured footer shows all seven sections (Home · Search · Library · Settings · Create · Recordings · Lobby)
// with no More menu whenever they fit at the profile's H3 label; More is only the kit's overflow fallback
// (phones). Wide asks for the approved 960 bar (VR uses its larger centre width). Demo → Navigation sets the order.
export { NAV_OPTIONS };
/** The current option's More contents (exported for E2E/shots). */
export const navMore = () => (NAV_OPTIONS[homeV2State.navOption] ?? NAV_OPTIONS.a).more;
/** The kit's shared Home v2 bars, fed with review-local copy and actions. */
export function buildHomeV2Bars(ctx) {
  const { nav, menu, kit } = ctx;
  const name = () => state.account === 'guest' ? 'Guest' : state.handle.split('#')[0];
  // Getters: the persistent bars redraw in place, so copy is read at draw time.
  const account = {
    get label() { return name(); },
    get initial() { return name().slice(0, 1).toUpperCase(); },
    get subLabel() { return state.account === 'guest' ? 'Log in to save' : state.account === 'premium' ? 'Pro Athlete' : 'Free Athlete'; },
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
  // Kit header (24px-inset account metrics, 360 two-line utility tip) and measured footer + More modal.
  return kitBars(ctx, { account, utilities, navOption: homeV2State.navOption,
    ...(narrow ? {} : { width: 960 }), selected: homeV2State.panel, onSelect: key => {
      if (key === 'create' || key === 'recordings') { homeV2State.panel = key; nav.go(`home-v2-${key}`, { panel: key }); }
      else enter(nav, key);
    } });
}
/** Redraw the persistent shared bars in place for the current panel, input and XR mode. */
export function refreshHomeV2Bars(bars, { menu }) {
  bars.update({ selected: homeV2State.panel, utilities: [{ id: 'mode', icon: modeIcon(menu) }] });
}
function build(ctx) {
  scrollMotions.clear(); scrollParts.clear(); hoverCards.clear(); workoutRowMotion = null; playlistCard = null;
  resetCamera(); pointsPart = null;
  const { kit, nav, menu, params } = ctx;
  const narrow = isNarrow(menu);
  const panel = params.panel || homeV2State.panel; homeV2State.panel = panel;
  demo(ctx);
  // Standalone (non-shell) use builds the shared bars with the body; the shell keeps them persistent.
  const bars = ctx.sharedBars ? [] : buildHomeV2Bars(ctx);
  const out = bars.filter(it => !it.key?.startsWith('v2-nav-'));
  bandFor(narrow && homeV2State.narrow === 'tabs' && panel === 'home');
  if (narrow && homeV2State.narrow === 'tabs' && panel === 'home') {
    // Common mobile panel switcher (v2-common): keys v2-tabs-bg / v2-tab-<key>.
    out.push(...panelSwitcher(ctx, { id: 'v2', selected: homeV2State.tab,
      tabs: [{ key: 'stats', label: 'Progress' }, { key: 'workouts', label: 'Workouts' }, { key: 'community', label: 'Community' }],
      onSelect: tab => { homeV2State.tab = tab; nav.refresh(); } }));
    // Each selected tab panel is the full NARROW.width (600) centre panel.
    if (homeV2State.tab === 'stats') out.push(...stats(ctx, 800, 600));
    else if (homeV2State.tab === 'community') out.push(...community(ctx, 800, 600));
    else out.push(...workouts(ctx, true, panel === 'library'));
  } else if (panel === 'home') {
    const g = homeGroup(kit), [left, centre, right] = g.slots; if (runtime) { runtime.builtWidth = g.width; runtime.kit = kit; }
    out.push(...stats(ctx, left.x, left.w), ...workouts(ctx, false, false, centre.w), ...community(ctx, right.x, right.w));
  }
  else if (panel === 'library') out.push(...workouts(ctx, narrow, true));
  else if (panel === 'settings') out.push(...settings(ctx, narrow));
  else if (panel === 'search') out.push(...buildSearchV2(ctx, narrow));
  else out.push(...buildComingSoon({ ...ctx, title: 'Lobby', name: `v2-${panel}`, x: 800, y: bandMid(), w: narrow ? 600 : CENTRE.w, h: BAND_H, showBack: false, from: 'home-v2' }));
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
      updatePlaylistCard(now);
    }
  };
  const onWheel = e => {
    if (nav.current !== 'home-v2' || homeV2State.view !== 'two-rows' || Math.abs(e.deltaY) < 10) return;
    if (![...scrollMotions].some(m => m !== workoutRowMotion && m.busy)) workoutRowMotion?.move(e.deltaY > 0 ? 1 : -1);
  };
  // Wide Home follows the live layout width (Derrick Dec 8 item 2). main.js rebuilds only when the profile tokens
  // change, and a wider window at the same height changes only kit.layout.width: rebuild Home after main's resize.
  let resizeTimer = 0;
  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => {
    const kit = runtime?.kit;
    if (nav.current === 'home-v2' && homeV2State.panel === 'home' && !menu.xr.active && kit && !isNarrow(menu) && runtime?.builtWidth !== kit.layout.width) nav.refresh();
  }, 220); };
  menu.app.on('update', tick); menu.canvas?.addEventListener('wheel', onWheel); addEventListener('resize', onResize);
  return () => { menu.app.off('update', tick); menu.canvas?.removeEventListener('wheel', onWheel); removeEventListener('resize', onResize); clearTimeout(resizeTimer); resetCamera(); runtime = null; scrollMotions.clear(); scrollParts.clear(); workoutRowMotion = null; };
}
