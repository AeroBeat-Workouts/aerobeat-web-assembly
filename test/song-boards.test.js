import test from 'node:test';
import assert from 'node:assert/strict';
import { boardChoices, createSongBoards } from '../src/integration/song-boards.js';

const tick = () => new Promise(resolve => setImmediate(resolve));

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
