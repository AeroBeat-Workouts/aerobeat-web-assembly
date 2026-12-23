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
      { title: 'Song', id: 'upload-a' },
      { title: 'Song', id: 'upload-b' },
      { title: 'Song', id: 'upload-c' },
    ]);
  }
});

test('upload scores survive visibility changes and follow normal athlete consent', async () => {
  const calls = [];
  const athlete = {};
  const boards = createSongBoards(async path => {
    calls.push(path.split('=').at(-1));
    return { status: 200, body: { rows: [{ points: 100 }] } };
  }, () => {});
  for (const visibility of ['private', 'unlisted', 'public', 'private']) {
    const maps = [{ provider: 'upload', songId: 'upload-a', visibility }];
    const [choice] = boardChoices({ id: 'list', source: 'my-music', visibility, maps });
    assert.deepEqual(choice, { id: 'upload-a', title: 'upload-a' });
    const current = boards.select(choice.id, athlete, true);
    await tick();
    for (const audience of ['global', 'personal', 'friends']) assert.equal(current[audience][0].points, 100);
  }
  assert.deepEqual(calls, ['global', 'personal', 'friends']);
  boards.select('upload-a', athlete, false);
  await tick();
  boards.select('upload-a', null, true);
  await tick();
  assert.deepEqual(calls.slice(3), ['global', 'personal', 'global']);
});

test('an upload without an opaque ID has no board or score requests', async () => {
  const calls = [];
  const boards = createSongBoards(path => calls.push(path), () => {});
  const mapId = 'a'.repeat(64);
  for (const songId of [undefined, mapId, 'upload-' + mapId]) {
    const maps = [{ provider: 'upload', mapId, songId }];
    const choices = boardChoices({ id: 'list', source: 'library', maps });
    assert.deepEqual(choices, []);
    assert.equal(boards.select(choices[0]?.id, {}, true), null);
  }
  await tick();
  assert.deepEqual(calls, []);
});

test('only a transiently failed song audience retries; successful empty and forbidden reads stay settled', async () => {
  const calls = [], settled = Promise.withResolvers();
  const boards = createSongBoards(async path => {
    const audience = path.split('=').at(-1);
    calls.push(audience);
    if (audience === 'friends') return { status: 403 };
    if (audience === 'personal' && calls.filter(value => value === audience).length === 1) return { status: 429 };
    return { status: 200, body: { rows: audience === 'personal' ? [{ points: 101 }] : [] } };
  }, settled.resolve);
  const board = boards.select('song', {}, true);
  await tick();
  assert.equal(board.loading, true);
  assert.deepEqual(calls, ['global', 'personal', 'friends']);
  await settled.promise;
  assert.deepEqual(calls, ['global', 'personal', 'friends', 'personal']);
  assert.equal(board.personal[0].points, 101);
  assert.deepEqual(board.global, []);
  assert.equal(board.friends, undefined);
});

test('Personal selects Best by handle, never substituting Latest or a social row', async () => {
  const best = { handle: 'Best', points: 450, grade: 'A', accuracy: 90, feverKept: false };
  const latest = { handle: 'Latest', points: 100, grade: 'E', accuracy: 50, feverKept: true };
  const boards = createSongBoards(async path => ({ status: 200, body: {
    rows: !path.includes('personal') ? [best] : path.includes('/one?') ? [latest, best] : [latest], completionCount: 3,
  } }), () => {});
  const first = boards.select('one', {}, true);
  await tick();
  assert.equal(first.mine, best);
  assert.equal(first.last, latest);
  assert.equal(first.completions, 3);
  const second = boards.select('two', {}, true);
  await tick();
  assert.equal(second.mine, undefined);
  assert.equal(second.last, latest);
});

test('only Personal requests provider-specific counts and preserves zero without inferring from scores', async () => {
  const paths = [];
  const boards = createSongBoards(async path => {
    paths.push(path);
    return { status: 200, body: { rows: [], ...(path.includes('provider=upload') && { completionCount: 0 }) } };
  }, () => {});
  const athlete = {};
  const first = boards.select('song', athlete, false, null, 'beatsaver');
  await tick();
  assert.equal(first.completions, undefined);
  const second = boards.select('song', athlete, false, null, 'upload');
  await tick();
  assert.equal(second.completions, 0);
  assert.deepEqual(paths.map(path => path.split('?')[1]), ['audience=global', 'audience=personal&provider=beatsaver',
    'audience=global', 'audience=personal&provider=upload']);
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
