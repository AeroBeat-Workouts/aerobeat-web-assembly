// @ts-check
// Execute the real native selection method with service doubles. SDK tests own
// canonical played-chart proof; this checks only the Root run-context binding.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversionRecipeIds } from '@aerobeat/web-contracts';
import { defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from '../src/workout-modifiers.js';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const start = source.indexOf('\n  async performSelectVariant(');
const end = source.indexOf('\n  }\n', start) + 5;
assert.ok(start >= 0 && end > start);
const select = Function('boundedString', 'workoutModifierIds', 'workoutRuntimeModifierIds', 'defaultWorkoutModifiers', 'conversionRecipeIds', `return ({${source.slice(start, end).trim()}}).performSelectVariant;`)(value => value, workoutModifierIds, workoutRuntimeModifierIds, defaultWorkoutModifiers, conversionRecipeIds);

for (const inputKind of ['camera', 'xr']) test(`paused native choice retains frozen ${inputKind} context and explicit physical-hand modifiers`, async () => {
  const calls = [];
  const variant = { variantId: 'native-flow', rulesetId: 'flow_colliders_v1', mode: 'flow', modifierIds: [] };
  const content = { packageId: 'song', variants: [variant], selectedVariant: variant };
  const graph = {
    content: { getSnapshot: () => content, swapFutureVariant: async (id, options) => calls.push({ id, options }) },
    gameplay: { getSnapshot: () => ({ session: { packageId: 'song', state: 'paused_manual' } }) },
    audio: { getStatus: () => ({ state: 'paused' }), getSource: () => null }
  };
  const owner = { graph };
  const host = {
    sessionStartRequested: true, sessionInputKind: inputKind,
    workoutModifiers: { ...defaultWorkoutModifiers, oneHanded: 'left' },
    isLifecycleIntentOwner: value => value === owner,
    syncContentPlayback() {}, getSnapshot: () => ({}), publish() {},
    gameplayContentPurpose: () => 'visual_test', selectedScoringClockMinimum: () => undefined,
    desiredGameSetup: {}, configureGameplayFromContent(future) { assert.equal(future, true); }
  };
  await select.call(host, 'native-flow', [], owner);
  assert.deepEqual(calls, [{ id: 'native-flow', options: { modifierIds: ['one_handed_left'], inputKind } }]);
  assert.equal(host.sessionInputKind, inputKind);
});

for (const recorded of [false, true]) test(`idle or captured chart selection does not invent a webcam run (${recorded ? 'captured' : 'idle'})`, async () => {
  const calls = [];
  const variant = { variantId: 'native-flow', rulesetId: 'flow_colliders_v1', mode: 'flow', modifierIds: [] };
  const content = { packageId: 'song', variants: [variant], selectedVariant: variant };
  const graph = {
    content: { getSnapshot: () => content, selectVariant: async (id, options) => calls.push({ id, options }) },
    gameplay: { getSnapshot: () => ({ session: { packageId: 'song', state: 'stopped' } }) },
    audio: { getStatus: () => ({ state: 'paused' }), getSource: () => null }
  };
  const owner = { graph };
  const host = {
    sessionStartRequested: false, sessionInputKind: 'camera', recordedTestPrepared: recorded ? {} : null,
    workoutModifiers: defaultWorkoutModifiers, isLifecycleIntentOwner: value => value === owner,
    syncContentPlayback() {}, getSnapshot: () => ({}), publish() {},
    selectedScoringClockMinimum: () => undefined, desiredGameSetup: {}, configureGameplayFromContent() {}
  };
  await select.call(host, 'native-flow', [], owner);
  assert.deepEqual(calls, [{ id: 'native-flow', options: { modifierIds: [] } }]);
});
