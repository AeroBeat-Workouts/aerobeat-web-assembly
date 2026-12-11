// @ts-check

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
const update = source.match(/  function updateExitVr\(\) \{[\s\S]*?\n  \}/)?.[0];
assert.ok(update, 'execute the actual production visibility function');
function fixture(stockUi, active = true, id = 'home') {
  const scales = [];
  const state = { stockUi, xr: { active }, screen: { id }, exitVrState: { hover: true, arm: 1 },
    exitVr: { enabled: true, children: [{ setLocalScale: (...args) => scales.push(args) }] },
    exitVrTarget: { disabled: false } };
  const context = vm.createContext(state);
  vm.runInContext(`${update}\nthis.update = updateExitVr;`, context);
  return { state, scales, update: () => vm.runInContext('updateExitVr()', context) };
}
test('shared host suppresses both legacy Exit VR visual and picking in active XR', () => {
  const f = fixture(false); f.update();
  assert.equal(f.state.exitVr.enabled, false);
  assert.equal(f.state.exitVrTarget.disabled, true);
  assert.equal(f.scales.length, 0);
});
test('standalone stock menu retains active XR exit and hover feedback', () => {
  const f = fixture(true); f.update();
  assert.equal(f.state.exitVr.enabled, true);
  assert.equal(f.state.exitVrTarget.disabled, false);
  assert.deepEqual(f.scales, [[1.1400000000000001, -1.1400000000000001, 1]]);
});
test('standalone exit remains hidden and unpickable outside XR or on hidden screen', () => {
  for (const [active, id] of [[false, 'home'], [true, 'hidden']]) {
    const f = fixture(true, active, id); f.update();
    assert.equal(f.state.exitVr.enabled, false);
    assert.equal(f.state.exitVrTarget.disabled, true);
  }
});
test('host ownership cannot revive legacy exit across updates or XR transitions', () => {
  const f = fixture(false);
  for (const active of [true, false, true]) {
    f.state.xr.active = active; f.update();
    assert.equal(f.state.exitVr.enabled, false);
    assert.equal(f.state.exitVrTarget.disabled, true);
  }
});
