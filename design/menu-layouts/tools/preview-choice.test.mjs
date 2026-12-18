// Source-only host regression. SDK rendering and real input remain paired browser checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup() {
  const source = readFileSync(new URL('../src/screens-preview-v2.js', import.meta.url), 'utf8');
  const state = { account: 'pro', handle: 'athlete', input: 'webcam', prefs: { options: { difficulty: 'auto' }, charts: 'aerobeat' } };
  const playlist = { id: 'fixture', name: 'Fixture', total: '3:00', songs: [{ title: 'First', artist: 'Artist' }, { title: 'Second', artist: 'Artist' }] };
  let model, actions;
  const updates = [];
  const context = vm.createContext({
    state, narrowFramedScreens: new Set(), providerLogo: x => x, providerLogosReady: { then() {} },
    cover: x => x, isPaid: () => state.account === 'pro', signedIn: () => state.account !== 'guest', gameplay: {}, homeV2State: {},
    libraryPlaylist: () => playlist, SEARCH_CATALOG: [], searchV2State: { saved: new Set() },
    playlistById: () => playlist, previewImg: x => x, nextPlaylists: [], ISSUE_CATEGORIES: [],
    createPreviewScreen: (_, options) => {
      model = options.model; actions = options.actions;
      return { update(next) { model = next; updates.push(JSON.parse(JSON.stringify(next))); } };
    },
  });
  // Preserve the actual host body and callbacks; replace only its browser/SDK import boundary.
  vm.runInContext(source.replace(/^import .*;\n/gm, '').replace(/\bexport /g, '') + '\nglobalThis.buildPreview = build;', context);
  const open = id => {
    playlist.id = id;
    context.buildPreview({ kit: {}, menu: {}, nav: {}, params: { id }, adopt: x => x });
  };
  open(playlist.id);
  return { state, get actions() { return actions; }, updates, model: () => model, open };
}

test('Guest Preview supplies a public top ten with shared ranks and keeps Friends gated', () => {
  const h = setup();
  assert.equal(h.actions.signIn, undefined);
  h.state.account = 'guest';
  h.open('guest-preview');
  assert.equal(typeof h.actions.signIn, 'function');
  const { global, friends } = h.model().progress;
  assert.equal(friends, undefined);
  assert.equal(global.length, 10);
  assert.equal(new Set(global.map(row => row[0])).size, 10);
  assert(global.some((row, i) => i && row[1] === global[i - 1][1]));
  global.forEach(([handle, points, self, rank], i) => {
    assert(handle);
    assert.match(points, /^\d{1,3}(,\d{3})+$/);
    assert.equal(self, false);
    assert.equal(rank, global.findIndex(row => row[1] === points) + 1);
    if (i) assert(Number(points.replaceAll(',', '')) <= Number(global[i - 1][1].replaceAll(',', '')));
  });
});

test('playlist and every song explicitly publish unavailable BeatSaver, including stale preferences', () => {
  const h = setup();
  for (const difficulty of ['auto', 1, 2, 3, 4, 5]) {
    h.actions.setChoice(difficulty, 'aerobeat');
    const settings = [h.model().settings, ...h.model().playlist.songs.map(s => s.settings)];
    for (const s of settings) {
      assert.equal(s.difficulty, difficulty);
      assert.equal(s.charts, 'aerobeat');
      assert.equal(s.chartsLocked, difficulty === 'auto' || difficulty === 1);
      assert.equal(s.beatsaverAvailable, false);
    }
  }
  h.state.prefs.charts = 'beatsaver';
  h.actions.selectMode('flow');
  assert.equal(h.model().settings.charts, 'aerobeat');
  assert(h.model().playlist.songs.every(s => s.source.kind === 'aerobeat'));
});

test('atomic playlist choice publishes once; invalid and all BeatSaver callbacks are inert', () => {
  const h = setup();
  assert.equal(h.actions.setDifficulty, undefined);
  assert.equal(h.actions.setCharts, undefined);
  h.actions.setChoice(3, 'aerobeat', {}, 'mouse');
  assert.equal(h.updates.length, 1);
  assert.equal(h.updates[0].settings.difficulty, 3);
  assert.equal(h.updates[0].settings.charts, 'aerobeat');
  const before = JSON.stringify(h.state);
  for (const difficulty of ['auto', 1, 2, 3, 4, 5]) {
    h.actions.setChoice(difficulty, 'beatsaver');
    h.actions.setSongChoice('0', difficulty, 'beatsaver');
  }
  for (const difficulty of [0, 6, '3', null, undefined]) h.actions.setChoice(difficulty, 'aerobeat');
  h.actions.setChoice(2, 'unknown');
  assert.equal(JSON.stringify(h.state), before);
  assert.equal(h.updates.length, 1);
});

test('song choice stays athlete/playlist-local; unused host reset helper remains harmless', () => {
  const h = setup();
  h.actions.setSongSkipped('0', true);
  h.actions.setSongChoice('0', 5, 'aerobeat', {}, 'xr');
  assert.equal(h.updates.length, 2);
  const override = h.state.songOverrides.athlete.fixture['0'];
  assert.deepEqual(JSON.parse(JSON.stringify(override)), { skipped: true, difficulty: 5, charts: 'aerobeat' });
  assert.equal(h.model().settings.difficulty, 'auto');
  assert.equal(h.model().playlist.songs[1].settings.difficulty, 'auto');
  assert.equal(h.state.prefs.options.difficulty, 'auto');
  h.actions.setSongChoice('missing', 2, 'aerobeat');
  assert.equal(h.updates.length, 2);
  h.state.handle = 'other'; h.actions.selectMode('flow');
  assert.equal(h.model().playlist.songs[0].overridden, false);
  h.state.handle = 'athlete'; h.actions.selectMode('flow');
  assert.equal(h.model().playlist.songs[0].settings.difficulty, 5);
  h.open('other');
  assert.equal(h.model().playlist.songs[0].overridden, false);
  h.actions.setSongChoice('0', 2, 'aerobeat');
  h.open('fixture');
  assert.equal(h.model().playlist.songs[0].settings.difficulty, 5);
  assert.equal(h.state.songOverrides.athlete.other['0'].difficulty, 2);
  h.actions.setChoice(2, 'aerobeat');
  assert.equal(h.model().settings.difficulty, 2);
  assert.equal(h.model().playlist.songs[0].settings.difficulty, 5);
  assert.equal(h.model().playlist.songs[0].overridden, true);
  assert.equal(h.model().playlist.songs[1].settings.difficulty, 2);
  // Retained host API coverage only: the SDK no longer exposes a Reset control.
  h.actions.usePlaylistSettings('0');
  assert.equal(h.state.songOverrides.athlete.fixture['0'], undefined);
  assert.equal(h.model().playlist.songs[0].overridden, false);
  assert.equal(h.model().playlist.songs[0].settings.difficulty, 2);
});
