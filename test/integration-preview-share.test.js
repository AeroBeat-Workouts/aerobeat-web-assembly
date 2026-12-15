// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { previewShareActions, sharedPreview } from '../src/integration/preview-share.js';

const playlist = { id: 'daily & 1', name: 'Indie Energy', source: 'aerobeat-api', maps: [{ id: 'first', songName: 'First' }, { id: 'a+b', songName: 'Song', artist: 'Artist' }] };
const page = new URL('https://example.org/review/latest-game/integration.html?review=1&research=1#private');
const tick = () => new Promise(resolve => setImmediate(resolve));
function fixture(patch = {}) {
  const events = [];
  const browser = { clipboard: { writeText: url => events.push(url) } };
  const actions = previewShareActions({ playlist, page, menu: {}, current: () => true, copied: () => events.push('copied'), browser, ...patch });
  return { actions, events, browser };
}

test('playlist copy reports success only after write and reopens without sender flags', async () => {
  const { actions, events } = fixture();
  actions.sharePlaylist(playlist.id);
  assert.equal(events.length, 1);
  await tick();
  const url = new URL(events[0]);
  assert.equal(url.pathname, page.pathname);
  assert.equal(url.hash, '');
  assert.deepEqual([...url.searchParams.keys()], ['playlist', 'screen']);
  assert.deepEqual(sharedPreview(url.search, playlist), { playlist, songId: null });
  assert.equal(events[1], 'copied');
  assert.equal(sharedPreview(url.search, { ...playlist, id: 'other' }), null);
  assert.equal(sharedPreview(url.search, { ...playlist, removed: true }), null);
  assert.equal(sharedPreview('?playlist=other', playlist), null);
});

test('native song share stays in the gesture and preserves the exact song', async () => {
  const { actions, events, browser } = fixture();
  let payload;
  browser.share = data => { payload = data; };
  actions.shareSong('missing');
  assert.equal(payload, undefined);
  actions.shareSong('a+b');
  assert.equal(payload.text, 'Song — Artist');
  const search = new URL(payload.url).search;
  assert.deepEqual(sharedPreview(search, playlist), { playlist, songId: 'a+b' });
  assert.equal(sharedPreview(search, { ...playlist, maps: [{ id: 'other' }] }), null);
  await tick();
  assert.deepEqual(events, []);
});

test('cancellation never copies; unsupported native payload falls back without false success on failure', async () => {
  const { actions, events, browser } = fixture();
  browser.share = async () => { throw new Error('cancelled'); };
  actions.shareSong('a+b');
  await tick();
  assert.deepEqual(events, []);
  browser.canShare = () => false;
  browser.clipboard.writeText = async () => { events.push('attempted'); throw new Error('denied'); };
  actions.sharePlaylist(playlist.id);
  await tick();
  assert.deepEqual(events, ['attempted']);
});

test('XR waits for select and ignores retired targets; local-only playlists cannot generate dead links', async () => {
  let select;
  const { actions, events } = fixture({ menu: { xr: { active: true, runAfterSelect(fn) { select = fn; } } } });
  const part = { alive: true };
  actions.shareSong('a+b', part, 'xr');
  assert.deepEqual(events, []);
  part.removing = true;
  await select();
  assert.deepEqual(events, []);
  assert.deepEqual(fixture({ playlist: { ...playlist, source: 'search' } }).actions, {});
});
