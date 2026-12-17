// Home v2 Search: the shared @aerobeat/web-ui/screens createSearchScreen body (Filters, Results, Playlist detail).
// This module owns the review-local fake catalogue and query/filter engine, translates them into the SearchModel and
// implements its named actions. No search, bookmark or playlist service is called.
import { homeV2Chevron, disableTarget as setDisabled, movingPart, scrollMotion, attachScrollTicker } from '@aerobeat/web-ui/menu-kit';
import { createSearchScreen } from '@aerobeat/web-ui/screens';
import { TARGET_MIN, TARGET_GAP } from './tokens.js';
import { state, cover, PLAYLISTS } from './data.js';
import { providerLogo, providerLogosReady } from './provider-logos.js';

// ---- Fake catalogue ---------------------------------------------------------------------------
/** Approved length buckets (Derrick 15:36). Swap only this array to change the Time tab.
 * Minutes: min inclusive, max exclusive. No Mode/Difficulty filters: content is generated. */
export const SEARCH_TIME_BUCKETS = [
  { label: 'Under 5 min', min: 0, max: 5 },
  { label: '5–15 min', min: 5, max: 15 },
  { label: '15–30 min', min: 15, max: 30 },
  { label: '30–45 min', min: 30, max: 45 },
  { label: '45+ min', min: 45, max: Infinity },
];
export const SEARCH_GENRES = ['Pop', 'Electronic', 'Hip-Hop', 'Rock', 'Latin', 'Dance', 'Indie'];
export const SEARCH_TAGS = [
  ...['High energy', 'Low impact', 'Seated friendly', 'Warm-up', 'Cool-down', 'Holiday'].map(label => ({ label, source: 'aerobeat' })),
  ...['Ranked', 'Curated', 'Speed', 'Tech', 'Fitness', 'Dance'].map(label => ({ label, source: 'beatsaver' })),
];
// Derrick Dec 8 10:53: no source row at the top. Icon-only filter buttons (kit glyphs), each named by its hover tooltip.
// C4 20:39: Provider is one of them (kit 'cloud' glyph): All providers (default) / AeroBeat / BeatSaver, state `source`.
const TABS = [['genre', 'Genre', 'genre'], ['artist', 'Artist', 'artist'], ['creator', 'Creator', 'creator'], ['tag', 'Tag', 'tag'], ['time', 'Time', 'time'], ['source', 'Provider', 'cloud']];
const PROVIDERS = [['aerobeat', 'AeroBeat'], ['beatsaver', 'BeatSaver']];
const POOL = [...new Map(Object.values(PLAYLISTS).flatMap(p => p.songs).map(s => [s.title, s])).values()];
const ABOUT = 'Every song is mapped for Flow and Boxing, with a gentle warm-up at the start and an easy cool-down to finish.';
function entry(n, name, creator, source, genre, tags, plays, count, about) {
  const songs = Array.from({ length: count }, (_, i) => ({ ...POOL[(i * 5 + n) % POOL.length],
    description: i === 0 ? PLAYLISTS.daily.songs[0].description : null }));
  const totalSec = songs.reduce((a, s) => a + s.sec, 0);
  return { id: `search-${n}`, name, owner: creator, creator, source, genre, tags, plays, cover: n % 8 + 1, songs, totalSec,
    total: `${Math.max(1, Math.round(totalSec / 60))} min`, description: `${about} ${ABOUT}`,
    theme: 'frutiger-aqua', themeName: 'Frutiger Aqua', themeNote: about, community: `By ${creator}`, last: null, best: null };
}
export const SEARCH_CATALOG = [
  entry(1, 'Harbour Sprint', 'AeroBeat', 'aerobeat', 'Pop', ['High energy'], 98200, 6, 'Bright pop hooks drive short punching blocks that build toward a fast final chorus.'),
  entry(2, 'Glass Garden Flow', 'mira_moves', 'aerobeat', 'Electronic', ['Low impact', 'Cool-down'], 87400, 11, 'Long, rolling arcs over shimmering synths for a steady, flowing session.'),
  entry(3, 'Quick Warm-up', 'AeroBeat', 'aerobeat', 'Pop', ['Warm-up', 'Low impact'], 76100, 1, 'One easy song to loosen shoulders and wake up your arms before a longer workout.'),
  entry(4, 'Neon Fern Rush', 'kitebeat', 'beatsaver', 'Electronic', ['Speed', 'Fitness'], 71800, 7, 'Quick patterns and bright drops that keep your heart rate up from the first beat.'),
  entry(5, 'Coral Steps', 'tidecoach', 'aerobeat', 'Latin', ['Seated friendly'], 66300, 4, 'Warm Latin rhythms with wide reaches that work just as well from a chair.'),
  entry(6, 'Paper Comet', 'glassmapper', 'beatsaver', 'Rock', ['Tech', 'Curated'], 60950, 12, 'Crunchy guitar riffs with crossing patterns that reward clean, precise swings.'),
  entry(7, 'Lantern Bay Groove', 'nova_fit', 'aerobeat', 'Dance', ['Holiday', 'High energy'], 54200, 8, 'A friendly dance mix with simple, repeating patterns that are easy to learn.'),
  entry(8, 'Open Water Ride', 'AeroBeat', 'aerobeat', 'Indie', ['Low impact', 'Cool-down'], 48700, 15, 'Mellow indie tracks for a long, comfortable session at an even pace.'),
  entry(9, 'Little Thunder', 'kitebeat', 'beatsaver', 'Hip-Hop', ['Ranked', 'Fitness'], 43100, 3, 'Heavy beats and punchy accents in three short, intense songs.'),
  entry(10, 'Orbit Lane', 'glassmapper', 'beatsaver', 'Dance', ['Dance', 'Curated'], 39800, 18, 'A long dance marathon that rolls from bouncy grooves into big, sweeping finales.'),
  entry(11, 'Salt Air Boxing', 'tidecoach', 'aerobeat', 'Hip-Hop', ['High energy', 'Warm-up'], 35600, 5, 'Jabs, hooks and uppercuts timed to laid-back hip-hop grooves.'),
  entry(12, 'Silver Tide', 'beatsmith', 'beatsaver', 'Pop', ['Ranked', 'Speed'], 30400, 2, 'Two upbeat pop songs with quick streams for a short, sharp burst.'),
  entry(13, 'Kite Season', 'mira_moves', 'aerobeat', 'Indie', ['Seated friendly', 'Holiday'], 27100, 9, 'Soft indie songs and roomy patterns for a relaxed, seated-friendly workout.'),
  entry(14, 'Northern Glow Marathon', 'beatsmith', 'beatsaver', 'Rock', ['Fitness', 'Tech'], 21900, 20, 'A big rock set that keeps climbing, built for athletes who want a real challenge.'),
];
const SEARCH_ARTISTS = [...new Set(SEARCH_CATALOG.flatMap(p => p.songs.map(s => s.artist)))].sort();
const SEARCH_CREATORS = [...new Set(SEARCH_CATALOG.map(p => p.creator))].sort();

/** Review-local Search state. Filters combine; results are always most popular first. */
export const searchV2State = {
  source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
  query: { search: '' }, row: 0,
  selected: null, saved: new Set(),
  typing: false, narrowTab: 'results',
};
export function searchV2Results(s = searchV2State) {
  const q = s.query.search.trim().toLowerCase(), bucket = s.time == null ? null : SEARCH_TIME_BUCKETS[s.time];
  return SEARCH_CATALOG.filter(p => (s.source === 'all' || p.source === s.source)
    && (!s.genre || p.genre === s.genre) && (!s.tag || p.tags.includes(s.tag))
    && (!bucket || (p.totalSec / 60 >= bucket.min && p.totalSec / 60 < bucket.max))
    && (!s.artist || p.songs.some(x => x.artist === s.artist)) && (!s.creator || p.creator === s.creator)
    && (!q || p.name.toLowerCase().includes(q) || p.songs.some(x => x.title.toLowerCase().includes(q))))
    .sort((a, b) => b.plays - a.plays);
}
/** Rows for the current left-panel tab; key null means "any". */
function filterItems(s) {
  if (s.tab === 'genre') return [{ key: null, label: 'All genres' }, ...SEARCH_GENRES.map(g => ({ key: g, label: g }))];
  // The provider is not drawn on the row (Derrick Dec 8 10:53); it is the tag's hover text (tip).
  if (s.tab === 'tag') return [{ key: null, label: 'Any tag' }, ...SEARCH_TAGS.filter(t => s.source === 'all' || t.source === s.source)
    .map(t => ({ key: t.label, label: t.label, tip: `${t.label} · ${t.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat'} tag` }))];
  if (s.tab === 'source') return [{ key: 'all', label: 'All providers' }, ...PROVIDERS.map(([key, label]) => ({ key, label }))];
  if (s.tab === 'time') return [{ key: null, label: 'Any length' }, ...SEARCH_TIME_BUCKETS.map((b, i) => ({ key: i, label: b.label }))];
  if (s.tab === 'artist') return [{ key: null, label: 'Any artist' }, ...SEARCH_ARTISTS.map(n => ({ key: n, label: n }))];
  if (s.tab === 'creator') return [{ key: null, label: 'Any creator' }, ...SEARCH_CREATORS.map(n => ({ key: n, label: n }))];
  return [];
}
// The kit's filter list always opens scrolled to the top (no initial offset in its contract), so a selection made
// before this Search body was built could sit below the fold with no visible selected row (critic r4 168). The
// choice active when the body is built is ordered right after the "any" row; frozen per body so rows never move
// under the pointer while choosing.
let pinned = {};
export function searchV2FilterItems(s = searchV2State) {
  const items = filterItems(s), at = items.findIndex(i => i.key === pinned[s.tab] && i.key != null);
  if (at > 1) items.splice(1, 0, ...items.splice(at, 1));
  return items;
}

let results = [];
function recompute() {
  results = searchV2Results();
  searchV2State.selected = (results.find(p => p.id === searchV2State.selected) ?? results[0])?.id ?? null;
}
const selected = () => SEARCH_CATALOG.find(p => p.id === searchV2State.selected) ?? null;

// ---- Clipped scrolling: the shared kit tween/crop/fade; this module owns the registries ----------
// Search, Playlist preview and Theme share these host-owned Sets and one ticker per runtime.
const motions = new Set(), movers = new Set();
/** True while any Search/Preview/Theme/Avatar list tween runs (e2e waits on it before the next click). */
export const searchScrollBusy = () => [...motions].some(m => m.busy);
let tickerMenu = null;
function ensureTicker(menu) {
  if (tickerMenu === menu) return;
  tickerMenu = menu; attachScrollTicker(menu, motions, movers);
}
/** viewport is read live, so a list can move its window when the tab changes. */
// it.scrollViewports: the live clip windows, for the e2e scroll probes.
const mover = (menu, it, viewport) => trackMover(it, movingPart({ menu }, it, viewport, movers), viewport);
// For the e2e layout-rule probes (tools/e2e.mjs checkLayoutRules): it.scrollViewports are the live clip windows;
// it.scrollList is the id of the list motion that first placed it (its chevrons carry the same id);
// it.scrollAbsent marks a pooled row with no item right now (not merely scrolled out of view).
let painting = null, listIds = 0;
export function trackMover(it, place, viewport) {
  it.scrollViewports = Array.isArray(viewport) ? viewport : [viewport];
  return (x, y, busy = false, absent = false) => { it.scrollAbsent = absent; it.scrollList ??= painting?.listId; place(x, y, busy, absent); };
}
// The kit's scrollMotion caps tween advance per frame (menu-kit 8f009ad), so a first-scroll
// GPU hitch pauses the slide instead of skipping it.
function motion(menu, owner, limit, commit, apply) {
  return fitArrows(menu, scrollMotion(menu, 0, limit, commit, apply, motions, owner));
}
/** Derrick Dec 7 18:46 rule 5: a list whose items all fit shows no chevrons at all. Wraps the motion's paint
 * (run by every reset/move/tick), so a list whose content changes (filters, tabs) shows/hides them live. */
export function fitArrows(menu, m) {
  const paint = m.paint;
  m.listId = ++listIds;
  m.paint = () => {
    const outer = painting; painting = m;
    try { paint(); } finally { painting = outer; }
    const none = m.limit() <= 0;
    for (const it of m.arrows) {
      it.scrollList = m.listId;
      if (it.hidden !== none) { it.hidden = none; if (!none) it.redraw(); }
      if (none) setDisabled(menu, it, true);
    }
  };
  return m;
}
/** Whole rows of `pitch` (row + gap) that fit `room` design px (at least one): no artificial max height. */
export const rowsThatFit = (room, pitch, gap) => Math.max(1, Math.floor((room + gap + 0.5) / pitch));
/** Host scroll registries + kit helpers shared with the host-drawn Theme/Account/Avatar/Multiplayer lists. */
export const searchV2Scroll = { mover, motion, ensureTicker };

// ---- List chevrons --------------------------------------------------------------------------------
/** Shared rule (Derrick Dec 8 10:53): a vertical list's Up/Down chevrons are a centred pair beneath it, never beside
 * or above. Returns [up, down] at listBottom + TARGET_GAP, ARROW_DX either side of cx. */
export const ARROW_DX = 55;
export function listArrows(ctx, prefix, cx, listBottom, move, { step = 1, upKey = `${prefix}-up`, downKey = `${prefix}-down` } = {}) {
  const y = listBottom + TARGET_GAP + TARGET_MIN / 2;
  return [homeV2Chevron(ctx, upKey, cx - ARROW_DX, y, 'up', false, () => move(-step)),
    homeV2Chevron(ctx, downKey, cx + ARROW_DX, y, 'down', false, () => move(step))];
}
/** Height a list with chevrons beneath it may use above `bottom` (the chevron row plus its gap). */
export const ARROW_ROW = () => TARGET_GAP + TARGET_MIN;

// ---- Shared Search screen adapter ------------------------------------------------------------------
const FILTER_KEYS = ['genre', 'artist', 'creator', 'tag', 'time', 'source'];
/** Stable option id for a filter row key (null = "any"; time buckets are indices). */
const optionId = key => key === null ? 'any' : String(key);
function filtersModel() {
  return Object.fromEntries(FILTER_KEYS.map(tab => {
    const value = searchV2State[tab];
    const options = searchV2FilterItems({ ...searchV2State, tab }).map(item => ({ id: optionId(item.key), label: item.label,
      selected: item.key === value, ...(item.tip ? { tip: item.tip } : {}) }));
    return [tab, { options }];
  }));
}
const providerName = p => p.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat';
function searchModel() {
  const q = searchV2State.query.search.trim().toLowerCase(), p = selected(), n = results.length;
  return {
    query: searchV2State.query.search, typing: searchV2State.typing,
    filters: filtersModel(),
    results: results.map(r => {
      const song = q && !r.name.toLowerCase().includes(q) ? r.songs.find(s => s.title.toLowerCase().includes(q)) : null;
      return { id: r.id, name: r.name, artwork: cover(r.cover), providerLogo: providerLogo(r.source),
        subtitle: song ? `Includes ${song.title}` : `${r.creator} · ${r.genre} · ${r.songs.length} song${r.songs.length === 1 ? '' : 's'}`,
        summary: `${r.total} · ${providerName(r)}` };
    }),
    selectedId: searchV2State.selected,
    detail: p && { id: p.id, name: p.name, artwork: cover(p.cover), summary: `${p.total} · ${p.songs.length} song${p.songs.length === 1 ? '' : 's'}`,
      creator: `By ${p.creator}`, provider: `${p.genre} · ${providerName(p)}`, description: p.description, bookmarked: searchV2State.saved.has(p.id),
      items: p.songs.map((s, i) => ({ id: `${p.id}-${i}`, title: s.title, artist: s.artist, length: s.length })) },
    feed: { status: n ? 'ready' : 'empty', summary: `${n} workout${n === 1 ? '' : 's'} · Popular first` },
    initialPanel: searchV2State.narrowTab, initialFilter: searchV2State.tab, initialRow: searchV2State.row,
  };
}
let screen = null;
const publish = () => { recompute(); screen?.update(searchModel()); };

/** Search body for Home v2. The shell supplies the shared top/bottom bars; main.js removes the screen on leave. */
export function buildSearchV2(ctx) {
  const { kit, nav, menu, textEntry } = ctx;
  searchV2State.typing = false; // any request of a previous body was closed with it
  pinned = Object.fromEntries(FILTER_KEYS.map(tab => [tab, searchV2State[tab]]));
  recompute();
  screen = ctx.adopt(createSearchScreen({ kit, menu }, { model: searchModel(), actions: {
    // The kit's ONE shared query entry (hidden DOM input flat, world keyboard in XR). `typing` is true while a request
    // is open: the field draws its focus ring and caret; flat results stay live, and in XR the keyboard replaces them
    // (kit 4868d91). Live filtering on every change; the returned cleanup is silent (no submit/cancel callbacks).
    requestQuery: value => {
      const end = () => { if (searchV2State.typing) { searchV2State.typing = false; publish(); } };
      searchV2State.typing = true; publish();
      const cancel = textEntry.requestQuery({ value, label: 'Search', maxLength: 32,
        onChange: v => { searchV2State.query.search = v.slice(0, 32); publish(); },
        onSubmit: v => { searchV2State.query.search = v; end(); }, onCancel: end });
      return () => { cancel?.(); end(); };
    },
    selectFilter: (tab, id) => {
      searchV2State.tab = tab;
      const item = searchV2FilterItems({ ...searchV2State, tab }).find(i => optionId(i.key) === id);
      if (!item) return;
      searchV2State[tab] = item.key;
      // A provider change drops a tag that provider doesn't offer (tags belong to one provider).
      if (tab === 'source' && searchV2State.tag && !SEARCH_TAGS.some(t => t.label === searchV2State.tag && (item.key === 'all' || t.source === item.key))) searchV2State.tag = null;
      publish();
    },
    selectResult: id => {
      searchV2State.selected = id;
      if (kit.metrics.id === 'mobile') searchV2State.narrowTab = 'detail'; // the shared screen switches to its Playlist tab
      publish();
    },
    toggleBookmark: id => {
      if (state.account === 'guest') { nav.go('signin', { from: 'home-v2', fromParams: { panel: 'search' } }); return; }
      if (searchV2State.saved.has(id)) searchV2State.saved.delete(id); else searchV2State.saved.add(id);
      publish();
    },
    // Select always opens the Playlist preview first; only the preview's Workout starts gameplay.
    rememberPosition(filter, row) { Object.assign(searchV2State, { tab: filter, row }); },
    openResult: id => {
      searchV2State.narrowTab = 'results';
      nav.go('home-v2-preview', { id, from: 'home-v2', fromParams: { panel: 'search' } });
    },
  } }));
  const mounted = screen;
  providerLogosReady.then(() => {
    if (screen === mounted && !menu.destroyed && mounted.parts.some(it => it.alive && !it.removing && it.want !== 0))
      mounted.update(searchModel());
  });
  return [];
}
