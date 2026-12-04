// Next-release design candidate. Public For You metadata snapshot, never private library data.
import { T, SOFT, coverRect } from './kit.js';
import { PLAYLISTS, state, isPaid, cover } from './data.js';
import { heading } from './screens.js';
import publicSample from './for-you-sample.json';

const seed = Object.values(PLAYLISTS);
const titles = ['Harbour Circuit', 'Glass Horizon', 'Open Water', 'Morning Signal', 'Tidal Steps', 'Cloud Current'];
export const nextPlaylists = titles.map((name, i) => ({ ...seed[i % seed.length], id: `next-public-${i + 1}`, name,
  owner: 'Sample community creator', source: 'sample-public', cover: i + 1, free: true, daily: false,
  community: 'Illustrative public catalog · no live ranking score', last: null, best: null }));
const w = publicSample.workout;
nextPlaylists.push({ id: 'next-for-you', name: w.title, owner: 'Automatic workout', source: 'for-you-snapshot',
  songs: w.songs.map(s => ({ ...s, sec: s.seconds, length: `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`, cover: 1 })),
  total: `${Math.round(w.totalSeconds / 60)} min`, cover: 2, theme: 'frutiger-aqua', themeName: 'Frutiger Aqua',
  community: 'Captured public popular-fallback · for-you-v1', last: null, best: null, free: true });
export const nextHomeState = { sample: publicSample, feed: 'ready', saved: new Set(), libraryTab: 'Community', useTheme: true };
export const nextPlaylist = id => nextPlaylists.find(p => p.id === id) || nextPlaylists[0];
const pill = (kit, name, x, y, width, label, onSelect, extra = {}) => kit.add({ kind: 'pill', name: `next-${name}`, x, y, w: width, h: 58, label, size: 19, onSelect, ...extra });
const panel = (kit, name, x, y, width, lines, extra = {}) => kit.add({ kind: 'panel', name: `next-${name}`, x, y, w: width, h: 24 + lines.length * 28, depth: 1.8,
  draw: (g, W) => lines.forEach((line, i) => T(g, line, 24, 32 + i * 28, { size: i ? 17 : 21, weight: i ? 400 : 700, color: i ? SOFT : undefined, max: W - 48 })), ...extra });
const back = (kit, nav, route = 'next-home', params = {}, label = 'Home') => pill(kit, 'back', 300, 830, 320, 'Back', () => nav.go(route, params), { corner: true, h: 120, icon: 'back', sub: label, size: undefined });
const tier = (kit, nav) => pill(kit, 'mock-tier', 250, 174, 260, `Mock · ${state.account === 'premium' ? 'Pro' : state.account}`, () => {
  state.account = state.account === 'guest' ? 'free' : state.account === 'free' ? 'premium' : 'guest'; nav.refresh();
}, { h: 44, size: 16 });
function card(kit, nav, p, x, y, width, from = 'next-home', fromParams = {}) {
  return kit.add({ kind: 'pill', name: `next-card-${p.id}`, x, y, w: width, h: 98, depth: 1.8,
    onSelect: () => nav.go('next-preview', { id: p.id, from, fromParams }), draw: (g, W) => {
      coverRect(g, cover(p.cover), 17, 20, 54, 54);
      T(g, p.name, 88, 38, { size: 20, max: W - 108 });
      T(g, `${p.songs.length} songs · ${p.total}${p.id === 'next-for-you' ? nextHomeState.feed === 'taste' ? ' · Taste basis · illustrative shape' : ' · Popular fallback · cold start' : ''}`, 88, 65, { size: 16, weight: 400, color: SOFT, max: W - 108 });
    } });
}
function home({ kit, nav }) {
  const out = [heading(kit, 700, 80, 'Your next workout', 'Design candidate · no editorial picks or automatic Play', 900), tier(kit, nav),
    pill(kit, 'mock-feed', 650, 174, 420, `Mock · For You: ${nextHomeState.feed}`, () => {
      const values = ['ready', 'taste', 'loading', 'insufficient_catalog', 'error', 'forbidden_tier']; nextHomeState.feed = values[(values.indexOf(nextHomeState.feed) + 1) % values.length]; nav.refresh();
    }, { h: 44, size: 16 }),
    panel(kit, 'catalog-source', 1080, 174, 360, ['Sample catalog rows'], { h: 44, draw: (g, W) => T(g, 'Sample catalog · layout only', W / 2, 28, { size: 15, align: 'center', max: W - 30 }) })];
  ['Popular', 'For You', 'Newest', 'Top Rated'].forEach((label, i) => {
    const y = 280 + i * 130;
    out.push(panel(kit, 'row-' + i, 250, y, 220, [label, i === 1 ? 'Automatic workout' : i === 3 ? 'Ratings required' : 'Sample public catalog']));
    if (i === 1) {
      if (['ready', 'taste'].includes(nextHomeState.feed)) out.push(card(kit, nav, nextPlaylist('next-for-you'), 900, y, 980));
      else {
        const messages = {
          loading: ['Finding your workout…', 'Loading presentation · request pending.'],
          insufficient_catalog: ['No suitable workout right now', 'insufficient_catalog · no replacement Daily or invented mix.'],
          error: ['For You is unavailable', 'Network or server failure · retry, not an empty catalog.'],
          forbidden_tier: ['Account access restricted', '403 forbidden_tier · guest access does not bypass restrictions.'],
        };
        out.push(panel(kit, 'feed-message', 900, y, 980, messages[nextHomeState.feed] || messages.error));
        if (!['loading', 'forbidden_tier'].includes(nextHomeState.feed)) out.push(pill(kit, 'feed-retry', 1300, y, 160, 'Retry', () => { nextHomeState.feed = 'ready'; nav.refresh(); }, { h: 44 }));
      }
    } else if (i === 3) out.push(panel(kit, 'ratings-unavailable', 900, y, 980, ['No rating source connected', 'No invented stars, staff picks or popularity scores.']));
    else [0, 1, 2].forEach((j) => out.push(card(kit, nav, nextPlaylists[(j + (i === 2 ? 3 : 0)) % 6], 560 + j * 340, y, 300)));
  });
  out.push(back(kit, nav, 'setup', {}, 'Welcome'),
    pill(kit, 'library', 800, 830, 330, 'Library', () => nav.go('next-library'), { h: 90, icon: 'music' }),
    pill(kit, 'more', 1300, 830, 340, 'More', () => nav.go('next-more'), { h: 120, corner: true, icon: 'settings', size: undefined }));
  return out;
}
function library({ kit, nav, params = {} }) {
  const tabs = ['Community', 'BeatSaver', 'Favorites', 'Shared', 'My Music']; const tab = params.tab || 'Community';
  const out = [heading(kit, 700, 80, 'Library', 'Public music is available in Flow for Free and Pro', 920), tier(kit, nav), back(kit, nav)];
  tabs.forEach((s, i) => out.push(pill(kit, 'library-tab-' + i, 260 + i * 270, 255, 245, s, () => nav.go('next-library', { tab: s }), { accent: tab === s })));
  const privateTab = tab === 'Shared' || tab === 'My Music';
  if (privateTab && state.account === 'guest') out.push(panel(kit, 'private-signin', 800, 470, 1000, ['Sign in to view your private library', 'Private playlists never enter these public recommendations.']));
  else if (tab === 'BeatSaver') out.push(panel(kit, 'beatsaver-state', 800, 460, 1020, ['BeatSaver connection unavailable', 'Retry the original provider · no hidden audio mirror.']),
    pill(kit, 'beatsaver-retry', 800, 590, 300, 'Retry', () => nav.refresh()));
  else if (privateTab) out.push(panel(kit, 'private-empty', 800, 470, 1000, [tab === 'Shared' ? 'Nothing shared with this mock account' : 'Your saved playlists',
    tab === 'Shared' ? 'Only explicitly authorized shares appear here.' : `${nextHomeState.saved.size} / ${isPaid() ? 'unlimited saved playlists · Pro' : '5 saved playlists · Free'}`,
    'No private account data is loaded or made public.']));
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
    panel(kit, 'preview-source', 800, 210, 1050, [p.source === 'for-you-snapshot' ? 'Public For You response snapshot · Dec3,19:55 ET' : 'Sample public catalog · not a live ranked feed',
      p.source === 'for-you-snapshot' ? 'popular-fallback · for-you-v1 · NPS means notes/second, not a rating.' : 'No editorial ranking or real publication is implied.'])];
  p.songs.slice(0, 4).forEach((s, i) => out.push(panel(kit, 'preview-song-' + i, 720, 335 + i * 78, 890, [s.title, `${s.artist} · ${s.length || Math.round(s.sec) + 's'}`], { h: 68,
    draw: (g, W) => { T(g, s.title, 24, 28, { size: 20, max: W - 48 }); T(g, `${s.artist} · ${s.length || Math.round(s.sec) + 's'}`, 24, 52, { size: 16, weight: 400, color: SOFT, max: W - 48 }); } })));
  out.push(pill(kit, 'save', 1300, 330, 300, state.account === 'guest' ? 'Sign in to save' : saved ? 'Saved · remove' : limit ? 'Free limit: 5 saved' : 'Save playlist', () => {
    if (state.account === 'guest') { nav.go('signin'); return; }
    if (!limit) { saved ? nextHomeState.saved.delete(p.id) : nextHomeState.saved.add(p.id); nav.refresh(); }
  }, { disabled: limit, size: 17 }),
  pill(kit, 'use-theme', 1300, 420, 300, `Use Theme · ${nextHomeState.useTheme ? 'On' : 'Off'}`, () => { nextHomeState.useTheme = !nextHomeState.useTheme; nav.refresh(); }, { size: 18 }),
  pill(kit, 'preview-options', 1300, 510, 300, 'Options', () => nav.go('next-options', { ...params, id: p.id })),
  pill(kit, 'preview-play', 1300, 830, 340, 'Play', () => nav.go('next-play', { ...params, id: p.id }), { h: 120, corner: true, icon: 'play', size: undefined }),
  panel(kit, 'save-boundary', 800, 700, 1000, [state.account === 'guest' ? 'Sign in to save a private playlist snapshot.' : 'Saved count is simulated in this tab.', 'No uploads, audio delivery or account quota writes.']));
  return out;
}
function more({ kit, nav }) {
  return [heading(kit, 700, 80, 'More', 'Next-release design candidates', 900), tier(kit, nav), back(kit, nav),
    ...[['Settings', 'next-settings'], ['7-day stamps / History', 'next-history'], ['Free and Pro', 'next-plan']].map(([label, route], i) => pill(kit, 'more-' + i, 800, 340 + i * 130, 740, label, () => nav.go(route), { h: 90 }))];
}
function settings({ kit, nav }) {
  return [heading(kit, 700, 80, 'Settings', 'All features stay in the same theme world', 900), tier(kit, nav), back(kit, nav, 'next-more', {}, 'More'),
    ...[['Camera · upper body only', 'setup-webcam'], ['Theme rewards', 'next-themes'], ['Ghosts', 'next-ghosts'], ['More · Form Tips + Record', 'next-form']].map(([label, route], i) =>
      pill(kit, 'settings-' + i, 800, 300 + i * 115, 900, label, () => nav.go(route, route === 'setup-webcam' ? { step: 'framing', from: 'next-settings' } : {}), { h: 78 }))];
}
function history({ kit, nav }) {
  const paid = isPaid();
  return [heading(kit, 700, 80, paid ? 'Workout history' : 'Your week', 'Free keeps seven-day calendar stamps', 900), tier(kit, nav), back(kit, nav, 'next-more', {}, 'More'),
    panel(kit, 'week-stamps', 800, 330, 1100, ['Mon ✓    Tue ✓    Wed —    Thu ✓    Fri —    Sat —    Sun —', 'Seven-day completion stamps · sample only']),
    panel(kit, 'history-graph', 800, 530, 1100, paid ? ['Pro · history and graphs', 'Sample: 12 → 16 → 18 workout minutes across three sessions.', 'Illustrative history, not measured progress or medical advice.'] : ['Workout history and graphs · Pro', 'Free includes the seven-day stamps above, not detailed history.'])];
}
function plan({ kit, nav }) {
  return [heading(kit, 700, 80, 'Free and Pro', 'Design summary · not a billing or purchase page', 900), tier(kit, nav), back(kit, nav, 'next-more', {}, 'More'),
    panel(kit, 'free-benefits', 480, 450, 650, ['Free', 'Flow · public catalog · 5 saved playlists', 'Seated · One-handed · No Obstacles', 'No Bombs in Flow · seven-day stamps', 'Personal best ghost · earn theme rewards', 'Existing account cloud sync stays available']),
    panel(kit, 'pro-benefits', 1170, 450, 650, ['Pro', 'Boxing · fixed difficulty · Speed · Mirror', 'History and graphs · friend ghosts', 'Equip earned theme rewards', 'Form Tips + Record · 3 workout slots', 'Unlimited saved playlists, not unlimited uploads'])];
}
function play({ kit, nav, params = {} }) {
  const p = nextPlaylist(params.id);
  return [heading(kit, 700, 80, 'Workout preview', p.name, 900),
    panel(kit, 'play-boundary', 800, 360, 1100, ['Explicit Play selected', 'Design placeholder · no audio, actual workout or recording starts.', 'Use Options to inspect the Free and Pro modifier states.']),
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
