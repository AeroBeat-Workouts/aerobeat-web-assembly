// Library > Recent for workouts whose playlist ID is private. Popular, community totals and
// Friends read playlist IDs, so My Music plays are never posted: they stay on this device.
// For You plays are already in the server history; only their queue is kept here to show them.
// The server cannot tell a stopped single song from a playlist's track, and marking it would add it to
// Popular and take it out of Friends' activity, so it is remembered here too.
// A radio station is one row, however many songs played: it reopens the station, never an old slot.
const LIMIT = 50, MIN_SECONDS = 60;
export const recentKey = owner => `aerobeat.recent.v1:${owner}`;

/** @returns {{id: string, at: string, partial?: true, local?: true, single?: true, playlist?: any, station?: {id: string, name: string}}[]} Newest first. */
export function deviceRecent(storage, owner) {
  if (!owner) return [];
  try {
    const rows = JSON.parse(storage?.getItem(recentKey(owner)) ?? '[]');
    return Array.isArray(rows) ? rows.filter(row => typeof row?.id === 'string' && typeof row.at === 'string') : [];
  } catch { return []; }
}

export function rememberRecent(storage, owner, playlist, { partial, durationSec, at = new Date().toISOString() }) {
  // A station song runs as a single song: the station row is decided first.
  const station = playlist?.station;
  const local = !station && playlist?.source === 'my-music' && !playlist.singleSong;
  const single = Boolean(!station && playlist?.singleSong && partial);
  if (!owner || !playlist?.id || !(station || local || single || playlist.generated)) return;
  if (partial && !(durationSec >= MIN_SECONDS)) return;
  // The athlete's own playlists resolve from My Music, so a deleted one is not kept alive here.
  const row = station ? { id: `station:${station.id}`, at, station: { id: station.id, name: playlist.name } }
    : { id: playlist.id, at, ...(partial && { partial: true }), ...(local && { local: true }), ...(single && { single: true }),
      ...((playlist.generated || (playlist.musicOwner && playlist.musicOwner !== owner)) && { playlist }) };
  // Recent shows each playlist or station once, at its newest play.
  const rows = [row, ...deviceRecent(storage, owner).filter(old => old.id !== row.id)].slice(0, LIMIT);
  try { storage?.setItem(recentKey(owner), JSON.stringify(rows)); } catch { /* Storage may be full or disabled. */ }
}
