// @ts-check
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

test('paid Library preserves every download and all four extras', () => {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = source.indexOf('function libraryPlace()');
  const libraryPlace = source.slice(start, source.indexOf('\n}', start) + 2);
  for (const count of [1, 6, 0]) {
    const songs = Array.from({length: count}, (_, i) => ({songName: `Song ${i}`, collectionId: `c${i}`, activePackageId: `p${i}`}));
    const {items} = runInNewContext(`${libraryPlace}\nlibraryPlace()`, {
      game: {libraryView: {songs}}, state: {premium: {archive: [{}], forYou: [{}]}, inbox: {}},
      myMusic: {libraryItem: () => ({title: 'My Music'})}, inboxItem: () => ({title: 'Inbox'}), isRemovedSong: () => false,
    });
    assert.deepEqual(Array.from(items).filter(x => x.packageId).map(x => x.packageId), songs.map(s => s.activePackageId));
    assert.deepEqual(Array.from(items.slice(-4), x => x.title), ['My Music', 'Archive', 'For You', 'Inbox']);
  }
});
