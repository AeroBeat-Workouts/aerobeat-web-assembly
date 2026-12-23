import { songBoard } from './song-boards.js';

// A standalone selection is already a one-map queue. Keep the prepared map and
// the Preview playlist intact; only its workout identity differs from the UI key.
export function workoutPlaylist(playlist) {
  if (playlist.source === 'aerobeat-api' || playlist.maps.length !== 1) return playlist;
  const [map] = playlist.maps;
  const id = songBoard(playlist, map)?.id;
  if (!map.provider || !id || map.removed || playlist.removed || /^[a-f0-9]{64}$/i.test(id)) return playlist;
  return { ...playlist, id: `${map.provider}:${id}`, singleSong: true };
}

// A shorter queue (track play or Preview skip) is not a full playlist.
export function fullPlaylistRun(run) {
  return !run.navigated && run.queue.length > 0 && run.queue.length === run.playlist.maps.length &&
    run.songs.length === run.queue.length && run.songs.every((song, index) =>
      song.index === index && song.end === 'completed' && !(song.joinedAtMs > 0) && song.map === run.queue[index]);
}

const key = id => `aerobeat.guest.playlist.${id}`;
export function guestProgress(storage, id) {
  if (!id) return;
  try {
    const saved = JSON.parse(storage?.getItem(key(id)) ?? 'null');
    if (saved?.mine?.points >= 0 && Number.isFinite(saved.mine.points)) return saved;
  } catch { /* Missing or inaccessible device history. */ }
}

export function saveGuestScore(storage, id, points, awards) {
  if (!id || !Number.isFinite(points) || points < 0) return;
  const previous = guestProgress(storage, id);
  const last = { points, when: new Date().toISOString(), ...awards };
  const mine = previous?.mine.points >= points ? previous.mine : last;
  const progress = { mine, last, completions: (previous?.completions ?? 0) + 1 };
  try { storage?.setItem(key(id), JSON.stringify(progress)); } catch { /* Storage may be disabled. */ }
  return progress;
}
