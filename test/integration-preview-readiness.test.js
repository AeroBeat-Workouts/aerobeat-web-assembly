// Preview asks (GET-only) whether the chosen mode/lanes/knees is still converting
// for any queued song. Converting songs never block Workout or add a Settings
// message: Workout stays enabled and only its hover hint changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';
import { previewScreenModel, playlistCharts } from '../src/integration/preview-screen-model.js';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const region = app.slice(app.indexOf('function previewReadinessKey('), app.indexOf('function syncPreviewPreparation('));

function preview(maps, choices, ready) {
  const calls = [], refreshed = [];
  const vertical = { playlist: { id: 'unit-playlist', maps }, charts: 'aerobeat', previewAuthGeneration: 1 };
  const context = vm.createContext({ vertical, state: { athleteTier: 'paid' }, auth: { athlete: { athleteId: 'unit' } },
    createRunRecipe, selectedApiRecipe, paidWorkoutAccess: () => true, previewChoices: () => choices,
    previewQueue: list => list, playlistCharts, refreshRound5: () => refreshed.push(1), JSON, Promise, Set, AbortController,
    apiContent: { signedIn: true, isApiSong: map => typeof map.provider === 'string',
      variantReady: async (song, recipe) => { calls.push([song.mapId, recipe]); return ready(song); } } });
  vm.runInContext(region, context);
  return { context, vertical, calls, refreshed, view: () => context.previewReadinessView(vertical.playlist, maps, choices) };
}
const songs = ['Silver Screen', 'Saturday Dance Floor', 'Undefeatable'].map((songName, i) => ({ id: `m${i}`, mapId: `m${i}`, provider: 'beatsaver', songName }));
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

const HINT = 'Start workout - some songs are still converting and may take a few minutes';
const model = (maps, view) => previewScreenModel({ playlist: { maps }, imageFor: () => null, modifiers: {}, paid: true, ...view }).start;

test('converting songs never block Workout or show a message; the hover says some are still converting', async () => {
  for (const [maps, ready] of [[[songs[2]], () => false], [songs, () => false], [songs, song => song.mapId !== 'm2']]) {
    const p = preview(maps, { mode: 'mixed', lane: '360', knees: false }, ready);
    p.context.syncPreviewReadiness(); assert.equal(p.view().startHint, null, 'unknown until the GET-only answer arrives');
    await settle();
    const view = p.view();
    assert.equal(view.startHint, HINT); assert.equal('blocked' in view, false); assert.equal('message' in view, false);
    assert.equal(p.refreshed.length, 1); assert.equal(p.calls.length, maps.length);
    assert.equal(p.calls[0][1].musicalVariants.mode, 'mixed');
    // All converting or some converting: Workout stays enabled with the new hover.
    assert.deepEqual(model(maps, { startHint: view.startHint }), { label: 'Workout', enabled: true, reason: HINT });
    p.context.syncPreviewReadiness(); await settle(); assert.equal(p.calls.length, maps.length, 'same inputs never repeat the probe');
  }
});

test('Premium lock and real errors outrank the converting hover', () => {
  assert.equal(model(songs, { playLocked: true, error: 'x', startHint: HINT }).reason, 'This workout uses Premium features.');
  assert.equal(model(songs, { error: 'Lane changes require VR. Enter VR or choose lanes Off.', startHint: HINT }).reason, 'Lane changes require VR. Enter VR or choose lanes Off.');
  assert.equal(model(songs, { startHint: HINT }).reason, HINT);
  assert.equal(model(songs, {}).reason, null);
  // A Workout disabled for another reason never says "Start workout".
  assert.deepEqual(model(songs, { loading: true, startHint: HINT }), { label: 'Workout', enabled: false, reason: null });
});

test('Preview wires readiness only into the hover: no error text, no playDisabled, no Flow songs on start', () => {
  const at = app.indexOf('if (vertical.route === "preview") {'), route = app.slice(at, app.indexOf('const theme = themeCatalog.themes.find', at));
  assert.ok(at > 0 && route.length > 200);
  assert.match(route, /playDisabled: needsVr \|\| modifiers\.locked,/);
  assert.match(route, /startHint: readiness\.startHint/);
  assert.doesNotMatch(route, /readiness\.(message|blocked)/);
  assert.doesNotMatch(app, /isn't ready for|will play in Flow|Playing in Flow|flowSongs|FLOW_RECIPE/);
});

test('ready, unknown and baseline choices keep the existing Workout button', async () => {
  for (const [choices, ready] of [[{ mode: 'mixed', lane: 'off', knees: true }, () => true], [{ mode: 'mixed', lane: 'off', knees: true }, () => null],
    [{ mode: 'flow', lane: 'off', knees: false }, () => false]]) {
    const p = preview(songs, choices, ready);
    p.context.syncPreviewReadiness(); await settle();
    assert.equal(p.view().startHint, null);
    assert.equal(p.view().missing.size, 0);
    assert.equal(p.view().limited.size, 0);
    if (!selectedApiRecipe(createRunRecipe(choices))) assert.equal(p.calls.length, 0, 'baseline Flow never probes');
  }
  assert.deepEqual(model(songs, {}), { label: 'Workout', enabled: true, reason: null });
});

test('a playable short song marks only its own hover until the recipe or chart changes', async () => {
  const choices = { mode: 'mixed', lane: 'off', knees: false };
  const p = preview(songs, choices, song => song === songs[1] ? 'limited' : true);
  p.context.syncPreviewReadiness(); await settle();
  assert.equal(p.refreshed.length, 1);
  const { limited, missing, startHint } = p.view();
  assert.equal(missing.size, 0);
  const screen = previewScreenModel({ playlist: p.vertical.playlist, imageFor: () => null, modifiers: {}, paid: true,
    limitedSongs: limited, startHint });
  assert.deepEqual(screen.playlist.songs.map(song => song.settingsLimited), [false, true, false]);
  assert.deepEqual(screen.start, { label: 'Workout', enabled: true, reason: null });
  assert.equal(p.context.previewReadinessView(p.vertical.playlist, songs, { ...choices, knees: true }).limited.size, 0);
  p.vertical.songEdits = new Map([[songs[1], { charts: 'beatsaver' }]]);
  assert.equal(p.view().limited.size, 0);
  p.context.syncPreviewReadiness(); await settle();
  assert.equal(p.view().limited.size, 0);
  assert.deepEqual(p.calls.slice(3).map(([id]) => id), ['m0', 'm2']);
});

test('changing the choice drops the old answer', async () => {
  const p = preview([songs[0]], { mode: 'boxing', lane: 'off', knees: true }, () => false);
  p.context.syncPreviewReadiness(); await settle(); assert.equal(p.view().startHint, HINT);
  const other = { mode: 'mixed', lane: 'off', knees: true };
  assert.equal(p.context.previewReadinessView(p.vertical.playlist, [songs[0]], other).startHint, null);
});

test('gpbbp: a carried BeatSaver choice re-checks readiness once stored levels show it plays AeroBeat', async () => {
  const map = { ...songs[0], beatsaverDifficulties: undefined };
  const p = preview([map], { mode: 'mixed', lane: 'off', knees: false }, () => false);
  p.vertical.charts = 'beatsaver'; p.vertical.difficulty = 4;
  p.context.syncPreviewReadiness(); await settle();
  assert.equal(p.calls.length, 0, 'unknown levels: the BeatSaver chart may play');
  map.beatsaverDifficulties = [3];
  p.context.syncPreviewReadiness(); await settle();
  assert.equal(p.calls.length, 1, 'no stored Expert: AeroBeat plays, so its readiness is checked');
  assert.equal(p.view().startHint, HINT);
  p.vertical.difficulty = 3;
  p.context.syncPreviewReadiness(); await settle();
  assert.equal(p.calls.length, 1, 'stored Hard plays BeatSaver: no AeroBeat check');
});
