import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function fn(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0);
  return source.slice(start, source.indexOf('\n}', start) + 2);
}
test('free Beat Effects row defaults on and never advertises a score factor', () => {
  for (const tier of [null, 'free', 'paid']) for (const value of [undefined, true, false]) {
    const model = previewScreenModel({ playlist: { maps: [] }, modifiers: { speed: 1, beatEffects: value },
      mode: 'flow', athleteTier: tier, imageFor: () => null });
    const row = model.modifiers.find(row => row.id === 'beatEffects');
    assert.ok(row);
    assert.equal(row.scoreLine, undefined);
    assert.equal(row.locked, false);
    assert.equal(row.selected, value !== false);
  }
});
test('Preview keeps the same leaderboard object until its content changes (66iaw)', () => {
  const view = (points, extra) => ({ playlist: { maps: [] }, modifiers: { speed: 1 }, mode: 'flow', signedIn: true, handle: 'me',
    progress: { mine: { points }, friends: [{ handle: 'pal', points: 5, rank: 1 }] }, imageFor: () => null, ...extra });
  const first = previewScreenModel(view(10)).progress;
  assert.equal(previewScreenModel(view(10)).progress, first);
  assert.equal(previewScreenModel(view(10, { mode: 'boxing' })).progress, first, 'a mode change alone leaves it');
  const next = previewScreenModel(view(20)).progress;
  assert.notEqual(next, first);
  assert.equal(next.best.value, '20');
  assert.equal(previewScreenModel(view(10)).progress.best.value, '10');
});
test('actual public Preview adapter forwards the native Beat Effects toggle', () => {
  const adapter = readFileSync(new URL('../src/integration/preview-v2.js', import.meta.url), 'utf8');
  let supplied;
  const calls = [];
  const context = vm.createContext({ createPreviewScreen: (_ctx, options) => { supplied = options; return { update() {} }; },
    withPrimaryChrome: (_kit, _initial, _actions, _selected, render) => render() });
  vm.runInContext(adapter.slice(adapter.indexOf('export function')).replace('export function', 'function'), context);
  const screen = context.renderPreviewV2({}, { model: { modifiers: [{ id: 'beatEffects', selected: true }] } },
    { setModifier: (...args) => calls.push(args) });
  supplied.actions.selectModifier('beatEffects', 'part', 'input');
  assert.deepEqual(calls[0], ['beatEffects', false, 'part', 'input']);
  screen.update({ model: { modifiers: [{ id: 'beatEffects', selected: false }] } });
  supplied.actions.selectModifier('beatEffects', 'part', 'input');
  assert.deepEqual(calls[1], ['beatEffects', true, 'part', 'input']);
});
test('actual Preview choice persists freely, survives blocked writes and respects a locked run', () => {
  const saved = new Map(), snapshot = { locked: false, beatEffects: true };
  const state = { mode: 'menu', athleteTier: null, beatEffects: true }, vertical = {};
  const c = vm.createContext({ state, vertical, game: { getWorkoutModifiersSnapshot: () => snapshot },
    paidWorkoutAccess: () => false, requirePaidWorkout() { throw Error('must be free'); },
    getGameSetupSnapshot: () => ({}), refreshRound5() {}, pickerStorage: () => ({ setItem: (k,v) => saved.set(k,v) }) });
  vm.runInContext(fn('previewModifiers') + '\n' + fn('selectPreviewModifier'), c);
  c.selectPreviewModifier('beatEffects', false);
  assert.equal(state.beatEffects, false);
  assert.equal(c.previewModifiers().beatEffects, false);
  assert.equal(saved.get('aerobeat.beatEffects'), 'off');
  snapshot.locked = true;
  c.selectPreviewModifier('beatEffects', true);
  assert.equal(state.beatEffects, false);
  snapshot.locked = false;
  c.pickerStorage = () => ({ setItem() { throw Error('blocked'); } });
  c.selectPreviewModifier('beatEffects', true);
  assert.equal(c.previewModifiers().beatEffects, true);
  c.selectPreviewModifier('beatEffects', 'off');
  assert.equal(c.previewModifiers().beatEffects, true);
});
test('actual presentation block suppresses theme, renderer and HUD Fever without changing multiplier', () => {
  const start = source.indexOf('  const playing = phase === "playing"');
  const end = source.indexOf('  flatUi.phase = phase;', start);
  for (const enabled of [true, false]) for (const phase of ['playing', 'paused']) for (const multiplier of ['x8', 'x4']) {
    const calls = [], menu = { context: {} };
    const c = vm.createContext({ phase, view: { playing: true, multiplier, beatPhase: .25, positionSec: 10 }, menu,
      feverEnvelope: (playing, active) => active ? 1 : 0,
      game: { getWorkoutModifiersSnapshot: () => ({ beatEffects: enabled }), graph: { renderer: { setFever: (...args) => calls.push(args) } } } });
    vm.runInContext(source.slice(start, end), c);
    assert.equal(c.view.multiplier, multiplier);
    assert.equal(c.view.feverIntensity, enabled && phase === 'playing' && multiplier === 'x8' ? 1 : 0);
    assert.equal(menu.context.gameplayFever !== null, enabled && phase === 'playing');
    assert.equal(calls[0][0], enabled && phase === 'playing' && multiplier === 'x8');
    if (!enabled) assert.equal(calls[0][2], 0);
  }
});
