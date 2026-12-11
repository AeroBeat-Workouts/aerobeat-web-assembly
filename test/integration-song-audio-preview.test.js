// @ts-check
// Source-only media/metadata/lifecycle regression. Not browser listening/video acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSongAudioPreview, resolveSongAudioPreview, songAudioPreviewAvailable } from '../src/integration/song-audio-preview.js';
import { resolveCatalogEntry } from '../src/integration/catalog.js';
import { toMenuPlaylist } from '../src/integration/api-content.js';
import { serverFinalFixture } from './server-final-fixture.js';
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const turn = () => new Promise(resolve => setImmediate(resolve));
const map = { id: 'unit', versionHash: 'published-hash', previewUrl: 'https://cdn.example/published-preview.ogg' };
const source = { url: map.previewUrl, gainDb: 0, maximumSeconds: 0 };
class Media extends EventTarget {
  paused = true; currentTime = 0; src = ''; plays = 0; pauses = 0; playGate = null;
  emit(name) { if (name === 'playing') this.paused = false; this.dispatchEvent(new Event(name)); }
  load() {}
  pause() { this.paused = true; this.pauses++; }
  removeAttribute(name) { if (name === 'src') this.src = ''; }
  play() { this.plays++; this.paused = false; if (this.playGate) return this.playGate.promise; this.emit('playing'); return Promise.resolve(); }
}
function fixture(t, patch = {}) {
  const media = new Media(), gain = { gain: { value: 1 }, connect() {}, disconnect() {} }, states = [], errors = [];
  let music = 1, subscribed, unsubscribed = false, connected = 0, preview;
  const context = { destination: {}, resume: async () => {}, close: async () => {},
    createMediaElementSource(actual) { assert.equal(actual, media); connected++; return { connect() {}, disconnect() {} }; }, createGain: () => gain };
  preview = createSongAudioPreview({ resolve: async () => source, getMusicVolume: () => music,
    subscribeMusicVolume(callback) { subscribed = callback; return () => { unsubscribed = true; }; },
    onChange: () => states.push(preview.snapshot()), onError: error => errors.push(error), createMedia: () => media, createContext: () => context, ...patch });
  t.after(() => preview.dispose());
  return { preview, media, gain, states, errors, connected: () => connected, unsubscribed: () => unsubscribed,
    music(value) { music = value; subscribed(); } };
}

test('availability requires actual published metadata; removed/unknown/free uploads have no preview', () => {
  assert.equal(songAudioPreviewAvailable(map, false), true);
  for (const bad of [{ ...map, previewUrl: 'http://cdn.example/clip' }, { ...map, versionHash: null }, { ...map, removed: true }, { id: 'unit' }]) assert.equal(songAudioPreviewAvailable(bad, true), false);
  assert.equal(songAudioPreviewAvailable({ id: 'upload:unit', provider: 'upload', mapId: 'unit' }, false), false);
});
test('catalog and API playlist retain exact Published version preview, never first draft or guessed CDN', async () => {
  const raw = { id: 'unit', metadata: { songName: 'Actual' }, versions: [
    { state: 'Uploaded', hash: 'draft', previewURL: 'https://cdn.example/draft.ogg' },
    { state: 'Published', hash: map.versionHash, previewURL: map.previewUrl, coverURL: 'https://cdn.example/cover.jpg' }] };
  const playlist = await resolveCatalogEntry({ kind: 'curated', id: 'actual', name: 'Actual', owner: '', maps: ['unit'] }, async () => ({ ok: true, json: async () => ({ unit: raw }) }));
  assert.equal(playlist.maps[0].previewUrl, map.previewUrl); assert.equal(playlist.maps[0].versionHash, map.versionHash);
  const converted = toMenuPlaylist({ id: 'api', title: 'API', songs: [{ provider: 'beatsaver', mapId: 'unit' }] }, new Map([['unit', playlist.maps[0]]]));
  assert.equal(converted.maps[0].previewUrl, map.previewUrl); assert.equal(converted.maps[0].versionHash, map.versionHash);
  raw.versions = raw.versions.slice(0, 1);
  const draft = await resolveCatalogEntry({ kind: 'curated', id: 'draft', maps: ['unit'] }, async () => ({ ok: true, json: async () => ({ unit: raw }) }));
  assert.equal(songAudioPreviewAvailable(draft.maps[0], true), false);
});
test('BeatSaver resolves its own preview URL with no audio fetch, Workout preparation or storage', async () => {
  const result = await resolveSongAudioPreview(map, { paid: false, api: new Proxy({}, { get() { assert.fail('No API/media byte acquisition for provider preview'); } }) });
  assert.deepEqual(result, source);
});
test('paid hosted Create reads existing package and signed audio grant only; bounded 10 second source', async () => {
  const { bundle } = await serverFinalFixture(); bundle.audioManifest.source.provider = 'upload'; bundle.audioManifest.source.mapId = 'unit';
  const calls = [], upload = { id: 'upload:unit', provider: 'upload', mapId: 'unit' };
  const api = { async getJson(path) { calls.push(path); return { status: 200, body: path.endsWith('/package') ? bundle : { url: 'https://owned.example/existing.ogg?signature=test' } }; } };
  const result = await resolveSongAudioPreview(upload, { paid: true, api });
  assert.deepEqual(calls, ['/v1/maps/upload/unit/package', '/v1/maps/upload/unit/audio?as=url']);
  assert.equal(result.maximumSeconds, 10); assert.equal(result.gainDb, bundle.audioManifest.edits.gainDb);
  assert.equal(result.url, 'https://owned.example/existing.ogg?signature=test');
  await assert.rejects(resolveSongAudioPreview(upload, { paid: false, api }), /unavailable/);
  assert.equal(calls.length, 2, 'free cannot ask for a media grant');
  const missing = { getJson: async () => ({ status: 404, body: null }) };
  await assert.rejects(resolveSongAudioPreview(upload, { paid: true, api: missing }), /Existing song package is unavailable/);
  bundle.audioManifest.source.mapId = 'another-song';
  await assert.rejects(resolveSongAudioPreview(upload, { paid: true, api }), /does not match/);
});
test('Play remains false while source/play is pending; native acknowledgement and explicit Stop are truthful', async t => {
  const gate = deferred(), f = fixture(t, { resolve: () => gate.promise });
  const request = f.preview.setPlaying(map, true);
  assert.deepEqual(f.preview.snapshot(), { songId: map.id, playing: false, pending: true }); assert.equal(f.media.plays, 0);
  f.media.playGate = deferred(); gate.resolve(source); await turn();
  assert.equal(f.media.plays, 1); assert.equal(f.preview.snapshot().playing, false);
  f.media.emit('playing'); assert.equal(f.preview.snapshot().playing, true);
  f.media.playGate.resolve(); await request;
  f.preview.stop(); assert.deepEqual(f.preview.snapshot(), { songId: null, playing: false, pending: false }); assert.equal(f.media.paused, true); assert.equal(f.media.src, '');
});
test('actual live music mix and positive source dB use native gain without volume clamping', async t => {
  const f = fixture(t, { resolve: async () => ({ ...source, gainDb: 6 }) });
  await f.preview.setPlaying(map, true); assert.ok(f.gain.gain.value > 1); assert.equal(f.media.volume, 1);
  f.music(.75); assert.equal(f.gain.gain.value, .75 * 10 ** (6 / 20));
  f.music(0); assert.equal(f.gain.gain.value, 0);
  f.preview.dispose(); assert.equal(f.unsubscribed(), true);
});
test('public Stop before pending source resolution prevents even a late play call', async t => {
  const gate = deferred(), f = fixture(t, { resolve: () => gate.promise });
  const request = f.preview.setPlaying(map, true); await f.preview.setPlaying(map, false);
  gate.resolve(source); await request; assert.equal(f.media.plays, 0); assert.equal(f.preview.snapshot().songId, null);
});
test('dispose during pending source aborts ownership and cannot start media later', async t => {
  const gate=deferred(),f=fixture(t,{resolve:()=>gate.promise});const request=f.preview.setPlaying(map,true);
  f.preview.dispose();gate.resolve(source);await request;
  assert.equal(f.media.plays,0);assert.equal(f.preview.snapshot().songId,null);assert.equal(f.unsubscribed(),true);
});
test('one preview wins out-of-order resolution; stale first source cannot stop or acknowledge next song', async t => {
  const gate = deferred(), f = fixture(t, { resolve: m => m.id === map.id ? gate.promise : Promise.resolve({ ...source, url: 'https://cdn.example/second.ogg' }) });
  const first = f.preview.setPlaying(map, true); await f.preview.setPlaying({ ...map, id: 'second' }, true);
  gate.resolve(source); await first;
  assert.equal(f.media.plays, 1); assert.equal(f.media.src, 'https://cdn.example/second.ogg'); assert.equal(f.preview.snapshot().songId, 'second'); assert.equal(f.connected(), 1);
});
test('Stop before play promise acknowledgement cannot resurrect playback state', async t => {
  const f = fixture(t); f.media.playGate = deferred(); const request = f.preview.setPlaying(map, true); await turn();
  f.preview.stop(); f.media.playGate.resolve(); await request; assert.equal(f.preview.snapshot().playing, false); assert.equal(f.media.paused, true);
});
test('waiting/replaying, natural end, media error and autoplay rejection publish actual states', async t => {
  const f = fixture(t); await f.preview.setPlaying(map, true);
  f.media.emit('waiting'); assert.equal(f.preview.snapshot().playing, true); assert.equal(f.preview.snapshot().pending, false, 'acknowledged buffering keeps the existing Stop action reachable');
  await f.preview.setPlaying(map, false); assert.equal(f.media.paused, true); assert.equal(f.preview.snapshot().playing, false);
  await f.preview.setPlaying(map, true); f.media.emit('playing'); assert.equal(f.preview.snapshot().playing, true);
  f.media.emit('ended'); assert.equal(f.preview.snapshot().songId, null);
  await f.preview.setPlaying(map, true); f.media.emit('error'); assert.equal(f.preview.snapshot().playing, false); assert.equal(f.errors.length, 1);
  f.media.playGate = deferred(); const denied = f.preview.setPlaying(map, true); await turn(); f.media.playGate.reject(new Error('NotAllowedError')); await denied;
  assert.equal(f.preview.snapshot().playing, false); assert.equal(f.errors.length, 2);
});
test('hosted package excerpt stops at its short media-time bound and cleanup cannot restart it', async t => {
  const f = fixture(t, { resolve: async () => ({ ...source, maximumSeconds: 10 }) }); await f.preview.setPlaying(map, true);
  f.media.currentTime = 9.99; f.media.emit('timeupdate'); assert.equal(f.preview.snapshot().playing, true);
  f.media.currentTime = 10; f.media.emit('timeupdate'); assert.equal(f.preview.snapshot().songId, null); assert.equal(f.media.paused, true);
  f.preview.dispose(); await f.preview.setPlaying(map, true); assert.equal(f.media.plays, 1);
});
