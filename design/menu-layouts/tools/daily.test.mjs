import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDaily, loadSharedDaily, dailyById, today } from '../src/daily.js';

test('Guest Library starts with Home’s published Daily and excludes future entries', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; delete globalThis.location; });
  globalThis.location = { pathname: '/review/latest-ui/' };
  const dated = date => ({ ...playlist, date, id: `daily-${date}` });
  globalThis.fetch = async url => Response.json(url.endsWith('/daily') ? dated('2026-12-01')
    : url.endsWith('/playlists') ? { playlists: ['2026-11-30', '2026-12-02', '2026-12-01'].map(dated) } : {});
  const live = await import('../src/daily.js?library');
  await live.dailyReady;
  assert.deepEqual(await live.loadLibrary('for-you', () => assert.fail('Guest requested private mixes')), []);
  assert.deepEqual((await live.loadLibrary('daily')).map(p => p.id), [live.today.id, 'daily-2026-11-30']);
});

test('dated shares require exact service identity and never replace Home', async () => {
  const requests = [];
  const fetcher = async url => {
    requests.push(url);
    return Response.json(url.includes('/playlists/') ? playlist : {});
  };
  await loadSharedDaily('daily-invalid', fetcher);
  assert.equal(requests.length, 0);
  await loadSharedDaily('daily-2026-12-02', fetcher);
  assert.equal(dailyById(playlist.id), null);
  await loadSharedDaily(playlist.id, fetcher);
  assert.equal(requests[1], `https://api.aerobeat-workouts.com/v1/playlists/${playlist.id}`);
  assert.equal(dailyById(playlist.id).songs[1].title, 'Second');
  assert.equal(today, null);
  assert.equal(dailyById('daily'), null);
});

const songs = [{ provider: 'beatsaver', mapId: 'b', title: 'First', seconds: 175 },
  { provider: 'beatsaver', mapId: 'a', title: 'Second', seconds: 65 }];
const playlist = { id: 'daily-2026-12-01', title: 'Service selection', songs };

test('Latest uses public daily identity and service order, not the demo or metadata order', async () => {
  const requests = [];
  const daily = await loadDaily(async (url, options) => {
    requests.push([url, options.credentials, options.referrerPolicy]);
    return Response.json(requests.length === 1 ? playlist : { a: { id: 'a', metadata: { songAuthorName: 'Artist' } } });
  });
  assert.deepEqual(requests[0], ['https://api.aerobeat-workouts.com/v1/playlists/daily', 'omit', 'no-referrer']);
  assert.equal(daily.id, playlist.id);
  assert.equal(daily.name, playlist.title);
  assert.equal(daily.total, '4 min');
  assert.deepEqual(daily.songs.map(s => [s.title, s.artist, s.length]), [['First', '', '2:55'], ['Second', 'Artist', '1:05']]);
});

test('copyright keys retain provider identity when Preview replaces local song IDs', async () => {
  const daily = await loadDaily(async url => url.endsWith('/daily')
    ? Response.json({ ...playlist, songs: [{ provider: 'beatsaver', mapId: 'AbC' }, { provider: 'youtube', mapId: 'AbC' }] })
    : new Response(null, { status: 429 }));
  assert.deepEqual(daily.songs.map(s => s.id), ['AbC', 'youtube:AbC']);
  assert.deepEqual(daily.songs.map(s => s.songKey), ['beatsaver:abc', 'youtube:AbC']);
});

test('playlist artwork survives a BeatSaver 429 without becoming song artwork', async t => {
  const original = globalThis.Image;
  t.after(() => { if (original === undefined) delete globalThis.Image; else globalThis.Image = original; });
  const requested = [];
  globalThis.Image = class { async decode() { requested.push(this.src); if (this.src.endsWith('/broken')) throw new Error('bad image'); } };
  const cover = 'https://api.aerobeat-workouts.com/rock.jpg';
  const limited = await loadDaily(async url => url.endsWith('/daily')
    ? Response.json({ ...playlist, cover }) : new Response(null, { status: 429 }));
  assert.equal(limited.cover?.src, cover);
  assert.equal(limited.songs[0].cover, null);

  const opener = 'https://api.aerobeat-workouts.com/song.png';
  const provider = 'https://cfcdn.beatsaver.com/song.jpg';
  for (const supplied of [undefined, 'https://api.aerobeat-workouts.com/broken', cover, opener, provider]) {
    const result = await loadDaily(async url => Response.json(url.endsWith('/daily')
      ? { ...playlist, cover: supplied, songs: [{ ...songs[0], coverVariants: { png: opener } }, songs[1]] }
      : { id: 'b', versions: [{ coverURL: provider }] }));
    assert.equal(requested.includes(provider), false);
    assert.equal(result.songs[0].cover.src, opener);
    assert.equal(result.cover.src, supplied === cover ? cover : opener);
    if (supplied === opener) assert.equal(result.cover, result.songs[0].cover);
  }
});

test('Daily preserves optional HTTPS song video without requiring artwork', async () => {
  const video = 'https://example.org/song.mp4';
  const daily = await loadDaily(async url => Response.json(url.endsWith('/daily') ? {
    ...playlist, songs: [{ ...songs[0], video }, songs[1], { ...songs[0], video: 'not media' }],
  } : {}));
  assert.deepEqual(daily.songs.map(s => s.video), [video, null, null]);
});

test('missing artwork preserves the daily; unavailable or removed playlists never yield sample content', async () => {
  const daily = await loadDaily(async url => {
    if (url.endsWith('/daily')) return Response.json(playlist);
    throw new Error('provider unavailable');
  });
  assert.equal(daily.songs.length, 2);
  for (const response of [new Response(null, { status: 404 }), Response.json({ ...playlist, removed: true }), Response.json({ ...playlist, songs: [] })]) {
    assert.equal(await loadDaily(async () => response), null);
  }
});
