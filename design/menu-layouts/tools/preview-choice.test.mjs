// Source-only host regression. SDK rendering and real input remain paired browser checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { songScorePercent } from '../../../src/integration/song-score.js';

function setup(playlistFacts = {}, account = 'pro', preferences = {}) {
  const source = readFileSync(new URL('../src/screens-preview-v2.js', import.meta.url), 'utf8');
  const state = { account, handle: 'athlete', input: 'webcam', prefs: { options: { difficulty: 'auto' }, charts: 'aerobeat', ...preferences } };
  const playlist = { id: 'fixture', name: 'Fixture', total: '3:00', songs: [{ title: 'First', artist: 'Artist' }, { title: 'Second', artist: 'Artist' }], ...playlistFacts };
  let model, actions;
  const updates = [], accounts = [], shares = [], nav = { current: 'home-v2-preview' };
  const context = vm.createContext({
    URL, window: { location: new URL('https://example.org/demo/?account=guest&returning=1') },
    navigator: { share: payload => shares.push(payload) }, openAccount: router => accounts.push(router),
    state, songScorePercent, narrowFramedScreens: new Set(), providerLogo: x => x, providerLogosReady: { then() {} },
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
    nav.params = { id };
    context.buildPreview({ kit: {}, menu: {}, nav, params: nav.params, adopt: x => x });
  };
  open(playlist.id);
  return { state, get actions() { return actions; }, updates, model: () => model, open, nav, accounts, shares, saved: context.searchV2State.saved };
}

for (const account of ['guest', 'free', 'pro']) test(`${account} Beat Effects is a free default-on visual-only modifier`, () => {
  const h = setup({}, account);
  const row = () => h.model().modifiers.find(m => m.id === 'beatEffects');
  assert.equal(h.model().modifiers.filter(m => m.id === 'beatEffects').length, 1);
  assert.equal(row().label, 'Beat Effects');
  assert.equal(row().selected, true);
  assert.equal(row().locked, false);
  assert.equal(row().disabled, false);
  assert.equal('scoreLine' in row(), false);
  const before = JSON.stringify(h.state.prefs.options);
  for (const selected of [false, true, false]) {
    h.actions.selectModifier('beatEffects');
    assert.equal(row().selected, selected);
    assert.equal(h.state.prefs.modifiers.beatEffects, selected);
    h.open('another-playlist');
    assert.equal(row().selected, selected);
    assert.equal(JSON.stringify(h.state.prefs.options), before);
  }
});

test('Beat Effects migrates the actual legacy session preference once and honors an explicit modifier', () => {
  for (const reactiveTheme of [false, true]) {
    const h = setup({}, 'guest', { reactiveTheme });
    assert.equal(h.state.prefs.modifiers.beatEffects, reactiveTheme);
    assert.equal('reactiveTheme' in h.state.prefs, false);
    h.actions.selectModifier('beatEffects'); h.open('fixture');
    assert.equal(h.state.prefs.modifiers.beatEffects, !reactiveTheme);
    const explicit = setup({}, 'pro', { reactiveTheme, modifiers: { beatEffects: !reactiveTheme } });
    assert.equal(explicit.state.prefs.modifiers.beatEffects, !reactiveTheme);
    assert.equal('reactiveTheme' in explicit.state.prefs, false);
  }
});

test('Theme no longer supplies a separate Reactive model or action', () => {
  const source = readFileSync(new URL('../src/screens-theme-v2.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /reactiveTheme|setReactive|\breactive\s*:/);
});

test('score tooltips follow effective speed, positive Obstacles and mode without invented song factors', () => {
  const h = setup();
  const row = id => h.model().modifiers.find(m => m.id === id);
  const refresh = () => h.open('fixture');
  assert.equal(row('speed').scoreLine, null);
  assert.equal(row('obstacles').scoreLine, null);
  for (const [rate, expected] of [[0.75, '0.7× score'], [1.25, '1.08× score'], [1, null]]) {
    h.state.prefs.modifiers.speed = rate; refresh();
    assert.equal(row('speed').scoreLine, expected);
  }
  h.state.prefs.options.obstaclesOff = true; refresh();
  assert.equal(row('obstacles').selected, false);
  assert.equal(row('obstacles').scoreLine, '0.95× score');
  h.state.prefs.modifiers.noBombs = true;
  for (const [mode, expected] of [['flow', '0.9× score'], ['mixed', '0.9× score'], ['boxing', null]]) {
    h.state.prefs.mode = mode; refresh();
    assert.equal(row('nobombs').scoreLine, expected);
  }
  for (const id of ['mirror', 'onehanded', 'seated', 'knees', 'video']) assert.equal(row(id).scoreLine, null);
  assert(h.model().modes.every(m => !m.scoreLine));
  assert(h.model().playlist.songs.every(s => !s.modeScoreLines));
  for (const account of ['guest', 'free']) {
    h.state.account = account;
    h.state.prefs.modifiers.speed = 0.75; refresh();
    assert.equal(row('speed').rate, 1);
    assert.equal(row('obstacles').selected, true);
    assert.equal(row('speed').scoreLine, null);
    assert.equal(row('obstacles').scoreLine, null);
    assert.equal(row('nobombs').scoreLine, null);
  }
});

test('Bookmark uses the header account action for Guest and only saves the active signed-in playlist', () => {
  const h = setup({}, 'guest');
  h.actions.setSaved('fixture', true);
  assert.deepEqual(h.accounts, [h.nav]);
  assert.equal(h.saved.size, 0);
  h.state.account = 'free';
  h.actions.setSaved('other', true);
  assert.equal(h.saved.size, 0);
  for (const value of [true, false]) {
    h.actions.setSaved('fixture', value);
    assert.equal(h.model().playlist.saved, value);
    assert.equal(h.saved.has('fixture'), value);
  }
  const stale = h.actions;
  h.open('fixture');
  stale.setSaved('fixture', true);
  assert.equal(h.saved.size, 0);
  assert.equal(h.accounts.length, 1);
});

for (const account of ['guest', 'free']) for (const provider of ['aerobeat', 'beatsaver']) {
  test(`${account} shares the selected ${provider} playlist and song without session flags`, () => {
    const h = setup({ source: provider }, account);
    h.actions.sharePlaylist('other');
    h.actions.shareSong('missing');
    h.actions.sharePlaylist('fixture');
    h.actions.shareSong('1');
    assert.deepEqual(h.shares.map(s => s.title), ['Fixture', 'Second']);
    for (const [i, payload] of h.shares.entries()) {
      const q = new URL(payload.url).searchParams;
      assert.deepEqual([...q.keys()], ['review', 'screen', 'params']);
      assert.equal(q.get('screen'), 'home-v2-preview');
      assert.deepEqual(JSON.parse(q.get('params')), { id: 'fixture', ...(i ? { songId: '1' } : {}), from: 'home-v2', fromParams: { panel: 'home' } });
    }
  });
}

test('Scoreboard keeps signed-in Personal scores separate from Guest and public Global ranks', () => {
  const h = setup({ completed: true,
    last: { score: 46800, accuracy: 91, when: 'today' },
    best: { score: 48900, accuracy: 94, when: 'this week' } });
  h.actions.onBoardStep(-1);
  const fixture = h.model();
  assert.equal(fixture.progress.boardTitle, 'Playlist');
  assert.equal(fixture.progress.kind, 'scores');
  assert.deepEqual(JSON.parse(JSON.stringify(fixture.progress.last)), { label: 'LAST', value: '46,800', detail: 'Dec 18, 2026' });
  assert.deepEqual(JSON.parse(JSON.stringify(fixture.progress.best)), { label: 'BEST', value: '48,900', detail: 'Dec 15, 2026' });
  assert.equal(fixture.playlist.completed, true);
  assert.equal(fixture.progress.friends, undefined);
  assert.equal(fixture.progress.global.length, 10);
  assert.match(fixture.progress.audienceCopy.friends.detail, /not connected in this demo/);
  assert.equal(fixture.progress.audienceCopy.global, undefined);

  h.state.account = 'guest'; h.open('fixture'); h.actions.onBoardStep(-1);
  const guest = h.model();
  assert.equal(guest.progress.kind, 'scores');
  assert.equal(guest.progress.last, null);
  assert.equal(guest.progress.best, null);
  assert.equal(guest.playlist.completed, false);
  assert.equal(guest.progress.label, undefined);
  assert.equal(guest.progress.detail, undefined);
  assert.match(guest.progress.audienceCopy.friends.label, /Sign in/);
  assert.equal(guest.progress.audienceCopy.global, undefined);
  assert.deepEqual(guest.progress.global, fixture.progress.global);
  assert.equal(fixture.progress.last.value, '46,800'); // Reopening must not mutate an earlier model.

  h.state.account = 'free'; h.open('fixture'); h.actions.onBoardStep(-1);
  assert.equal(h.model().progress.best.value, '48,900');
  assert.equal(h.model().playlist.completed, true);
});

test('Scoreboard publishes empty Personal cells without inventing completion or ranking data', () => {
  const h = setup();
  h.actions.onBoardStep(-1);
  assert.equal(h.model().progress.kind, 'scores');
  assert.equal(h.model().progress.last, null);
  assert.equal(h.model().progress.best, null);
  assert.equal(h.model().playlist.completed, false);
  // A score alone is not the explicit completed fixture fact.
  const scored = setup({ best: { score: 48900, accuracy: 94, when: 'this week' } });
  scored.actions.onBoardStep(-1);
  assert.equal(scored.model().progress.last, null);
  assert.equal(scored.model().progress.best.value, '48,900');
  assert.equal(scored.model().playlist.completed, false);
});

test('board cycle follows the displayed order, preserves settings and resets on a new opening', () => {
  const h = setup();
  h.actions.setSongChoice('1', 4, 'aerobeat');
  const before = JSON.stringify(h.state), first = h.model().progress;
  assert.equal(first.boardTitle, 'First');
  assert.equal(h.model().selectedSongId, '0');
  assert.equal(first.boardCanCycle, true);
  assert.notEqual(first.best.value, first.last.value);
  assert.match(first.best.detail, /^Dec \d{1,2}, 2026$/);
  assert.equal(first.last.detail, 'Dec 18, 2026');
  assert.equal(first.friends[3][4], first.best.detail);
  assert.equal(first.friends[3][1], first.best.value);
  assert.equal(first.friends[3][2], true);
  h.actions.onBoardStep(1);
  assert.equal(h.model().progress.boardTitle, 'Second');
  assert.equal(h.model().selectedSongId, '1');
  assert.notDeepEqual(h.model().progress.global, first.global);
  assert.notEqual(h.model().progress.best.value, first.best.value);
  h.actions.onBoardStep(1);
  assert.equal(h.model().progress.boardTitle, 'Playlist');
  assert.equal(h.model().selectedSongId, null);
  h.actions.onBoardStep(1);
  assert.deepEqual(h.model().progress, first);
  assert.equal(JSON.stringify(h.state), before);
  h.actions.shuffle();
  assert.deepEqual(h.model().progress, first);
  h.actions.onBoardStep(1);
  assert.equal(h.model().progress.boardTitle, 'Playlist');
  assert.equal(h.model().selectedSongId, null);
  h.actions.onBoardStep(1);
  assert.equal(h.model().progress.boardTitle, 'Second');
  h.open('another');
  assert.deepEqual(h.model().progress, first);
});

test('single-song Search shows only the song; its scores carry across playlists by ID', () => {
  const h = setup({ id: 'search-3', songs: [{ id: 'abc', title: 'Only' }] });
  const song = h.model().progress;
  assert.equal(song.boardTitle, 'Only');
  assert.equal(song.boardCanCycle, false);
  h.actions.onBoardStep(-1);
  assert.equal(h.updates.length, 0);
  const other = setup({ songs: [{ id: 'abc', title: 'Retitled' }] });
  assert.equal(other.model().progress.boardCanCycle, true);
  assert.deepEqual(JSON.parse(JSON.stringify(other.model().progress.global)), JSON.parse(JSON.stringify(song.global)));
  other.actions.onBoardStep(-1);
  assert.equal(other.model().progress.boardTitle, 'Playlist');
});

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
  assert.equal(h.model().progress.best, null);
  assert.equal(h.model().progress.last, null);
  assert.match(h.model().progress.audienceCopy.friends.label, /Sign in/);
  global.forEach(([handle, points, self, rank, date], i) => {
    assert.match(date, /^Dec \d{1,2}, 2026$/);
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
