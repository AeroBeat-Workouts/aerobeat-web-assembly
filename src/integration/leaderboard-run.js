import { fullPlaylistRun } from './playlist-scores.js';
import { playlistCharts } from './preview-screen-model.js';

function level(value) {
  if (value === 'auto') return value;
  if ([1, 2, 3, 4, 5, '1', '2', '3', '4', '5'].includes(value)) return String(value);
}

const dimension = values => new Set(values).size === 1 ? values[0] : values.join(',');

// Preview and completion use playlist order, not edit insertion or shuffle order.
export function leaderboardBoard({ mode, difficulty, charts, maps, songEdits } = {}) {
  if (!['flow', 'boxing', 'mixed'].includes(mode) || !maps?.length) return;
  const levels = [];
  // gpbbp: the chart that plays, as Settings shows it; p6dfq keeps one board for either source.
  charts = playlistCharts(maps, songEdits, difficulty, charts);
  for (const map of maps) {
    const edit = songEdits?.get(map);
    const selected = level(edit?.difficulty ?? difficulty);
    const provider = edit?.charts ?? charts;
    if (edit?.skipped || !selected || !['aerobeat', 'beatsaver'].includes(provider)) return;
    levels.push(selected);
  }
  // p6dfq (Derrick, Jan 2): one board for every chart source; each song is normalized to AeroBeat counts.
  return { mode, difficulty: dimension(levels), provider: 'aerobeat' };
}

export function leaderboardRun(run) {
  if (run.purpose !== 'play' || run.missingScore || (run.playlist.source !== 'aerobeat-api' && !run.playlist.singleSong) || !fullPlaylistRun(run)) return;
  const maps = run.playlist.maps;
  const board = leaderboardBoard({ ...run.settings, maps, mode: run.recipe?.musicalVariants?.mode });
  if (!board) return;
  const results = new Map(run.songs.map(song => [song.map, song]));
  const songs = [], seen = new Set();
  let total = 0;
  for (const map of maps) {
    const id = map.songId ?? map.mapId ?? map.id;
    const result = results.get(map), points = result?.score;
    if (typeof id !== 'string' || !id || seen.has(id) || !Number.isInteger(points) || points < 0 || result.countsValid !== true) return;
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
