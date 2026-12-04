import { C, FONT, T, rr, glyph, coverRect } from './kit.js';
import { state, cover, PLAYLISTS, LIBRARY } from './data.js';
import { nextPlaylists } from './screens-next-home.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { buildComingSoon } from './coming-soon.js';
import { demoAction } from './demo-picker.js';

// All state here is review-local. No friend, ranking, goal or reaction service is called.
const CTA = C.sun, DARK = '#102C3C', MUTED = '#A6BAC6', WHITE = '#FFFFFF';
const uploaderIcon = new Image();
uploaderIcon.src = new URL('./art/beatsaver.png', import.meta.url).href;
export const homeV2State = {
  view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts',
  community: 'friends', feed: 'ready', friends: 'mixed', rowOffsets: [0, 0, 0],
  firstRow: 0, points: 12345, level: 12, completedDays: 3, joined: null,
  reacted: new Set(), reactions: [{ heart: 12, '100': 4, fire: 8 }, { heart: 5, '100': 2, fire: 3 }, { heart: 7, '100': 1, fire: 5 }],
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
const activity = [
  { name: 'Sam', title: 'Morning Mix', detail: 'Finished · 24 min' },
  { name: 'Rio', title: 'Cloud Steps', detail: 'New personal best' },
  { name: 'Juno', title: 'Night Lights', detail: 'Finished · 18 min' },
];
let runtime = null, pointsPart = null, pointsTip = null, pointsHovered = false;
const dark = (g, W, H) => { rr(g, 0, 0, W, H, 18); g.fillStyle = DARK; g.fill(); };
const text = (g, s, x, y, opt = {}) => T(g, s, x, y, { color: WHITE, ...opt });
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
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fillStyle = '#31596B'; g.fill();
  text(g, name.slice(0, 1).toUpperCase(), x, y + radius * 0.35, { size: radius, align: 'center' });
}
function check(g, x, y, yes, radius = 10) {
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.strokeStyle = yes ? CTA : '#708392'; g.lineWidth = 2; g.stroke();
  if (yes) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x - 1, y + 4); g.lineTo(x + 6, y - 5); g.stroke(); }
}
function part(kit, name, x, y, w, h, draw, onSelect, extra = {}) {
  return kit.add({ kind: 'panel', name, x, y, w, h, depth: 1.8, draw: (g, W, H, it) => { dark(g, W, H); draw?.(g, W, H, it); }, onSelect, ...extra });
}
function button(kit, name, x, y, w, h, label, onSelect, selected = false) {
  return part(kit, name, x, y, w, h, (g, W, H) => {
    if (selected) { rr(g, 3, 3, W - 6, H - 6, 13); g.strokeStyle = CTA; g.lineWidth = 2; g.stroke(); }
    text(g, label, W / 2, H / 2 + 6, { size: 18, align: 'center', color: selected ? CTA : WHITE, max: W - 18 });
  }, onSelect, { depth: 1.69 });
}
function enter(nav, panel = 'home') { homeV2State.panel = panel; nav.go('home-v2', { panel }); }
function demo({ kit, nav }) {
  const change = (name, label, fn, group) => demoAction({ kit, name, label, group, onSelect: () => { fn(); nav.refresh(); } });
  for (const view of ['three-rows', 'two-rows']) change(`v2-${view}`, view === 'three-rows' ? 'Three workout rows' : 'Two visible rows + scroll', () => { homeV2State.view = view; homeV2State.firstRow = 0; }, 'Home layout');
  for (const mode of ['pan', 'rotate', 'tabs']) change(`v2-narrow-${mode}`, `Narrow: ${mode === 'pan' ? 'camera pan' : mode === 'rotate' ? 'camera rotation' : 'panel tabs'}`, () => { homeV2State.narrow = mode; homeV2State.bodyX = 0; }, 'Narrow screen');
  for (const [name, x] of [['left', -1], ['centre', 0], ['right', 1]]) change(`v2-body-${name}`, `Body position: ${name}`, () => { homeV2State.bodyX = x; }, 'Narrow screen');
  for (const feed of ['ready', 'loading', 'empty', 'error']) change(`v2-feed-${feed}`, `Workouts: ${feed}`, () => { homeV2State.feed = feed; }, 'Workouts');
  for (const friends of ['mixed', 'offline', 'empty']) change(`v2-friends-${friends}`, `Friends: ${friends === 'mixed' ? 'online and offline' : friends}`, () => { homeV2State.friends = friends; }, 'Community');
  change('v2-goal-complete', 'Weekly goal reached', () => { homeV2State.completedDays = weeklyGoalState.days; }, 'Progress');
  change('v2-goal-start', 'New week', () => { homeV2State.completedDays = 0; }, 'Progress');
}
function header({ kit, nav, menu }, narrow) {
  const W = narrow ? 560 : 720, account = state.account;
  const name = account === 'guest' ? 'Guest' : state.handle.split('#')[0];
  const out = [part(kit, 'v2-top-bar', 800, 114, W, 102, (g, width) => {
    avatar(g, name, 40, 43, 23); text(g, name, 78, 40, { size: 23, max: width - 310 });
    text(g, account === 'guest' ? 'Login To Save Progress' : account === 'premium' ? 'Pro Athlete' : 'Free Athlete', 78, 70, { size: 16, color: CTA, max: width - 280 });
  }, account === 'guest' ? () => nav.go('signin', { from: 'home-v2' }) : () => nav.go('account', { from: 'home-v2' }))];
  const right = 800 + W / 2;
  const utilities = [
    ['fullscreen', 'fullscreen', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})],
    ['vr', menu.xr.active ? 'exitvr' : 'headset', () => (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch(() => {})],
    ['sound', 'volume', () => { state.sound = state.sound === false; nav.refresh(); }],
  ];
  utilities.forEach(([id, icon, on], i) => out.push(part(kit, `v2-utility-${id}`, right - 145 + i * 54, 114, 44, 52,
    (g, w, h) => {
      glyph(g, icon, w / 2, h / 2, 12, WHITE);
      if (id === 'sound' && state.sound === false) {
        g.beginPath(); g.moveTo(w / 2 - 12, h / 2 - 12); g.lineTo(w / 2 + 12, h / 2 + 12); g.strokeStyle = WHITE; g.lineWidth = 2; g.stroke();
      }
    }, on, { depth: 1.68 })));
  return out;
}
function stats({ kit, nav }, x = 220) {
  const guest = state.account === 'guest', done = guest ? 0 : homeV2State.completedDays;
  const goal = weeklyGoalState.days, n = guest ? 0 : homeV2State.points;
  const out = [part(kit, 'v2-stats', x, 523, 360, 610, (g) => {
    g.save(); g.translate(20, 0);
    text(g, 'My Goal', 160, 39, { size: 25, align: 'center' });
    g.beginPath(); g.arc(160, 182, 105, 0, Math.PI * 2); g.strokeStyle = '#385360'; g.lineWidth = 12; g.stroke();
    if (done) { g.beginPath(); g.arc(160, 182, 105, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, done / goal)); g.strokeStyle = CTA; g.lineCap = 'round'; g.stroke(); }
    text(g, String(done), 111, 193, { size: 76, color: CTA, align: 'center' });
    text(g, 'of', 163, 178, { size: 16, color: MUTED, weight: 400, align: 'center' });
    text(g, String(goal), 211, 193, { size: 76, align: 'center' });
    text(g, 'DAYS', 160, 232, { size: 18, color: MUTED, align: 'center' });
    text(g, 'LEVEL', 80, 330, { size: 16, color: MUTED, align: 'center' });
    text(g, String(guest ? 0 : homeV2State.level), 80, 383, { size: 43, align: 'center' });
    text(g, 'POINTS', 234, 330, { size: 16, color: MUTED, align: 'center' });
    ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach((day, i) => {
      const dx = 36 + i * 41;
      text(g, day, dx, 456, { size: 12, color: MUTED, align: 'center' });
      check(g, dx, 487, !guest && i < done, 13);
    });
    g.restore();
  })];
  pointsPart = part(kit, 'v2-points', x + 74, 579, 142, 70, (g, W) => text(g, compactPoints(n), W / 2, 47, { size: 39, align: 'center', max: W - 12 }), () => {}, { kind: 'plate', depth: 1.7 });
  pointsTip = part(kit, 'v2-points-full', x, 638, 274, 46, (g, W) => text(g, `${n.toLocaleString('en-US')} points`, W / 2, 29, { size: 19, align: 'center', max: W - 20 }), undefined, { kind: 'plate', depth: 1.65, hidden: true });
  pointsHovered = false;
  out.push(pointsPart, pointsTip, button(kit, 'v2-goal-edit', x, 789, 230, 48, 'Edit weekly goal', () => nav.go('weekly-goal', { edit: true, from: 'home-v2', fromParams: { panel: 'home' }, next: 'home-v2', nextParams: { panel: 'home' } })));
  return out;
}
function playlistFor(row, absoluteIndex) {
  if (row === 0 && absoluteIndex === 0) return catalog.find(p => p.id === 'next-for-you') || catalog[0];
  return catalog[(absoluteIndex + row * 3) % catalog.length];
}
function workouts(ctx, narrow = false, library = false) {
  const { kit, nav } = ctx, width = narrow ? 560 : 720, count = narrow ? 2 : 3;
  const cardW = narrow ? 205 : 188, total = 8, out = [];
  const visible = homeV2State.view === 'two-rows' ? [homeV2State.firstRow, homeV2State.firstRow + 1] : [0, 1, 2];
  if (homeV2State.feed !== 'ready') {
    const title = { loading: 'Finding your next workout…', empty: 'Your next workout starts here', error: 'Workouts could not load' }[homeV2State.feed];
    out.push(part(kit, 'v2-feed-state', 800, 490, width, 480, (g, W) => {
      text(g, title, W / 2, 210, { size: 27, align: 'center', max: W - 60 });
      text(g, homeV2State.feed === 'empty' ? 'Explore Search or build your Library.' : homeV2State.feed === 'loading' ? 'This will only take a moment.' : 'Please try again.', W / 2, 259, { size: 18, color: MUTED, align: 'center', max: W - 60 });
    }));
    if (homeV2State.feed === 'error') out.push(button(kit, 'v2-retry', 800, 600, 200, 52, 'Try again', () => { homeV2State.feed = 'ready'; nav.refresh(); }));
    return out;
  }
  visible.forEach((r, slot) => {
    const two = homeV2State.view === 'two-rows', h = two ? 280 : 190;
    const top = 218 + slot * (two ? 305 : 210), cardH = two ? 198 : 120;
    const offset = homeV2State.rowOffsets[r];
    out.push(part(kit, `v2-row-${r}`, 800, top + h / 2, width, h, (g) => text(g, library ? ['Saved workouts', 'Recently played', 'Your playlists'][r] : rows[r], 24, 32, { size: 23 })));
    const cardY = top + 52 + cardH / 2;
    out.push(button(kit, `v2-row-prev-${r}`, 800 - width / 2 + 27, cardY, 34, 70, '‹', () => { homeV2State.rowOffsets[r] = Math.max(0, offset - 1); nav.refresh(); }),
      button(kit, `v2-row-next-${r}`, 800 + width / 2 - 27, cardY, 34, 70, '›', () => { homeV2State.rowOffsets[r] = Math.min(total - count, offset + 1); nav.refresh(); }));
    for (let i = 0; i < count; i++) {
      const absolute = offset + i, p = library ? LIBRARY[(absolute + r) % LIBRARY.length] : playlistFor(r, absolute);
      const x = 800 + (i - (count - 1) / 2) * (narrow ? 222 : 210);
      out.push(kit.add({ kind: 'panel', name: `v2-card-${r}-${absolute}`, x, y: cardY, w: cardW, h: cardH, depth: 1.7,
        draw: (g, W, H) => {
          g.save(); rr(g, 0, 0, W, H, 15); g.clip();
          coverRect(g, cover(p.cover), 0, 0, W, H);
          g.fillStyle = 'rgba(0,12,25,0.43)'; g.fillRect(0, 0, W, H);
          const strip = Math.max(28, H / 5); g.fillStyle = 'rgba(26,38,49,0.96)'; g.fillRect(0, H - strip, W, strip);
          text(g, clipped(g, p.name, W - 24, 20), 12, H - strip - 15, { size: 20, max: W - 24 });
          const communityUpload = p.id.startsWith('next-public-') || p.source === 'community';
          const owner = p.id === 'next-for-you' ? 'AeroBeat' : p.owner;
          if (communityUpload && uploaderIcon.complete && uploaderIcon.naturalWidth) g.drawImage(uploaderIcon, 8, H - strip / 2 - 10, 20, 20);
          else avatar(g, owner, 18, H - strip / 2, 10);
          text(g, clipped(g, owner, W - 75, 13), 35, H - strip / 2 + 5, { size: 13, max: W - 75 });
          check(g, W - 19, H - strip / 2, state.account !== 'guest' && absolute % 3 === 0, 9);
          g.restore();
        }, onSelect: () => {
          // Existing preview handles only its own catalogs. Every selected card resolves to its actual object.
          nav.go(p.id.startsWith('next-') ? 'next-preview' : 'playlist', { id: p.id, from: 'home-v2', fromParams: { panel: library ? 'library' : 'home' } });
        } }));
    }
  });
  if (homeV2State.view === 'two-rows') {
    out.push(button(kit, 'v2-rows-up', 800 + width / 2 - 100, 186, 56, 38, '↑', () => { homeV2State.firstRow = 0; nav.refresh(); }, homeV2State.firstRow === 0),
      button(kit, 'v2-rows-down', 800 + width / 2 - 35, 186, 56, 38, '↓', () => { homeV2State.firstRow = 1; nav.refresh(); }, homeV2State.firstRow === 1));
  }
  return out;
}
function community({ kit, nav }, x = 1380) {
  const out = [part(kit, 'v2-community', x, 523, 360, 610)];
  for (const [i, tab] of ['friends', 'activity'].entries()) out.push(button(kit, `v2-community-${tab}`, x - 77 + i * 154, 250, 144, 44, tab === 'friends' ? 'Friends' : 'Activity', () => { homeV2State.community = tab; nav.refresh(); }, homeV2State.community === tab));
  if (homeV2State.community === 'friends') {
    const friends = homeV2State.friends === 'empty' ? [] : people.map(p => ({ ...p, online: homeV2State.friends === 'offline' ? false : p.online })).sort((a, b) => Number(b.online) - Number(a.online) || a.ago - b.ago);
    if (!friends.length) out.push(part(kit, 'v2-friends-empty', x, 420, 282, 150, (g, W) => {
      text(g, 'Find your workout crew', W / 2, 65, { size: 20, align: 'center', max: W - 20 });
      text(g, 'Add friends to get started.', W / 2, 103, { size: 16, color: MUTED, align: 'center', max: W - 20 });
    }, undefined, { depth: 1.75 }));
    friends.forEach((p, i) => {
      const y = 330 + i * 104;
      out.push(part(kit, `v2-friend-${p.id}`, x, y, 292, 90, (g) => {
        avatar(g, p.name, 29, 31, 18); text(g, p.name, 56, 26, { size: 20 });
        text(g, p.online ? clipped(g, p.activity, 150, 15) : p.ago < 60 ? 'Just now' : p.ago < 1440 ? `${Math.floor(p.ago / 60)}h ago` : '1 day ago', 56, 53, { size: 15, color: MUTED, weight: 400, max: 154 });
        g.beginPath(); g.arc(40, 44, 5, 0, Math.PI * 2); g.fillStyle = p.online ? CTA : '#708392'; g.fill();
      }, undefined, { depth: 1.75 }));
      if (p.online) out.push(button(kit, `v2-join-${p.id}`, x + 94, y + 14, 82, 36, 'JOIN', () => { homeV2State.joined = p.id; enter(nav, 'lobby'); }, true));
    });
  } else activity.forEach((a, i) => {
    const y = 354 + i * 168;
    out.push(part(kit, `v2-activity-${i}`, x, y, 292, 148, (g) => {
      avatar(g, a.name, 29, 26, 17); text(g, a.name, 56, 30, { size: 20 });
      text(g, a.title, 17, 63, { size: 19 }); text(g, a.detail, 17, 84, { size: 14, color: MUTED, weight: 400 });
    }, undefined, { depth: 1.75 }));
    ['heart', '100', 'fire'].forEach((type, k) => {
      const key = `${i}-${type}`, label = type === 'heart' ? '♥' : type === '100' ? '100' : '🔥';
      out.push(button(kit, `v2-react-${i}-${type}`, x - 94 + k * 94, y + 48, 84, 34, `${label} ${homeV2State.reactions[i][type]}`, () => {
        if (homeV2State.reacted.has(key)) { homeV2State.reacted.delete(key); homeV2State.reactions[i][type]--; }
        else { homeV2State.reacted.add(key); homeV2State.reactions[i][type]++; }
        nav.refresh();
      }, homeV2State.reacted.has(key)));
    });
  });
  return out;
}
function settings({ kit, nav }, narrow) {
  const width = narrow ? 560 : 720;
  const out = [part(kit, 'v2-settings', 800, 523, width, 610, (g) => text(g, 'Settings', 28, 48, { size: 30 }))];
  const entries = [
    ['weekly', 'Weekly goal', () => nav.go('weekly-goal', { edit: true, from: 'home-v2', fromParams: { panel: 'settings' }, next: 'home-v2', nextParams: { panel: 'settings' } })],
    ['camera', 'Camera setup', () => nav.go('setup-webcam', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['options', 'Workout options', () => nav.go('next-options', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['themes', 'Themes & achievements', () => nav.go('next-themes', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['form', 'Form & Record', () => nav.go('next-form', { from: 'home-v2', fromParams: { panel: 'settings' } })],
    ['ghosts', 'Ghosts', () => nav.go('next-ghosts', { from: 'home-v2', fromParams: { panel: 'settings' } })],
  ];
  entries.forEach(([id, label, on], i) => out.push(button(kit, `v2-settings-${id}`, 800, 330 + i * 77, width - 64, 58, label, on)));
  return out;
}
function bottom({ kit, nav }, panel, narrow) {
  const items = [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library'], ['lobby', 'Lobby', 'friends'], ['settings', 'Settings', 'settings']];
  return items.map(([id, label, icon], i) => part(kit, `v2-nav-${id}`, 800 + (i - 2) * (narrow ? 108 : 142), 915, narrow ? 100 : 128, 76, (g, W) => {
    const ink = panel === id ? CTA : WHITE;
    if (icon === 'home') {
      g.beginPath(); g.moveTo(W / 2 - 12, 24); g.lineTo(W / 2, 13); g.lineTo(W / 2 + 12, 24);
      g.moveTo(W / 2 - 9, 22); g.lineTo(W / 2 - 9, 35); g.lineTo(W / 2 + 9, 35); g.lineTo(W / 2 + 9, 22);
      g.strokeStyle = ink; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
    } else glyph(g, icon, W / 2, 24, 12, ink);
    text(g, label, W / 2, 60, { size: 18, align: 'center', color: panel === id ? CTA : WHITE });
  }, () => enter(nav, id), { depth: 1.7 }));
}
function build(ctx) {
  resetCamera(); pointsPart = null; pointsTip = null;
  const { kit, nav, menu, params } = ctx;
  const narrow = !menu.xr.active && innerWidth / innerHeight < 1.05;
  const panel = params.panel || homeV2State.panel; homeV2State.panel = panel;
  demo(ctx);
  const out = header(ctx, narrow);
  if (narrow && homeV2State.narrow === 'tabs' && (panel === 'home' || panel === 'library')) {
    ['stats', 'workouts', 'community'].forEach((tab, i) => out.push(button(kit, `v2-tab-${tab}`, 800 + (i - 1) * 184, 190, 174, 42, tab === 'stats' ? 'My Progress' : tab === 'workouts' ? 'Workouts' : 'Community', () => { homeV2State.tab = tab; nav.refresh(); }, homeV2State.tab === tab)));
    if (homeV2State.tab === 'stats') out.push(...stats(ctx, 800));
    else if (homeV2State.tab === 'community') out.push(...community(ctx, 800));
    else out.push(...workouts(ctx, true, panel === 'library'));
  } else if (panel === 'home' || panel === 'library') out.push(...stats(ctx), ...workouts(ctx, false, panel === 'library'), ...community(ctx));
  else if (panel === 'settings') out.push(...settings(ctx, narrow));
  else out.push(...buildComingSoon({ ...ctx, title: panel === 'lobby' ? 'Lobby' : 'Search', name: `v2-${panel}`, x: 800, y: 523, w: narrow ? 560 : 720, h: 610, showBack: false, from: 'home-v2' }));
  if (panel !== 'home') out.push(kit.add({ kind: 'pill', name: 'v2-back', x: narrow ? 800 : 220, y: narrow ? 1070 : 915, w: 320, h: 120, depth: 1.7, corner: true, label: 'Back', sub: 'Home', onSelect: () => enter(nav, 'home') }));
  out.push(...bottom(ctx, panel, narrow));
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
    const active = nav.current === 'home-v2';
    if (!active) { if (runtime.active) resetCamera(); runtime.active = false; return; }
    runtime.active = true;
    const hovered = Boolean(pointsPart?.target?.hover && pointsPart?.target?.live);
    if (pointsTip && hovered !== pointsHovered) { pointsHovered = hovered; pointsTip.hidden = !hovered; }
    if (!menu.xr.active && innerWidth / innerHeight < 1.05) {
      // The shared runtime fits all1600px on phones. These comparisons intentionally
      // frame one panel instead, while leaving the same world and real targets intact.
      const viewWidth = homeV2State.narrow === 'tabs' ? 640 : 800;
      camera.camera.fov = 2 * Math.atan(runtime.tanBase * (viewWidth / 1000) / (innerWidth / innerHeight)) * 180 / Math.PI;
      if (homeV2State.narrow === 'pan') camera.setPosition(runtime.position.x + homeV2State.bodyX * 580 * menu.context.pxAt(1.8), runtime.position.y, runtime.position.z);
      else if (homeV2State.narrow === 'rotate') {
        camera.setPosition(runtime.position); camera.setRotation(runtime.rotation);
        camera.rotateLocal(0, -homeV2State.bodyX * 29, 0);
      }
    }
  };
  const onKey = e => {
    if (nav.current !== 'home-v2' || menu.xr.active || innerWidth / innerHeight >= 1.05 || homeV2State.narrow === 'tabs' || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return;
    if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D', 'ArrowDown', 's', 'S'].includes(e.key)) {
      homeV2State.bodyX = ['ArrowLeft', 'a', 'A'].includes(e.key) ? -1 : ['ArrowRight', 'd', 'D'].includes(e.key) ? 1 : 0;
      e.preventDefault();
    }
  };
  const onResize = () => { if (nav.current === 'home-v2') nav.refresh(); };
  const onWheel = e => {
    if (nav.current !== 'home-v2' || homeV2State.view !== 'two-rows' || Math.abs(e.deltaY) < 10) return;
    const next = e.deltaY > 0 ? 1 : 0;
    if (homeV2State.firstRow !== next) { homeV2State.firstRow = next; nav.refresh(); }
  };
  menu.app.on('update', tick); window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize); menu.canvas?.addEventListener('wheel', onWheel);
  uploaderIcon.addEventListener('load', () => { if (nav.current === 'home-v2') nav.refresh(); }, { once: true });
  return () => { menu.app.off('update', tick); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); menu.canvas?.removeEventListener('wheel', onWheel); resetCamera(); runtime = null; };
}
