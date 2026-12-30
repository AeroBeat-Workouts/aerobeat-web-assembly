// @ts-check
// SOURCE ONLY: production app hooks, host, renderers and pinned kit. Canvas/GPU
// scene fixtures do not prove browser/XR visibility or physical Quest acceptance.
import test from 'node:test';
import { deviceRecent } from '../src/integration/device-recent.js';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createCompletionHistory } from '../src/integration/completion-history.js';
import { Layer, LayerComposition, Vec3 } from 'playcanvas';
import { createKit, bindMenuTheme, palette } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { createRound5Host } from '../src/integration/round5-host.js';
import { renderLibraryV2 } from '../src/integration/library-v2.js';
import { REMOVED_PLAYLIST_TEXT, PLAY_SIMILAR_TEXT } from '../src/integration/dmca-ui.js';
import { isApiPlaylist, priorDailies, toMenuPlaylist } from '../src/integration/api-content.js';
import { readView, songsPlaylist, toMusicPlaylist } from '../src/integration/my-music.js';
import { guestProgress } from '../src/integration/playlist-scores.js';
import { boardChoices } from '../src/integration/song-boards.js';
import { previewQueue } from '../src/integration/preview-order.js';
import { renderHomeV2 } from '../src/integration/home-v2.js';
import { renderDestinationV2, renderRemovedPlaylistV2, renderSettingsV2 } from '../src/integration/settings-v2.js';
import { CAMERA_MENU_CONTROLS_SETTING } from '../src/integration/camera-menu-controls.js';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';
import { renderPreviewV2 } from '../src/integration/preview-v2.js';
import { renderSearchV2 } from '../src/integration/search-v2.js';
import { renderOnboardingV2, ONBOARDING_V2_ROUTES } from '../src/integration/onboarding-v2.js';
const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function hook(name) {
  const start = source.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, name);
  const rest = source.slice(start), line = rest.indexOf('\n') + 1;
  const next = rest.slice(line).search(/^(?:async )?function \w+\(/m);
  return next < 0 ? rest : rest.slice(0, line + next);
}
class Entity {
  children = []; position = new Vec3(); scale = new Vec3(1, 1, 1); enabled = true;
  constructor(name) { this.name = name; }
  addChild(child) { this.children.push(child); }
  setPosition(x, y, z) { this.position = typeof x === 'object' ? x.clone() : new Vec3(x, y, z); }
  getPosition() { return this.position; }
  setLocalPosition(x, y, z) { this.setPosition(x, y, z); }
  setLocalScale(x, y, z) { this.scale.set(x, y, z); }
  getLocalScale() { return this.scale; }
  setRotation() {} setLocalEulerAngles() {}
  destroy() { this.enabled = false; }
}
class ShaderMaterial {
  parameters = new Map();
  setParameter(k, v) { this.parameters.set(k, { data: v }); }
  getParameter(k) { return this.parameters.get(k); }
  update() {} destroy() {}
}
const mesh = () => ({ incRefCount() {}, decRefCount() {}, destroy() {} });
function fixture(t) {
  const globals = ['document', 'innerWidth', 'innerHeight', 'Path2D'].map(key => [key, globalThis[key]]);
  globalThis.Path2D = class {};
  const ink = new Map();
  const drawing = () => new Proxy({ fillText(label) { ink.set(label, this.fillStyle); }, measureText: s => ({ width: String(s).length * 6,
    actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 6,
    actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }),
    createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, key) => key in o ? o[key] : () => {} });
  globalThis.document = { createElement: () => ({ getContext: drawing }) };
  globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
  bindMenuTheme(primitives);
  const app = new EventEmitter(); app.root = new Entity('root');
  app.root.findByName = () => ({ render: { meshInstances: [{ material: new ShaderMaterial() }] } });
  const targets = new Map(), hands = { targets: [] };
  const menu = { app, hands, targets: [], xr: { active: false }, hidden: false,
    context: { time: 0, quad: mesh(), mesh, cameraRotation: {}, pxAt: () => 1,
      worldAt: (x, y, z) => new Vec3(x, y, z), texture: () => ({ destroy() {} }),
      addRender(entity, _mesh, material) { entity.render = { meshInstances: [{ material }] }; } },
    onDestroy: () => () => {},
    addTarget(name, entity, options) { targets.set(name, { entity, ...options }); hands.targets.push({ name }); return { live: true }; },
    removeTarget(name) { targets.delete(name); hands.targets = hands.targets.filter(p => p.name !== name); },
    goTo() { assert.fail('stockUi:false must never be used to render Library'); },
  };
  const worldLayer = new Layer({ name: 'World' });
  app.scene = { layers: new LayerComposition() };
  app.scene.layers.push(worldLayer);
  Object.assign(menu.context, { worldLayer, camera: { camera: { layers: [worldLayer.id] } } });
  const pc = { Entity, Vec3, ShaderMaterial, Layer };
  let failure = null;
  const host = createRound5Host({ menu, pc, makeSharedKit: createKit,
    sharedRoutes: ['home', 'removed', 'preview', 'search', 'settings', 'friends', 'lobby', 'create', 'recordings', 'library', 'archive', 'for-you', ...ONBOARDING_V2_ROUTES] });
  const playlist = { id: 'existing', name: 'Existing playlist', maps: [{ id: 'song', songName: 'Existing song' }] };
  const vertical = { route: 'preview', playlist, busy: false }, notes = [], starts = [];
  const modifiers = { speed: 1, locked: false };
  const context = vm.createContext({ premiumTip: null, round5Host: host, menu, vertical,
    state: { mode: 'menu', athleteTier: 'admin', premium: { archive: [], forYou: [] }, inbox: null },
    calibrationUi: { complete: true, enteredInput: 'vr' },
    setSongAudioPreview() {}, clearPreviewPreparation() {}, background: { hurry() {} },
    readNow: path => context.auth.api.request(path), backgroundRead: path => context.auth.api.request(path),
    ONBOARDING_V2_ROUTES, renderOnboardingV2, overlays: null, kitHost: null,
    pendingMusic: null, pendingReview: false, renderRemovedPlaylistV2, REMOVED_PLAYLIST_TEXT, PLAY_SIMILAR_TEXT, toMenuPlaylist, previewShareActions: () => ({}),
    isApiPlaylist, priorDailies, toMusicPlaylist, guestProgress, boardChoices, previewQueue,
    pickerStorage: () => null, songBoards: { reset() {} }, publicBoard: { reset() {} },
    createCompletionHistory, deviceRecent,
    loadStoredLevels() {}, loadPlaylistProgress() {}, refreshHomeWeek() {}, chooseGoal() {}, signIn() {},
    settingsFamilyAction: () => undefined, dataAccountId: () => null, queueMicrotask,
    beginCalibrationSetup() {}, cancelCalibrationSetup() {}, finishCalibrationSetup() {},
    vrSetupView: () => ({ xrActive: false, busy: false, continueEnabled: false }),
    auth: { athlete: null }, game: { libraryView: { songs: [] },
      getWorkoutModifiersSnapshot: () => ({ ...modifiers }), setHostedXrHudVisible() {}, setWebcamCalibrationCaptureEnabled() {} },
    myMusic: { libraryItem: () => ({ title: 'My Music', action: 'my-music' }) },
    enterCalibrationVr() {}, requestRecalibration() {}, preparePreviewSong() {},
    content: { playlistOfTheDay: null, recommended: [] },
    primaryView: () => vertical.route === 'preview' ? { model: previewScreenModel({
      playlist: vertical.playlist, mode: 'flow', lane: 'off', knees: true, paid: true, modifiers: { ...modifiers }, playDisabled: modifiers.locked, imageFor: () => null,
    }) } : { paid: true },
    getGameSetupSnapshot: () => ({ obstaclesEnabled: true }),
    previewChoices: () => ({ mode: 'flow', lane: 'off', knees: true }),
    getStations: () => ({ list: () => [], load: async () => {} }), openStation() {},
    selectPlaylist() {}, selectMode() {}, selectPreviewLane() {}, selectPreviewKnees() {}, selectPreviewModifier() {},
    renderHomeV2, renderPreviewV2, renderSettingsV2, renderSearchV2, renderDestinationV2,
    checkOffline: async () => {}, offlineOpening: { store() {}, pause() {} }, dailyFailed: () => false, networkLost: false, retryDaily() {}, stationCover: () => null,
    getSearchController: () => ({}), createTextEntry: () => ({ dispose() {} }), imageFor: () => null,
    renderLibraryV2(kit, view, actions) {
      const screen = renderLibraryV2(kit, view, actions);
      if (failure === 'build') throw new Error('test render failure');
      if (failure === 'null') return null;
      if (failure === 'unrenderable') return {};
      if (failure === 'reveal') screen.reveal = () => { throw new Error('test reveal failure'); };
      return screen;
    },
    CAMERA_MENU_CONTROLS_SETTING, buildIdentityText: () => 'source fixture', settingsIdentity: {},
    say: text => notes.push(text), message: error => error.message,
    startRun: (...args) => { starts.push(args); return Promise.resolve(); },
    tierLabel: tier => tier, currentProfileIcon: () => undefined, isRemovedSong: () => false,
    // 8yh0: covers for song bookmarks saved without one; no BeatSaver in this fixture.
    bookmarkCovers: undefined, beatsaverDetails: async () => new Map(), fetch: () => assert.fail('no network in this fixture'),
  });
  const identity = source.match(/^const musicIdentity = .*;$/m);
  assert.ok(identity, 'musicIdentity');
  vm.runInContext(identity[0], context);
  vm.runInContext(source.slice(source.indexOf('const historyRoutes ='), source.indexOf('const newMusicLibrary =')), context);
  vm.runInContext(['accountHandle', 'menuArtwork', 'searchSong', 'bookmarkKey', 'bookmarkValue', 'songBookmarkValue', 'playlistSaved', 'savedSearchSongs', 'lookUpBookmarkCovers', 'savedPlaylists', 'retryStoredPlaylists', 'searchSongPlaylist', 'searchSongFromMap', 'refreshRound5',
    'openRemovedPlaylist', 'playSimilar', 'menuIdentityView', 'libraryView', 'libraryPlace', 'premiumPlaces', 'paidWorkoutAccess',
    'previewModifiers', 'requirePaidWorkout', 'admitWorkout', 'previewReadinessView', 'leaveRound5', 'legacyPlace', 'chooseCalibrationHand', 'showRound5'].map(hook).join('\n'), context);
  t.after(() => { host.dispose(); for (const [key, value] of globals) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } });
  return { host, vertical, modifiers, notes, starts, targets, context, ink,
    run: code => vm.runInContext(code, context), fail: value => { failure = value; },
    results: () => [...host.kit.items].filter(p => /^search-result-\d+$/.test(p.name) && !p.removing)
      .map(p => p.readPlaylist().name),
    settle() { for (let i = 0; i < 30; i++) { menu.context.time += .1; app.emit('update', .1); } },
    select(name) { const p = [...host.kit.items].find(p => p.name === name && !p.removing); assert.ok(p, name); p.onSelect(p); },
  };
}
test('Removed review opens the shared notice once and offers Home without a replacement', async t => {
  const h = fixture(t);
  h.context.pendingReview = true;
  h.context.contentReady = Promise.resolve({ removedReview: { name: 'Retired mix', removed: {} } });
  h.run('showRound5("home")');
  await new Promise(done => setImmediate(done)); h.settle();
  assert.equal(h.host.route, 'removed', h.notes.join('\n'));
  assert.ok(h.ink.has('Retired mix'));
  assert.ok(h.ink.has(REMOVED_PLAYLIST_TEXT));
  assert.equal([...h.host.kit.items].some(p => p.name === 'removed-similar'), false);
  h.select('removed-home');
  await new Promise(done => setImmediate(done)); h.settle();
  assert.equal(h.host.route, 'home', h.notes.join('\n'));
});

for (const leave of [false, true]) {
  test(`Removed playlist: similar response ${leave ? 'cannot override Home' : 'selects the replacement'}`, async t => {
    const h = fixture(t), requests = [], selected = [];
    const replacement = { id: 'mix/2', title: 'Second mix' };
    h.context.auth.api = { request: async path => {
      requests.push(path);
      return { status: 200, body: { ...replacement, songs: [{ provider: 'beatsaver', mapId: '63ea' }] } };
    } };
    h.context.selectPlaylist = playlist => selected.push(playlist.id);
    h.context.notice = { name: 'Retired mix', removed: { replacement } };
    h.run('openRemovedPlaylist(notice)'); h.settle();
    assert.equal(h.host.route, 'removed', h.notes.join('\n'));
    assert.ok(h.ink.has('Similar: Second mix'));
    assert.ok(h.ink.has(PLAY_SIMILAR_TEXT));
    h.select('removed-similar');
    assert.deepEqual(requests, ['/v1/playlists/mix%2F2']);
    if (leave) h.select('removed-home'); // Navigate before the request continuation runs.
    await new Promise(done => setImmediate(done)); h.settle();
    assert.deepEqual(selected, leave ? [] : [replacement.id]);
    if (leave) assert.equal(h.host.route, 'home');
    assert.deepEqual(h.notes, []);
  });
}

for (const [clock, source, date, first] of [
  ['2026-12-15T22:26:00-05:00', 'api-daily', '2026-12-15', 'Indie Energy'],
  ['2026-12-16T00:35:00-05:00', 'api-daily', '2026-12-16', 'Alt Rock Rush'],
  ['2026-12-15T22:26:00-05:00', 'api-review', '2026-12-14', 'Indie Energy'],
  ['2026-12-15T22:26:00-05:00', 'api-daily', '', 'Indie Energy'],
]) {
  test(`Library Daily includes the published workout or keeps the strict UTC fallback: ${clock} ${source} ${date || 'undated'}`, async t => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse(clock) });
    const h = fixture(t);
    h.context.content = { sources: { playlistOfTheDay: source }, playlistOfTheDay: { date }, recommended: [] };
    const playlists = ['Arena Anthems', 'Indie Energy', 'Alt Rock Rush'].map((title, i) => ({
      title, id: `daily-${14 + i}`, date: `2026-12-${14 + i}`, songs: [{ provider: 'beatsaver', mapId: '63ea' }],
    }));
    h.context.auth.api = { request: async () => ({ status: 200, body: { playlists } }) };
    h.run('showRound5("library")'); h.settle();
    assert.equal(h.host.route, 'library', h.notes.join('\n'));
    h.select('search-radio-2');
    await new Promise(resolve => setImmediate(resolve)); h.settle();
    assert.deepEqual(h.results(), first === 'Alt Rock Rush'
      ? ['Alt Rock Rush', 'Indie Energy', 'Arena Anthems'] : ['Indie Energy', 'Arena Anthems']);
  });
}

test('Recent resolves signed plays in activity order, deduplicates and opens the song alone', async t => {
  const h = fixture(t), requests = [];
  const songs = [{ provider: 'beatsaver', mapId: 'aaa', title: 'Another song' }];
  h.context.content.recommended = [{ id: 'known', name: 'Known', maps: [
    { provider: 'beatsaver', mapId: '63ea', songName: 'Played song' },
  ] }];
  const playlists = [{ id: 'daily-old', title: 'Played list', date: '2026-12-14', songs }];
  const song = { kind: 'song_play', song: 'beatsaver:63ea', standalone: true };
  const plays = [{ kind: 'song_play', song: 'beatsaver:aaa' }, song, { kind: 'playlist_play', playlist: 'daily-old' }, song,
    { kind: 'song_play', song: 'upload:upload-one', standalone: true }, { kind: 'song_play', song: 'upload:missing', standalone: true }];
  Object.assign(h.context.auth, { signedIn: true, athlete: { athleteId: 'alice' }, api: { request: async path => {
    requests.push(path);
    return { status: 200, body: path === '/v1/library/recent?partial=1' ? { plays } : playlists[0] };
  } } });
  h.context.myMusic = { owner: 'alice', state: { view: readView({ songs: [
    { provider: 'upload', songId: 'upload-one', title: 'My upload', state: 'ready', sha: 'hash' },
  ], sharedWithMe: [{ id: 'incoming', title: 'Shared', owner: 'bob',
    songs: [{ provider: 'beatsaver', mapId: '63ea' }] }] }) } };
  h.run(hook('selectPlaylist'));
  h.run('showRound5("library")');
  await new Promise(resolve => setImmediate(resolve)); h.settle();
  assert.deepEqual(requests, ['/v1/library/recent?partial=1', '/v1/playlists/daily-old']);
  assert.deepEqual(h.results(), ['Played song', 'Played list', 'My upload']);
  h.select('search-result-0'); h.settle();
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  assert.equal(h.vertical.playlist.maps.length, 1);
  assert.equal(h.vertical.playlist.maps[0].mapId, '63ea');
});

test('jc61: Workout history Open on a song row opens the song alone; a playlist row opens the playlist', async t => {
  const h = fixture(t), requests = [], lookups = [];
  h.context.songsPlaylist = songsPlaylist;
  h.context.content.playlistOfTheDay = { id: 'known', name: 'Known', source: 'aerobeat-api', maps: [
    { provider: 'beatsaver', mapId: '63EA', songName: 'Played song' }, { provider: 'beatsaver', mapId: 'bb', songName: 'Other' },
  ] };
  Object.assign(h.context.auth, { signedIn: true, athlete: { athleteId: 'alice' }, api: { request: async path => { requests.push(path); return { status: 404, body: null }; } } });
  h.context.myMusic = { owner: 'alice', state: { view: readView({ songs: [
    { provider: 'upload', mapId: 'pkg-one', songId: 'upload-one', title: 'My upload', state: 'ready', sha: 'hash' },
  ] }) } };
  h.context.beatsaverDetails = async playlists => { lookups.push([...playlists[0].songs].map(s => s.mapId).join());
    return new Map([['af9', { id: 'af9', songName: 'Looked up', mapper: 'Mapper', cover: 'https://cdn.example/af9.jpg' }]]); };
  h.run(['historyCatalog', 'historyKnown', 'openHistoryPlaylist', 'openHistorySong', 'selectPlaylist'].map(hook).join('\n'));
  const open = async id => { h.vertical.route = 'history'; h.vertical.playlist = null; await h.run(`openHistoryPlaylist(${JSON.stringify(id)})`); h.settle(); return h.vertical.playlist && JSON.parse(JSON.stringify(h.vertical.playlist)); };
  // A song the page knows opens alone, with no lookup.
  let opened = await open('beatsaver:63ea');
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  assert.deepEqual([opened.id, opened.source, opened.maps.map(m => m.mapId)], ['beatsaver:63ea', 'beatsaver-search', ['63EA']]);
  // An unknown BeatSaver song is read from BeatSaver, never fetched as a playlist.
  opened = await open('beatsaver:af9');
  assert.deepEqual([opened.name, opened.maps.length, opened.maps[0].provider, opened.maps[0].mapId, opened.cover], ['Looked up', 1, 'beatsaver', 'af9', 'https://cdn.example/af9.jpg']);
  assert.deepEqual(lookups, ['af9']);
  // An upload My Music has opens alone; one it no longer has does not open.
  opened = await open('upload:upload-one');
  assert.deepEqual([opened.id, opened.source, opened.maps.map(m => m.songId)], ['upload:upload-one', 'my-music', ['upload-one']]);
  opened = await open('upload:upload-gone');
  assert.equal(opened, null); assert.match(h.notes.at(-1), /not available/);
  // A playlist row still opens the whole playlist.
  opened = await open('known');
  assert.deepEqual([opened.id, opened.maps.length], ['known', 2]);
  assert.deepEqual(requests.filter(path => path.startsWith('/v1/playlists/')), [], 'no playlist fetch for a song key');
});

test('Recent ignores late history after sign-out and never requests history for Guest', async t => {
  const h = fixture(t), requests = [];
  const { promise, resolve } = Promise.withResolvers();
  Object.assign(h.context.auth, { signedIn: true, athlete: { athleteId: 'alice' },
    api: { request: path => { requests.push(path); return promise; } } });
  h.run('showRound5("library")'); h.settle();
  Object.assign(h.context.auth, { signedIn: false, athlete: null });
  h.run('refreshRound5()'); h.settle();
  resolve({ status: 200, body: { plays: [{ kind: 'playlist_play', playlist: 'daily-old' }] } });
  await new Promise(done => setImmediate(done)); h.settle();
  assert.deepEqual(requests, ['/v1/library/recent?partial=1']);
  assert.deepEqual(h.results(), []);
});

test('Preview highlights Library only when opened from Library', t => {
  const h = fixture(t);
  h.run(hook('selectPlaylist'));
  for (const origin of ['library', 'home', 'search', 'archive', 'for-you']) {
    h.vertical.route = origin;
    h.ink.clear();
    h.run('selectPlaylist({ ...vertical.playlist, generated: true })'); h.settle();
    assert.equal(h.host.route, 'preview', h.notes.join('\n'));
    assert.equal(h.ink.get('Library'), origin === 'library' ? palette.highlight : palette.text, origin);
    assert.equal(h.ink.get('Home'), origin === 'library' ? palette.text : palette.highlight, origin);
  }
});

function authoredLibrary(t) {
  const h = fixture(t);
  const songs = [{ provider: 'beatsaver', mapId: '63ea' }];
  const playlists = ['public', 'private', 'unlisted'].map(visibility => ({
    id: `own-${visibility}`, title: `My ${visibility}`, owner: 'alice', visibility, songs,
  }));
  Object.assign(h.context.auth, { signedIn: true, athlete: { athleteId: 'alice' } });
  h.context.myMusic = { owner: 'alice', state: { view: readView({ playlists,
    sharedWithMe: [{ id: 'incoming', title: 'Shared', owner: 'bob', songs }],
  }) } };
  h.context.game.libraryView.songs = [{ collectionId: '06f3', songName: 'Downloaded',
    difficulties: [{ label: 'Easy', packageId: 'easy' }] }];
  h.run('showRound5("library")'); h.settle();
  assert.equal(h.host.route, 'library', h.notes.join('\n'));
  assert.deepEqual(h.results(), [], 'downloads and authorship alone do not populate Recent');
  h.select('search-radio-6'); h.settle();
  assert.deepEqual(h.results(), ['My public', 'My private', 'My unlisted']);
  return h;
}

test('Your Workouts excludes shares and downloads and opens an authored playlist through Preview and Workout', t => {
  const h = authoredLibrary(t);
  h.run(hook('selectPlaylist'));
  h.select('search-result-1');
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  h.select('preview-workout-cta');
  const [, playlist, map] = h.starts[0];
  assert.equal(playlist.id, 'own-private');
  assert.equal(playlist.source, 'my-music');
  assert.equal(map.mapId, '63ea');
});

test('Workout starts every song in the chosen mode even when readiness says all are converting (no Flow songs)', t => {
  const h = authoredLibrary(t);
  h.run(hook('selectPlaylist'));
  h.select('search-result-1');
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  const queue = h.vertical.playlist.maps;
  // Readiness found every queued song converting: Workout never consults it to block or substitute.
  h.context.previewReadinessView = () => ({ startHint: 'Start workout - some songs are still converting and may take a few minutes', missing: new Set(queue) });
  h.select('preview-workout-cta');
  assert.equal(h.starts.length, 1, h.notes.join('\n'));
  assert.equal(h.starts[0].length, 5, 'startRun(purpose, playlist, map, xr, queue): no Flow-songs argument');
  assert.deepEqual(h.starts[0][4], queue);
});

for (const change of ['sign-out', 'account switch']) test(`Your Workouts clears stale authored playlists on ${change}`, t => {
  const h = authoredLibrary(t);
  Object.assign(h.context.auth, change === 'sign-out' ? { signedIn: false, athlete: null }
    : { signedIn: true, athlete: { athleteId: 'bob' } });
  // Leave Alice's cached view in place until the next owner's request completes.
  h.run('refreshRound5()'); h.settle();
  assert.deepEqual(h.results(), []);
});

test('actual admission-rejected Workout keeps Library and subsequent navigation usable', t => {
  const h = fixture(t);
  h.run('showRound5("preview")'); assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  // Lock after render so the enabled CTA reaches live admission rather than a disabled target.
  h.modifiers.locked = true;
  h.select('preview-workout-cta');
  assert.equal(h.starts.length, 0); assert.match(h.notes.at(-1), /Finish or exit/);
  h.select('v2-nav-library');
  assert.equal(h.host.route, 'library', h.notes.join('\n')); assert.equal(h.vertical.route, 'library');
  h.settle();
  assert.ok([...h.host.kit.items].some(p => p.name === 'search-radio-1' && !p.disabled && p.alive && p.root.enabled && p.show > .9));
  h.select('v2-nav-settings'); assert.equal(h.host.route, 'settings', h.notes.join('\n'));
  h.settle();
  assert.ok(![...h.host.kit.items].some(p => p.name === 'settings-more' && p.alive && !p.removing));
  for (const name of ['v2-settings', 'v2-nav-home', 'v2-nav-search', 'v2-nav-library', 'v2-nav-lobby', 'v2-nav-create', 'v2-nav-recordings', 'v2-nav-settings']) {
    assert.ok([...h.host.kit.items].some(p => p.name === name && p.alive && !p.removing && p.root.enabled && p.show > .9), name);
  }
  h.select('v2-nav-library'); assert.equal(h.host.route, 'library', h.notes.join('\n'));
  h.select('v2-nav-settings'); assert.equal(h.host.route, 'settings');
  h.select('v2-nav-library'); assert.equal(h.host.route, 'library');
  h.select('v2-nav-search'); assert.equal(h.host.route, 'search', h.notes.join('\n'));
  h.select('v2-nav-library'); assert.equal(h.host.route, 'library');
  h.select('v2-nav-home'); assert.equal(h.host.route, 'home', h.notes.join('\n'));
});
test('wide Home opens shared capability-off destinations and returns without a second More page', t => {
  const h = fixture(t); h.run('showRound5("home")');
  for (const route of ['lobby', 'create', 'recordings']) {
    h.settle();
    assert.ok(![...h.host.kit.items].some(p => p.name === 'v2-nav-more' && p.alive && !p.removing));
    h.select('v2-nav-' + route); assert.equal(h.host.route, route, h.notes.join('\n'));
    h.settle();
    assert.ok(![...h.host.kit.items].some(p => p.name === 'v2-utility-back' && p.alive && !p.removing), route);
    h.select('v2-nav-home'); assert.equal(h.host.route, 'home', h.notes.join('\n'));
  }
  assert.deepEqual(h.starts, []);
});
for (const failure of ['build', 'reveal', 'null', 'unrenderable']) test(`actual ${failure} failure preserves previous screen, route and targets; retry works`, t => {
  const h = fixture(t); h.run('showRound5("preview")');
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  const previous = h.host.screen, kit = h.host.kit;
  const parts = [...kit.items].filter(p => p.alive && !p.removing);
  h.fail(failure); h.run('legacyPlace("library")');
  assert.equal(h.host.screen, previous); assert.equal(h.host.kit, kit);
  assert.equal(h.host.route, 'preview'); assert.equal(h.vertical.route, 'preview');
  assert.deepEqual([...kit.items].filter(p => p.alive && !p.removing), parts,
    'failed candidate parts retire through the real kit lifecycle; prior parts stay usable');
  for (const p of parts.filter(p => p.onSelect)) assert.ok(h.targets.has(p.id), 'prior input registration remains');
  assert.match(h.notes.at(-1), /Could not open library: (test .* failure|This menu page could not render\.)/);
  h.fail(null); h.run('legacyPlace("library")'); assert.equal(h.host.route, 'library');
  h.run('showRound5("settings")'); assert.equal(h.host.route, 'settings');
});
test('unsupported legacy and custom destinations preserve the current page before any replacement', t => {
  const h = fixture(t); h.run('showRound5("library")');
  const screen = h.host.screen, kit = h.host.kit;
  for (const call of ['legacyPlace("unbound-stock-page")', 'showRound5("unbound-custom-page")']) {
    h.run(call);
    assert.equal(h.host.screen, screen); assert.equal(h.host.kit, kit);
    assert.equal(h.host.route, 'library'); assert.equal(h.vertical.route, 'library');
    assert.match(h.notes.at(-1), /Could not open .*: this page is not available\./);
  }
  assert.throws(() => h.host.show('unbound', null), /not available/);
  assert.equal(h.host.screen, screen);
});
test('actual Home guard still requires completed calibration', t => {
  const h = fixture(t); h.run('showRound5("library")');
  h.run('calibrationUi.complete = false; showRound5("home")');
  assert.equal(h.host.route, 'setup-vr', h.notes.join('\n'));
  assert.equal(h.vertical.route, 'setup-vr', 'no navigation recovery bypasses first-run calibration');
});

// 8ok2: Library Bookmarks shows every stored bookmark for this athlete, not only catalog matches.
function bookmarkStorage(entries) {
  const values = new Map(entries.map(([athlete, id, value]) => [`aerobeat.bookmark.v1:${JSON.stringify([athlete, id])}`, value]));
  return { values, get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function bookmarkLibrary(t, entries, respond) {
  const h = fixture(t), requests = [], storage = bookmarkStorage(entries);
  h.context.pickerStorage = () => storage;
  h.context.content = { playlistOfTheDay: { id: 'daily-now', name: 'Today', source: 'aerobeat-api', maps: [{ provider: 'beatsaver', mapId: '63ea', songName: 'Today song' }] }, recommended: [] };
  Object.assign(h.context.auth, { signedIn: true, athlete: { athleteId: 'alice' }, api: { request: async path => {
    requests.push(path);
    if (path === '/v1/library/recent?partial=1') return { status: 200, body: { plays: [] } };
    return respond(path);
  } } });
  const bookmarks = () => Array.from(h.run('libraryView("library")').libraryFeeds.bookmarks, p => p.id);
  return { ...h, requests, storage, bookmarks };
}
const old = { id: 'daily-old', title: 'Rotated out', songs: [{ provider: 'beatsaver', mapId: 'aaa', title: 'Old song' }] };

test('8ok2: a bookmarked playlist that rotated out of the catalog is fetched once, listed after catalog bookmarks and opens', async t => {
  const answer = Promise.withResolvers();
  const h = bookmarkLibrary(t, [['alice', 'daily-old', '1'], ['alice', 'daily-now', '1'], ['bob', 'bob-only', '1']],
    path => path === '/v1/playlists/daily-old' ? answer.promise : assert.fail(path));
  h.run(hook('selectPlaylist'));
  h.run('showRound5("library")'); h.settle();
  h.select('search-radio-1'); h.settle();
  await new Promise(resolve => setImmediate(resolve)); h.settle();
  assert.deepEqual(h.results(), ['Today'], 'the fetch has not answered yet');
  // The open Library screen refreshes itself when the playlist arrives.
  answer.resolve({ status: 200, body: old });
  await new Promise(resolve => setImmediate(resolve)); h.settle();
  assert.deepEqual(h.results(), ['Today', 'Rotated out']);
  h.run('refreshRound5()'); h.run('showRound5("library")');
  await new Promise(resolve => setImmediate(resolve)); h.settle();
  assert.deepEqual(h.bookmarks(), ['daily-now', 'daily-old']);
  assert.deepEqual(h.requests.filter(p => p.startsWith('/v1/playlists/')), ['/v1/playlists/daily-old'], 'cached, never refetched; never another athlete\'s');
  h.select('search-radio-1'); h.settle();
  h.select('search-result-1'); h.settle();
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  assert.equal(h.vertical.playlist.id, 'daily-old');
  assert.equal(h.run('playlistSaved(vertical.playlist)'), true);
});

test('8ok2: a 404 bookmark stays stored but hidden; a network failure retries on the next Library visit', async t => {
  let down = true;
  const h = bookmarkLibrary(t, [['alice', 'gone', '1'], ['alice', 'daily-old', '1']], path => {
    if (path === '/v1/playlists/gone') return { status: 404, body: null };
    if (down) throw new Error('network down');
    return { status: 200, body: old };
  });
  h.run('showRound5("library")');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.bookmarks(), []);
  down = false;
  h.bookmarks(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.requests.filter(p => p === '/v1/playlists/daily-old').length, 1, 'a render alone does not retry');
  h.run('showRound5("home")'); h.run('showRound5("library")');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.bookmarks(), ['daily-old']);
  assert.equal(h.requests.filter(p => p === '/v1/playlists/gone').length, 1, 'a 404 is not refetched');
  assert.ok(h.storage.values.has(`aerobeat.bookmark.v1:${JSON.stringify(['alice', 'gone'])}`), 'the bookmark is kept');
});

test('8ok2: a song bookmark without a version hash is listed, opens, and keeps its bookmark key', async t => {
  const song = { id: '29be2', provider: 'beatsaver', mapId: '29be2', name: 'Im Here', songName: 'Im Here', mapper: 'Flower_Power' };
  const h = bookmarkLibrary(t, [['alice', 'beatsaver:29be2', JSON.stringify(song)], ['bob', 'beatsaver:bbb',
    JSON.stringify({ provider: 'beatsaver', mapId: 'bbb', songName: 'Bob song' })]], path => assert.fail(path));
  h.run(hook('selectPlaylist'));
  assert.deepEqual(h.bookmarks(), ['beatsaver:29be2']);
  const key = `aerobeat.bookmark.v1:${JSON.stringify(['alice', 'beatsaver:29be2'])}`;
  h.run('showRound5("library")'); h.settle();
  h.select('search-radio-1'); h.settle();
  assert.deepEqual(h.results(), ['Im Here']);
  h.select('search-result-0'); h.settle();
  assert.equal(h.host.route, 'preview', h.notes.join('\n'));
  assert.equal(h.vertical.playlist.maps[0].mapId, '29be2');
  assert.equal(h.run('bookmarkKey(vertical.playlist)'), key);
  assert.equal(h.run('playlistSaved(vertical.playlist)'), true);
  // Toggle off and on writes the same key.
  h.storage.removeItem(key);
  assert.deepEqual(h.bookmarks(), []);
  h.storage.setItem(h.run('bookmarkKey(vertical.playlist)'), h.run('bookmarkValue(vertical.playlist)'));
  assert.deepEqual(h.bookmarks(), ['beatsaver:29be2']);
});
