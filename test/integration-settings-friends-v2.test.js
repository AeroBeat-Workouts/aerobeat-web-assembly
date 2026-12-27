import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsFriends } from '../src/integration/settings-friends-v2.js';

const person = { athleteId: 'b', handle: 'sam#1234' };
function setup(overrides = {}, onForbidden) {
  let current = true, renders = 0;
  const friends = { list: async () => ({ friends: [person], incoming: [] }), ...overrides };
  const adapter = createSettingsFriends({ api: { friends }, isCurrent: () => current, refresh: () => renders++, onForbidden });
  return { ...adapter, leave: () => { current = false; }, renders: () => renders,
    async click(id) {
      assert.ok(adapter.model().popup.buttons.some(b => b.id === id), id);
      await adapter.actions.act(id, person.athleteId);
    } };
}

test('report requires a visible reason and explicit confirmation', async () => {
  const calls = [];
  const a = setup({ report: async (...args) => calls.push(args) });
  await a.load();
  assert.equal(a.model().heading, 'My friends');
  assert.equal(a.model().rows[0].label, person.handle);
  assert.equal(a.model().rows[0].art, 'Pip');
  await a.actions.act('open', 'b');
  await a.click('flag');
  await a.actions.act('confirm', 'b');
  await a.click('harassment');
  assert.deepEqual(calls, []);
  await a.click('confirm');
  assert.deepEqual(calls, [['b', 'harassment']]);
  assert.equal(a.model().heading, 'Report sent');
});

test('cancel never blocks; confirmed block reloads the list', async () => {
  const calls = [];
  const a = setup({ block: async (...args) => calls.push(args),
    list: async () => ({ friends: calls.length ? [] : [person] }) });
  await a.load();
  for (const action of ['cancel', 'confirm']) {
    await a.actions.act('open', 'b');
    await a.click('block');
    assert.match(a.model().popup.label, /Block sam/);
    assert.deepEqual(calls, []);
    await a.click(action);
  }
  assert.deepEqual(calls, [['b', true]]);
  assert.deepEqual(a.model().rows, []);
});

test('load and mutation errors stay visible without leaking service details', async () => {
  let fail = true;
  const a = setup({ list: async () => {
    if (fail) throw Error('private');
    return { friends: [], incoming: [person] };
  }, decline: async () => { throw Error('private'); } });
  await a.load();
  assert.match(a.model().empty, /Could not load/);
  fail = false;
  await a.actions.choose('requests');
  await a.actions.act('open', 'b');
  await a.click('decline');
  assert.match(a.model().popup.label, /Could not decline/);
  assert.equal(a.model().rows.length, 1);
});

const rejectStatus = status => async () => { throw Object.assign(Error('private'), { status }); };
const requests = async () => ({ friends: [], incoming: [person] });

test('only list and accept 403s notify the app, preserving fallback messages', async () => {
  for (const status of [403, 401, 500]) {
    let calls = 0;
    const fail = rejectStatus(status);
    const a = setup({ list: fail }, () => calls++);
    await a.load();
    assert.match(a.model().empty, /Could not load/);
    assert.equal(calls, status === 403 ? 1 : 0);
    const b = setup({ list: requests, accept: fail }, () => calls++);
    await b.actions.choose('requests');
    await b.actions.act('open', 'b');
    await b.click('accept');
    assert.equal(b.model().popup.label, 'Could not accept athlete');
    assert.equal(calls, status === 403 ? 2 : 0);
  }
  const standalone = setup({ list: rejectStatus(403) });
  await standalone.load();
  assert.match(standalone.model().empty, /Could not load/);
});

test('safety, moderation and deletion 403s never trigger handle recovery', async () => {
  for (const operation of ['decline', 'block', 'report', 'remove']) {
    const incoming = operation === 'decline';
    const a = setup({ ...(incoming && { list: requests }), [operation]: rejectStatus(403) },
      () => assert.fail(operation));
    await a.actions.choose(incoming ? 'requests' : 'friends');
    await a.actions.act('open', 'b');
    if (operation === 'report') {
      await a.click('flag');
      await a.click('harassment');
    } else await a.click(operation);
    if (!incoming) await a.click('confirm');
    assert.equal(a.model().popup.label, operation === 'report' ? 'Could not send report' : `Could not ${operation} athlete`);
  }
});

test('late list and accept 403s do not notify or refresh after leaving', async () => {
  for (const operation of ['list', 'accept']) {
    const a = setup({ list: requests, [operation]: rejectStatus(403) }, () => assert.fail(operation));
    if (operation === 'accept') {
      await a.actions.choose('requests');
      await a.actions.act('open', 'b');
    }
    const pending = operation === 'list' ? a.load() : a.click('accept');
    const before = a.renders();
    a.leave();
    await pending;
    assert.equal(a.renders(), before);
  }
});

test('account change suppresses stale confirmations and late list updates', async () => {
  const calls = [];
  const a = setup({ remove: async id => calls.push(id) });
  await a.load();
  await a.actions.act('open', 'b');
  await a.click('remove');
  a.leave();
  await a.actions.act('confirm', 'b');
  assert.deepEqual(calls, []);
  assert.deepEqual(a.model().rows, []);
  const b = setup();
  const pending = b.load(), before = b.renders();
  b.leave();
  await pending;
  assert.equal(b.renders(), before);
  assert.deepEqual(b.model().rows, []);
});
