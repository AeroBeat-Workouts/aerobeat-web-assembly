// la63h: Preview blocks Workout when the chosen mode/lanes/knees is not ready for
// the songs, and a partly ready playlist plays the missing songs in Flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRunRecipe, selectedApiRecipe, recipeLabel } from '../src/integration/run-recipe.js';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const region = app.slice(app.indexOf('function previewReadinessKey('), app.indexOf('function syncPreviewPreparation('));

function preview(maps, choices, ready) {
  const calls = [], refreshed = [];
  const vertical = { playlist: { id: 'unit-playlist', maps }, charts: 'aerobeat', previewAuthGeneration: 1 };
  const context = vm.createContext({ vertical, state: { athleteTier: 'paid' }, auth: { athlete: { athleteId: 'unit' } },
    createRunRecipe, selectedApiRecipe, recipeLabel, paidWorkoutAccess: () => true, previewChoices: () => choices,
    previewQueue: list => list, refreshRound5: () => refreshed.push(1), JSON, Promise, Set, AbortController,
    apiContent: { signedIn: true, isApiSong: map => typeof map.provider === 'string',
      variantReady: async (song, recipe) => { calls.push([song.mapId, recipe]); return ready(song); } } });
  vm.runInContext(region, context);
  return { context, vertical, calls, refreshed, view: () => context.previewReadinessView(vertical.playlist, maps, choices) };
}
const songs = ['Silver Screen', 'Saturday Dance Floor', 'Undefeatable'].map((songName, i) => ({ id: `m${i}`, mapId: `m${i}`, provider: 'beatsaver', songName }));
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test('la63h: not ready for the only song disables Workout and its hover names the song and choice', async () => {
  const p = preview([songs[2]], { mode: 'mixed', lane: '360', knees: false }, () => false);
  p.context.syncPreviewReadiness(); assert.equal(p.view().blocked, false, 'unknown until the GET-only answer arrives');
  await settle();
  const view = p.view();
  assert.equal(view.blocked, true);
  assert.equal(view.message, "Mixed · 360 isn't ready for Undefeatable yet. Choose Flow, or pick another song.");
  assert.equal(p.refreshed.length, 1); assert.equal(p.calls.length, 1);
  assert.equal(p.calls[0][1].musicalVariants.mode, 'mixed');
  // The existing start model shows that hover on the disabled Workout button.
  const start = previewScreenModel({ playlist: { maps: [songs[2]] }, imageFor: () => null, modifiers: {}, paid: true, playDisabled: view.blocked, error: view.message }).start;
  assert.deepEqual(start, { label: 'Workout', enabled: false, reason: view.message });
  // Syncing again with the same inputs never repeats the probe.
  p.context.syncPreviewReadiness(); await settle(); assert.equal(p.calls.length, 1);
});

test('la63h: a partly ready playlist names the count and plays those songs in Flow', async () => {
  const p = preview(songs, { mode: 'flow', lane: 'off', knees: true }, song => song.mapId !== 'm2');
  p.context.syncPreviewReadiness(); await settle();
  const view = p.view();
  assert.equal(view.blocked, false);
  assert.equal(view.message, "Flow · Knee strikes isn't ready for 1 of 3 songs yet. Those songs will play in Flow.");
  assert.deepEqual([...view.missing].map(map => map.mapId), ['m2']);
});

test('la63h: ready, unknown and baseline choices keep the existing Workout button', async () => {
  for (const [choices, ready] of [[{ mode: 'mixed', lane: 'off', knees: true }, () => true], [{ mode: 'mixed', lane: 'off', knees: true }, () => null],
    [{ mode: 'flow', lane: 'off', knees: false }, () => false]]) {
    const p = preview(songs, choices, ready);
    p.context.syncPreviewReadiness(); await settle();
    assert.deepEqual({ ...p.view(), missing: p.view().missing.size }, { message: '', blocked: false, missing: 0 });
    if (!selectedApiRecipe(createRunRecipe(choices))) assert.equal(p.calls.length, 0, 'baseline Flow never probes');
  }
  const start = previewScreenModel({ playlist: { maps: songs }, imageFor: () => null, modifiers: {}, paid: true }).start;
  assert.deepEqual(start, { label: 'Workout', enabled: true, reason: null });
});

test('la63h: changing the choice drops the old answer', async () => {
  const p = preview([songs[0]], { mode: 'boxing', lane: 'off', knees: true }, () => false);
  p.context.syncPreviewReadiness(); await settle(); assert.equal(p.view().blocked, true);
  const other = { mode: 'mixed', lane: 'off', knees: true };
  assert.equal(p.context.previewReadinessView(p.vertical.playlist, [songs[0]], other).blocked, false);
});
