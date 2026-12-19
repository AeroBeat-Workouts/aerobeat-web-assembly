import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsFriends } from '../src/integration/settings-friends-v2.js';

const person = { athleteId: 'b', handle: 'sam#1234' };
function setup(overrides = {}) {
  let current = true, renders = 0;
  const friends = { list: async () => ({ friends: [person], incoming: [] }), ...overrides };
  const adapter = createSettingsFriends({ api: { friends }, isCurrent: () => current, refresh: () => renders++ });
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
