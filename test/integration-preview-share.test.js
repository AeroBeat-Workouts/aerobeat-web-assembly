import test from 'node:test';
import assert from 'node:assert/strict';
import { musicLink, previewShareActions, sharedPreview } from '../src/integration/preview-share.js';
import { readView, toMusicPlaylist } from '../src/integration/my-music.js';

test('music links bind the owner, playlist and song; private and friend shares stay local', async () => {
  for (const visibility of ['public', 'unlisted', 'private', undefined]) {
    const row = { id: 'mix+1', owner: 'a & b', title: 'Mix', visibility, shares: ['friend'], songs: [{ provider: 'upload', mapId: 'a'.repeat(64) }] };
    const list = toMusicPlaylist(readView({ playlists: [row] }).playlists[0], []);
    const { actions, events } = fixture({ playlist: list });
    if (!visibility || visibility === 'private') {
      assert.deepEqual(actions, {});
      continue;
    }
    actions.shareSong(list.maps[0].id);
    await tick();
    const { search } = new URL(events[0]);
    assert.equal(musicLink(search), '/v1/music/shared/a%20%26%20b/mix%2B1');
    assert.deepEqual(sharedPreview(search, list), { playlist: list, songId: list.maps[0].id });
    assert.equal(sharedPreview(search, { ...list, musicOwner: 'other' }), null);
    assert.equal(sharedPreview(search, { ...list, visibility: 'private' }), null);
  }
  assert.equal(musicLink('?musicOwner=x&musicPlaylist=..'), null);
});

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

test('BeatSaver Search shares the map, not the synthetic playlist; catalog shares the selected entity', () => {
  const map = { id: 'abcd', mapId: 'abcd', songName: 'Vandalize' };
  for (const source of ['beatsaver-search', 'beatsaver']) {
    const id = source === 'beatsaver-search' ? 'beatsaver:abcd@hash' : '42';
    const { actions, events } = fixture({ playlist: { source, id, maps: [map] } });
    actions.sharePlaylist(id);
    actions.shareSong(map.id);
    assert.deepEqual(events, [source === 'beatsaver-search' ? 'https://beatsaver.com/maps/abcd' : 'https://beatsaver.com/playlists/42', 'https://beatsaver.com/maps/abcd']);
  }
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

test('VR copies instead of opening an invisible share sheet; real failures are reported, cancellation is not (5x2lj)', async () => {
  const failures = [];
  const { actions, events, browser } = fixture({ menu: { xr: { active: true, runAfterSelect: fn => fn() } }, failed: () => failures.push('failed') });
  browser.share = () => events.push('sheet');
  actions.shareSong('a+b');
  await tick();
  assert.deepEqual(events.slice(1), ['copied']);
  assert.equal(events.includes('sheet'), false);
  const flat = fixture({ failed: () => failures.push('failed') });
  flat.browser.share = async () => { throw Object.assign(new Error('cancelled'), { name: 'AbortError' }); };
  flat.actions.sharePlaylist(playlist.id);
  await tick();
  assert.deepEqual(failures, []);
  flat.browser.share = async () => { throw new Error('NotAllowed'); };
  flat.actions.sharePlaylist(playlist.id);
  await tick();
  assert.deepEqual(failures, ['failed']);
});
