import { isNarrow, narrowFramedScreens, buildHomeV2Bars as kitBars, NAV_OPTIONS } from '@aerobeat/web-ui/menu-kit';
import { createComingSoonScreen, createHomeScreen, createLibraryScreen, createSettingsScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { state, cover, PLAYLISTS, LIBRARY } from './data.js';
import { nextPlaylists } from './playlist-samples.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { demoAction } from './demo-picker.js';
import { buildSearchV2 } from './screens-search-v2.js';

// Home and Library bodies are the shared @aerobeat/web-ui/screens presenters (createHomeScreen, createLibraryScreen).
// This module only translates the review-local fixtures below into their display models and implements their named
// actions. All state here is review-local. No friend, ranking, goal or reaction service is called.
export const homeV2State = {
  view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts',
  community: 'friends', feed: 'ready', friends: 'mixed',
  points: 12345, level: 12, completedDays: 3, joined: null,
  reacted: new Set(), reactions: [
    { heart: 12, applause: 4, fire: 8 }, { heart: 5, applause: 2, fire: 3 }, { heart: 7, applause: 1, fire: 5 },
    { heart: 9, applause: 3, fire: 2 }, { heart: 4, applause: 2, fire: 6 },
  ],
};
// Every card opens the free Home v2 Playlist preview (Derrick 08:06: no lock on browsing or playing).
const catalog = [...nextPlaylists, ...Object.values(PLAYLISTS), ...LIBRARY];
// Mock categories only. The SDK flattens these three groups into one carousel.
const rows = ['Recommended', 'Popular', 'New to you'];
const homePlaylists = catalog.slice(0, 9);
export const homePlaylistIds = Object.freeze(homePlaylists.map(p => p.id));
const library = { query: '', filter: 'recent', row: 0 };
let selectedLibraryPlaylist = null;
export const libraryPlaylist = id => selectedLibraryPlaylist?.id === id ? selectedLibraryPlaylist : null;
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
export function homeV2ActivityEvent(a) {
  if (a.levelAfter > a.allTimeMaxBefore && a.levelAfter > a.levelBefore) return `Level up ${a.levelBefore} → ${a.levelAfter}`;
  if (a.achievement) return 'Achievement earned';
  return a.highScore ? 'New High Score' : 'Finished playlist';
}
let runtime = null;
function enter(nav, panel = 'home') { homeV2State.panel = panel; nav.go('home-v2', { panel }); }
function demo({ kit, nav }) {
  const change = (name, label, fn, group) => demoAction({ kit, name, label, group, onSelect: () => { fn(); nav.refresh(); } });
  for (const view of ['three-rows', 'two-rows']) change(`v2-${view}`, view === 'three-rows' ? 'Three workout rows' : 'Two visible rows + scroll', () => { homeV2State.view = view; }, 'Home layout');
  // Derrick 21:34: the mobile panel-tab strip is the locked-in narrow design (no pan/rotate comparisons).
  for (const feed of ['ready', 'loading', 'empty', 'error']) change(`v2-feed-${feed}`, `Workouts: ${feed}`, () => { homeV2State.feed = feed; }, 'Workouts');
  for (const friends of ['mixed', 'offline', 'empty']) change(`v2-friends-${friends}`, `Friends: ${friends === 'mixed' ? 'online and offline' : friends}`, () => { homeV2State.friends = friends; }, 'Community');
  change('v2-goal-complete', 'Weekly goal reached', () => { homeV2State.completedDays = weeklyGoalState.days; }, 'Progress');
  change('v2-goal-start', 'New week', () => { homeV2State.completedDays = 0; }, 'Progress');
}

// ---- Display models (fixtures -> shared HomeModel / LibraryModel) ----------------------------------------------
function playlistFor(row, absoluteIndex) {
  if (row === 0 && absoluteIndex === 0) return catalog.find(p => p.id === 'next-for-you') || catalog[0];
  return catalog[(absoluteIndex + row * 3) % catalog.length];
}
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
/** Hover-card copy for playlist p: song count, total length and one row per song. */
function hoverFor(p) {
  const songs = p.songs ?? [], total = songs.reduce((a, s) => a + (s.sec ?? 0), 0);
  // Critic r3 275: the same count and length wording as Playlist preview and the cards ("20 songs · 63 min"), not a raw m:ss total.
  return { summary: `${songs.length} songs · ${p.total ?? `${Math.max(1, Math.round(total / 60))} min`}`, songs: songs.map((s, i) => ({ id: `${p.id}-${i}`, title: s.title, length: s.length ?? clock(s.sec ?? 0) })) };
}
/** One playlist tile record. completed: the signed-in athlete's fixture completion (guests have none). */
const tileRecord = (p, completed) => ({ id: p.id, name: p.name, artwork: cover(p.cover), completed, disabled: false, hover: hoverFor(p),
  minutes: Number.parseInt(p.total, 10) || null });
const guest = () => state.account === 'guest';
import { liveDaily, today, loadLibrary } from './daily.js';
function homeModel() {
  const daily = liveDaily ? today : PLAYLISTS.daily;
  const done = guest() ? 0 : homeV2State.completedDays;
  const friends = homeV2State.friends === 'empty' ? [] : people.map(p => ({ ...p, online: homeV2State.friends === 'offline' ? false : p.online }))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.ago - b.ago);
  return {
    progress: { goalDays: weeklyGoalState.days, completedDays: done, level: guest() ? 0 : homeV2State.level, points: guest() ? 0 : homeV2State.points,
      days: Array.from({ length: 7 }, (_, i) => !guest() && i < done) },
    today: daily ? tileRecord(daily, !guest() && daily.completed === true)
      : { id: 'daily', name: 'Daily playlist unavailable', artwork: null, completed: false, disabled: true },
    rows: [{ id: 'history', label: '', cards: catalog.filter(p => p.id !== PLAYLISTS.daily.id).slice(0, 9).map((p, i) => ({ ...tileRecord(p, !guest() && i % 2 === 0), name: `December ${12 - i} · ${p.name}` })) }],
    feed: { status: homeV2State.feed },
    friends: { status: friends.length ? 'ready' : 'empty', title: 'Find your workout crew', detail: 'Add friends to get started.',
      items: friends.map(p => ({ id: p.id, name: p.name, online: p.online, joinLabel: 'JOIN', joinEnabled: true,
        status: p.online ? p.activity : p.ago < 60 ? 'Just now' : p.ago < 1440 ? `${Math.floor(p.ago / 60)}h ago` : '1 day ago' })) },
    activity: { status: 'ready', title: 'No activity yet', detail: '', items: homeV2Activity.map((a, i) => {
      const event = homeV2ActivityEvent(a), p = catalog.find(p => p.name === a.title) || playlistFor(0, i);
      const reaction = type => ({ count: homeV2State.reactions[i][type], selected: homeV2State.reacted.has(`${i}-${type}`), enabled: true });
      // The friend completed it, so its check is on. Only an earned achievement shows its star (opens Achievements).
      return { id: String(i), name: a.name, event, playlist: tileRecord(p, true), achievementId: event === 'Achievement earned' ? a.achievement : null,
        reactions: { heart: reaction('heart'), applause: reaction('applause'), fire: reaction('fire') } };
    }) },
    view: homeV2State.view, initialPanel: homeV2State.tab === 'stats' || homeV2State.tab === 'community' ? homeV2State.tab : 'workouts',
    initialCommunity: homeV2State.community,
  };
}
function libraryModel(playlists, loading, error) {
  const needle = library.query.trim().toLowerCase();
  const matches = playlists.filter(p => [p.name, ...p.songs.flatMap(s => [s.title, s.artist])]
    .some(value => value?.toLowerCase().includes(needle)));
  return { ...library, loading, error, results: matches.map(p => ({ id: p.id, name: p.name,
    artwork: cover(p.cover), duration: p.total, completed: p.completed, ...hoverFor(p) })) };
}
const openPreview = (nav, id, panel) => nav.go('home-v2-preview', { id, from: 'home-v2', fromParams: { panel } });
/** The live shared Home screen (for in-place updates such as reactions and resize relayout). */
let homeScreen = null;
function buildHome(ctx) {
  const { kit, menu, nav } = ctx;
  const update = () => homeScreen?.update(homeModel());
  homeScreen = ctx.adopt(createHomeScreen({ kit, menu }, { model: homeModel(), actions: {
    openPlaylist: id => openPreview(nav, id, 'home'),
    openAchievement: id => {
      homeV2State.panel = 'settings';
      nav.go('home-v2-achievements', { achievementId: id, animateAchievement: true, from: 'home-v2', fromParams: { panel: 'home' } });
    },
    joinFriend: id => { homeV2State.joined = id; enter(nav, 'lobby'); },
    openFriends: () => nav.go('friends', { from: 'home-v2', fromParams: { panel: 'home' } }),
    // Derrick 09:11 item 3: a reaction updates only its own item in place (count and selection).
    react: (eventId, type) => {
      const i = Number(eventId), key = `${i}-${type}`;
      if (homeV2State.reacted.has(key)) { homeV2State.reacted.delete(key); homeV2State.reactions[i][type]--; }
      else { homeV2State.reacted.add(key); homeV2State.reactions[i][type]++; }
      update();
    },
    retry: () => { homeV2State.feed = 'ready'; update(); },
    selectPanel: tab => { homeV2State.tab = tab; },
    selectCommunity: tab => { homeV2State.community = tab; },
  } }));
  if (runtime) { runtime.builtWidth = kit.layout.width; runtime.kit = kit; }
  return [];
}
function buildLibrary(ctx) {
  const { kit, menu, nav } = ctx;
  let playlists = [], generation = 0, loading = true, error = '';
  const refresh = () => screen.update(libraryModel(playlists, loading, error));
  async function load() {
    const token = ++generation;
    playlists = []; loading = true; error = ''; refresh();
    try {
      const data = await loadLibrary(library.filter);
      if (token !== generation) return;
      playlists = data;
    } catch {
      if (token !== generation) return;
      error = 'Could not load workouts.';
    }
    loading = false; refresh();
  }
  const screen = createLibraryScreen({ kit, menu }, { model: libraryModel([], true, ''), actions: {
    requestQuery: entry => ctx.textEntry.requestQuery({ ...entry, label: 'Search', maxLength: 32 }),
    setQuery(query) { Object.assign(library, { query, row: 0 }); refresh(); },
    setFilter(filter) { Object.assign(library, { filter, row: 0 }); void load(); },
    rememberPosition(filter, row) { Object.assign(library, { filter, row }); },
    openResult(id) {
      selectedLibraryPlaylist = playlists.find(p => p.id === id);
      if (selectedLibraryPlaylist) openPreview(nav, id, 'library');
    },
  } });
  const remove = screen.remove;
  screen.remove = () => { generation++; remove(); };
  ctx.adopt(screen);
  void load();
  return [];
}
// Settings: the kit's shared Settings list (@aerobeat/web-ui/screens createSettingsScreen): native columns, clipped
// scrolling and the centred Up/Down pair beneath the list. This host supplies the ordered entries and maps each
// stable ID to its review route (no route registry crosses into the kit).
/** Extra Settings rows supplied by other review modules (e.g. Family for a parent with linked children).
 * provider(ctx) returns [[id, label, onSelect], ...]; rows appear first, before Audio. */
const settingsProviders = new Set();
export function registerSettingsEntries(provider) { settingsProviders.add(provider); return () => settingsProviders.delete(provider); }
function settings(ctx) {
  const { nav } = ctx;
  const open = route => { homeV2State.panel = 'settings'; nav.go(route, { from: 'home-v2', fromParams: { panel: 'settings' } }); };
  const entries = [
    ...[...settingsProviders].flatMap(provider => provider(ctx) ?? []),
    ['audio', 'Audio', () => open('home-v2-audio')],
    ['theme', 'Theme', () => open('home-v2-theme')],
    ['avatar', 'Avatar', () => open('home-v2-avatar')],
    ['multiplayer', 'Multiplayer', () => open('settings-multiplayer')],
    ['safety', 'Safety', () => open('settings-safety')],
    ['data', 'More', () => open('settings-data')],
    ['weekly', 'Weekly goal', () => nav.go('weekly-goal', { edit: true, from: 'home-v2', fromParams: { panel: 'settings' }, next: 'home-v2', nextParams: { panel: 'settings' } })],
    ['camera-menu-controls', 'Camera Menu Controls', () => open('home-v2-camera-controls')],
    ['themes', 'Themes & achievements', () => open('settings-rewards')],
  ];
  const routes = new Map(entries.map(([id, , onSelect]) => [id, onSelect]));
  return mountScreen(ctx, createSettingsScreen, {
    model: { entries: entries.map(([id, label]) => ({ id, label, disabled: false, locked: false })) },
    actions: { selectSetting: id => routes.get(id)?.() },
  }).parts;
}
const modeIcon = menu => menu.xr.active ? 'exitvr' : state.input === 'vr' ? 'headset' : 'fullscreen';
// Bottom navigation (Derrick Dec 6 00:30; comparison 08:46; Quest 3 review Dec 7 12:22 item 16): the kit's
// measured footer shows all seven sections (Home · Search · Library · Settings · Create · Recordings · Lobby)
// with no More menu whenever they fit at the profile's H3 label; More is only the kit's overflow fallback
// (phones). Wide asks for the approved 960 bar (VR uses its larger centre width).
export { NAV_OPTIONS };
export const navMore = () => NAV_OPTIONS.a.more;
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
    { id: 'calibrate', icon: 'calibrate', tip: 'Recalibrate', onSelect: () => nav.go('home-v2-calibration', { from: nav.current || 'home-v2', fromParams: { ...nav.params } }) },
    { id: 'sound', icon: 'volume', onSelect: () => openSettings('home-v2-audio') },
  ];
  const narrow = isNarrow(menu);
  // Kit header (24px-inset account metrics, 360 two-line utility tip) and measured footer + More modal.
  return kitBars(ctx, { account, utilities, navOption: 'a',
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
  homeScreen = null;
  resetCamera();
  const { nav, menu, params } = ctx;
  const narrow = isNarrow(menu);
  const requested = params.panel || homeV2State.panel;
  const panel = ['home', 'library', 'settings', 'search', 'lobby'].includes(requested) ? requested : 'home';
  homeV2State.panel = panel;
  if (panel === 'home' && ['workouts', 'stats', 'community'].includes(params.tab)) homeV2State.tab = params.tab;
  if (panel === 'home' && ['friends', 'activity'].includes(params.community)) homeV2State.community = params.community;
  demo(ctx);
  // Standalone (non-shell) use builds the shared bars with the body; the shell keeps them persistent.
  const bars = ctx.sharedBars ? [] : buildHomeV2Bars(ctx);
  const out = bars.filter(it => !it.key?.startsWith('v2-nav-'));
  if (panel === 'home') buildHome(ctx);
  else if (panel === 'library') buildLibrary(ctx);
  else if (panel === 'settings') out.push(...settings(ctx));
  else if (panel === 'search') out.push(...buildSearchV2(ctx, narrow));
  else mountScreen(ctx, createComingSoonScreen, { model: { name: 'v2-lobby', title: 'Lobby' }, actions: {} });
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
  };
  // Wide Home follows the live layout width (Derrick Dec 8 item 2). main.js rebuilds only when the profile tokens
  // change; a wider window at the same height changes only kit.layout.width, so hand the shared screen the same
  // model and let it relayout (it keeps its own scroll/panel state).
  let resizeTimer = 0;
  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => {
    const kit = runtime?.kit;
    if (nav.current === 'home-v2' && homeV2State.panel === 'home' && !menu.xr.active && kit && runtime?.builtWidth !== kit.layout.width && homeScreen) {
      runtime.builtWidth = kit.layout.width; homeScreen.update(homeModel());
    }
  }, 220); };
  menu.app.on('update', tick); addEventListener('resize', onResize);
  return () => { menu.app.off('update', tick); removeEventListener('resize', onResize); clearTimeout(resizeTimer); resetCamera(); runtime = null; };
}
