// @ts-check
// Source-only recipe/public-method contracts, not generated or installed workouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRunRecipe, selectedApiRecipe, authoredSelectionForRun, applyRunAuthoredSelection } from '../src/integration/run-recipe.js';
import { normalizeAuthoredTransitionSelection } from '../src/authored-transition-runtime.js';

const prepared = Object.freeze({ collectionId: 'real-collection', packageId: 'actual-imported-package' });
const recipeFor = (mode = 'mixed', lane = '90', knees = true) => createRunRecipe({ mode, lane, knees });
function nativeGame(packageId = prepared.packageId, supportedPlans = ['mixed', 'lane-turns', 'full-circle']) {
  const calls = [];
  return { calls,
    getAuthoredTransitionSnapshot() { return { packageId, supportedPlans }; },
    async setAuthoredTransitionSelection(selection) {
      const normalized = normalizeAuthoredTransitionSelection(selection);
      this.calls.push(normalized);
      return normalized;
    },
  };
}

test('recipe copies only independent Preview axes and deeply freezes selected-v1, knees defaults Off', () => {
  const choices = { mode: 'boxing', lane: '360', ignored: { private: true } };
  const recipe = createRunRecipe(choices);
  choices.mode = 'flow'; choices.lane = 'off'; choices.ignored.private = false;
  assert.deepEqual(recipe, { musicalVariants: { profile: 'selected-v1', mode: 'boxing', lane: '360', knees: false } });
  assert.ok(Object.isFrozen(recipe)); assert.ok(Object.isFrozen(recipe.musicalVariants));
  assert.throws(() => { recipe.musicalVariants.lane = 'off'; }, TypeError);
  assert.throws(() => { recipe.musicalVariants = {}; }, TypeError);
});

for (const mode of ['flow', 'boxing', 'mixed']) for (const lane of ['off', '90', '360']) for (const knees of [true, false]) {
  test(`independent ${mode}/${lane}/knees=${knees}: API boundary and exact native contract`, async () => {
    const recipe = recipeFor(mode, lane, knees), baseline = lane === 'off' && (mode === 'flow' || (mode === 'boxing' && knees));
    assert.equal(recipe.musicalVariants.knees, knees);
    assert.equal(selectedApiRecipe(recipe), baseline && !knees ? undefined : recipe, 'requested knees retains the exact selector even without authored transitions');
    const expected = baseline ? null : { packageId: prepared.packageId, mode: mode === 'mixed' || lane === 'off' ? mode : null,
      direction: lane === '90' ? 'lane-turns' : lane === '360' ? 'full-circle' : null };
    const selection = authoredSelectionForRun(recipe, prepared);
    assert.deepEqual(selection, expected);
    assert.deepEqual(normalizeAuthoredTransitionSelection(selection), expected, 'actual native normalizer accepts exact three-field payload or null');
    if (selection) assert.ok(Object.isFrozen(selection));
    const game = nativeGame();
    assert.deepEqual(await applyRunAuthoredSelection(game, recipe, prepared), expected);
    assert.deepEqual(game.calls, [expected]);
    assert.equal(recipe.musicalVariants.knees, knees, 'bridge never disables knees');
  });
}

test('snapshot cannot change after first await; foreground/prefetch use the same selector object', async () => {
  const choices = { mode: 'mixed', lane: '360', knees: true };
  const run = { recipe: createRunRecipe(choices) };
  const foreground = selectedApiRecipe(run.recipe);
  await Promise.resolve();
  choices.mode = 'flow'; choices.lane = 'off'; choices.knees = false;
  const prefetch = selectedApiRecipe(run.recipe);
  assert.equal(foreground, prefetch); assert.equal(prefetch, run.recipe);
  assert.deepEqual(authoredSelectionForRun(run.recipe, prepared), { packageId: prepared.packageId, mode: 'mixed', direction: 'full-circle' });
  assert.equal(run.recipe.musicalVariants.knees, true);
});

test('invalid axes/profile never coerce, substitute legacy ninety, or auto-disable knees', () => {
  for (const value of [null, undefined, {}, { mode: 'Flow', lane: 'off' }, { mode: 'flow' },
    { mode: 'boxing', lane: 'ninety' }, { mode: 'mixed', lane: 'full-circle' },
    { mode: 'flow', lane: 'off', knees: null }, { mode: 'flow', lane: 'off', knees: 0 }]) {
    assert.throws(() => createRunRecipe(value), /Invalid run recipe axes/);
  }
  for (const recipe of [null, {}, { musicalVariants: { profile: 'legacy', mode: 'mixed', lane: '90', knees: true } },
    { musicalVariants: { profile: 'selected-v1', mode: 'mixed', lane: '90' } }]) {
    assert.throws(() => selectedApiRecipe(recipe), /Invalid run recipe snapshot/);
    assert.throws(() => authoredSelectionForRun(recipe, prepared), /Invalid run recipe snapshot/);
  }
});

test('baseline guest explicitly clears stale selector without prepared package or capability probing', async () => {
  let stale = { packageId: 'old', mode: 'mixed', direction: 'lane-turns' };
  const game = { async setAuthoredTransitionSelection(value) { stale = normalizeAuthoredTransitionSelection(value); return stale; } };
  assert.equal(selectedApiRecipe(recipeFor('flow', 'off', false)), undefined);
  assert.equal(selectedApiRecipe(recipeFor('flow', 'off', true)).musicalVariants.knees, true, 'default-On must actually request canonical knee content');
  assert.equal(await applyRunAuthoredSelection(game, recipeFor('flow', 'off'), null), null);
  assert.equal(stale, null);
  await assert.rejects(applyRunAuthoredSelection(game, recipeFor('boxing', 'off', false), undefined), /prepared packageId/);
});

test('selected workout requires genuine prepared package identity, never mapId, collectionId or fake fallback', async () => {
  for (const value of [null, undefined, {}, { collectionId: 'collection-only', mapId: '238a' },
    { packageId: '' }, { packageId: '   ' }, { packageId: 42 }, { packageId: 'x'.repeat(513) }]) {
    const game = nativeGame();
    await assert.rejects(applyRunAuthoredSelection(game, recipeFor(), value), /prepared packageId/);
    assert.deepEqual(game.calls, []);
  }
  const id = 'another-real-package';
  assert.equal(authoredSelectionForRun(recipeFor(), { packageId: id }).packageId, id);
});

test('missing public native methods fail even baseline clearing; no field-write bypass', async () => {
  for (const recipe of [recipeFor(), recipeFor('flow', 'off')]) {
    const game = { authoredTransitionSelection: 'leave-private-state-alone' };
    await assert.rejects(applyRunAuthoredSelection(game, recipe, prepared), /selection is unsupported/);
    assert.equal(game.authoredTransitionSelection, 'leave-private-state-alone');
  }
});

test('incoming prepared package may be bound while native snapshot is outgoing or unready', async () => {
  for (const id of ['outgoing-package', null]) {
    const game = nativeGame(id, []);
    await applyRunAuthoredSelection(game, recipeFor(), prepared);
    assert.deepEqual(game.calls, [{ packageId: prepared.packageId, mode: 'mixed', direction: 'lane-turns' }]);
  }
  const game = nativeGame();
  game.getAuthoredTransitionSnapshot = () => { throw new Error('do not read current/outgoing capabilities'); };
  await applyRunAuthoredSelection(game, recipeFor(), prepared);
  const setterOnly = { async setAuthoredTransitionSelection(value) { return normalizeAuthoredTransitionSelection(value); } };
  await applyRunAuthoredSelection(setterOnly, recipeFor(), prepared);
});

test('90 binds only lane-turns and 360 only full-circle; native hosted pipeline validates incoming plans', async () => {
  for (const [lane, direction] of [['90', 'lane-turns'], ['360', 'full-circle'], ['off', null]]) {
    const recipe = recipeFor('mixed', lane, true), game = nativeGame('outgoing-package', ['ninety']);
    await applyRunAuthoredSelection(game, recipe, prepared);
    assert.deepEqual(game.calls, [{ packageId: prepared.packageId, mode: 'mixed', direction }]);
    assert.equal(recipe.musicalVariants.knees, true);
  }
});

test('native setter errors propagate unchanged; stale or silent acknowledgements fail closed', async () => {
  const failure = new Error('native lifecycle locked');
  const setterGame = nativeGame();
  setterGame.setAuthoredTransitionSelection = async () => { throw failure; };
  await assert.rejects(applyRunAuthoredSelection(setterGame, recipeFor(), prepared), error => error === failure);
  for (const result of [undefined, null, { packageId: 'old', mode: 'mixed', direction: 'lane-turns' },
    { packageId: prepared.packageId, mode: null, direction: 'lane-turns' }]) {
    const staleGame = nativeGame(); staleGame.setAuthoredTransitionSelection = async () => result;
    await assert.rejects(applyRunAuthoredSelection(staleGame, recipeFor(), prepared), /was not applied/);
  }
  await assert.rejects(applyRunAuthoredSelection({ async setAuthoredTransitionSelection() {} }, recipeFor('flow', 'off'), null), /was not applied/);
});

test('repeated calls retain incoming intent without active snapshot gates or other native setup changes', async () => {
  const game = nativeGame(), recipe = recipeFor('boxing', '360', true);
  const untouched = Object.freeze({ calibration: 'native', knees: true, mode: 'boxing', queue: ['real-map'] });
  game.configuration = untouched;
  const first = await applyRunAuthoredSelection(game, recipe, prepared);
  const second = await applyRunAuthoredSelection(game, recipe, prepared);
  assert.deepEqual(first, second); assert.deepEqual(game.calls, [first, second]);
  assert.equal(game.configuration, untouched);
  game.getAuthoredTransitionSnapshot = () => ({ packageId: 'new-song', supportedPlans: ['full-circle'] });
  assert.deepEqual(await applyRunAuthoredSelection(game, recipe, prepared), first);
  assert.equal(game.calls.length, 3);
});
