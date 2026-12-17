import { fullPlaylistRun } from './playlist-scores.js';

// Song identity comes from the source, independently of the selected chart provider.
export const songKey = (provider, mapId) => `${provider}:${provider === 'beatsaver' ? mapId.toLowerCase() : mapId}`;

function level(value) {
  if (value === 'auto') return value;
  if ([1, 2, 3, 4, 5, '1', '2', '3', '4', '5'].includes(value)) return String(value);
}

// Preview and the admitted run must name the same board. A skipped song or a
// different per-song selection cannot be represented by a playlist-wide key.
export function leaderboardBoard({ mode, difficulty, charts, songEdits } = {}) {
  const selected = level(difficulty);
  if (!selected || !['flow', 'boxing', 'mixed'].includes(mode) || !['aerobeat', 'beatsaver'].includes(charts)) return;
  for (const edit of songEdits?.values() ?? []) {
    if (edit.skipped || (edit.charts !== undefined && edit.charts !== charts) ||
        (edit.difficulty !== undefined && level(edit.difficulty) !== selected)) return;
  }
  return { mode, difficulty: selected, provider: charts };
}

export function leaderboardRun(run) {
  if (run.purpose !== 'play' || run.missingScore || run.playlist.source !== 'aerobeat-api' || !fullPlaylistRun(run)) return;
  const board = leaderboardBoard({ ...run.settings, mode: run.recipe?.musicalVariants?.mode });
  if (!board) return;
  const songs = [], seen = new Set();
  let total = 0;
  for (const { map, score: points } of run.songs) {
    if (!run.playlist.maps.includes(map) || !map.provider || !map.mapId || !Number.isInteger(points) || points < 0) return;
    const id = songKey(map.provider, map.mapId);
    total += points;
    if (seen.has(id) || total > 1e9) return;
    seen.add(id);
    songs.push({ id, points });
  }
  return { ...board, songs };
}
