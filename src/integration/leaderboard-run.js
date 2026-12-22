import { fullPlaylistRun } from './playlist-scores.js';

function level(value) {
  if (value === 'auto') return value;
  if ([1, 2, 3, 4, 5, '1', '2', '3', '4', '5'].includes(value)) return String(value);
}

const dimension = values => new Set(values).size === 1 ? values[0] : values.join(',');

// Preview and completion use playlist order, not edit insertion or shuffle order.
export function leaderboardBoard({ mode, difficulty, charts, maps, songEdits } = {}) {
  // A playlist may hold songs that fell back to Flow: one mode per song.
  if (typeof mode !== 'string' || !mode.split(',').every(value => ['flow', 'boxing', 'mixed'].includes(value)) || !maps?.length) return;
  const levels = [], providers = [];
  for (const map of maps) {
    const edit = songEdits?.get(map);
    const selected = level(edit?.difficulty ?? difficulty);
    const provider = edit?.charts ?? charts;
    if (edit?.skipped || !selected || !['aerobeat', 'beatsaver'].includes(provider)) return;
    levels.push(selected);
    providers.push(provider);
  }
  return { mode, difficulty: dimension(levels), provider: dimension(providers) };
}

export function leaderboardRun(run) {
  if (run.purpose !== 'play' || run.missingScore || (run.playlist.source !== 'aerobeat-api' && !run.playlist.singleSong) || !fullPlaylistRun(run)) return;
  const maps = run.playlist.maps;
  // la63h: record the mode each song actually played, not only the chosen one.
  const chosen = run.recipe?.musicalVariants?.mode;
  const board = leaderboardBoard({ ...run.settings, maps, mode: dimension(maps.map(map => run.flowSongs?.has(map) ? 'flow' : chosen)) });
  if (!board) return;
  const results = new Map(run.songs.map(song => [song.map, song]));
  const songs = [], seen = new Set();
  let total = 0;
  for (const map of maps) {
    const id = map.songId ?? map.mapId ?? map.id;
    const result = results.get(map), points = result?.score;
    if (typeof id !== 'string' || !id || seen.has(id) || !Number.isInteger(points) || points < 0) return;
    total += points;
    if (total > 1e9) return;
    seen.add(id);
    const song = { id, points };
    if ((run.settings.songEdits?.get(map)?.difficulty ?? run.settings.difficulty) === 'auto') {
      const resolved = level(result.difficulty);
      if (!resolved || resolved === 'auto') return;
      song.difficulty = Number(resolved);
    }
    songs.push(song);
  }
  return { ...board, songs };
}
