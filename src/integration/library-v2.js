// @ts-check
import { createLibraryScreen } from '@aerobeat/web-ui/screens';
import { beatsaverDetails, toMenuPlaylist } from './api-content.js';
import { songsPlaylist, toMusicPlaylist } from './my-music.js';
import { withPrimaryChrome } from './home-v2.js';
import { workoutPlaylist } from './playlist-scores.js';

const paths = new Map([
  ['daily', '/v1/playlists'], ['popular', '/v1/playlists/popular'],
  ['for-you', '/v1/workouts/for-you'],
]);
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
async function recent(plays, view, actions, current) {
  // Keep the last playable map available when external metadata is offline.
  const last = view.lastWorkout;
  const single = last?.playlist.singleSong && last.playlist;
  if (single && last.accepted && !last.seen) {
    if (plays?.some(play => play.song === single.id)) last.seen = true;
    else plays = [{ kind: 'song_play', song: single.id }, ...(plays ?? [])];
  }
  if (!plays?.length) return [];
  const playlists = new Map(), songs = new Map();
  function index(p) {
    if (!p?.maps?.length || p.removed || p.locked || p.disabled) return;
    playlists.set(p.id, p);
    for (const map of p.maps) {
      const id = map.provider === 'upload' ? map.songId : map.mapId;
      if (id) songs.set(`${map.provider}:${id}`, map);
    }
  }
  for (const p of view.libraryFeeds['your-workouts']) index(p);
  for (const p of view.music?.sharedWithMe ?? []) index(toMusicPlaylist(p, view.music.songs));
  // Prefer catalog titles over numbered placeholders in personal playlists.
  for (const p of actions.catalog?.() ?? []) index(p);
  for (const map of songsPlaylist(view.music).maps) {
    if (map.songId) songs.set(`upload:${map.songId}`, map);
  }
  if (single) songs.set(single.id, single.maps[0]);
  const missing = new Set(plays.filter(p => p.kind === 'playlist_play' && p.playlist && !playlists.has(p.playlist))
    .map(p => p.playlist));
  for (const id of missing) {
    const response = await actions.request(`/v1/playlists/${encodeURIComponent(id)}`).catch(() => null);
    if (!current()) return [];
    if (response?.status === 200 && response.body?.id === id) index(playlistFromApi(response.body));
  }
  const unknown = plays.filter(p => p.kind === 'song_play' && !songs.has(p.song) && /^beatsaver:[a-f0-9]+$/i.test(p.song))
    .map(p => ({ provider: 'beatsaver', mapId: p.song.slice(10) }));
  if (unknown.length) {
    const details = await beatsaverDetails([{ songs: unknown }], fetch);
    for (const [mapId, map] of details) songs.set(`beatsaver:${mapId}`, { ...map, provider: 'beatsaver', mapId });
  }
  return plays.map(play => {
    if (play.kind === 'playlist_play') return playlists.get(play.playlist);
    const map = play.kind === 'song_play' && songs.get(play.song);
    if (!map) return null;
    if (single && play.song === single.id) return { ...single };
    return { id: play.song, name: map.songName || map.name, source: map.provider === 'upload' ? 'my-music' : 'beatsaver-search',
      owner: map.mapper, cover: map.cover, maps: [map] };
  }).filter(Boolean);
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
  const { maps, name } = playlist;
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
  let body, removed = false, epoch = 0, loading = false, error = '', remote = [];
  const visible = new Map();
  let proRequired = false;
  const model = () => {
    const { filter, query } = state;
    // Personal feeds are menu playlists in host order (latest activity first).
    const playlists = isRemote(filter) ? remote : view.libraryFeeds?.[filter] ?? [];
    const needle = query.trim().toLowerCase();
    visible.clear();
    for (const p of playlists) {
      if (!p?.maps?.length || p.removed || p.locked || p.disabled) continue;
      if (needle && ![p.name, ...p.maps.flatMap(m => [m.songName, m.name, m.artist])]
        .some(value => value?.toLowerCase().includes(needle))) continue;
      if (p.id && !visible.has(p.id)) visible.set(p.id, p);
    }
    const results = Array.from(visible, ([id, p]) => result(id, p, view, actions));
    return { ...state, results, loading, error, proRequired, stations: actions.stations?.(query) };
  };
  const refresh = () => { if (!removed) body?.update(model()); };
  const remember = patch => {
    state = { ...state, ...patch };
    actions.rememberLibrary?.({ ...state });
  };
  async function load() {
    const token = ++epoch, filter = state.filter;
    proRequired = filter === 'for-you' && !(view.signedIn && view.paid);
    const current = () => !removed && token === epoch;
    remote = []; error = '';
    if (filter === 'radio-stations') {
      loading = true; refresh();
      await actions.loadStations?.();
      if (current()) { loading = false; refresh(); }
      return;
    }
    loading = filter === 'recent' ? Boolean(view.libraryOwner) : !proRequired && paths.has(filter);
    refresh();
    if (!loading) return;
    try {
      const last = filter === 'recent' && view.lastWorkout;
      let rows;
      if (filter === 'recent') {
        if (last) {
          last.accepted = await last.pending === 201;
          if (!current()) return;
        }
        const plays = await actions.recent();
        if (!current()) return;
        rows = await recent(plays, view, actions, current);
      } else {
        const response = await actions.request(paths.get(filter));
        if (!current()) return;
        if (filter === 'for-you' && [401, 403].includes(response.status)) {
          proRequired = true; loading = false; refresh(); return;
        }
        if (response.status !== 200) throw new Error('Library request failed');
        rows = feed(filter, response.body, view.today).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      }
      if (!current()) return;
      remote = rows;
      const played = last && rows.find(p => p.id === last.playlist.id);
      if (played && last.artwork) void last.artwork.then(variants => {
        if (!current() || !variants) return;
        played.coverVariants = variants;
        played.maps = [{ ...played.maps[0], coverVariants: variants }];
        refresh();
      });
    } catch {
      if (removed || token !== epoch) return;
      error = 'Could not load workouts.';
    }
    loading = false; refresh();
    // Don't delay showing playable rows while resolving missing opener art.
    if (filter !== 'popular' && filter !== 'for-you') return;
    const missing = remote.filter(p => !p.cover && !p.coverVariants && !catalogOpener(p, actions))
      .map(p => p.maps[0]).filter(m => m.provider === 'beatsaver' && !m.cover && !m.coverVariants);
    if (!missing.length) return;
    const details = await beatsaverDetails([{ songs: missing }], fetch);
    if (!current()) return;
    for (const map of missing) map.cover = details.get(map.mapId.toLowerCase())?.cover ?? null;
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
        if (removed || (filter === state.filter && !error)) return;
        remember({ filter, row: 0 }); void load();
      },
      rememberPosition(filter, row) {
        if (!removed && !loading && filter === state.filter && row !== state.row) remember({ row });
      },
      openResult(id, part, input) {
        if (state.filter === 'radio-stations') { if (!removed && !loading) void actions.openStation?.(id, part, input); return; }
        const playlist = visible.get(id);
        if (!removed && !loading && playlist) return actions.openPlaylist?.(withCatalogDetails(playlist, actions), part, input);
      },
    } });
    if (loading) void load();
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      update(next) {
        const changed = next.libraryOwner !== view.libraryOwner || next.signedIn !== view.signedIn || next.handle !== view.handle
          || (state.filter === 'for-you' && next.paid !== view.paid)
          || (state.filter === 'recent' && next.music !== view.music);
        view = next;
        if (changed) void load(); else refresh();
      },
      remove() { removed = true; epoch++; visible.clear(); body.remove(); } };
  });
}
