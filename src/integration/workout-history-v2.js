// @ts-check
// Account > Profile > Workout history (bfbg.50): the host side of the shared history screen.
// Owns the query, filters, cursor pages and DELETE; the screen owns layout and the confirmation.
/** @typedef {{provider?: string, mapId?: string, id?: string, songName?: string, name?: string, artist?: string, seconds?: number, cover?: string | null, coverVariants?: unknown}} KnownMap */
/** @typedef {{id?: string, name?: string, source?: string, cover?: string | null, coverVariants?: unknown, maps?: KnownMap[]}} KnownPlaylist */
import { deleteHistory, readHistory } from './workout-history.js';

const DATES = [['', 'Any time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last year']];
const MODES = [['', 'Any mode'], ['flow', 'Flow'], ['boxing', 'Boxing'], ['mixed', 'Mix']];
const INPUTS = [['', 'Any input'], ['vr', 'VR'], ['ar', 'AR'], ['webcam', 'Webcam'], ['mouse', 'Mouse'], ['touch', 'Touch']];
const GRADES = [['', 'Any grade'], ...['S', 'A+', 'A', 'B', 'C', 'D', 'E'].map(g => [g, g])];
const FILTERS = { date: ['Date', DATES], mode: ['Mode', MODES], input: ['Input', INPUTS], grade: ['Grade', GRADES] };
// Row facts also name inputs the filter does not offer.
const pairs = (/** @type {string[][]} */ rows) => new Map(rows.map(([id, label]) => [id, label]));
const MODE_LABELS = pairs(MODES.slice(1)), INPUT_LABELS = pairs([...INPUTS.slice(1), ['gamepad', 'Gamepad'], ['keyboard', 'Keyboard']]);
/** "beatsaver:1a2b" for a menu map, as a history song and workout-result key it. @param {{provider?: string, mapId?: string, id?: string}} map */
const songKey = map => {
  const provider = map?.provider ?? (map?.id ? 'beatsaver' : ''), mapId = map?.mapId ?? map?.id;
  return provider && mapId ? `${provider}:${provider === 'beatsaver' ? String(mapId).toLowerCase() : mapId}` : null;
};
/** A song workout key: a BeatSaver map or one of the athlete's uploads (jc61). */
const SONG_KEY = /^(?:beatsaver:[a-z0-9]+|upload:upload-[a-z0-9-]+)$/;
/** The song a song row opens alone, lowercasing BeatSaver ids as history keys them. @param {import('./workout-history.js').HistoryItem} item */
const rowSong = item => [item.songs[0]?.song, item.playlist].map(k => (typeof k === 'string' && k.toLowerCase().startsWith('beatsaver:') ? k.toLowerCase() : k))
  .find(k => typeof k === 'string' && SONG_KEY.test(k)) ?? null;
/** A raw song or playlist key: a known provider and an id ("beatsaver:1a2b", "upload:…"), never a title like "re:member" (iqcm). */
const RAW_KEY = /^(?:beatsaver|upload|aerobeat):[\w.-]+$/i;
/** A stored title, unless it is empty or a raw key (never shown). @param {string | null} t */
const titled = t => (t && t.trim() && !RAW_KEY.test(t.trim()) ? t : null);
const points = n => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : null);
/** 1450 → "24:10", 3725 → "1:02:05". @param {number|null} s */
const clock = s => {
  if (typeof s !== 'number' || !Number.isFinite(s) || s < 0) return null;
  const t = Math.round(s), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
/**
 * `from` for "the last N days": the server reads from/to as UTC days, so send the UTC day holding the
 * local midnight that starts the window (today and the N-1 days before it). No `to`: it is always today,
 * and a local evening is already tomorrow in UTC. @param {number} now @param {number} days
 */
const windowStart = (now, days) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1)); return d.toISOString().slice(0, 10); };

/**
 * @param {{request: import('./workout-history.js').HistoryRequest, isCurrent: () => boolean, refresh: () => void,
 *   onRemoved?: () => void, openPlaylist?: (playlistId: string) => void, say?: (text: string) => void,
 *   known?: () => Iterable<KnownPlaylist | null | undefined>, coverImage?: (url: string | null, variants: unknown) => unknown,
 *   timeZone?: () => string, now?: () => number}} options
 * `known` lists the playlists this page already has (catalog, bookmarks, recent): old rows and single-song rows
 * come back without a title, so names, artists and covers are read from them. No lookup ever fetches.
 * `openPlaylist` receives a playlist id, or a song key ("beatsaver:af9", "upload:upload-…") for a song row.
 */
export function createHistoryController({ request, isCurrent, refresh, onRemoved, openPlaylist, say = () => {}, known = () => [],
  coverImage = () => null, timeZone = () => '', now = () => Date.now() }) {
  const state = { query: '', draft: '', typing: false, filters: { date: '', mode: '', input: '', grade: '' },
    items: /** @type {import('./workout-history.js').HistoryItem[]} */ ([]), cursor: /** @type {string|null} */ (null),
    status: /** @type {'loading'|'ready'|'empty'|'unavailable'|'error'} */ ('loading'), loading: false, moreFailed: false, deleting: false };
  let generation = 0, index = /** @type {ReturnType<typeof lookup> | null} */ (null);
  const show = () => { if (isCurrent()) refresh(); };
  function filterQuery() {
    const f = state.filters, days = Number(f.date);
    return { q: state.query, mode: f.mode, input: f.input, grade: f.grade, ...(days ? { from: windowStart(now(), days) } : {}) };
  }
  /** First page (reset) or the next cursor page. State settles even off screen; show() repaints only when current.
   * @param {boolean} reset */
  async function load(reset) {
    if (!reset && (state.loading || !state.cursor || state.status !== 'ready')) return;
    const token = reset ? ++generation : generation;
    if (reset) { state.items = []; state.cursor = null; state.status = 'loading'; }
    state.loading = true; state.moreFailed = false; show();
    const page = await readHistory(request, filterQuery(), reset ? null : state.cursor);
    if (token !== generation) return; // A newer search, filter or retry owns the list.
    state.loading = false;
    if (page.status === 'ready') {
      index = null;
      const known = new Set(state.items.map(i => i.id));
      state.items = [...state.items, ...page.items.filter(i => !known.has(i.id))];
      state.cursor = page.nextCursor;
      state.status = state.items.length ? 'ready' : 'empty';
    } else if (reset || page.status === 'unavailable') state.status = page.status;
    else state.moreFailed = true; // Keep the cursor: the list offers "Couldn't load more · Retry".
    show();
  }
  /** Known playlists by id and their songs by key, built again when a page arrives or the page's playlists change
   * (knownChanged, yb9x), never per keystroke. */
  function lookup() {
    const playlists = new Map(), songs = new Map(), uploads = new Set();
    for (const p of known()) {
      if (!p?.id || p.source === 'loading') continue;
      if (!playlists.has(p.id)) playlists.set(p.id, p);
      for (const m of p.maps ?? []) {
        const key = songKey(m); if (key && !songs.has(key)) songs.set(key, m);
        // History keys an upload by its song ID ("upload:upload-…"), not its package map ID.
        if (m.provider === 'upload' && m.songId) uploads.add(`upload:${m.songId}`);
      }
    }
    return { playlists, songs, uploads };
  }
  /** A menu image for a playlist (its own cover, else its first song's, as Search shows it) or a song. @param {KnownPlaylist | KnownMap | null | undefined} p */
  function cover(p) {
    if (!p) return null;
    const first = 'maps' in p ? p.maps?.[0] : null, url = p.cover ?? first?.cover ?? null;
    const variants = p.coverVariants ?? (p.cover ? undefined : first?.coverVariants);
    return url || variants ? coverImage(url, variants) ?? null : null;
  }
  /** What Open opens: a playlist row's playlist, or a song row's song alone (jc61). An upload opens only when
   * My Music knows it. @param {import('./workout-history.js').HistoryItem} item @param {ReturnType<typeof lookup>} index */
  function openTarget(item, { uploads }) {
    if (item.kind === 'playlist') return item.playlist || null;
    const song = rowSong(item);
    return song && (song.startsWith('beatsaver:') || uploads.has(song)) ? song : null;
  }
  /** @param {import('./workout-history.js').HistoryItem} item @param {ReturnType<typeof lookup>} index */
  function row(item, index) {
    const { playlists, songs: maps } = index;
    const playlist = item.kind === 'playlist';
    const catalog = playlist && item.playlist ? playlists.get(item.playlist) : null;
    const found = item.songs.map(s => (s.song ? maps.get(s.song.toLowerCase().startsWith('beatsaver:') ? s.song.toLowerCase() : s.song) : null) ?? null);
    const names = item.songs.map((s, i) => titled(s.title) ?? titled(found[i]?.songName || found[i]?.name || null));
    // Never a raw "beatsaver:1a2b": a song nothing names is an Unknown song.
    const songs = item.songs.map((s, i) => ({ id: `${item.id}:${i}`, title: names[i] ?? 'Unknown song',
      artist: s.artist ?? (found[i]?.artist || null), grade: s.grade, pointsLabel: points(s.score) }));
    const at = item.at ? new Date(item.at) : null, valid = at && Number.isFinite(at.getTime());
    const sameYear = valid && at.getFullYear() === new Date(now()).getFullYear();
    // A one-song playlist run (a single song played as a workout) takes its song's name.
    const named = names.length === 1 ? names[0] : null;
    const title = titled(item.title) ?? (playlist ? titled(catalog?.name ?? null) ?? named ?? 'Unknown playlist' : named ?? 'Unknown song');
    const minutes = s => (typeof s === 'number' && s > 0 ? `${Math.max(1, Math.round(s / 60))} min` : null);
    // The Search/Library playlist hover: the catalog playlist's songs and lengths when known, else the run's songs.
    const hover = playlist ? { summary: [`${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`, clock(item.durationSec)].filter(Boolean).join(' · '),
      songs: catalog?.maps?.length ? catalog.maps.map((m, i) => ({ id: String(i), title: titled(m.songName || m.name || null) ?? 'Unknown song', length: minutes(m.seconds) }))
        : songs.map(s => ({ id: s.id, title: s.title, length: null })) } : null;
    return { id: item.id, kind: playlist ? 'playlist' : 'song', title,
      // Known covers first (they may be GPU-compressed variants); else the cover the server names for a released playlist.
      cover: cover(playlist ? catalog ?? (songs.length === 1 ? found[0] : null) ?? found.find(m => m?.cover || m?.coverVariants) : found[0])
        ?? (playlist && item.cover ? coverImage(item.cover, undefined) ?? null : null),
      modeLabel: MODE_LABELS.get(item.mode ?? '') ?? null, inputLabel: INPUT_LABELS.get(item.input ?? '') ?? null,
      dateLabel: valid ? at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }) : null,
      timeLabel: clock(item.durationSec), caloriesLabel: typeof item.calories === 'number' ? `${Math.round(item.calories)} kcal` : null,
      pointsLabel: points(item.points), grade: item.grade, accuracy: item.accuracy, feverKept: item.feverKept === true,
      songs: playlist ? songs : [], openable: Boolean(openTarget(item, index) && openPlaylist), deleteDisabled: state.deleting, hover };
  }
  const model = () => ({
    status: state.status, query: state.typing ? state.draft : state.query, typing: state.typing, disabled: state.deleting,
    filters: Object.fromEntries(Object.entries(FILTERS).map(([key, [label, options]]) => {
      const value = state.filters[key];
      return [key, { label, value: options.find(([id]) => id === value)?.[1] ?? options[0][1],
        options: options.map(([id, text]) => ({ id, label: text, selected: id === value })) }];
    })),
    rows: state.items.map(item => row(item, index ??= lookup())), paging: state.status === 'ready' ? { canNext: Boolean(state.cursor), loading: state.loading, failed: state.moreFailed } : null,
  });
  async function remove(id) {
    if (state.deleting || !state.items.some(i => i.id === id)) return;
    state.deleting = true; show();
    const result = await deleteHistory(request, id, timeZone());
    state.deleting = false;
    if (result.status === 'removed' || result.status === 'missing') {
      // Drop the row in place (the keyset cursor is unaffected), so the list keeps its scroll position.
      state.items = state.items.filter(i => i.id !== id);
      say(result.status === 'removed' ? 'Workout removed.' : 'That workout was already removed.');
      onRemoved?.();
      if (!state.items.length) { void load(true); return; }
      show(); return;
    }
    say(result.status === 'unavailable' ? 'Removing workouts is not available yet.' : `Could not remove this workout (${result.message}).`);
    show();
  }
  const actions = {
    /** Typing edits a draft; Enter (submit) searches it. @param {string} value @param {boolean} [typing] */
    type(value, typing = true) { state.draft = String(value ?? '').slice(0, 64); state.typing = typing; show(); },
    search(value) {
      const query = String(value ?? state.draft).trim().slice(0, 64);
      state.typing = false; state.draft = query;
      if (query === state.query) { show(); return; }
      state.query = query; void load(true);
    },
    cancelTyping() { state.typing = false; state.draft = state.query; show(); },
    selectFilter(key, id) { if (!(key in FILTERS) || state.filters[key] === id) return; state.filters = { ...state.filters, [key]: id }; void load(true); },
    loadMore: () => { void load(false); },
    retry: () => { void load(true); },
    openPlaylist(rowId) { const item = state.items.find(i => i.id === rowId), target = item && openTarget(item, index ??= lookup()); if (target) openPlaylist?.(target); },
    deleteRun: id => { void remove(id); },
  };
  /** The page learned more playlists (catalog, My Music, a bookmark list): names and covers are read again on the next paint. */
  const knownChanged = () => { index = null; };
  return { state, model, actions, load: () => load(true), knownChanged };
}
