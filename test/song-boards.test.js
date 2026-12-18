import test from 'node:test';
import assert from 'node:assert/strict';
import { boardChoices, createSongBoards } from '../src/integration/song-boards.js';

const tick = () => new Promise(resolve => setImmediate(resolve));

test('My Music and Library use separate upload IDs, never the package SHA or playlist visibility', () => {
  const audio = { provider: 'upload', mapId: 'a'.repeat(64), songName: 'Song' };
  const maps = [audio, { ...audio, songId: audio.mapId }, { ...audio, songId: 'upload-a' },
    { ...audio, songId: 'upload-b', visibility: 'unlisted' }, { ...audio, songId: 'upload-c', visibility: 'public' }];
  for (const source of ['my-music', 'library']) {
    assert.deepEqual(boardChoices({ id: 'list', source, visibility: 'public', maps }), [
      { title: 'Song', id: 'upload-a', personalOnly: true },
      { title: 'Song', id: 'upload-b', personalOnly: true },
      { title: 'Song', id: 'upload-c', personalOnly: false },
    ]);
  }
});

test('reselecting a now-private upload discards public results and requests Personal only', async () => {
  const calls = [];
  const athlete = {};
  const boards = createSongBoards(async path => {
    calls.push(path.split('=').at(-1));
    return { status: 200, body: { rows: [{ points: 100 }] } };
  }, () => {});
  boards.select('upload-a', athlete, true);
  await tick();
  const current = boards.select('upload-a', athlete, true, undefined, true);
  await tick();
  assert.equal(current.global, undefined);
  assert.equal(current.friends, undefined);
  assert.equal(current.personal[0].points, 100);
  boards.select('upload-a', null, true, undefined, true);
  await tick();
  assert.deepEqual(calls, ['global', 'personal', 'friends', 'personal']);
});

test('Search uses the same stable song id, not a playlist or version hash', () => {
  const maps = [{ id: '570@old', mapId: '570', songName: 'Song' }];
  const song = { id: '570', title: 'Song' };
  assert.deepEqual(boardChoices({ id: 'daily', maps }), [{ title: 'Playlist' }, song]);
  assert.deepEqual(boardChoices({ id: 'beatsaver:570@old', source: 'beatsaver-search', maps }), [song]);
});

test('Guest reads only Global; navigating suppresses stale responses and private requests', async () => {
  const calls = [];
  let updates = 0;
  const boards = createSongBoards(async path => {
    calls.push(path);
    return { status: 200, body: { rows: [] } };
  }, () => updates++);
  boards.select('old', {}, true);
  const current = boards.select('570', null, false);
  await tick();
  assert.deepEqual(calls, ['/v1/leaderboards/songs/570?audience=global']);
  assert.deepEqual(current.global, []);
  assert.equal(updates, 1);
  boards.select('570', {}, true);
  await tick();
  assert.deepEqual(calls.slice(1).map(path => path.split('=').at(-1)), ['global', 'personal', 'friends']);
});
