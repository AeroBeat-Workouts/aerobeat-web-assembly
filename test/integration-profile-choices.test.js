import test from 'node:test';
import assert from 'node:assert/strict';
import { profileChoices } from '../src/integration/profile-choices.js';

const ok = prefs => ({ status: 200, body: { prefs } });

test('latest icon is immediate; rejected write rolls back to the previous accepted selection', async () => {
  const calls = [], failures = [];
  const api = { request(path, options) {
    assert.equal(path, '/v1/me/prefs');
    assert.equal(options.method, 'PUT');
    return new Promise(resolve => calls.push({ body: options.body, resolve }));
  } };
  const profile = profileChoices(api, () => true, key => failures.push(key));
  const done = profile.choose('profileIconId', 'first');
  await profile.choose('profileIconId', 'second');
  assert.equal(profile.get('profileIconId'), 'second');
  assert.equal(calls.length, 1);
  calls[0].resolve(ok(calls[0].body));
  await Promise.resolve();
  assert.deepEqual(calls[1].body, { profileIconId: 'second' });
  calls[1].resolve({ status: 403 });
  await done;
  assert.equal(profile.get('profileIconId'), 'first');
  assert.deepEqual(failures, ['profileIconId']);
});

test('late account read cannot overwrite a new icon; avatar stays separate', async () => {
  let finish;
  const api = { request: (_, options) => options ? ok(options.body) : new Promise(resolve => { finish = resolve; }) };
  const profile = profileChoices(api, () => true, assert.fail);
  const read = profile.load();
  await profile.choose('profileIconId', 'new');
  const avatar = { style: 'B', helmet: false, shoes: true, pads: true, color: '#ffffff', effect: 'none' };
  finish(ok({ profileIconId: 'old', avatar }));
  await read;
  assert.deepEqual(profile.get('avatar'), avatar);
  await profile.choose('avatar', { ...avatar, helmet: true });
  assert.equal(profile.get('avatar').helmet, true);
  assert.equal(profile.get('profileIconId'), 'new');
});

test('sign-out cancels queued choices and suppresses stale errors', async () => {
  let active = true, writes = 0;
  const api = { request() { writes++; return { status: 403 }; } };
  const profile = profileChoices(api, () => active, assert.fail);
  const done = profile.choose('profileIconId', 'first');
  void profile.choose('profileIconId', 'second');
  active = false;
  await done;
  assert.equal(writes, 1);
});
