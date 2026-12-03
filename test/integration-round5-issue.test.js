// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { ISSUE_CHOICES, playlistIssueContext, issueFormUrl } from '../src/integration/round5-issue.js';

test('Issue routes all four choices to the agreed website forms, without submission', () => {
  const context = { playlistId: 'public-list', playlistSource: 'aerobeat', songKeys: ['beatsaver:a1b', 'upload:owned-id'] };
  for (const { id } of ISSUE_CHOICES) {
    const url = new URL(issueFormUrl(id, context));
    assert.equal(url.origin, 'https://www.aerobeat-workouts.com');
    assert.equal(url.pathname, id === 'copyright' ? '/help/copyright/' : '/help/report/');
    assert.equal(url.searchParams.get('category'), id);
    assert.equal(url.searchParams.get('playlistId'), 'public-list');
    assert.equal(url.searchParams.get('playlistSource'), 'aerobeat');
    assert.deepEqual(url.searchParams.getAll('songKey'), context.songKeys);
  }
  assert.throws(() => issueFormUrl('email', context), /Unknown issue category/);
});

test('Issue links carry only canonical identifiers, never supplied account or form fields', () => {
  const context = Object.assign({ playlistId: '123', playlistSource: 'beatsaver', songKeys: ['beatsaver:abc'] },
    { email: 'synthetic@example.invalid', token: 'synthetic-token', text: 'synthetic form text', handle: 'Synthetic#0001' });
  const url = new URL(issueFormUrl('other', context));
  assert.deepEqual([...new Set(url.searchParams.keys())], ['category', 'playlistId', 'playlistSource', 'songKey']);
  assert.equal(url.hash, '');
  assert.equal(/synthetic/i.test(url.href), false);
  const unsupported = new URL(issueFormUrl('broken', { playlistId: 'not-an-api-list', playlistSource: 'admin', songKeys: [] }));
  assert.equal(unsupported.searchParams.has('playlistId'), false);
  assert.equal(unsupported.searchParams.has('playlistSource'), false);
});

test('Actual API and BeatSaver records normalize sources and deduplicate canonical song keys', () => {
  assert.deepEqual(playlistIssueContext({ id: 'released', source: 'aerobeat-api', maps: [
    { provider: 'beatsaver', mapId: 'AbC' }, { provider: 'beatsaver', mapId: 'abc' },
    { provider: 'upload', mapId: 'CaseSensitive' }, { provider: 'youtube', mapId: 'Video-ID' }
  ] }), { playlistId: 'released', playlistSource: 'aerobeat', songKeys: ['beatsaver:abc', 'upload:CaseSensitive', 'youtube:Video-ID'] });
  assert.deepEqual(playlistIssueContext({ id: '123', source: 'beatsaver', maps: [{ id: 'ABC' }] }),
    { playlistId: '123', playlistSource: 'beatsaver', songKeys: ['beatsaver:abc'] });
});

test('Static authored and Library records never masquerade as a public API playlist locator', () => {
  for (const source of ['aerobeat-authored', 'library']) {
    const context = playlistIssueContext({ id: 'local-collection', source, maps: [{ id: 'ABC' }] });
    assert.deepEqual(context, { songKeys: source === 'aerobeat-authored' ? ['beatsaver:abc'] : [] });
    assert.equal(new URL(issueFormUrl('copyright', context)).searchParams.has('playlistId'), false);
  }
});
