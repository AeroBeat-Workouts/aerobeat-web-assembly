import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { defaultWorkoutModifiers } from '../src/workout-modifiers.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function fn(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0);
  const line = source.indexOf('\n', start);
  return source.slice(start, source.slice(start, line).trim().endsWith('}') ? line : source.indexOf('\n}', start) + 2);
}
for (const tier of [null, 'free', 'paid', 'admin']) test(`${tier ?? 'Guest'} comfort toggles survive reads and Workout admission`, () => {
  const snapshot = { ...defaultWorkoutModifiers, locked: false }, notices = [], saved = [];
  const c = vm.createContext({ state: { mode: 'menu', athleteTier: tier, beatEffects: true },
    vertical: { input: 'webcam' }, game: { getWorkoutModifiersSnapshot: () => snapshot }, menu: { xr: { active: false } },
    say: text => notices.push(text), getGameSetupSnapshot: () => ({ obstaclesEnabled: true }),
    savePreviewChoices: () => saved.push(true), refreshRound5() {}, showMouseNotice() { throw Error('unexpected mouse'); } });
  vm.runInContext(['paidWorkoutAccess', 'requirePaidWorkout', 'previewModifiers', 'selectPreviewModifier', 'admitWorkout'].map(fn).join('\n'), c);
  const choices = { mode: 'flow', lane: 'off', knees: false };
  for (const key of ['noObstacles', 'noBombs', 'earlySpawn']) for (const value of key === 'earlySpawn' ? ['full', 'off', 'half'] : [true, false, true]) {
    c.selectPreviewModifier(key, value);
    assert.equal(c.previewModifiers()[key], value, key);
    assert.equal(c.admitWorkout(choices), true);
  }
  assert.equal(saved.length, 9);
  assert.deepEqual(notices, []);
  snapshot.locked = true;
  for (const key of ['noObstacles', 'noBombs', 'earlySpawn']) c.selectPreviewModifier(key, false);
  assert.equal(saved.length, 9);
  snapshot.locked = false;
  c.state.mode = 'playing';
  for (const key of ['noObstacles', 'noBombs', 'earlySpawn']) c.selectPreviewModifier(key, false);
  assert.equal(saved.length, 9);
  c.state.mode = 'menu'; c.state.athleteTier = 'free';
  c.vertical.previewModifiers = { ...c.vertical.previewModifiers, speed: 1.25, mirror: true, ghostNotes: true, noHop: true };
  const downgraded = c.previewModifiers();
  for (const key of ['noObstacles', 'noBombs', 'earlySpawn']) assert.equal(downgraded[key], key === 'earlySpawn' ? 'half' : true, 'free choice retained on downgrade');
  assert.equal(downgraded.speed, 1);
  for (const key of ['mirror', 'ghostNotes', 'noHop']) assert.equal(downgraded[key], false);
  assert.equal(c.admitWorkout({ ...choices, mode: 'boxing' }), false);
  assert.equal(c.admitWorkout({ ...choices, knees: true }), false);
  for (const [key, value] of [['mirror', true], ['ghostNotes', true], ['noHop', true], ['speed', 1.25]]) c.selectPreviewModifier(key, value);
  assert.equal(saved.length, 9, 'other Pro handlers stay gated');
  c.vertical.pointerMode = 'mouse';
  assert.equal(c.previewModifiers().oneHanded, 'right');
  c.selectPreviewModifier('oneHanded', 'left');
  c.selectPreviewModifier('oneHanded', null);
  assert.equal(c.previewModifiers().oneHanded, 'left');
  c.vertical.pointerMode = 'touch';
  c.selectPreviewModifier('oneHanded', null);
  assert.equal(c.previewModifiers().oneHanded, null);
});
