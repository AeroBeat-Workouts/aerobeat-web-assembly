import test from 'node:test';
import assert from 'node:assert/strict';
import { homeScreenModel } from '../src/integration/home-v2.js';

test('Home passes large cover URLs separately from daily and archive thumbnails', () => {
  const coverImage = {}, coverLarge = { webp: 'https://cdn.example.org/today.webp' };
  const previous = { ktx2: 'https://cdn.example.org/previous.ktx2' };
  const { rows } = homeScreenModel({ daily: { id: 'today', coverImage, coverLarge },
    cards: [{ id: 'previous', coverLarge: previous }, { id: 'older', coverImage }] });
  assert.equal(rows[0].cards[0].artwork, coverImage);
  assert.deepEqual(rows[0].cards[0].coverLarge, coverLarge);
  assert.equal(rows[1].cards[0].artwork, null);
  assert.deepEqual(rows[1].cards[0].coverLarge, previous);
  assert.equal(rows[1].cards[1].coverLarge, undefined);
});
