// @ts-check
import { createLibraryScreen } from '@aerobeat/web-ui/screens';
import { beatsaverDetails, toMenuPlaylist } from './api-content.js';
import { songsPlaylist, toMusicPlaylist } from './my-music.js';
import { withPrimaryChrome } from './home-v2.js';
import { workoutPlaylist } from './playlist-scores.js';
import { answerWithin, unreachable } from './request-limit.js';

const paths = new Map([
  ['daily', '/v1/playlists'], ['popular', '/v1/playlists/popular'],
  ['for-you', '/v1/workouts/for-you'],
]);
const RECENT_RETRY_MS = [2000, 8000];
const isRemote = filter => filter === 'recent' || paths.has(filter);
const time = seconds => Number.isFinite(seconds) && seconds > 0
  ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : null;

function playlistFromApi(record) {
  const playlist = toMenuPlaylist(record);
  if (!playlist.maps.length || playlist.maps.length !== record.songs.length) return null;
  playlist.maps.forEach((map, index) => { map.artist = record.songs[index].artist ?? map.artist; });
  return { ...playlist, totalSeconds: record.totalSeconds };
}

function feed(filter, body, today) {
  if (filter === 'for-you') {
    // Daily IDs are private. Replay the supplied queue rather than resolving a public playlist.
    return (body?.mixes ?? []).filter(mix => mix?.id && mix.date && mix.songs?.length)
      .map(playlistFromApi).filter(Boolean).map(p => ({ ...p, generated: true,
        name: p.name.includes(p.date) ? p.name : `${p.name} · ${p.date}` }));
  }
  const cutoff = today ?? new Date().toISOString().slice(0, 10);
  return (body?.playlists ?? []).filter(p => p?.id && (filter !== 'daily' || (p.date && (p.date < cutoff || p.date === today))))
    .map(playlistFromApi).filter(Boolean);
}

// History contains identities, not playable queues. Resolve them against the current
// athlete and released catalog, preserving server order rather than release date.
// `resolved` keeps lookups across retries; `missing` means a lookup may still succeed later.
async function recent(plays, view, actions, current, resolved) {
  // Keep the last playable map available when external metadata is offline.
  const last = view.lastWorkout;
  const single = last?.playlist.singleSong && !last.playlist.station && last.playlist;
  // One entry per workout: a playlist's own songs only feed the completed checks.
  plays = (plays ?? []).filter(play => play.kind === 'playlist_play' || (play.kind === 'song_play' && play.standalone === true));
  if (single && last.accepted && !last.seen) {
    if (plays.some(play => !play.partial && play.song === single.id)) last.seen = true;
    else plays.unshift({ kind: 'song_play', song: single.id, at: last.at });
  }
  const device = view.deviceRecent ?? [];
  for (const row of device) {
    if (row.local) plays.push({ kind: 'playlist_play', playlist: row.id, at: row.at });
    else if (row.single) plays.push({ kind: 'song_play', song: row.id, at: row.at, partial: true });
    else if (row.station) plays.push({ kind: 'station', station: row.station, at: row.at });
  }
  // Private plays join the server's order by time. A row without one was just played.
  const time = play => play.at === undefined ? Infinity : Date.parse(play.at) || 0;
  if (device.length) plays.sort((a, b) => time(a) === time(b) ? 0 : time(b) > time(a) ? 1 : -1);
  if (!plays.length) return { rows: [], missing: false, unreached: false };
  const playlists = new Map(), songs = new Map();
  let missing = false, unreached = globalThis.navigator?.onLine === false;
  function index(p) {
    if (!p?.maps?.length || p.removed || p.locked || p.disabled) return;
    playlists.set(p.id, p);
    for (const map of p.maps) {
      const id = map.provider === 'upload' ? map.songId : map.mapId;
      if (id) songs.set(`${map.provider}:${map.provider === 'beatsaver' ? id.toLowerCase() : id}`, map);
    }
  }
  for (const row of device) if (row.playlist) index(row.playlist);
  if (view.music) index(songsPlaylist(view.music));
  for (const p of view.libraryFeeds['your-workouts']) index(p);
  for (const p of view.music?.sharedWithMe ?? []) index(toMusicPlaylist(p, view.music.songs));
  // A bookmarked song keeps its own title and cover, so it needs no lookup.
  for (const p of view.libraryFeeds.bookmarks ?? []) index(p);
  // Prefer catalog titles over numbered placeholders in personal playlists.
  for (const p of actions.catalog?.() ?? []) index(p);
  for (const map of songsPlaylist(view.music).maps) {
    if (map.songId) songs.set(`upload:${map.songId}`, map);
  }
  if (single) songs.set(single.id, single.maps[0]);
  for (const p of resolved.playlists) index(p);
  const unlisted = new Set(plays.filter(p => p.kind === 'playlist_play' && p.playlist && !playlists.has(p.playlist) && !device.some(row => row.local && row.id === p.playlist))
    .map(p => p.playlist));
  for (const id of unlisted) {
    const response = await answerWithin(actions.request(`/v1/playlists/${encodeURIComponent(id)}`)).catch(error => error?.status ? error : null);
    if (!current()) return { rows: [], missing: false, unreached: false };
    if (response?.status === 200 && response.body?.id === id) {
      const playlist = playlistFromApi(response.body);
      if (playlist) { resolved.playlists.push(playlist); index(playlist); }
    } else if (!response || response.status === 429 || response.status >= 500) missing = unreached = true;
  }
  for (const [id, map] of resolved.songs) if (!songs.has(id)) songs.set(id, map);
  const unknown = plays.filter(p => p.kind === 'song_play' && !songs.has(p.song) && /^beatsaver:[a-f0-9]+$/i.test(p.song))
    .map(p => ({ provider: 'beatsaver', mapId: p.song.slice(10) }));
  if (unknown.length) {
    const details = await answerWithin(beatsaverDetails([{ songs: unknown }], fetch)).catch(() => new Map());
    for (const [mapId, map] of details) {
      const id = `beatsaver:${mapId}`;
      resolved.songs.set(id, { ...map, provider: 'beatsaver', mapId });
      songs.set(id, resolved.songs.get(id));
    }
    if (unknown.some(({ mapId }) => !details.has(mapId.toLowerCase()))) missing = true;
  }
  const rows = plays.map(play => {
    // No maps: a station tile opens the station as it is now.
    if (play.kind === 'station') return { id: `station:${play.station.id}`, name: play.station.name, stationId: play.station.id, maps: [] };
    if (play.kind === 'playlist_play') return playlists.get(play.playlist);
    const map = play.kind === 'song_play' && songs.get(play.song);
    if (!map) return null;
    if (single && play.song === single.id) return { ...single };
    return { id: play.song, name: map.songName || map.name, source: map.provider === 'upload' ? 'my-music' : 'beatsaver-search',
      owner: map.mapper, cover: map.cover, coverVariants: map.coverVariants, maps: [map] };
  }).filter(Boolean);
  // A song BeatSaver no longer has is missing too, so only a real outage counts as unreached.
  return { rows, missing, unreached: missing && unreached };
}

// Keep the selected service queue authoritative. Home may already have display
// details for these songs, even when the Library response only includes titles.
function withCatalogDetails(playlist, actions) {
  if (!playlist.id || playlist.generated || playlist.source !== 'aerobeat-api') return playlist;
  const cached = actions.catalog?.().find(p => p?.id === playlist.id && !p.removed);
  if (!cached) return playlist;
  return { ...playlist, maps: playlist.maps.map(map => {
    const detail = cached.maps.find(m => m.provider === map.provider && m.id === map.id);
    if (!detail) return map;
    return { ...map, cover: map.cover ?? detail.cover, artist: map.artist || detail.artist, mapper: map.mapper || detail.mapper };
  }) };
}

function catalogOpener(playlist, actions) {
  const first = playlist.maps[0];
  for (const p of actions.catalog?.() ?? []) {
    if (!p || p.removed || p.id !== playlist.id) continue;
    const match = p.maps.find(m => m.id === first.id && m.provider === first.provider);
    if (match?.cover || match?.coverVariants) return match;
  }
}

function result(id, playlist, view, actions) {
  const { maps, name, stationId } = playlist;
  // `station` drops the completion circle; the empty subtitle keeps a length dash off the hover card.
  if (stationId) return { id, name, artwork: actions.stationCover?.(stationId) ?? null, station: true, subtitle: '',
    completed: false, songs: [], disabled: !actions.openStation };
  const first = maps[0];
  // Match playback identity without passing a versioned bookmark wrapper as a song.
  const state = workoutPlaylist(playlist).singleSong
    ? view.completionState?.('song', first) : view.completionState?.('playlist', playlist);
  const cached = !playlist.cover && !playlist.coverVariants && !first.cover && !first.coverVariants
    ? catalogOpener(playlist, actions) : null;
  const cover = playlist.cover ?? first.cover ?? cached?.cover;
  const total = playlist.totalSeconds ?? (maps.every(m => time(m.seconds))
    ? maps.reduce((sum, m) => sum + m.seconds, 0) : null);
  const variants = playlist.coverVariants ?? (playlist.cover ? undefined : first.coverVariants ?? cached?.coverVariants);
  return { id, name, artwork: playlist.coverImage ?? (cover || variants ? actions.imageFor?.(cover, variants) : null) ?? null,
    duration: time(total) ?? undefined, completed: state === 'completed',
    songs: maps.map(m => ({ id: m.id, title: m.songName || m.name, length: time(m.seconds) })),
    disabled: !actions.openPlaylist };
}

export function renderLibraryV2(kit, initial, actions) {
  let view = initial, state = { query: '', filter: 'recent', row: 0, ...initial.libraryState };
  let body, removed = false, epoch = 0, loading = false, error = '', failed = false, retrying = false, remote = [];
  const visible = new Map();
  let proRequired = false;
  const model = () => {
    const { filter, query } = state;
    // Personal feeds are menu playlists in host order (latest activity first).
    const playlists = isRemote(filter) ? remote : view.libraryFeeds?.[filter] ?? [];
    const needle = query.trim().toLowerCase();
    visible.clear();
    for (const p of playlists) {
      if (!(p?.maps?.length || p?.stationId) || p.removed || p.locked || p.disabled) continue;
      if (needle && ![p.name, ...p.maps.flatMap(m => [m.songName, m.name, m.artist])]
        .some(value => value?.toLowerCase().includes(needle))) continue;
      if (p.id && !visible.has(p.id)) visible.set(p.id, p);
    }
    const results = Array.from(visible, ([id, p]) => result(id, p, view, actions));
    return { ...state, results, loading, error, failed: failed && !results.length, retrying, proRequired, proLocked: !hasPro(), stations: actions.stations?.(query) };
  };
  const hasPro = () => Boolean(view.signedIn && view.paid);
  const refresh = () => { if (!removed) body?.update(model()); };
  const remember = patch => {
    state = { ...state, ...patch };
    actions.rememberLibrary?.({ ...state });
  };
  // A failed or slow lookup must not hide a played song for the whole visit.
  async function retryRecent(attempt, current) {
    for (const wait of RECENT_RETRY_MS) {
      await actions.wait(wait);
      if (!current()) return;
      const { rows, missing } = await attempt();
      if (!current()) return;
      if (rows.length > remote.length) {
        // Keep the rows already on screen, including artwork that arrived since.
        const shown = new Map(remote.map(p => [p.id, p]));
        remote = rows.map(p => shown.get(p.id) ?? p);
        refresh();
      }
      if (!missing) return;
    }
  }
  const settle = () => { loading = false; retrying = false; refresh(); };
  /** @param {boolean} [again] The player pressed Retry. */
  async function load(again = false) {
    const token = ++epoch, filter = state.filter, personal = ['recent', 'for-you', 'radio-stations'].includes(filter);
    // Signed in, but the account has not answered: neither "Premium" nor "No workouts" is known to be true.
    const waiting = personal && Boolean(view.accountUnknown);
    proRequired = !waiting && (filter === 'for-you' || filter === 'radio-stations') && !hasPro();
    const current = () => !removed && token === epoch;
    remote = []; error = ''; failed = false; retrying = again;
    if (waiting) {
      loading = again || !view.accountUnreachable; refresh();
      if (again) await answerWithin(actions.retryAccount?.()).catch(() => {});
      // A loaded account changes the view, which loads this list again.
      if (current() && (again || view.accountUnreachable)) { failed = true; settle(); }
      return;
    }
    if (filter === 'radio-stations') {
      loading = !proRequired; refresh();
      if (proRequired) return;
      await actions.loadStations?.();
      if (current()) { failed = Boolean(actions.stationsFailed?.()); settle(); }
      return;
    }
    loading = filter === 'recent' ? Boolean(view.libraryOwner) : !proRequired && paths.has(filter);
    refresh();
    if (!loading) return;
    try {
      const last = filter === 'recent' && view.lastWorkout;
      let rows, retry;
      if (filter === 'recent') {
        if (last) {
          last.accepted = await answerWithin(last.pending).catch(() => null) === 201;
          if (!current()) return;
        }
        const plays = await actions.recent({ retry: again });
        if (!current()) return;
        const resolved = { songs: new Map(), playlists: [] };
        const attempt = () => recent(plays, view, actions, current, resolved);
        const first = await attempt();
        rows = first.rows;
        failed = first.unreached; // Shown only while there are no rows; a later lookup can still bring them.
        if (first.missing && actions.wait) retry = attempt;
      } else {
        const response = await answerWithin(actions.request(paths.get(filter)));
        if (!current()) return;
        if (filter === 'for-you' && [401, 403].includes(response.status)) {
          proRequired = true; settle(); return;
        }
        if (response.status !== 200) throw Object.assign(new Error('Library request failed'), { status: response.status });
        rows = feed(filter, response.body, view.today).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      }
      if (!current()) return;
      remote = rows;
      if (retry) void retryRecent(retry, current);
      if (last?.artwork) void last.artwork.then(variants => {
        const played = remote.find(p => p.id === last.playlist.id);
        if (!current() || !variants || !played) return;
        played.coverVariants = variants;
        played.maps = [{ ...played.maps[0], coverVariants: variants }];
        refresh();
      });
    } catch (caught) {
      if (removed || token !== epoch) return;
      if (filter === 'for-you' && [401, 403].includes(caught?.status)) proRequired = true;
      else { error = 'Could not load workouts.'; failed = unreachable(caught); }
    }
    settle();
    // Don't delay showing playable rows while resolving missing opener art.
    if (filter !== 'popular' && filter !== 'for-you') return;
    const missing = remote.filter(p => !p.cover && !p.coverVariants && !catalogOpener(p, actions))
      .map(p => p.maps[0]).filter(m => m.provider === 'beatsaver' && !m.cover && !m.coverVariants);
    if (!missing.length) return;
    const details = await beatsaverDetails([{ songs: missing }], fetch);
    if (!current()) return;
    for (const map of missing) {
      const detail = details.get(map.mapId.toLowerCase());
      map.cover = detail?.cover ?? null;
      if (!map.description && detail?.description) map.description = detail.description;
    }
    if (details.size) refresh();
  }
  return withPrimaryChrome(kit, initial, actions, 'library', () => {
    loading = isRemote(state.filter) || state.filter === 'radio-stations';
    body = createLibraryScreen({ kit, menu: kit.menu }, { model: model(), actions: {
      requestQuery: actions.requestQuery,
      setQuery(query) {
        if (removed || query === state.query) return;
        remember({ query, row: 0 }); refresh();
      },
      setFilter(filter) {
        if (removed || (filter === state.filter && !error && !failed)) return;
        remember({ filter, row: 0 }); void load();
      },
      retry() { if (!removed && failed) void load(true); },
      rememberPosition(filter, row) {
        if (!removed && !loading && filter === state.filter && row !== state.row) remember({ row });
      },
      openResult(id, part, input) {
        if (state.filter === 'radio-stations') { if (!removed && !loading) void actions.openStation?.(id, part, input); return; }
        const playlist = visible.get(id);
        if (removed || loading || !playlist) return;
        if (playlist.stationId) { void actions.openStation?.(playlist.stationId, part, input); return; }
        return actions.openPlaylist?.(withCatalogDetails(playlist, actions), part, input);
      },
    } });
    if (loading) void load();
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      update(next) {
        const changed = next.libraryOwner !== view.libraryOwner || next.signedIn !== view.signedIn || next.handle !== view.handle
          || Boolean(next.accountUnknown) !== Boolean(view.accountUnknown) || Boolean(next.accountUnreachable) !== Boolean(view.accountUnreachable)
          || next.paid !== view.paid && (state.filter === 'for-you' || state.filter === 'radio-stations')
          || (state.filter === 'recent' && next.music !== view.music);
        view = next;
        if (changed) void load(); else refresh();
      },
      remove() { removed = true; epoch++; visible.clear(); body.remove(); } };
  });
}
