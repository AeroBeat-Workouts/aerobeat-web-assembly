import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDaily } from '../src/daily.js';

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
