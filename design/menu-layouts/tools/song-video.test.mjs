import test from 'node:test';
import assert from 'node:assert/strict';
import { songVideo } from '../src/song-video.js';

test('song clock controls muted playback, pause, seek, source changes and cover fallback', t => {
  const created = [];
  globalThis.document = { createElement(tag) {
    assert.equal(tag, 'video');
    const media = { paused: true, readyState: 0, duration: 60, currentTime: 0, videoWidth: 640, videoHeight: 360,
      async play() { this.paused = false; }, pause() { this.paused = true; },
      removeAttribute(key) { delete this[key]; }, load() { this.released = true; } };
    created.push(media);
    return media;
  } };
  t.after(() => { delete globalThis.document; });
  const player = songVideo(), song = { video: 'https://example.org/song.mp4' };
  assert.equal(player.frame(song, 0, true), null);
  const [media] = created;
  assert.deepEqual([media.src, media.crossOrigin, media.muted, media.playsInline], [song.video, 'anonymous', true, true]);
  media.readyState = 2;
  assert.equal(player.frame(song, 10, true), media);
  assert.equal(media.paused, false);
  assert.equal(media.currentTime, 10);
  player.frame(song, 5, false);
  assert.equal(media.paused, true);
  assert.equal(media.currentTime, 5);
  assert.equal(player.frame(song, 61, true), null);
  const next = { ...song };
  assert.equal(player.frame(next, 0, true), null);
  assert.equal(media.released, true);
  assert.equal(media.src, undefined);
  created[1].error = {};
  assert.equal(player.frame(next, 0, true), null);
  assert.equal(player.frame(next, 1, true), null);
  assert.equal(player.frame({}, 0, true), null);
  assert.equal(created.length, 2);
  player.frame(song, 0, true);
  player.release();
  assert.equal(created[2].released, true);
});
