// @ts-check
// cg4q6: the Playing song list is reused between frames until something it shows changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('function flatPlaylist('), source.indexOf('function flatGameView('));

function fixture() {
  const art = new Map();
  const context = vm.createContext({ menuArtwork: url => art.get(url) ?? null, largeMenuArtwork: () => null });
  vm.runInContext(`${block}\nthis.probe = { flatPlaylist, flatCompleted };`, context);
  const map = id => ({ id, songName: `Song ${id}`, artist: 'A', seconds: 60, cover: `${id}.png`, video: `${id}.mp4` });
  const run = { playlist: { id: 'p', name: 'List' }, queue: [map('a'), map('b')], songs: [] };
  return { art, run, map, ...context.probe };
}

test('the song list is the same object until the run, playlist, artwork or video changes', () => {
  const f = fixture();
  let list = f.flatPlaylist(f.run);
  const changes = {
    artwork: () => f.art.set('b.png', { width: 1 }),
    title: () => { f.run.queue[1].songName = 'Renamed'; },
    artist: () => { f.run.queue[0].artist = 'B'; },
    duration: () => { f.run.queue[0].seconds = 61; },
    'song swapped': () => { f.run.queue = [f.run.queue[0], f.map('c')]; },
    'same-looking replacement map': () => { f.run.queue = [f.run.queue[0], f.map('c')]; },
    'song added': () => { f.run.queue = [...f.run.queue, f.map('d')]; },
    'song removed': () => { f.run.queue = f.run.queue.slice(0, 2); },
    'playlist name': () => { f.run.playlist = { id: 'p', name: 'Other' }; },
    'video downloaded': () => { f.run.videoFiles = new Map([['a.mp4', { size: 1 }]]); },
    'video off': () => { f.run.video = false; },
  };
  for (const [name, change] of Object.entries(changes)) {
    assert.equal(f.flatPlaylist(f.run), list, `reused before ${name}`);
    change();
    const next = f.flatPlaylist(f.run);
    assert.notEqual(next, list, name);
    assert.equal(next.name, f.run.playlist.name);
    assert.deepEqual(Array.from(next.songs, song => [song.id, song.title, song.artist, song.durationSec]),
      f.run.queue.map(m => [m.id, m.songName, m.artist, m.seconds]));
    list = next;
  }
  assert.equal(list.songs[0].video, null);
});

test('completed slots are reused until a song outcome changes', () => {
  const f = fixture();
  let done = f.flatCompleted(f.run);
  assert.equal(f.flatCompleted(f.run), done);
  for (const [songs, expected] of [[[{ end: 'completed', index: 0 }], [0]], [[{ end: 'completed', index: 0 }, { end: 'stopped', index: 1 }], null],
    [[{ end: 'completed', index: 0 }, { end: 'completed', index: 1 }], [0, 1]], [[{ end: 'completed', index: 1 }], [1]], [[], []]]) {
    f.run.songs = songs;
    const next = f.flatCompleted(f.run);
    if (expected) assert.deepEqual(Array.from(next), expected); else assert.equal(next, done);
    assert.equal(f.flatCompleted(f.run), next);
    done = next;
  }
});
