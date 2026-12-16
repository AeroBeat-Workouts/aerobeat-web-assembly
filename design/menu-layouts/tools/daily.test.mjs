import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDaily, loadSharedDaily, dailyById, today } from '../src/daily.js';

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
