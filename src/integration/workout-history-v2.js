// @ts-check
// Account > Profile > Workout history (bfbg.50): the host side of the shared history screen.
// Owns the query, filters, cursor pages and DELETE; the screen owns layout and the confirmation.
import { deleteHistory, readHistory } from './workout-history.js';

const DATES = [['', 'Any time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last year']];
const MODES = [['', 'Any mode'], ['flow', 'Flow'], ['boxing', 'Boxing'], ['mixed', 'Mix']];
const INPUTS = [['', 'Any input'], ['vr', 'VR'], ['webcam', 'Webcam'], ['mouse', 'Mouse'], ['touch', 'Touch']];
const GRADES = [['', 'Any grade'], ...['S', 'A+', 'A', 'B', 'C', 'D', 'E'].map(g => [g, g])];
const FILTERS = { date: ['Date', DATES], mode: ['Mode', MODES], input: ['Input', INPUTS], grade: ['Grade', GRADES] };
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
 *   catalogPlaylist?: (id: string) => ({name?: string, maps?: {songName?: string, seconds?: number}[]} | null | undefined),
 *   timeZone?: () => string, now?: () => number}} options
 */
export function createHistoryController({ request, isCurrent, refresh, onRemoved, openPlaylist, say = () => {}, catalogPlaylist = () => null,
  timeZone = () => '', now = () => Date.now() }) {
  const state = { query: '', draft: '', typing: false, filters: { date: '', mode: '', input: '', grade: '' },
    items: /** @type {import('./workout-history.js').HistoryItem[]} */ ([]), cursor: /** @type {string|null} */ (null),
    status: /** @type {'loading'|'ready'|'empty'|'unavailable'|'error'} */ ('loading'), loading: false, moreFailed: false, deleting: false };
  let generation = 0;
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
      const known = new Set(state.items.map(i => i.id));
      state.items = [...state.items, ...page.items.filter(i => !known.has(i.id))];
      state.cursor = page.nextCursor;
      state.status = state.items.length ? 'ready' : 'empty';
    } else if (reset || page.status === 'unavailable') state.status = page.status;
    else state.moreFailed = true; // Keep the cursor: the list offers "Couldn't load more · Retry".
    show();
  }
  /** @param {import('./workout-history.js').HistoryItem} item */
  function row(item) {
    const playlist = item.kind === 'playlist';
    const catalog = playlist && item.playlist ? catalogPlaylist(item.playlist) : null;
    const songs = item.songs.map((s, i) => ({ id: `${item.id}:${i}`, title: s.title ?? s.song ?? 'Song', artist: s.artist, grade: s.grade, pointsLabel: points(s.score) }));
    const at = item.at ? new Date(item.at) : null, valid = at && Number.isFinite(at.getTime());
    const sameYear = valid && at.getFullYear() === new Date(now()).getFullYear();
    const title = item.title ?? (playlist ? catalog?.name : null) ?? songs[0]?.title ?? (playlist ? 'Playlist' : 'Song');
    const minutes = s => (typeof s === 'number' && s > 0 ? `${Math.max(1, Math.round(s / 60))} min` : null);
    // The Search/Library playlist hover: the catalog playlist's songs and lengths when known, else the run's songs.
    const hover = playlist ? { summary: [`${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`, clock(item.durationSec)].filter(Boolean).join(' · '),
      songs: catalog?.maps?.length ? catalog.maps.map((m, i) => ({ id: String(i), title: m.songName ?? 'Song', length: minutes(m.seconds) }))
        : songs.map(s => ({ id: s.id, title: s.title, length: null })) } : null;
    return { id: item.id, kind: playlist ? 'playlist' : 'song', title,
      dateLabel: valid ? at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }) : null,
      timeLabel: clock(item.durationSec), caloriesLabel: typeof item.calories === 'number' ? `${Math.round(item.calories)} kcal` : null,
      pointsLabel: points(item.points), grade: item.grade, accuracy: item.accuracy, feverKept: item.feverKept === true,
      songs: playlist ? songs : [], openable: Boolean(playlist && item.playlist && openPlaylist), deleteDisabled: state.deleting, hover };
  }
  const model = () => ({
    status: state.status, query: state.typing ? state.draft : state.query, typing: state.typing, disabled: state.deleting,
    filters: Object.fromEntries(Object.entries(FILTERS).map(([key, [label, options]]) => {
      const value = state.filters[key];
      return [key, { label, value: options.find(([id]) => id === value)?.[1] ?? options[0][1],
        options: options.map(([id, text]) => ({ id, label: text, selected: id === value })) }];
    })),
    rows: state.items.map(row), paging: state.status === 'ready' ? { canNext: Boolean(state.cursor), loading: state.loading, failed: state.moreFailed } : null,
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
    openPlaylist(rowId) { const item = state.items.find(i => i.id === rowId); if (item?.playlist) openPlaylist?.(item.playlist); },
    deleteRun: id => { void remove(id); },
  };
  return { state, model, actions, load: () => load(true) };
}
