// @ts-check
// Isolated host descriptor tests, not assembled-screen or Quest acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { menuSurroundings, surroundingsUtilities, syncSurroundingsUtility } from '../src/integration/surroundings-v2.js';

test('Enter VR is available after VR selection, during recovery and in AR', () => {
  const fullscreen = () => {}, enterVr = () => {};
  const state = { pendingMode: null };
  let selected = false;
  const menu = { xr: { active: false, mode: null }, surroundings: { view: () => state, enterVr, vrSelected: () => selected } };
  const ar = menuSurroundings(menu, () => ({}));
  assert.equal(ar.mode(fullscreen).icon, 'fullscreen');
  selected = true;
  assert.deepEqual(ar.mode(fullscreen), { id: 'mode', icon: 'headset', onSelect: enterVr });
  selected = false;
  for (const pendingMode of ['ar', 'vr']) {
    state.pendingMode = pendingMode;
    assert.deepEqual(ar.mode(fullscreen), { id: 'mode', icon: 'headset', onSelect: enterVr });
  }
  menu.xr.active = true;
  assert.deepEqual(ar.mode(fullscreen), { id: 'mode', icon: 'exitvr', onSelect: fullscreen });
  menu.xr.mode = 'ar';
  assert.deepEqual(ar.mode(fullscreen), { id: 'mode', icon: 'headset', onSelect: enterVr });
});

const initial = () => ({ surroundings: { available: true, active: false, locked: false, busy: false } });

test('uses the supplied public glyph and native state, with no optimistic toggle', () => {
  const view = initial(); let calls = 0;
  const [utility] = surroundingsUtilities(() => view, { surroundings: () => calls++ });
  assert.deepEqual({ id: utility.id, icon: utility.icon, tip: utility.tip, selected: utility.selected, locked: utility.locked },
    { id: 'surroundings', icon: 'show-surroundings', tip: 'Enter AR', selected: false, locked: false });
  utility.onSelect(); assert.equal(calls, 1); assert.equal(utility.selected, false);
  view.surroundings.active = true;
  const [exit] = surroundingsUtilities(() => view, {});
  assert.deepEqual([exit.tip, exit.icon, exit.selected], ['Exit AR', 'exitvr', false]);
});

test('unsupported capability has no utility; a retired capability cannot invoke AR', () => {
  const view = initial(); let calls = 0;
  const [utility] = surroundingsUtilities(() => view, { surroundings: () => calls++ });
  view.surroundings.available = false;
  assert.deepEqual(surroundingsUtilities(() => view, {}), []);
  utility.onSelect(); assert.equal(calls, 0);
});

test('live lock and busy state block raw protected callbacks', () => {
  const view = initial(); let calls = 0;
  const [utility] = surroundingsUtilities(() => view, { surroundings: () => calls++ });
  view.surroundings.locked = true; utility.onSelect();
  view.surroundings.locked = false;
  for (const key of ['busy', 'saving', 'loading']) { view[key] = true; utility.onSelect(); view[key] = false; }
  view.surroundings.busy = true; utility.onSelect();
  assert.equal(calls, 0);
  view.surroundings.busy = false; utility.onSelect(); assert.equal(calls, 1);
  assert.doesNotThrow(() => surroundingsUtilities(() => view, {})[0].onSelect());
});

test('patches actual active/locked state through public bars.update and retains the target', () => {
  const view = initial(), target = { name: 'surroundings-target' };
  const part = { name: 'v2-utility-surroundings', id: 'surroundings-target', target };
  const patches = [], bars = Object.assign([part], { update: patch => patches.push(patch) });
  const menu = { hands: { targets: [target] } }, actions = { surroundings() {} };
  view.surroundings.active = true; view.surroundings.locked = true;
  syncSurroundingsUtility(bars, menu, view, actions);
  assert.deepEqual(patches, [{ utilities: [{ id: 'surroundings', icon: 'exitvr', tip: 'Exit AR', selected: false, locked: true }] }]);
  assert.equal(bars[0], part); assert.equal(part.target, target);
  assert.equal(target.disabled, false, 'native locked activation must remain available for Upgrade');
  view.surroundings.busy = true; syncSurroundingsUtility(bars, menu, view, actions);
  assert.equal(target.disabled, true);
  view.surroundings.busy = false; syncSurroundingsUtility(bars, menu, view, {});
  assert.equal(target.disabled, true, 'missing native action cannot activate');
});

test('a screen without a surroundings slot can still receive normal state updates', () => {
  const bars = Object.assign([], { update() {} });
  assert.doesNotThrow(() => syncSurroundingsUtility(bars, {}, initial(), {}));
});

test('the header is only repainted when its AR or mode button changed (66iaw)', () => {
  const view = initial(), fullscreen = () => {}, enterVr = () => {}, patches = [];
  const part = { name: 'v2-utility-surroundings', id: 'surroundings-target' }, target = { name: 'surroundings-target' };
  const menu = { xr: { active: true, mode: 'vr' }, hands: { targets: [target] }, surroundings: { view: () => view.surroundings, toggle() {}, enterVr } };
  const ar = menuSurroundings(menu, () => view), bars = Object.assign([part], { update: patch => patches.push(patch) });
  ar.utilities(); ar.mode(fullscreen);
  ar.sync(bars); ar.sync(bars);
  assert.equal(patches.length, 0, 'nothing changed since the header was built');
  view.loading = true; ar.sync(bars);
  assert.deepEqual([patches.length, target.disabled], [0, true], 'busy still gates the button');
  view.loading = false; view.surroundings.locked = true; ar.sync(bars); ar.sync(bars);
  assert.equal(patches.length, 1); assert.equal(patches[0].utilities[0].locked, true);
  menu.xr.mode = 'ar'; ar.sync(bars);
  assert.equal(patches.length, 2); assert.equal(patches[1].utilities[1].icon, 'headset');
});
