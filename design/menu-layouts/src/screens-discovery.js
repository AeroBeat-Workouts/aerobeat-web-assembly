// Round5 discovery mock only. No API, uploads, moderation or real publication.
// Parent registers this registry and resolves discoveryPlaylists in its common preview.
import { T, SOFT, coverDisc } from './kit.js';
import { PLAYLISTS, MUSIC, cover, isPaid, state } from './data.js';
import { heading } from './screens.js';
import { keyboard } from './screens-account.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TITLES = ['Fresh Start', 'Blue Horizon', 'Spring Steps', 'Open Water', 'Bright Meadow', 'Summer Signal', 'Tidal Drift', 'Salt Air', 'Golden Hour', 'Lantern Bay', 'Northern Glow', 'Winter Lights'];
const CREATORS = ['sam#4821', 'rio_k#1093', 'juno#7720'];
const BASE = Object.values(PLAYLISTS);
const PER = 4;

/** Page-load-local browse state. Preview uses the same saved Set for favourites.
 * saved and replay contain playlist IDs; parent owns per-account feedback separately.
 * Nothing is persisted or sent to a service.
 */
export const discoveryState = {
  acceptedWarning: false,
  saved: new Set(['discovery-community-1', 'discovery-official-2026-12']),
  replay: new Set(['discovery-official-2026-11', 'discovery-community-2']),
  query: '',
  draftName: '',
  draftSongs: new Set(),
  published: [],
};

function makePlaylist(id, name, seed, extra) {
  const source = BASE[seed % BASE.length];
  const songs = source.songs.slice(0, 6).map((s, i) => ({ ...s, id: `${id}-song-${i + 1}` }));
  return { id, name, songs, cover: seed % 8 + 1, total: `${Math.round(songs.reduce((n, s) => n + s.sec, 0) / 60)} min`,
    theme: source.theme, themeName: source.themeName, themeNote: 'A mock mix for your next workout.',
    owner: 'AeroBeat', community: 'Official playlist', last: null, best: null, ...extra };
}

/** Every playlist has stable IDs, playable song fields and the existing playlist metadata. */
export const discoveryPlaylists = [];
for (let year = 2024; year <= 2026; year++) {
  for (let month = 0; month < 12; month++) discoveryPlaylists.push(makePlaylist(
    `discovery-official-${year}-${String(month + 1).padStart(2, '0')}`, TITLES[month], month,
    { source: 'official', year, month, genre: month % 2 ? 'Electronic' : 'Pop', intensity: month % 3 ? 'Steady' : 'Strong' }));
}
['Harbour Mornings', 'Lunch Sprint', 'Cloud Circuit', 'Night Ride', 'Soft Landing', 'Weekend Waves', 'Bright Rounds', 'Ocean Motion'].forEach((name, i) => {
  const creator = CREATORS[i % CREATORS.length];
  discoveryPlaylists.push(makePlaylist(`discovery-community-${i + 1}`, name, i + 1,
    { source: 'community', creator, owner: creator, community: `By ${creator}`, genre: i % 2 ? 'Electronic' : 'Pop',
      intensity: i % 3 ? 'Steady' : 'Strong', likes: 240 - i * 21, publishedOrder: i }));
});

const button = (kit, name, x, y, w, label, onSelect, extra = {}) => kit.add({ kind: 'pill', name: 'discovery-' + name, x, y, w, h: 56, label, size: 18, onSelect, ...extra });
const back = (kit, nav, route = 'home', params = {}, sub = 'Home') => button(kit, 'back', 300, 830, 320, 'Back', () => nav.go(route, params), { corner: true, h: 120, icon: 'back', sub });
const note = (kit, name, x, y, w, lines) => kit.add({ kind: 'panel', name: 'discovery-' + name, x, y, w, h: 32 + lines.length * 30, depth: 1.8,
  draw: (g, W) => lines.forEach((line, i) => T(g, line, 28, 36 + i * 30, { size: 19, weight: i ? 400 : 700, color: i ? SOFT : undefined, max: W - 56 })) });
const toggleId = (set, id) => set.has(id) ? set.delete(id) : set.add(id);
const preview = (nav, p, from, fromParams) => nav.go('discovery-preview', { id: p.id, from, fromParams: { ...fromParams } });
const pageIndex = (value, pages) => Math.max(0, Math.min(pages - 1, Number(value) || 0));
const matches = (p, params) => (!params.genre || p.genre === params.genre) && (!params.intensity || p.intensity === params.intensity)
  && (!params.q || [p.name, p.creator || '', ...p.songs.flatMap((s) => [s.title, s.artist])].join(' ').toLowerCase().includes(params.q.toLowerCase()));

function filters(kit, nav, route, params, y, start = 390) {
  const change = (next) => nav.go(route, { ...params, ...next, page: 0 });
  return [
    button(kit, 'genre', start, y, 250, params.genre || 'All genres', () => change({ genre: params.genre === 'Pop' ? 'Electronic' : params.genre ? '' : 'Pop' })),
    button(kit, 'intensity', start + 275, y, 250, params.intensity || 'All intensities', () => change({ intensity: params.intensity === 'Steady' ? 'Strong' : params.intensity ? '' : 'Steady' })),
    button(kit, 'search', start + 550, y, 250, params.q ? `Search: ${params.q.slice(0, 12)}` : 'Artist / song search', () => {
      discoveryState.query = params.q || '';
      nav.go('discovery-search', { from: route, fromParams: { ...params } });
    }),
    button(kit, 'reset', start + 815, y, 210, 'Clear filters', () => change({ genre: '', intensity: '', q: '' })),
  ];
}
function pager(kit, nav, route, params, page, pages, y) {
  return [button(kit, 'page-up', 700, y, 200, 'Up', () => nav.go(route, { ...params, page: page - 1 }), { disabled: page === 0 }),
    button(kit, 'page-more', 960, y, 240, `More (${page + 1}/${pages})`, () => nav.go(route, { ...params, page: page + 1 }), { disabled: page >= pages - 1 })];
}
function playlistRow(kit, nav, p, from, params, y, index, { x = 710, w = 820 } = {}) {
  const q = (params.q || '').toLowerCase();
  const song = q && p.songs.find((s) => `${s.title} ${s.artist}`.toLowerCase().includes(q));
  return kit.add({ kind: 'pill', name: 'discovery-row-' + index, x, y, w, h: 72, depth: 1.8,
    onSelect: () => preview(nav, p, from, params), draw: (g, W, H) => {
      coverDisc(g, cover(p.cover), 42, H / 2, 22);
      T(g, p.name, 80, 30, { size: 21, max: W - 110 });
      const detail = song ? `${song.title} · ${song.artist}` : `${p.songs.length} songs · ${p.total} · ${p.genre} · ${p.intensity}`;
      T(g, detail, 80, 54, { size: 15, weight: 400, color: SOFT, max: W - 110 });
    } });
}

function official({ kit, nav, params = {} }) {
  const year = Math.max(2024, Math.min(2026, Number(params.year) || 2026));
  const month = Number.isInteger(params.month) ? Math.max(0, Math.min(11, params.month)) : 11;
  const tab = params.tab || 'month';
  const here = { ...params, year, month, tab };
  const parts = [heading(kit, 800, 80, 'Official playlists'),
    button(kit, 'year-prev', 170, 295, 130, '‹ Previous', () => nav.go('official', { ...here, year: year - 1, page: 0 }), { disabled: year === 2024 }),
    note(kit, 'year', 800, 166, 550, [`${year} · monthly mixes`]),
    button(kit, 'year-next', 1430, 295, 130, 'Next ›', () => nav.go('official', { ...here, year: year + 1, page: 0 }), { disabled: year === 2026 })];
  MONTHS.forEach((name, i) => parts.push(button(kit, 'month-' + (i + 1), 350 + (i % 6) * 180, 260 + Math.floor(i / 6) * 70, 164, name,
    () => nav.go('official', { ...here, month: i, tab: 'month', page: 0 }), { accent: tab === 'month' && month === i, size: 16 })));
  [['month', 'Selected month'], ['favourites', 'Favourites'], ['replay', 'Replay']].forEach(([id, label], i) => parts.push(button(kit, 'official-' + id, 490 + i * 310, 412, 280, label,
    () => nav.go('official', { ...here, tab: id, page: 0 }), { accent: tab === id })));
  parts.push(...filters(kit, nav, 'official', here, 492));
  let list = discoveryPlaylists.filter((p) => p.source === 'official');
  if (tab === 'favourites') list = list.filter((p) => discoveryState.saved.has(p.id));
  else if (tab === 'replay') list = list.filter((p) => discoveryState.replay.has(p.id));
  // Searching spans the archive, while the calendar's normal view is the selected month.
  else if (!here.q) list = list.filter((p) => p.year === year && p.month === month);
  list = list.filter((p) => matches(p, here));
  const pages = Math.max(1, Math.ceil(list.length / 2)), page = pageIndex(here.page, pages);
  list.slice(page * 2, page * 2 + 2).forEach((p, i) => {
    const y = 590 + i * 90;
    parts.push(playlistRow(kit, nav, p, 'official', here, y, i, { x: 730, w: 870 }));
    parts.push(button(kit, 'favourite-' + i, 1290, y, 220, discoveryState.saved.has(p.id) ? 'Favourited' : 'Favourite', () => {
      toggleId(discoveryState.saved, p.id); nav.go('official', here);
    }, { accent: discoveryState.saved.has(p.id) }));
  });
  if (!list.length) parts.push(note(kit, 'empty', 800, 610, 860, ['No playlists here yet.', 'Try another month, or clear the filters.']));
  parts.push(...pager(kit, nav, 'official', here, page, pages, 760), back(kit, nav));
  return parts;
}

/** Guard every Community route, including direct mock links. The native kit owns Premium feedback. */
function communityGate(ctx, route) {
  const { kit, nav, params = {} } = ctx;
  if (!isPaid()) return [heading(kit, 800, 220, 'Community playlists', 'Browse and create with AeroBeat Premium.'),
    button(kit, 'premium', 800, 420, 420, 'Explore Community', () => nav.go('community'), { locked: true }), back(kit, nav)];
  if (!discoveryState.acceptedWarning && route !== 'community-warning') {
    // Let the current build finish before changing screens.
    queueMicrotask(() => { if (nav.current === route) nav.go('community-warning', { next: route, nextParams: { ...params } }); });
    return warning({ ...ctx, params: { next: route, nextParams: { ...params } } });
  }
  return null;
}
function warning({ kit, nav, params = {} }) {
  if (!isPaid()) return communityGate({ kit, nav, params }, 'community-warning');
  // Parent preview may send a direct Community entry through this warning too.
  const allowed = ['community', 'community-create', 'community-creator', 'discovery-search', 'discovery-name', 'discovery-preview'];
  const next = allowed.includes(params.next) ? params.next : 'community';
  return [heading(kit, 800, 170, 'Before you explore Community'),
    note(kit, 'warning', 800, 370, 1000, ['Community content is unmoderated.',
      'Playlists publish immediately, without prior review.', 'Names, songs or artwork may be offensive or unsuitable.',
      'Use Issue on a playlist to report a problem.', 'This review uses fake content; no real service is connected.']),
    button(kit, 'warning-continue', 800, 640, 340, 'Continue', () => {
      discoveryState.acceptedWarning = true; nav.go(next, params.nextParams || {});
    }, { accent: true }), back(kit, nav)];
}
function community(ctx) {
  const gate = communityGate(ctx, 'community'); if (gate) return gate;
  const { kit, nav, params = {} } = ctx;
  // The common preview returns only to 'community'; preserve a creator origin there too.
  if (params.creator) return creator(ctx);
  const tab = ['trending', 'new', 'saved'].includes(params.tab) ? params.tab : 'trending';
  const here = { ...params, tab };
  const parts = [heading(kit, 800, 80, 'Community', 'Premium · playlists by athletes')];
  [['trending', 'Trending'], ['new', 'New'], ['saved', 'Saved']].forEach(([id, label], i) => parts.push(button(kit, 'community-' + id, 430 + i * 300, 180, 270, label,
    () => nav.go('community', { ...here, tab: id, page: 0 }), { accent: tab === id })));
  parts.push(...filters(kit, nav, 'community', here, 260));
  let list = discoveryPlaylists.filter((p) => p.source === 'community' && matches(p, here));
  if (tab === 'saved') list = list.filter((p) => discoveryState.saved.has(p.id));
  else list.sort(tab === 'new' ? (a, b) => b.publishedOrder - a.publishedOrder : (a, b) => b.likes - a.likes);
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = pageIndex(here.page, pages);
  list.slice(page * PER, page * PER + PER).forEach((p, i) => {
    const y = 352 + i * 94;
    parts.push(playlistRow(kit, nav, p, 'community', here, y, i, { x: 640, w: 710 }));
    parts.push(button(kit, 'creator-' + i, 1130, y - 16, 230, p.creator, () => nav.go('community-creator', { creator: p.creator, fromParams: here }), { h: 42, size: 16 }));
    parts.push(button(kit, 'save-' + i, 1370, y + 10, 180, discoveryState.saved.has(p.id) ? 'Saved' : 'Save', () => {
      toggleId(discoveryState.saved, p.id); nav.go('community', here);
    }, { h: 48, accent: discoveryState.saved.has(p.id) }));
  });
  if (!list.length) parts.push(note(kit, 'empty', 800, 460, 880, ['No playlists match.', tab === 'saved' ? 'Save a playlist from Trending or New.' : 'Try clearing the filters.']));
  parts.push(...pager(kit, nav, 'community', here, page, pages, 744));
  parts.push(button(kit, 'create', 1280, 830, 360, 'Create a playlist', () => nav.go('community-create'), { h: 72, accent: true }));
  parts.push(back(kit, nav));
  return parts;
}
function creator(ctx) {
  const gate = communityGate(ctx, 'community-creator'); if (gate) return gate;
  const { kit, nav, params = {} } = ctx;
  const who = params.creator || CREATORS[0];
  const list = discoveryPlaylists.filter((p) => p.source === 'community' && p.creator === who);
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = pageIndex(params.page, pages);
  const parts = [heading(kit, 800, 110, who, 'Community creator · published playlists')];
  list.slice(page * PER, page * PER + PER).forEach((p, i) => parts.push(playlistRow(kit, nav, p, 'community',
    { creator: who, page, fromParams: params.fromParams || {} }, 270 + i * 100, i, { x: 800, w: 1000 })));
  if (!list.length) parts.push(note(kit, 'empty', 800, 400, 860, ['No published playlists yet.']));
  parts.push(...pager(kit, nav, 'community-creator', params, page, pages, 720));
  parts.push(back(kit, nav, 'community', params.fromParams || {}, 'Community'));
  return parts;
}

function search(ctx) {
  const { kit, nav, params = {} } = ctx;
  const from = params.from === 'community' ? 'community' : 'official';
  if (from === 'community') { const gate = communityGate(ctx, 'discovery-search'); if (gate) return gate; }
  const parts = [heading(kit, 800, 130, 'Find an artist or song', 'Search includes playlist names. Fake catalogue only.')];
  const field = note(kit, 'search-field', 700, 270, 720, [discoveryState.query || 'Type a name']);
  const setQuery = (value) => { discoveryState.query = value.slice(0, 24); field.set({ draw: (g, W) => T(g, discoveryState.query || 'Type a name', 28, 36, { size: 23, max: W - 56 }) }); };
  const keys = keyboard(kit, { x: 800, y: 400, onKey: (k) => setQuery(k === 'back' ? discoveryState.query.slice(0, -1) : discoveryState.query + (k === '_' ? ' ' : k)) });
  parts.push(field, ...keys,
    button(kit, 'search-submit', 800, 650, 320, 'Show results', () => nav.go(from, { ...(params.fromParams || {}), q: discoveryState.query.trim(), page: 0 }), { accent: true }),
    button(kit, 'search-clear', 1160, 270, 180, 'Clear', () => setQuery('')),
    back(kit, nav, from, params.fromParams || {}, from === 'official' ? 'Official' : 'Community'));
  return parts;
}

function create(ctx) {
  const gate = communityGate(ctx, 'community-create'); if (gate) return gate;
  const { kit, nav, params = {} } = ctx;
  const songs = MUSIC.songs.filter((s) => s.state === 'ready');
  const pages = Math.max(1, Math.ceil(songs.length / 4)), page = pageIndex(params.page, pages);
  const parts = [heading(kit, 800, 80, 'Create a Community playlist', 'Mock only · publishes immediately, without review')];
  parts.push(button(kit, 'draft-name', 800, 190, 800, discoveryState.draftName || 'Name your playlist', () => nav.go('discovery-name'), { size: 22 }));
  parts.push(note(kit, 'draft-summary', 800, 270, 950, [`${discoveryState.draftSongs.size} songs selected · choose at least 2 ready songs`]));
  songs.slice(page * 4, page * 4 + 4).forEach((s, i) => parts.push(button(kit, 'draft-song-' + i, 800, 350 + i * 80, 980,
    `${discoveryState.draftSongs.has(s.id) ? 'Selected · ' : ''}${s.title} · ${s.artist}`, () => {
      toggleId(discoveryState.draftSongs, s.id); nav.go('community-create', { page });
    }, { accent: discoveryState.draftSongs.has(s.id), size: 18, h: 62 })));
  parts.push(...pager(kit, nav, 'community-create', params, page, pages, 700));
  parts.push(button(kit, 'publish', 1230, 830, 430, 'Publish now · mock', () => {
    if (!discoveryState.draftName.trim() || discoveryState.draftSongs.size < 2) return;
    const selected = songs.filter((s) => discoveryState.draftSongs.has(s.id)).map((s) => ({ ...s }));
    const id = 'discovery-community-published-' + (discoveryState.published.length + 1);
    const p = makePlaylist(id, discoveryState.draftName.trim(), 0, { source: 'community', owner: state.handle, creator: state.handle,
      songs: selected, total: `${Math.round(selected.reduce((n, s) => n + s.sec, 0) / 60)} min`, community: `By ${state.handle}`,
      genre: 'Pop', intensity: 'Steady', likes: 0, publishedOrder: 100 + discoveryState.published.length, mockPublished: true });
    discoveryPlaylists.push(p); discoveryState.published.push(id);
    discoveryState.draftName = ''; discoveryState.draftSongs.clear();
    preview(nav, p, 'community', { tab: 'new' });
  }, { h: 72, accent: true, disabled: !discoveryState.draftName.trim() || discoveryState.draftSongs.size < 2 }));
  parts.push(back(kit, nav, 'community', {}, 'Community'));
  return parts;
}
function draftName(ctx) {
  const gate = communityGate(ctx, 'discovery-name'); if (gate) return gate;
  const { kit, nav } = ctx;
  const parts = [heading(kit, 800, 130, 'Name your playlist')];
  const field = note(kit, 'name-field', 800, 270, 820, [discoveryState.draftName || 'Type a name']);
  parts.push(field, ...keyboard(kit, { x: 800, y: 400, onKey: (k) => {
    discoveryState.draftName = (k === 'back' ? discoveryState.draftName.slice(0, -1) : discoveryState.draftName + (k === '_' ? ' ' : k)).slice(0, 28);
    field.set({ draw: (g, W) => T(g, discoveryState.draftName || 'Type a name', 28, 36, { size: 23, max: W - 56 }) });
  } }), button(kit, 'name-done', 800, 650, 300, 'Done', () => nav.go('community-create'), { accent: true }),
  back(kit, nav, 'community-create', {}, 'Create playlist'));
  return parts;
}

export const discoveryScreens = {
  official: { build: official, back: () => ['home', {}] },
  community: { build: community, back: (p) => p.creator ? ['community', p.fromParams || {}] : ['home', {}] },
  'community-warning': { build: warning, back: () => ['home', {}] },
  'community-creator': { build: creator, back: (p) => ['community', p.fromParams || {}] },
  'community-create': { build: create, back: () => ['community', {}] },
  'discovery-search': { build: search, back: (p) => [p.from === 'community' ? 'community' : 'official', p.fromParams || {}] },
  'discovery-name': { build: draftName, back: () => ['community-create', {}] },
};
