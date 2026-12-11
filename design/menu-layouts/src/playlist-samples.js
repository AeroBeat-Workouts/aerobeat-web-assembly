// Public playlist fixtures used by the current shared Home and Preview presenters.
import { PLAYLISTS } from './data.js';
import publicSample from './for-you-sample.json';

const seed = Object.values(PLAYLISTS);
const titles = ['Harbour Circuit', 'Glass Horizon', 'Open Water', 'Morning Signal', 'Tidal Steps', 'Cloud Current'];
export const nextPlaylists = titles.map((name, i) => ({ ...seed[i % seed.length], id: `next-public-${i + 1}`, name,
  owner: 'aqua_runner', source: 'sample-public', cover: i + 1, free: true, daily: false,
  community: 'Move together', last: null, best: null }));
const w = publicSample.workout;
nextPlaylists.push({ id: 'next-for-you', name: w.title, owner: 'Automatic workout', source: 'for-you-snapshot',
  songs: w.songs.map(s => ({ ...s, sec: s.seconds, length: `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`, cover: 1 })),
  total: `${Math.round(w.totalSeconds / 60)} min`, cover: 2, theme: 'frutiger-aqua', themeName: 'Frutiger Aqua',
  community: 'Popular with athletes', last: null, best: null, free: true });
