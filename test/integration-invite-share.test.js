import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INVITE_SHARE_TEXT, inviteCodeMessage, shareInvite } from '../src/integration/invite-share.js';

const url = 'https://www.aerobeat-workouts.com/f/abc123';
function fixture({ share, writeText } = {}) {
  const said = [], calls = [];
  const nav = {};
  if (share) nav.share = async (data) => { calls.push(['share', data]); return share(data); };
  if (writeText) nav.clipboard = { writeText: async (text) => { calls.push(['copy', text]); return writeText(text); } };
  return { nav, said, calls, say: (text) => said.push(text) };
}
const abort = () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; };
const denied = () => { const e = new Error('denied'); e.name = 'NotAllowedError'; throw e; };

test('phones open the share sheet with the invite link and stay quiet', async () => {
  const f = fixture({ share: () => {}, writeText: () => {} });
  assert.equal(await shareInvite({ url, isPhone: true, nav: f.nav, say: f.say }), 'shared');
  assert.deepEqual(f.calls, [['share', { title: 'AeroBeat', text: INVITE_SHARE_TEXT, url }]]);
  assert.deepEqual(f.said, []);
});

test('a cancelled share sheet is silent and does not copy', async () => {
  const f = fixture({ share: abort, writeText: () => {} });
  assert.equal(await shareInvite({ url, isPhone: true, nav: f.nav, say: f.say }), 'cancelled');
  assert.deepEqual(f.calls.map(c => c[0]), ['share']);
  assert.deepEqual(f.said, []);
});

test('a failed share falls back to copying the link', async () => {
  const f = fixture({ share: denied, writeText: () => {} });
  assert.equal(await shareInvite({ url, isPhone: true, nav: f.nav, say: f.say }), 'copied');
  assert.deepEqual(f.calls, [['share', { title: 'AeroBeat', text: INVITE_SHARE_TEXT, url }], ['copy', url]]);
  assert.deepEqual(f.said, ['Invite link copied']);
});

test('desktop and VR copy instead of sharing, even when share exists', async () => {
  const f = fixture({ share: () => {}, writeText: () => {} });
  assert.equal(await shareInvite({ url, isPhone: false, nav: f.nav, say: f.say }), 'copied');
  assert.deepEqual(f.calls, [['copy', url]]);
  assert.deepEqual(f.said, ['Invite link copied']);
});

test('phones without share copy the link', async () => {
  const f = fixture({ writeText: () => {} });
  assert.equal(await shareInvite({ url, isPhone: true, nav: f.nav, say: f.say }), 'copied');
  assert.deepEqual(f.said, ['Invite link copied']);
});

test('a refused or missing clipboard shows the link itself', async () => {
  const refused = fixture({ writeText: denied });
  assert.equal(await shareInvite({ url, isPhone: false, nav: refused.nav, say: refused.say }), 'shown');
  assert.deepEqual(refused.said, [`Invite link: ${url}`]);
  const none = fixture();
  assert.equal(await shareInvite({ url, isPhone: false, nav: none.nav, say: none.say }), 'shown');
  assert.deepEqual(none.said, [`Invite link: ${url}`]);
  const empty = fixture();
  assert.equal(await shareInvite({ url, isPhone: true, nav: undefined, say: empty.say }), 'shown');
});

test('Account dispatches Invite friends with links enabled and a friend-code rollback', () => {
  assert.equal(inviteCodeMessage('ABCD-EF'), 'Share your friend code: ABCD-EF');
  assert.match(inviteCodeMessage(null), /coming soon/);
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.match(app, /^const INVITE_LINKS_LIVE = true;$/m);
  assert.match(app, /id: "invite".*label: "Invite friends"/);
  assert.match(app, /item.screen === "account".*action === "invite".*inviteFriends\(\)/);
  const body = app.slice(app.indexOf('async function inviteFriends()'));
  const gate = body.indexOf('if (!INVITE_LINKS_LIVE)');
  assert.ok(gate >= 0 && gate < body.indexOf('/v1/friends/invites'), 'the gate runs before any invite link is created');
});
