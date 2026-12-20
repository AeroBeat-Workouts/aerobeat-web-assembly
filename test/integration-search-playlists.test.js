import test from 'node:test';
import assert from 'node:assert/strict';
import { playlistSearchResults } from '../src/integration/search-playlists.js';

const daily = { id: 'today', name: 'Daily Flow', owner: 'AeroBeat', source: 'aerobeat-api',
  cover: 'https://api.aerobeat-workouts.com/v1/playlist-covers/today/daily.jpg', maps: [{ artist: 'Muse', songName: 'Starlight', seconds: 210 },
    { artist: 'Queen', songName: 'Radio Ga Ga', name: 'Live mix', mapper: 'Sky', seconds: 180 }] };
const prior = { ...daily, id: 'prior', name: 'Yesterday', maps: [{ songName: 'One', seconds: null }] };
const content = { playlistOfTheDay: daily, recommended: [prior, daily] };

test('only public music is discoverable, with owner-specific keys distinct from daily IDs', () => {
  const mix = { ...daily, source: 'my-music', musicOwner: 'first', visibility: 'public' };
  const rows = playlistSearchResults(content, 'daily', [mix, mix, { ...mix, musicOwner: 'second' },
    { ...mix, musicOwner: 'third', visibility: 'unlisted' }, { ...mix, musicOwner: 'fourth', visibility: 'private' }]);
  assert.deepEqual(rows.map(r => r.mapId), ['playlist:today', 'playlist:music:first/today', 'playlist:music:second/today']);
});

test('blank query keeps catalog order and excludes duplicates and unavailable entries', () => {
  const recommended = [...content.recommended, { ...daily, id: 'removed', removed: {} },
    { ...daily, id: 'loading', source: 'loading' }, { ...daily, id: 'empty', maps: [] }];
  const rows = playlistSearchResults({ ...content, recommended }, '  ');
  assert.deepEqual(rows.map(r => r.mapId), ['playlist:today', 'playlist:prior']);
  assert.equal(rows[1].durationSeconds, null);
});

test('matches playlist title or any track title, name, artist or mapper', () => {
  for (const query of ['daily flow', 'Radio ga', 'live MIX', ' Queen ', 'sky']) {
    const rows = playlistSearchResults(content, query);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].playlist, daily);
  }
  assert.equal(playlistSearchResults(content, 'yester')[0].playlist, prior);
  assert.deepEqual(playlistSearchResults(content, 'missing'), []);
});

test('playlist fallback uses the linked opener artwork, never a raw provider cover', () => {
  const remote = 'https://cfcdn.beatsaver.com/song.jpg';
  const coverVariants = {png:'https://api.aerobeat-workouts.com/song.png',ktx256:'https://api.aerobeat-workouts.com/song.ktx2'};
  for (const cover of [null, remote]) {
    const playlistOfTheDay = {...daily, cover, maps:[{cover:remote, coverVariants}]};
    const [row] = playlistSearchResults({playlistOfTheDay});
    assert.equal(row.versions[0].coverUrl, null);
    assert.equal(row.coverVariants, coverVariants);
  }
});

test('search row exposes the matching artist, playlist artwork, creator and total time', () => {
  const [row] = playlistSearchResults(content, 'queen');
  assert.equal(row.providerId, 'aerobeat');
  assert.equal(row.songName, daily.name);
  assert.equal(row.songAuthorName, 'Queen');
  assert.equal(row.levelAuthorName, daily.owner);
  assert.equal(row.versions[0].coverUrl, daily.cover);
  assert.equal(row.durationSeconds, 390);
});
