// Next-release design candidate. Public For You metadata snapshot, never private library data.
import { T, SOFT, coverRect } from '@aerobeat/web-ui/menu-kit';
import { PLAYLISTS, state, isPaid, cover } from './data.js';
import { heading } from './screens.js';
import publicSample from './for-you-sample.json';
import { demoAction } from './demo-picker.js';

const seed = Object.values(PLAYLISTS);
const titles = ['Harbour Circuit', 'Glass Horizon', 'Open Water', 'Morning Signal', 'Tidal Steps', 'Cloud Current'];
export const nextPlaylists = titles.map((name, i) => ({ ...seed[i % seed.length], id: `next-public-${i + 1}`, name,
  owner: 'aqua_runner', source: 'sample-public', cover: i + 1, free: true, daily: false,
  community: 'Move together', last: null, best: null }));
const w = publicSample.workout;
nextPlaylists.push({ id: 'next-for-you', name: w.title, owner: 'Automatic workout', source: 'for-you-snapshot',
  songs: w.songs.map(s => ({ ...s, sec: s.seconds, length: `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`, cover: 1 })),
  total: `${Math.round(w.totalSeconds / 60)} min`, cover: 2, theme: 'frutiger-aqua', themeName: 'Frutiger Aqua',
  community: 'Popular with athletes', last: null, best: null, free: true });
export const nextHomeState = { sample: publicSample, feed: 'ready', saved: new Set(), libraryTab: 'Community', useTheme: true };
export const nextPlaylist = id => nextPlaylists.find(p => p.id === id) || nextPlaylists[0];
const pill = (kit, name, x, y, width, label, onSelect, extra = {}) => kit.add({ kind: 'pill', name: `next-${name}`, x, y, w: width, h: 58, label, size: 19, onSelect, ...extra });
const panel = (kit, name, x, y, width, lines, extra = {}) => kit.add({ kind: 'panel', name: `next-${name}`, x, y, w: width, h: 24 + lines.length * 28, depth: 1.8,
  draw: (g, W) => lines.forEach((line, i) => T(g, line, 24, 32 + i * 28, { size: i ? 17 : 21, weight: i ? 400 : 700, color: i ? SOFT : undefined, max: W - 48 })), ...extra });
const back = (kit, nav, route = 'next-home', params = {}, label = 'Home') => pill(kit, 'back', 300, 830, 320, 'Back', () => nav.go(route, params), { corner: true, h: 120, icon: 'back', sub: label, size: undefined });
function card(kit, nav, p, x, y, width, from = 'next-home', fromParams = {}) {
  return kit.add({ kind: 'pill', name: `next-card-${p.id}`, x, y, w: width, h: 98, depth: 1.8,
    onSelect: () => nav.go('next-preview', { id: p.id, from, fromParams }), draw: (g, W) => {
      coverRect(g, cover(p.cover), 17, 20, 54, 54);
      T(g, p.name, 88, 38, { size: 20, max: W - 108 });
      T(g, `${p.songs.length} songs · ${p.total}${p.id === 'next-for-you' ? nextHomeState.feed === 'taste' ? ' · Picked for you' : ' · Popular picks' : ''}`, 88, 65, { size: 16, weight: 400, color: SOFT, max: W - 108 });
    } });
}
function home({ kit, nav }) {
  const feedStates = [['ready', 'Popular picks'], ['taste', 'Personalized picks'], ['loading', 'Loading'], ['insufficient_catalog', 'No suitable workouts'], ['error', 'Connection unavailable'], ['forbidden_tier', 'Account restricted']];
  for (const [feed, label] of feedStates) demoAction({ name: `feed-${feed}`, label: `For You · ${label}`, onSelect: () => { nextHomeState.feed = feed; nav.refresh(); } });
  const out = [heading(kit, 700, 80, 'Your next workout', 'Find your rhythm', 900)];
  ['Popular', 'For You', 'Newest', 'Top Rated'].forEach((label, i) => {
    const y = 280 + i * 130;
    out.push(panel(kit, 'row-' + i, 250, y, 220, [label, i === 1 ? 'Automatic workout' : i === 3 ? 'Athlete favorites' : 'Find your next favorite']));
    if (i === 1) {
      if (['ready', 'taste'].includes(nextHomeState.feed)) out.push(card(kit, nav, nextPlaylist('next-for-you'), 900, y, 980));
      else {
        const messages = {
          loading: ['Finding your workout…', 'Just a moment.'],
          insufficient_catalog: ['No suitable workout right now', 'Check back soon for more music.'],
          error: ['For You is unavailable', 'Please try again.'],
          forbidden_tier: ['Account access restricted', 'Check your account to continue.'],
        };
        out.push(panel(kit, 'feed-message', 900, y, 980, messages[nextHomeState.feed] || messages.error));
        if (!['loading', 'forbidden_tier'].includes(nextHomeState.feed)) out.push(pill(kit, 'feed-retry', 1300, y, 160, 'Retry', () => { nextHomeState.feed = 'ready'; nav.refresh(); }, { h: 44 }));
      }
    } else if (i === 3) out.push(panel(kit, 'ratings-unavailable', 900, y, 980, ['No ratings yet', 'Your next favorite is waiting in Popular.']));
    else [0, 1, 2].forEach((j) => out.push(card(kit, nav, nextPlaylists[(j + (i === 2 ? 3 : 0)) % 6], 560 + j * 340, y, 300)));
  });
  out.push(back(kit, nav, 'setup', {}, 'Welcome'),
    pill(kit, 'library', 800, 830, 330, 'Library', () => nav.go('next-library'), { h: 90, icon: 'music' }),
    pill(kit, 'more', 1300, 830, 340, 'More', () => nav.go('next-more'), { h: 120, corner: true, icon: 'settings', size: undefined }));
  return out;
}
function library({ kit, nav, params = {} }) {
  const tabs = ['Community', 'BeatSaver', 'Favorites', 'Shared', 'My Music']; const tab = params.tab || 'Community';
  const out = [heading(kit, 700, 80, 'Library', 'Public music is available in Flow for Free and Pro', 920), back(kit, nav)];
  tabs.forEach((s, i) => out.push(pill(kit, 'library-tab-' + i, 260 + i * 270, 255, 245, s, () => nav.go('next-library', { tab: s }), { accent: tab === s })));
  const privateTab = tab === 'Shared' || tab === 'My Music';
  if (privateTab && state.account === 'guest') out.push(panel(kit, 'private-signin', 800, 470, 1000, ['Sign in to view your private library', 'Private playlists never enter these public recommendations.']));
  else if (tab === 'BeatSaver') out.push(panel(kit, 'beatsaver-state', 800, 460, 1020, ['BeatSaver connection unavailable', 'Please try again.']),
    pill(kit, 'beatsaver-retry', 800, 590, 300, 'Retry', () => nav.refresh()));
  else if (privateTab) out.push(panel(kit, 'private-empty', 800, 470, 1000, [tab === 'Shared' ? 'Nothing shared with you yet' : 'Your saved playlists',
    tab === 'Shared' ? 'Only explicitly authorized shares appear here.' : `${nextHomeState.saved.size} / ${isPaid() ? 'unlimited saved playlists · Pro' : '5 saved playlists · Free'}`,
    'Your private playlists stay private.']));
  else {
    const rows = tab === 'Favorites' ? nextPlaylists.filter(p => nextHomeState.saved.has(p.id)) : nextPlaylists.slice(0, 3);
    if (!rows.length) out.push(panel(kit, 'library-empty', 800, 460, 1000, ['No favorites yet', 'Save a public workout from its preview.']));
    rows.slice(0, 3).forEach((p, i) => out.push(card(kit, nav, p, 800, 380 + i * 120, 1000, 'next-library', { tab })));
  }
  out.push(pill(kit, 'library-plan', 800, 720, 700, `${isPaid() ? 'Pro · unlimited saved playlists' : 'Free · up to 5 saved playlists'}`, () => nav.go('next-plan'), { h: 58 }));
  return out;
}
function preview({ kit, nav, params = {} }) {
  const p = nextPlaylist(params.id), paid = isPaid(), saved = nextHomeState.saved.has(p.id), limit = !paid && nextHomeState.saved.size >= 5 && !saved;
  const out = [heading(kit, 700, 80, p.name, `${p.songs.length} songs · ${p.total} · preview before Play`, 900), back(kit, nav, params.from || 'next-home', params.fromParams || {}, 'Browse'),
    panel(kit, 'preview-source', 800, 210, 1050, [p.owner, 'Make time to move'])];
  p.songs.slice(0, 4).forEach((s, i) => out.push(panel(kit, 'preview-song-' + i, 720, 335 + i * 78, 890, [s.title, `${s.artist} · ${s.length || Math.round(s.sec) + 's'}`], { h: 68,
    draw: (g, W) => { T(g, s.title, 24, 28, { size: 20, max: W - 48 }); T(g, `${s.artist} · ${s.length || Math.round(s.sec) + 's'}`, 24, 52, { size: 16, weight: 400, color: SOFT, max: W - 48 }); } })));
  out.push(pill(kit, 'save', 1300, 330, 300, state.account === 'guest' ? 'Sign in to save' : saved ? 'Saved · remove' : limit ? 'Free limit: 5 saved' : 'Save playlist', () => {
    if (state.account === 'guest') { nav.go('signin'); return; }
    if (!limit) { saved ? nextHomeState.saved.delete(p.id) : nextHomeState.saved.add(p.id); nav.refresh(); }
  }, { disabled: limit, size: 17 }),
  pill(kit, 'use-theme', 1300, 420, 300, `Use Theme · ${nextHomeState.useTheme ? 'On' : 'Off'}`, () => { nextHomeState.useTheme = !nextHomeState.useTheme; nav.refresh(); }, { size: 18 }),
  pill(kit, 'preview-options', 1300, 510, 300, 'Options', () => nav.go('next-options', { ...params, id: p.id })),
  pill(kit, 'preview-play', 1300, 830, 340, 'Play', () => nav.go('next-play', { ...params, id: p.id }), { h: 120, corner: true, icon: 'play', size: undefined }),
  panel(kit, 'save-boundary', 800, 700, 1000, [state.account === 'guest' ? 'Sign in to save this playlist.' : 'Save your favorites for next time.']));
  return out;
}
function more({ kit, nav }) {
  return [heading(kit, 700, 80, 'More', 'Make AeroBeat yours', 900), back(kit, nav),
    ...[['Settings', 'next-settings'], ['7-day stamps / History', 'next-history'], ['Free and Pro', 'next-plan']].map(([label, route], i) => pill(kit, 'more-' + i, 800, 340 + i * 130, 740, label, () => nav.go(route), { h: 90 }))];
}
function settings({ kit, nav }) {
  return [heading(kit, 700, 80, 'Settings', 'All features stay in the same theme world', 900), back(kit, nav, 'next-more', {}, 'More'),
    ...[['Camera · upper body only', 'setup-webcam'], ['Theme rewards', 'next-themes'], ['Ghosts', 'next-ghosts'], ['More · Form Tips + Record', 'next-form'], ['Weekly goal', 'weekly-goal']].map(([label, route], i) =>
      pill(kit, 'settings-' + i, 800, 300 + i * 115, 900, label, () => nav.go(route, route === 'setup-webcam' ? { step: 'framing', from: 'next-settings' } : route === 'weekly-goal' ? { edit: true, from: 'next-settings', next: 'next-settings' } : {}), { h: 78 }))];
}
function history({ kit, nav }) {
  const paid = isPaid();
  return [heading(kit, 700, 80, paid ? 'Workout history' : 'Your week', 'Free keeps seven-day calendar stamps', 900), back(kit, nav, 'next-more', {}, 'More'),
    panel(kit, 'week-stamps', 800, 330, 1100, ['Mon ✓    Tue ✓    Wed —    Thu ✓    Fri —    Sat —    Sun —', 'Your workout days this week']),
    panel(kit, 'history-graph', 800, 530, 1100, paid ? ['Pro · workout history', '12 → 16 → 18 workout minutes', 'Three workouts. Keep your momentum.'] : ['Workout history and graphs · Pro', 'Free includes the seven-day stamps above, not detailed history.'])];
}
function plan({ kit, nav }) {
  return [heading(kit, 700, 80, 'Free and Pro', 'Find your fit', 900), back(kit, nav, 'next-more', {}, 'More'),
    panel(kit, 'free-benefits', 480, 450, 650, ['Free', 'Flow · public catalog · 5 saved playlists', 'Seated · One-handed · No Obstacles', 'No Bombs in Flow · seven-day stamps', 'Personal best ghost · earn theme rewards', 'Existing account cloud sync stays available']),
    panel(kit, 'pro-benefits', 1170, 450, 650, ['Pro', 'Boxing · fixed difficulty · Speed · Mirror', 'History and graphs · friend ghosts', 'Equip earned theme rewards', 'Form Tips + Record · 3 workout slots', 'Unlimited saved playlists, not unlimited uploads'])];
}
function play({ kit, nav, params = {} }) {
  const p = nextPlaylist(params.id);
  return [heading(kit, 700, 80, 'Workout preview', p.name, 900),
    panel(kit, 'play-boundary', 800, 360, 1100, [p.name, 'Ready to find your rhythm?', 'Choose your workout options below.']),
    pill(kit, 'play-options', 800, 550, 500, 'Options', () => nav.go('next-options', params)),
    back(kit, nav, 'next-preview', params, 'Playlist')];
}
export const nextHomeScreens = {
  'next-home': { build: home, back: () => ['setup', {}] },
  'next-library': { build: library, back: () => ['next-home', {}] },
  'next-preview': { build: preview, back: p => [p.from || 'next-home', p.fromParams || {}] },
  'next-more': { build: more, back: () => ['next-home', {}] },
  'next-settings': { build: settings, back: () => ['next-more', {}] },
  'next-history': { build: history, back: () => ['next-more', {}] },
  'next-plan': { build: plan, back: () => ['next-more', {}] },
  'next-play': { build: play, back: p => ['next-preview', p] },
};
