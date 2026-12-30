// Guest drafts use samples. Signed-in drafts use the athlete’s AeroBeat library.
import { deleteMusicItem, readySongs, saveMusicPlaylist, updateMusicSong } from './my-music.js';
import { createAuthoringScreen, createDraft } from '@aerobeat/web-ui/screens';
import { createUploadBody } from './upload-v2.js';

const catalog = [
  { id: 'cat-0', source: 'aerobeat', title: 'Blue Horizon', artist: 'Lumen Choir' },
  { id: 'bs-0', source: 'beatsaver', title: 'Tidal Drift', artist: 'Ocean Glass', mapper: 'Skyline' },
  { id: 'cat-1', source: 'aerobeat', title: 'Sunrise Run', artist: 'Glass Garden' },
  { id: 'bs-1', source: 'beatsaver', title: 'Paper Comet', artist: 'Soft Static', mapper: 'North Star' },
];
const playlists = [
  { name: 'Harbour Mornings', songs: catalog.slice(0, 2) },
  { name: 'Evening Ride', songs: catalog.slice(2) },
];

function cover(index) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = `hsl(${index * 45} 70% 40%)`;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'white';
  g.font = 'bold 84px sans-serif';
  g.fillText('♫', 24, 94);
  return canvas;
}

export function createReviewBody(kit, textEntry) {
  const music = textEntry.music;
  const tracks = music ? [] : catalog;
  const lists = music ? [] : playlists;
  let removed = false, saving = false, savedId = null;
  let uploading = false;
  const refresh = () => { if (!removed) body.update(draft.model()); };
  function showUpload(open) {
    if (removed || uploading === open) return;
    const next = open ? createUploadBody(kit, textEntry, () => showUpload(false)) : authoring();
    body.remove(); body = next; uploading = open;
    body.reveal({ delay: 0 });
  }
  const live = music && {
    status: 'Loading music…', uploads: [],
    clearStatus() {
      if (!saving && live.status !== 'Loading music…' && live.status !== 'Music unavailable') live.status = '';
    },
    async upload() {
      if (removed || saving || uploading || !music.current()) return;
      saving = true;
      try {
        const { status, body } = await music.request('/v1/music');
        if (removed || !music.current()) return;
        if (status !== 200 || !body) throw new Error('Music unavailable');
        if (body.rightsAcceptedAt) showUpload(true);
        else music.showRights();
      } catch {
        if (!removed && music.current()) { live.status = 'Could not check music rights. Try Add Song again.'; refresh(); }
      } finally { saving = false; }
    },
    updatePlaylist(id, draft) {
      return savePlaylist(id, draft, false);
    },
    deletePlaylist(id) {
      return change(async () => {
        await deleteMusicItem(music.request, 'playlist', id);
        if (savedId === id) savedId = null;
      }, 'Playlist deleted');
    },
    updateSong(id, fields) {
      return change(() => updateMusicSong(music.request, id, fields), 'Song updated');
    },
    deleteSong(id) {
      return change(() => deleteMusicItem(music.request, 'song', id), 'Song deleted');
    },
    retry(id) {
      if (music.current() && live.uploads.some(s => s.id === id && s.state === 'failed')) return music.library.retry(id);
    },
    save(draft) { return savePlaylist(savedId, draft, true); },
  };
  async function change(operation, success) {
    if (removed || saving || !music.current()) return false;
    saving = true;
    live.status = 'Working…'; refresh();
    try {
      await operation();
      if (!music.current()) return false;
      live.status = success;
      await music.library.refresh();
      return true;
    } catch (error) {
      live.status = error.message || 'Could not save changes.';
      return false;
    } finally { saving = false; refresh(); }
  }
  function savePlaylist(id, { name, visibility, songs }, creating) {
    return change(async () => {
      const existing = lists.find(p => p.id === id);
      const refs = songs.map(s => tracks.find(t => t.id === s.id)?.ref ?? existing?.songs.find(t => t.id === s.id)?.ref);
      if (!refs.length || refs.some(ref => !ref)) throw new Error('Choose ready songs.');
      const result = await saveMusicPlaylist(music.request, id, {
        title: name.trim(), visibility: visibility.toLowerCase(), songs: refs,
      });
      if (creating) savedId = result;
    }, `Saved · ${visibility}`);
  }
  const draft = createDraft({ catalog: tracks, playlists: lists, live, textEntry, cover, refresh });
  const authoring = () => createAuthoringScreen({ kit }, { model: draft.model(), actions: draft.actions });
  let body = authoring();
  // Select Upload Songs first so Close returns to history, not Create Playlist.
  if (music && textEntry.openUpload) draft.actions.task(3);
  const unsubscribe = music?.library.subscribe(view => {
    if (!music.current()) view = null;
    tracks.length = lists.length = 0;
    live.canEditSongDetails = view?.canEditSongDetails === true;
    live.uploads = (view?.songs ?? []).filter(s => !s.removed).map(s => ({ ...s, id: s.sha }));
    for (const s of readySongs(view)) tracks.push({ id: `upload:${s.sha}`, title: s.title, artist: s.artist,
      source: 'aerobeat', ref: { provider: 'upload', mapId: s.sha } });
    const seen = new Set();
    for (const list of [music.content?.playlistOfTheDay, ...(music.content?.recommended ?? [])]) {
      if (!view || list?.source !== 'aerobeat-api' || list.removed) continue;
      for (const map of list.maps) {
        if (map.provider !== 'beatsaver' || !map.mapId || seen.has(map.mapId)) continue;
        seen.add(map.mapId);
        tracks.push({ id: `beatsaver:${map.mapId}`, source: 'beatsaver', title: map.songName,
          artist: map.artist, mapper: map.mapper, ref: { provider: 'beatsaver', mapId: map.mapId } });
      }
    }
    for (const p of view?.playlists ?? []) {
      const visibility = ['Public', 'Unlisted', 'Private'].find(v => v.toLowerCase() === p.visibility) ?? 'Private';
      const songs = p.songs.map(({ provider, mapId, title, artist }) => {
        const id = `${provider}:${mapId}`;
        // A saved BeatSaver track may no longer be among today's recommendations.
        return tracks.find(t => t.id === id) ?? { id, source: provider, title: title || mapId,
          artist: artist || '', ref: { provider, mapId } };
      });
      lists.push({ id: p.id, name: p.title, visibility, songs });
    }
    if (!view) live.status = 'Music unavailable';
    else if (live.status === 'Loading music…' || live.status === 'Music unavailable') live.status = '';
    refresh();
  });
  if (music) void music.library.refresh();
  return { get parts() { return body.parts; }, reveal: options => body.reveal(options), update: refresh, remove() {
    removed = true; unsubscribe?.(); music?.library.closeOverlay(); body.remove();
  } };
}
