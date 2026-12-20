// @ts-check
// Source-only controller tests. No browser activation, compositor or built-host
// acceptance is inferred from these callback/lifecycle fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSurroundingsController } from '../src/integration/surroundings-controller.js';

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}
function fixture(initialMode = null, overrides = {}) {
  const state = { mode: initialMode, available: true, entitled: true, changes: 0 };
  const calls = [];
  const controller = createSurroundingsController({
    available: () => state.available, entitled: () => state.entitled, mode: () => state.mode,
    enter: (wanted) => { calls.push(['enter', wanted]); state.mode = wanted; },
    end: () => { calls.push(['end']); state.mode = null; },
    prepareSwitch: () => calls.push(['prepare']),
    completeSwitch: () => calls.push(['complete']),
    changed: () => state.changes++, ...overrides
  });
  return { state, calls, controller };
}

test('selection follows actual AR mode, never availability, entitlement or pending intent', async () => {
  const f = fixture('vr');
  assert.equal(f.controller.view().active, false);
  const switching = f.controller.toggle();
  assert.equal(f.controller.view().pendingMode, 'ar');
  assert.equal(f.controller.view().active, false);
  await switching;
  assert.equal(f.controller.view().active, true);
  f.state.entitled = false;
  assert.equal(f.controller.view().locked, true);
  assert.equal(f.controller.view().active, true, 'lock must not fabricate actual session mode');
  f.state.mode = null;
  assert.equal(f.controller.view().active, false);
});

test('successful switches leave no toast that can outlive the session', async () => {
  const f = fixture('vr');
  await f.controller.toggle();
  assert.equal(f.controller.view().status, '');
  await f.controller.enterVr();
  assert.equal(f.controller.view().status, '');
});

test('Exit AR ends the session without requesting VR', async () => {
  const f = fixture('ar');
  await f.controller.toggle();
  assert.deepEqual(f.calls, [['end']]);
  assert.equal(f.controller.view().pendingMode, null);
});

for (const denied of ['available', 'entitled']) {
  test(`${denied} denial exposes hidden/locked state and prevents AR requests`, async () => {
    const f = fixture();
    f.state[denied] = false;
    assert.equal(f.controller.view().available, denied !== 'available');
    assert.equal(f.controller.view().locked, denied === 'entitled');
    await f.controller.toggle();
    assert.deepEqual(f.calls, []);
    assert.equal(f.controller.view().busy, false);
    assert.equal(f.state.changes, 0);
    // Explicit VR fallback is not an AR entitlement/capability bypass.
    await f.controller.enterVr();
    assert.deepEqual(f.calls, [['enter', 'vr'], ['complete']]);
  });
}

for (const [from, wanted] of [['vr', 'ar'], ['ar', 'vr']]) {
  test(`${from} to ${wanted}: one selection enters exactly once after the previous session ends`, async () => {
    const ending = deferred();
    let f;
    f = fixture(from, { end() { f.calls.push(['end']); return ending.promise; } });
    const first = wanted === 'vr' ? f.controller.enterVr() : f.controller.toggle();
    assert.deepEqual(f.calls, [['prepare'], ['end']]);
    assert.equal(f.controller.view().busy, true);
    assert.equal(f.controller.view().pendingMode, wanted);
    await f.controller.toggle(); // Busy input cannot reuse the first action.
    f.state.mode = null;
    ending.resolve();
    await first;
    assert.deepEqual(f.calls, [['prepare'], ['end'], ['enter', wanted], ['complete']]);
    assert.equal(f.controller.view().busy, false);
    assert.equal(f.controller.view().pendingMode, null);
    assert.equal(f.controller.view().active, wanted === 'ar');
  });
}

for (const [from, wanted] of [['vr', 'ar'], ['ar', 'vr']]) {
  test(`${from} to ${wanted}: a refused manual tap gives plain retry instructions`, async () => {
    const f = fixture(from, { enter() { throw new Error('native refusal'); } });
    const select = wanted === 'ar' ? f.controller.toggle : f.controller.enterVr;
    await select(); await select();
    const label = wanted.toUpperCase();
    assert.equal(f.controller.view().status, `${label} could not start. Choose Enter ${label} to try again.`);
    assert.equal(f.controller.view().pendingMode, null);
  });
  test(`${from} to ${wanted}: refused switch offers the intended mode without an error, then retries on tap`, async () => {
    const f = fixture(from, { enter(mode) {
      if (f.state.refused) throw new DOMException('User activation required', 'SecurityError');
      f.state.mode = mode;
    } });
    const select = wanted === 'ar' ? f.controller.toggle : f.controller.enterVr;
    f.state.refused = true;
    await select();
    assert.equal(f.state.mode, null);
    assert.equal(f.controller.view().pendingMode, wanted);
    assert.equal(f.controller.view().status, '');
    f.state.refused = false;
    await select();
    assert.equal(f.state.mode, wanted);
    assert.equal(f.controller.view().pendingMode, null);
    assert.deepEqual(f.calls, [['prepare'], ['end'], ['complete']]);
  });
}

for (const error of [new Error('permission denied'), new Error('xr_entry_cancelled')]) {
  test(`entry failure ${error.message} offers explicit pending VR, not selected AR`, async () => {
    const f = fixture(null, { enter() { throw error; } });
    await f.controller.toggle();
    assert.equal(f.controller.view().pendingMode, 'vr');
    assert.equal(f.controller.view().active, false);
    assert.equal(f.controller.view().busy, false);
    assert.match(f.controller.view().status, /AR unavailable/);
    assert.ok(f.controller.view().status.includes(error.message));
    assert.match(f.controller.view().status, /Choose Enter VR/);
    assert.deepEqual(f.calls, []);
  });
}

test('asynchronous failure never silently falls back; next action explicitly enters VR', async () => {
  const entering = deferred();
  let attempts = 0, f;
  f = fixture(null, { enter(wanted) {
    f.calls.push(['enter', wanted]);
    if (++attempts === 1) return entering.promise;
    f.state.mode = wanted;
  } });
  const first = f.controller.toggle();
  entering.reject(new Error('cancelled'));
  await first;
  assert.deepEqual(f.calls, [['enter', 'ar']]);
  await f.controller.enterVr();
  assert.deepEqual(f.calls, [['enter', 'ar'], ['enter', 'vr'], ['complete']]);
  assert.equal(f.controller.view().active, false);
  assert.equal(f.controller.view().pendingMode, null);
});

test('AR retries AR after refusal; only Enter VR accepts the offered fallback', async () => {
  const calls = [];
  const f = fixture(null, { enter(wanted) {
    calls.push(wanted);
    throw new Error('permission denied');
  } });
  await f.controller.toggle();
  assert.equal(f.controller.view().pendingMode, 'vr');
  await f.controller.toggle();
  assert.deepEqual(calls, ['ar', 'ar'], 'the AR-labelled control must not silently request VR');
  await f.controller.enterVr();
  assert.deepEqual(calls, ['ar', 'ar', 'vr']);
});

test('fulfilled entry without actual selected mode must not complete the prepared switch', async () => {
  const f = fixture(null, { enter() {} });
  await f.controller.toggle();
  assert.deepEqual(f.calls, []);
  assert.equal(f.controller.view().active, false);
  assert.equal(f.controller.view().pendingMode, 'vr');
  assert.match(f.controller.view().status, /xr_mode_not_presenting/);
});

test('prepared paused run survives the end/entry gap and restores only after actual requested mode', async () => {
  const run = { id: 'same-native-run', paused: true };
  let prepared = null, restored = null, f;
  f = fixture('vr', {
    prepareSwitch() { prepared = run; },
    completeSwitch() {
      assert.equal(f.state.mode, 'ar');
      restored = prepared;
    }
  });
  await f.controller.toggle();
  assert.equal(prepared, run);

  assert.equal(restored, run);
  assert.equal(run.paused, true, 'controller must not unpause or replace the held run');
  assert.equal(f.controller.view().pendingMode, null);
});

test('busy covers async entry and completion, rejecting duplicate requests through both', async () => {
  const entering = deferred(), completing = deferred();
  let f;
  f = fixture(null, {
    enter(wanted) { f.calls.push(['enter', wanted]); return entering.promise; },
    completeSwitch() { f.calls.push(['complete']); return completing.promise; }
  });
  const request = f.controller.toggle();
  await f.controller.toggle();
  await f.controller.enterVr();
  assert.deepEqual(f.calls, [['enter', 'ar']]);
  f.state.mode = 'ar';
  entering.resolve();
  await Promise.resolve();
  assert.equal(f.controller.view().busy, true);
  await f.controller.enterVr();
  assert.deepEqual(f.calls, [['enter', 'ar'], ['complete']]);
  completing.resolve();
  await request;
  assert.equal(f.controller.view().busy, false);
});

for (const phase of ['end', 'enter']) {
  test(`destroy during pending ${phase} prevents continuation, notifications and future requests`, async () => {
    const pending = deferred();
    const f = fixture(phase === 'end' ? 'vr' : null, { [phase]: () => pending.promise });
    const request = f.controller.toggle();
    f.controller.destroy();
    const changes = f.state.changes;
    f.state.mode = phase === 'end' ? null : 'ar';
    pending.resolve();
    await request;
    f.controller.sync();
    await f.controller.toggle();
    await f.controller.enterVr();
    assert.equal(f.state.changes, changes);
    assert.equal(f.calls.filter(([call]) => call === 'complete').length, 0);
    assert.equal(f.controller.view().busy, false);
  });
}

test('failed end retains prepared state and offers VR without issuing another session request', async () => {
  const run = { paused: true };
  let prepared;
  const f = fixture('ar', {
    prepareSwitch() { prepared = run; },
    end() { return Promise.reject(new Error('end refused')); }
  });
  await f.controller.enterVr();
  assert.equal(prepared, run);
  assert.equal(run.paused, true);
  assert.equal(f.controller.view().active, true, 'actual AR remains selected if ending it failed');
  assert.equal(f.controller.view().pendingMode, 'vr');
  assert.match(f.controller.view().status, /end refused/);
  assert.deepEqual(f.calls, []);
});
