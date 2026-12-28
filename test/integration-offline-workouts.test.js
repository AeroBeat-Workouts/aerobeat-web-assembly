import test from 'node:test';
import assert from 'node:assert/strict';
import { offlineKey, offlineWorkouts, playableOffline, rememberOffline, songStored } from '../src/integration/offline-workouts.js';

const recipe = (mode = 'flow') => ({ musicalVariants: { profile: 'selected-v1', mode, lane: 'off', knees: false } });
const store = () => { const data = new Map(); return { data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const song = id => ({ id, provider: 'beatsaver', mapId: id, songName: `Song ${id}`, artist: 'A', cover: null });
const list = (id, ...ids) => ({ id, name: `List ${id}`, source: 'aerobeat-api', maps: ids.map(song) });
const played = (playlist, count = playlist.maps.length) => new Map(playlist.maps.slice(0, count).map(map => [map, { collectionId: `c-${map.id}`, packageId: `p-${map.id}`, extra: 1 }]));

test('a fully played playlist is offered with its songs, newest first, per account', async () => {
  const storage = store(), a = list('a', '1', '2'), b = list('b', '3');
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a) });
  rememberOffline(storage, 'me', b, { recipe: recipe(), selections: played(b) });
  const rows = offlineWorkouts(storage, 'me');
  const ready = await playableOffline({ rows, paid: false, stored: async () => true });
  assert.deepEqual(ready.map(p => [p.id, p.maps.map(m => m.library.packageId)]), [['b', ['p-3']], ['a', ['p-1', 'p-2']]]);
  assert.deepEqual(offlineWorkouts(storage, 'someone-else'), []);
});

test('a playlist waits until every song was saved; a second run fills in the rest', async () => {
  const storage = store(), a = list('a', '1', '2'), ready = () => playableOffline({ rows: offlineWorkouts(storage, 'me'), paid: false, stored: async () => true });
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a, 1) });
  assert.deepEqual(await ready(), []);
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: new Map([[a.maps[1], { collectionId: 'c-2', packageId: 'p-2' }]]) });
  assert.equal((await ready())[0].maps.length, 2);
});

test('songs the browser has cleared, or that fail to load, hide the playlist', async () => {
  const storage = store(), a = list('a', '1', '2');
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a) });
  const rows = offlineWorkouts(storage, 'me');
  assert.deepEqual(await playableOffline({ rows, paid: false, stored: async saved => saved.packageId !== 'p-2' }), []);
  assert.deepEqual(await playableOffline({ rows, paid: false, stored: async () => { throw new Error('unreadable'); } }), []);
});

test('Boxing needs a paid athlete; an unfinished run in another mode neither borrows its songs nor hides it', async () => {
  const storage = store(), a = list('a', '1', '2');
  rememberOffline(storage, 'me', a, { recipe: recipe('boxing'), selections: played(a) });
  const rows = offlineWorkouts(storage, 'me');
  assert.deepEqual(await playableOffline({ rows, paid: false, stored: async () => true }), []);
  assert.equal((await playableOffline({ rows, paid: true, stored: async () => true })).length, 1);
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a, 1) });
  const ready = async paid => (await playableOffline({ rows: offlineWorkouts(storage, 'me'), paid, stored: async () => true })).map(p => p.recipe.musicalVariants.mode);
  assert.deepEqual(await ready(true), ['boxing']);
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a) });
  assert.deepEqual(await ready(true), ['flow']); // Once, as last played.
  assert.deepEqual(await ready(false), ['flow']);
});

test('a saved playlist keeps what decides its scores; one Library song is not a playlist', async () => {
  const storage = store(), a = { ...list('a', '1'), date: '2026-12-27', generated: true };
  a.maps[0].songId = 'song-1';
  rememberOffline(storage, 'me', { ...a, id: 'library', source: 'library' }, { recipe: recipe(), selections: played(a) });
  assert.equal(storage.data.size, 0);
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a) });
  const [saved] = await playableOffline({ rows: offlineWorkouts(storage, 'me'), paid: false, stored: async () => true });
  assert.deepEqual([saved.date, saved.generated, saved.maps[0].songId], ['2026-12-27', true, 'song-1']);
});

test('radio, unplayed runs, broken storage and stale checks offer nothing', async () => {
  const storage = store(), a = list('a', '1');
  rememberOffline(storage, 'me', { ...a, station: { id: 's' } }, { recipe: recipe(), selections: played(a) });
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: new Map() });
  assert.equal(storage.data.size, 0);
  storage.setItem(offlineKey('me'), '{broken');
  assert.deepEqual(offlineWorkouts(storage, 'me'), []);
  rememberOffline({ getItem: () => null, setItem() { throw new Error('full'); } }, 'me', a, { recipe: recipe(), selections: played(a) });
  rememberOffline(storage, 'me', a, { recipe: recipe(), selections: played(a) });
  assert.deepEqual(await playableOffline({ rows: offlineWorkouts(storage, 'me'), paid: true, stored: async () => true, current: () => false }), []);
});

test('a song counts as stored only when its chart loads and its audio has bytes', async () => {
  const authoring = (bytes, packages = [{ packageKey: 'k', packageId: 'p' }]) => ({ getCollection: async () => ({ packages }),
    loadPackage: async () => ({ package: { song: { audio: { filePath: 'song.ogg' } } } }), readAsset: async () => bytes });
  const saved = { collectionId: 'c', packageId: 'p' };
  assert.equal(await songStored(authoring(new Uint8Array(4)), saved), true);
  assert.equal(await songStored(authoring(new Uint8Array(0)), saved), false);
  assert.equal(await songStored(authoring(new Uint8Array(4), []), saved), false);
  assert.equal(await songStored({ getCollection: async () => null }, saved), false);
});

test('replaying a downloaded workout moves it to the top and keeps its real picture address', async () => {
  const storage = store(), a = { ...list('a', '1'), cover: 'https://covers.test/a.jpg' }, b = list('b', '2');
  for (const p of [a, b]) rememberOffline(storage, 'me', p, { recipe: recipe(), selections: played(p) });
  const saved = (await playableOffline({ rows: offlineWorkouts(storage, 'me'), paid: false, stored: async () => true })).find(p => p.id === 'a');
  saved.cover = 'blob:temporary';
  rememberOffline(storage, 'me', saved, { recipe: recipe(), selections: new Map([[saved.maps[0], { collectionId: 'c-1', packageId: 'p-1' }]]) });
  const rows = offlineWorkouts(storage, 'me');
  assert.deepEqual(rows.map(row => row.id), ['a', 'b']);
  assert.equal(rows[0].cover, 'https://covers.test/a.jpg');
});
