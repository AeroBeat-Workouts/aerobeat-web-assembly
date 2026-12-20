import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';
import { startingSongScoreFactor } from '../src/integration/hosted-song-score.js';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';

const model = (patch = {}) => previewScreenModel({ playlist: { maps: [] }, modifiers: { speed: 1 },
  mode: 'flow', imageFor: () => null, ...patch });
const lines = value => Object.fromEntries(value.modifiers.filter(row => row.scoreLine).map(row => [row.id, row.scoreLine]));
test('host appends scorer-owned modifier lines without a Normal or no-effect line', () => {
  assert.deepEqual(lines(model()), { noObstacles: '0.95× score', noBombs: '0.9× score', ghostNotes: '1.11× score' });
  assert.equal(lines(model({ modifiers: { speed: .75 } })).speed, '0.7× score');
  assert.equal(lines(model({ modifiers: { speed: 1.25 } })).speed, '1.08× score');
  assert.equal(lines(model({ modifiers: { speed: 2 } })).speed, undefined);
  assert.equal(lines(model({ mode: 'boxing' })).noBombs, undefined);
  assert.equal(lines(model({ mode: 'mixed' })).noBombs, '0.9× score');
});

test('starting factors use the scorer input and genuine Boxing schedule, omitting unknown counts', () => {
  const entry = { scoreMetadata: { xr: { forward: 316, selected: 248 }, camera: { forward: 12, selected: 10 },
    boxing: { xr: { forward: 316, selected: 400 } } } };
  assert.equal(startingSongScoreFactor(entry, 'xr', 'mixed'), 316 / 248);
  assert.equal(startingSongScoreFactor(entry, 'xr', 'boxing'), 316 / 400);
  assert.equal(startingSongScoreFactor(entry, 'camera', 'flow'), 1.2);
  assert.equal(startingSongScoreFactor(entry, 'camera', 'boxing'), null);
  for (const counts of [undefined, {}, { forward: 0, selected: 2 }, { forward: 3, selected: -1 }, { forward: 2.5, selected: 2 }]) {
    assert.equal(startingSongScoreFactor({ scoreMetadata: { xr: counts } }, 'xr', 'flow'), null);
  }
  assert.equal(startingSongScoreFactor(entry, 'mouse', 'flow'), null);
  assert.equal(startingSongScoreFactor(entry, 'xr', 'unknown'), null);
});

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function appFunction(name) {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0);
  return app.slice(start, app.indexOf('\n}', start) + 2);
}
function host(mode = 'mixed') {
  const map = { id: 'song', provider: 'beatsaver' }, graph = {};
  const choices = { mode, lane: 'off', knees: false };
  const snapshot = { recipe: createRunRecipe(choices), settings: { difficulty: 3, charts: 'aerobeat', modifiers: {} }, graph };
  const owner = { ...snapshot, map, playlist: { maps: [map] }, scoreSelection: { collectionId: 'family', packageId: 'level3' } };
  const family = { graph, generation: 4, bundle: { packages: [{ packageId: 'level3', scoreMetadata: {
    xr: { forward: 316, selected: 248 }, camera: { forward: 10, selected: 8 },
  } }] } };
  const c = vm.createContext({ vertical: { route: 'preview', playlist: owner.playlist, previewPreparation: owner },
    game: { graph, connectedGeneration: 4, memorySongFamilies: new Map([['family', family]]) }, menu: { xr: { active: true } },
    workoutPreparationSnapshot: () => snapshot, previewChoices: () => choices, startingSongScoreFactor, selectedApiRecipe });
  vm.runInContext([appFunction('matchingPreviewPreparation'), appFunction('previewModeScoreLines')].join('\n'), c);
  return { c, map, owner, snapshot, family, choices, read: () => c.previewModeScoreLines(map) };
}
test('actual host only exposes the exact already-prepared song, provider, level, mode and input', () => {
  const h = host();
  assert.equal(h.read().mixed, '1.27× score');
  h.c.menu.xr.active = false;
  assert.equal(h.read().mixed, '1.25× score');
  assert.equal(h.c.previewModeScoreLines({ ...h.map }), undefined);
  for (const settings of [{ difficulty: 4 }, { charts: 'beatsaver' }]) {
    const before = h.snapshot.settings;
    h.snapshot.settings = { ...before, ...settings };
    assert.equal(h.read(), undefined);
    h.snapshot.settings = before;
  }
  h.snapshot.recipe = createRunRecipe({ mode: 'boxing', lane: 'off', knees: false });
  assert.equal(h.read(), undefined);
  h.snapshot.recipe = h.owner.recipe;
  h.owner.scoreSelection.packageId = 'other-level';
  assert.equal(h.read(), undefined);
  h.owner.scoreSelection.packageId = 'level3';
  h.family.signal = AbortSignal.abort();
  assert.equal(h.read(), undefined);
  delete h.family.signal;
  h.family.generation++;
  assert.equal(h.read(), undefined);
  h.family.generation--;
  h.choices.knees = true;
  h.owner.settings.modifiers.oneHanded = 'left';
  assert.equal(h.read(), undefined);
});
test('model preserves the host score-board song independently of the song editor', () => {
  assert.equal(model().selectedSongId, null);
  assert.equal(model({ selectedSongId: null }).selectedSongId, null);
  const h = host('flow');
  const maps = [h.map, { id: 'other' }];
  const value = model({ playlist: { maps }, selectedSongId: 'other',
    modeScoreLinesForSong: map => h.c.previewModeScoreLines(map) });
  assert.equal(value.selectedSongId, 'other');
  assert.equal(value.playlist.songs.find(song => song.id === value.selectedSongId).modeScoreLines, undefined,
    'another prepared song cannot supply the selected score-board song factor');
  const prepared = model({ playlist: { maps }, selectedSongId: h.map.id,
    modeScoreLinesForSong: map => h.c.previewModeScoreLines(map) });
  assert.equal(prepared.playlist.songs.find(song => song.id === prepared.selectedSongId).modeScoreLines.flow, '1.27× score');
});

test('no preparation means no invented line; model attaches lines only to their song', () => {
  const h = host('flow');
  const maps = [h.map, { id: 'other' }];
  const value = model({ playlist: { maps }, modeScoreLinesForSong: map => h.c.previewModeScoreLines(map) });
  assert.equal(value.playlist.songs[0].modeScoreLines.flow, '1.27× score');
  assert.equal(value.playlist.songs[1].modeScoreLines, undefined);
  h.c.vertical.previewPreparation = null;
  assert.equal(h.read(), undefined);
  assert.equal(model({ playlist: { maps } }).playlist.songs[0].modeScoreLines, undefined);
});
