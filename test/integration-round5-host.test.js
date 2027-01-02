// @ts-check
// Source-boundary regression tests, not browser/input/fidelity acceptance.
import test from 'node:test';
import { playCountdown } from '../src/play-countdown.js';
import { webcamDrawBudget } from '../src/integration/cv-render-budget.js';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as playlistScores from '../src/integration/playlist-scores.js';
import { completionKey, createCompletionHistory } from '../src/integration/completion-history.js';
import { deviceRecent } from '../src/integration/device-recent.js';
import { createBookmarkSync } from '../src/integration/bookmark-sync.js';
import { GUEST } from '../src/integration/offline-workouts.js';
import { accountProgressView, readAccountProgress } from '../src/integration/account-progress.js';
import { isApiPlaylist, priorDailies } from '../src/integration/api-content.js';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import { createGlobalScores, leaderboardPreference, publicSharing } from '../src/integration/global-scores.js';
import { leaderboardBoard, leaderboardRun } from '../src/integration/leaderboard-run.js';
import { boardChoices, createSongBoards, songBoard } from '../src/integration/song-boards.js';
import { readScore } from '../src/integration/score-read.js';
import { createRound5Host } from '../src/integration/round5-host.js';
import { createFeverEnvelope } from '../src/integration/fever.js';
import { isBodyMetricsProfile } from '@aerobeat/web-input';
import { isXrBodyMetrics } from '../src/xr-body-metrics.js';
import { createCalibrationProfile, GUEST_CALIBRATION_KEY } from '../src/integration/calibration-profile.js';
import * as activity from '../src/activity-calories.js';
import { profileIcon } from '@aerobeat/web-ui/menu-kit';
import { profileChoices } from '../src/integration/profile-choices.js';
import { ONBOARDING_V2_ROUTES, headsetPosePrompt } from '../src/integration/onboarding-v2.js';
import { buildIdentityText } from '../src/integration/build-identity.js';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';
import { effectiveAthleteDifficulty, difficultyLevels } from '../src/athlete-adaptive.js';
import { createCameraMenuControls, CAMERA_MENU_CONTROLS_SETTING } from '../src/integration/camera-menu-controls.js';
import { bindNativeWebcamWrists } from '../src/menu/native-webcam.js';
import { homeCardView, feedView } from '../src/integration/friends.js';
import { renderHomeV2, renderWeeklyGoal } from '../src/integration/home-v2.js';
import { guestWeek } from '../src/integration/guest-week.js';
import { accountSummarySpec, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam } from '../src/integration/round5-primary.js';
import { ISSUE_CHOICES, playlistIssueContext, issueFormUrl } from '../src/integration/round5-issue.js';
import { settingsFamilyAction } from '../src/integration/settings-family-v2.js';
import { createSettingsFriends } from '../src/integration/settings-friends-v2.js';
import { renderSettingsAchievementsV2 } from '../src/integration/settings-achievements-v2.js';
import { readMyAchievements, readSettingsAchievements } from '../src/integration/settings-achievements-read.js';
import { renderDestinationV2, renderSettingsFriendsV2, renderAudioV2, renderAvatarV2, renderIconV2, renderSettingsV2, renderAccountV2, renderOptionsV2, renderMoreV2, renderInfoAboutV2 } from '../src/integration/settings-v2.js';
import { renderPreviewV2 } from '../src/integration/preview-v2.js';
import { previewScreenModel, songChartChoice, playlistBeatsaverLevels, playlistCharts } from '../src/integration/preview-screen-model.js';
import { videoPreference } from '../src/integration/video-preference.js';
import { createSongAudioPreview, resolveSongAudioPreview, songAudioPreviewAvailable } from '../src/integration/song-audio-preview.js';
import { serverFinalFixture } from './server-final-fixture.js';
import { renderOnboardingV2 } from '../src/integration/onboarding-v2.js';
import { bindMenuTheme, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
bindMenuTheme(primitives);
// Canvas measurement only; no browser/native-input acceptance is implied.
const measure = {save(){},restore(){},fillRect(){},fillText(){},measureText:s=>({width:String(s).length*8,actualBoundingBoxAscent:20})};
globalThis.document ??= {createElement:()=>({getContext:()=>measure})};
import { renderDeviceSignIn } from '../src/integration/round5-account-extra.js';
import { DEVICE_INPUT_KEY } from '../src/integration/calibration-profile.js';
import { themeWorlds, setTheme, modalPopup } from '@aerobeat/web-ui/menu-kit';
import { previewQueue, shufflePreview } from '../src/integration/preview-order.js';
import { saveAthleteThemeId, isThemePickerTier, resolveTheme, readAthleteThemeId, readPlaylistThemeToggle } from '../src/integration/theme-picker.js';
import { knownThemeAwards, themeEquippable, themeLockRows } from '../src/integration/theme-locks.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('function bindRound5('), source.indexOf('// Menu → game'))
  .replace("import { profileChoices } from './profile-choices.js';", ''); // Supplied by the VM context.
const resultsSource = source.slice(source.indexOf('function resultsView('), source.indexOf('/** Keep the menu world rendering;'));
const itemSource = source.slice(source.indexOf('function onItem('), source.indexOf('function previewPlaylist('));
const thumbnailImports = [...source.matchAll(/import (round5(?:Aqua|Aero)Preview) from "([^"]+)";/g)];
const thumbnailBinding = source.split('\n').find(line => line.startsWith('const round5ThemePreviews ='));
const tierStart = source.indexOf('function tierLabel(');
const tierLabelSource = source.slice(tierStart, source.indexOf('let billingBusy =', tierStart));
// Actual native handlers, not duplicate Privacy logic in a fixture.
const privacyBindingsSource = ['function privacyPlace()', 'async function toggleCapture()', 'async function toggleRegion()'].map(prefix => {
  const start = source.indexOf(prefix); assert.ok(start > 0, prefix);
  return source.slice(start, source.indexOf('\n}', start) + 2);
}).join('\n');
import { defaultWorkoutModifiers } from '../src/workout-modifiers.js';
import {createNextSongPreparation, NEXT_SONG_LOOKAHEAD_DELAY_MS} from '../src/integration/next-song.js';
import {createSongPreparation, preparationFailureDetails} from '../src/integration/song-preparation.js';
let kitSerial = 0;
function vector(x=0,y=0,z=0){return {x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;},set(x,y,z){Object.assign(this,{x,y,z});}};}
test('playlist Personal reads own scores without Friends and ignores stale history', async () => {
  const playlist = { id: 'daily-1' };
  const mine = { points: 4321 }, last = { points: 1234 };
  let friendsReads = 0, reads = 0;
  const vertical = /** @type {any} */ ({ playlist, route: 'preview' });
  const auth = { athlete: { id: 'one' }, api: { friends: { playlist: async () => { friendsReads++; return { friends: [] }; } } } };
  const context = vm.createContext({ vertical, auth, round5Host: { active: true }, friendsCtl: { state: { me: { enabled: false } } },
    readNow: path => context.requestScores(path),
    refreshRound5() {}, refreshScores() {}, readScore, requestScores: async path => {
      if (path === '/v1/friends/playlist/daily-1') { friendsReads++; return { status: 403 }; }
      reads++;
      if (reads === 2) auth.athlete = { id: 'two' };
      return { status: 200, body: { mine, last, completionCount: 4 } };
    } });
  const start = source.indexOf('async function loadPlaylistProgress(');
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), context);
  await context.loadPlaylistProgress(playlist);
  assert.equal(vertical.progress?.mine?.points, 4321);
  assert.equal(vertical.progress?.last?.points, 1234);
  assert.equal(vertical.progress.completions, 4);
  assert.equal(vertical.progress.friendsDisabled, true);
  vertical.progress = undefined;
  await context.loadPlaylistProgress(playlist);
  assert.equal(vertical.progress?.mine, undefined);
  assert.equal(reads, 2);
  assert.equal(friendsReads, 0);
  context.friendsCtl.state.me.enabled = true;
  await context.loadPlaylistProgress(playlist);
  assert.equal(friendsReads, 1);
  assert.equal(vertical.progress.friendsFailed, true);
  assert.equal(vertical.progress.personalFailed, false);
  assert.equal(vertical.progress.mine.points, 4321);
  assert.equal(vertical.progress.last.points, 1234);
  assert.equal(vertical.progress.friends.length, 0);
});

function kitFixture(menu) {
  const items = new Set(), serial = kitSerial++;
  let next = 0;
  return { menu, ctx: menu?.context, items, clears: 0, disposals: 0, get metrics(){return menuMetrics(menu);},get layout(){return menuLayout(menu);},
    deferInitialPaint(build) { return build(); }, // Only texture uploads are deferred, not part creation.
    tokens: { soft: '#4E7A93', palette: { ink: '#0B4566' }, typeface: 'Aqua Sans' },
    draw: { makeCanvas(_w, _h, draw) { draw(measure); }, T() {}, coverDisc() {}, wrapLines: (_g, s) => [s] },
    add(spec) { const p = { ...spec, key:spec.key??spec.name, id: `${spec.name??spec.key}#${serial}:${next++}`, alive: true,show:1,want:1,mats:[],glassMats:[],
      base:vector(spec.x,spec.y),root:{enabled:true,setPosition(){}},inner:{setLocalEulerAngles(){}},
      syncTargetDisabled(){if(this.target){this.target.disabled=Boolean(this.disabled||this.hidden||this.removing||!this.alive);if(this.target.disabled){this.target.hover=false;this.target.arm=0;}}},
      set(patch) { Object.assign(this, patch); if(Object.hasOwn(patch,'disabled'))this.syncTargetDisabled(); }, redraw() {} };
      if(spec.onSelect&&menu)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p; },
    remove(p) { p.alive = false; items.delete(p); }, onDispose() { return () => {}; },
    clear() { this.clears++; for (const p of [...items]) this.remove(p); }, reveal() {},
    dispose() { this.disposals++; this.clear(); },
  };
}
function menuFixture() {
  const updates = new Set(), destroyed = new Set(), xrListeners = new Set();
  const stock = { root: { enabled: true }, handle: { disabled: false } };
  const extra = { name: 'unported-extra', disabled: false };
  return { context:{worldAt:(x,y)=>vector(x,y)},addTarget(name,_root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;},targets: [stock], hands: { targets: [stock.handle, extra], setWebcamControlMode(value) { this.webcamControlMode = value; }, setWrists(value) { this.wrists = value; } }, stock, extra,
    app: { graphicsDevice: { canvas: { clientWidth: 1280, clientHeight: 720 } }, on(_event, fn) { updates.add(fn); }, off(_event, fn) { updates.delete(fn); } }, updates, destroyListeners: destroyed,
    onDestroy(fn) { destroyed.add(fn); return () => destroyed.delete(fn); },
    xr: { active: false, available: true, onChange(fn) { xrListeners.add(fn); return () => xrListeners.delete(fn); }, async enter() {}, async exit() {} },
    hidden: false, screen: { id: 'home', index: 0 }, hiddenCalls: [],
    setHidden(value) { this.hiddenCalls.push(value); this.hidden = value; this.screen = { id: value ? 'hidden' : 'home' }; },
    goTo(value) { this.screen = value; this.hidden = false; },
    places: new Map(), placeCalls: [],
    async setPlace(id, spec) { this.placeCalls.push([id, spec]); this.places.set(id, spec); await this.beforeSetPlace?.(id, spec); },
    tick() { for (const fn of [...updates]) fn(); },
    changeXr(active) { this.xr.active = active; for (const fn of [...xrListeners]) fn(); },
    destroy() { for (const fn of [...destroyed]) fn(); },
  };
}
test('completed Guest run returns to the same Preview with its own score, never a signed-in score', async () => {
  const { context: c, daily } = fixture();
  const values = new Map();
  c.pickerStorage = () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
  c.probe.selectPlaylist(daily);
  assert.equal(c.primaryView().progress, undefined);
  const start = source.indexOf('function backToMenu()');
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
  c.showHosted = c.menu.setHidden = c.refreshLibraryPlace = c.dispatchEvent = () => {};
  c.CustomEvent = class {};
  c.apiContent.playlistFinished = (playlist, summary) => {
    assert.equal(playlist, daily);
    assert.equal(summary.partial, false);
    assert.equal(summary.points, 2718);
  };
  c.state.run = { purpose: 'play', guest: true, playlist: daily, queue: daily.maps,
    songs: [{ map: daily.maps[0], index: 0, end: 'completed', score: 2718 }] };
  c.backToMenu();
  c.probe.selectPlaylist(daily);
  assert.equal(c.primaryView().progress.mine.points, 2718);
  c.auth.athlete = { id: 'other' };
  const request = c.auth.api.request;
  c.auth.api.request = async (path, options) => {
    if (path === `/v1/leaderboards/playlists/${encodeURIComponent(daily.id)}?audience=personal`) {
      return { status: 200, body: { mine: { points: 4321 } } };
    }
    return request(path, options);
  };
  c.probe.selectPlaylist(daily);
  assert.equal(c.primaryView().progress.loading, true);
  assert.equal(c.primaryView().progress.mine, undefined);
  await flush();
  assert.equal(c.primaryView().progress.mine.points, 4321);
  c.auth.athlete = null;
  c.probe.selectPlaylist(daily);
  assert.equal(c.primaryView().progress.mine.points, 2718);
});

for (const mode of ['mixed', 'boxing']) for (const kind of ['song', 'playlist']) {
  test(`1zyr: ${kind} centre retains BeatSaver Expert+ in ${mode} and resolves each new choice`, async () => {
    const { context: c } = fixture();
    let actions;
    const render = c.renderPreviewV2;
    c.renderPreviewV2 = (kit, view, callbacks) => { actions = callbacks; return render(kit, view, callbacks); };
    const maps = (kind === 'song' ? ['a1'] : ['a1', 'b2']).map(id => ({
      id, mapId: id, provider: 'beatsaver', songName: id, beatsaverDifficulties: [3, 5],
    }));
    c.probe.selectPlaylist({ id: '42', source: kind === 'song' ? 'beatsaver-search' : 'beatsaver', maps });
    actions.previewActions.setChoice(5, 'beatsaver');
    assert.equal(c.primaryView().model.settings.charts, 'beatsaver');
    if (kind === 'playlist') actions.previewActions.setSongChoice('b2', 2, 'aerobeat');

    await actions.selectMode(mode);
    const { settings, playlist } = c.primaryView().model;
    assert.equal(c.primaryView().model.mode, mode);
    assert.equal(settings.charts, 'beatsaver');
    assert.equal(settings.difficulty, 5);
    assert.equal(settings.beatsaverAvailable, true);
    assert.equal(playlist.songs[0].source.kind, 'beatsaver');
    assert.equal(playlist.songs[0].settings.difficulty, 5);
    if (kind === 'playlist') {
      assert.equal(playlist.songs[1].overridden, true);
      assert.equal(playlist.songs[1].settings.difficulty, 2);
    }

    if (kind === 'playlist') actions.previewActions.setSongSkipped('b2', true);
    actions.previewActions.setChoice(1, 'beatsaver');
    assert.equal(c.vertical.difficulty, 5);
    actions.previewActions.setChoice(4, 'beatsaver');
    assert.equal(c.vertical.difficulty, 5, 'd1bk7: the host refuses a playlist level no song stores');
    assert.equal(c.vertical.charts, 'beatsaver');
    const fallback = c.primaryView().model.playlist.songs;
    assert.equal(fallback[0].settings.difficulty, 5);
    assert.equal(fallback[0].source.kind, 'beatsaver');
    if (kind === 'playlist') assert.equal(fallback[1].skipped, true);
    await actions.selectMode('flow');
    actions.previewActions.setChoice(3, 'beatsaver');
    assert.equal(c.primaryView().model.settings.charts, 'beatsaver');
    assert.equal(c.vertical.difficulty, 3);
  });
}

for (const [entry, source, versioned] of [['Library > Daily', 'aerobeat-api', false], ['Home', 'aerobeat-api', true],
  ['Recent or a bookmark', 'beatsaver-search', false], ['a shared playlist', 'my-music', false]]) {
  test(`udqrx: Preview offers stored BeatSaver levels for a song opened from ${entry}`, async () => {
    const { context: c } = fixture(), hash = 'c'.repeat(40), looked = [], asked = [];
    c.beatsaverDetails = async lists => { looked.push(...lists[0].songs.map(s => s.mapId)); return new Map([['a1', { id: 'a1', versionHash: hash }]]); };
    c.chartReadiness = async (_request, rows) => { asked.push(...rows.map(r => [r.mapId, r.versionHash]));
      return new Map([[`a1:${hash}`, { aerobeatReady: true, beatsaverDifficulties: [2, 3, 4] }]]); };
    const map = { id: 'a1', mapId: 'a1', provider: 'beatsaver', songName: 'One', ...(versioned && { versionHash: hash }) };
    c.probe.selectPlaylist({ id: 'list', source, name: 'List', maps: [map] });
    assert.equal(c.primaryView().model.playlist.songs[0].settings.beatsaverAvailable, false);
    assert.deepEqual([...c.primaryView().model.settings.beatsaverDifficulties], [2, 3, 4, 5], '2ggmz: unknown levels stay offered while they load');
    await new Promise(setImmediate);
    const { settings, playlist } = c.primaryView().model;
    assert.deepEqual([...settings.beatsaverDifficulties], [2, 3, 4], '2ggmz: the playlist offers only stored levels');
    assert.deepEqual([...playlist.songs[0].settings.beatsaverDifficulties], [2, 3, 4]);
    assert.equal(playlist.songs[0].settings.beatsaverAvailable, true);
    assert.deepEqual(looked, versioned ? [] : ['a1'], 'only an unknown version is looked up');
    assert.deepEqual(asked, [['a1', hash]]);
    assert.equal(map.versionHash, versioned ? hash : undefined, 'the playable map keeps its identity');
  });
}

test('plj99: a BeatSaver choice carried to a playlist without it reads AeroBeat and returns on one with it', () => {
  const { context: c } = fixture();
  let actions;
  const render = c.renderPreviewV2;
  c.renderPreviewV2 = (kit, view, callbacks) => { actions = callbacks; return render(kit, view, callbacks); };
  const song = (id, levels) => ({ id, mapId: id, provider: 'beatsaver', songName: id, beatsaverDifficulties: levels });
  c.probe.selectPlaylist({ id: 'easy', source: 'beatsaver', maps: [song('26f95', [1]), song('h1', [3])] });
  actions.previewActions.setSongChoice('26f95', 1, 'beatsaver');
  assert.equal(c.primaryView().model.playlist.songs[0].settings.charts, 'beatsaver');
  actions.previewActions.setChoice(1, 'beatsaver');
  assert.equal(c.vertical.difficulty, 1);
  assert.equal(c.vertical.charts, 'beatsaver');
  assert.equal(c.primaryView().model.playlist.songs[1].source.kind, 'aerobeat');
  const withExpert = { id: 'x', source: 'beatsaver', maps: [song('x1', [4])] };
  const without = { id: 'h', source: 'beatsaver', maps: [song('h1', [3])] };
  c.probe.selectPlaylist(withExpert);
  actions.previewActions.setChoice(4, 'beatsaver');
  assert.equal(c.primaryView().model.settings.charts, 'beatsaver');
  c.probe.selectPlaylist(without);
  let { settings, playlist } = c.primaryView().model;
  assert.equal(settings.charts, 'aerobeat');
  assert.equal(settings.difficulty, 4);
  assert.equal(playlist.songs[0].source.kind, 'aerobeat');
  // d1bk7: the host refuses a playlist BeatSaver level no song stores.
  actions.previewActions.setChoice(5, 'beatsaver');
  assert.equal(c.vertical.difficulty, 4);
  // d1bk7: skipping the only Expert song removes the level, and the host refuses it.
  const mixed = { id: 'm', source: 'beatsaver', maps: [song('m1', [4]), song('m2', [3])] };
  c.probe.selectPlaylist(mixed);
  actions.previewActions.setSongSkipped('m1', true);
  actions.previewActions.setChoice(3, 'aerobeat');
  actions.previewActions.setChoice(4, 'beatsaver');
  assert.equal(c.vertical.charts, 'aerobeat');
  c.probe.selectPlaylist(withExpert);
  actions.previewActions.setChoice(4, 'beatsaver');
  ({ settings, playlist } = c.primaryView().model);
  assert.equal(settings.charts, 'beatsaver');
  assert.equal(playlist.songs[0].source.kind, 'beatsaver');
});

test('Jan 1: a song BeatSaver override is accepted and kept in any mode; a new centre choice still clears it', () => {
  const f = fixture(), c = f.context;
  let actions;
  const render = c.renderPreviewV2;
  c.renderPreviewV2 = (kit, view, callbacks) => { actions = callbacks; return render(kit, view, callbacks); };
  const maps = [{ id: 'a1', mapId: 'a1', provider: 'beatsaver', songName: 'One', beatsaverDifficulties: [3, 4] },
    { id: 'b2', mapId: 'b2', provider: 'beatsaver', songName: 'Two', beatsaverDifficulties: [3] }];
  c.probe.selectPlaylist({ id: '42', source: 'beatsaver', name: 'List', maps });
  actions.previewActions.setSongSkipped('b2', true);
  c.probe.selectMode('mixed');
  // Before Jan 1 the song picker refused BeatSaver outside Flow; it now plays that chart in Flow.
  actions.previewActions.setSongChoice('a1', 4, 'beatsaver');
  let songs = c.primaryView().model.playlist.songs;
  assert.equal(songs[0].settings.charts, 'beatsaver');
  assert.equal(songs[0].settings.difficulty, 4);
  assert.deepEqual(songs[0].settings.beatsaverDifficulties, [3, 4]);
  actions.previewActions.setSongChoice('a1', 5, 'beatsaver');
  assert.equal(c.primaryView().model.playlist.songs[0].settings.difficulty, 4, 'a level the song does not store is still refused');
  c.probe.selectMode('boxing');
  songs = c.primaryView().model.playlist.songs;
  assert.equal(songs[0].settings.charts, 'beatsaver', 'a mode change keeps the song override');
  assert.equal(songs[0].overridden, true);
  actions.previewActions.setChoice(2, 'aerobeat');
  songs = c.primaryView().model.playlist.songs;
  assert.equal(songs[0].settings.charts, 'aerobeat', 'a new centre choice clears song chart edits');
  assert.equal(songs[0].settings.difficulty, 2);
  assert.equal(songs[1].skipped, true, 'an unrelated skip survives');
});

test('Preview retains the explicit provider/difficulty pair when Search reopens the same map', () => {
  const f = fixture(), c = f.context;
  let actions;
  const render = c.renderPreviewV2;
  c.renderPreviewV2 = (kit, view, callbacks) => { actions = callbacks; return render(kit, view, callbacks); };
  const map = { id: '570', mapId: '570', provider: 'beatsaver', versionHash: 'stored-version',
    songName: 'Mr. Blue Sky', beatsaverDifficulties: [4] };
  const playlist = { id: 'beatsaver:570@stored-version', source: 'beatsaver-search', maps: [map] };
  c.probe.selectPlaylist(playlist);
  assert.equal(c.primaryView().model.settings.charts, 'aerobeat', 'initial default is unchanged');
  actions.previewActions.setChoice(4, 'beatsaver');
  assert.equal(c.vertical.charts, 'beatsaver', 'real host callback acknowledges the provider');
  actions.home();
  // Search creates a new object for the same stable map/version, not the old reference.
  c.probe.selectPlaylist({ ...playlist, maps: [{ ...map }] });
  assert.equal(c.vertical.difficulty, 4);
  assert.equal(c.vertical.charts, 'beatsaver');
  assert.equal(c.primaryView().model.settings.charts, 'beatsaver');
  assert.equal(c.primaryView().model.settings.difficulty, 4);
  assert.equal(c.primaryView().model.playlist.songs[0].settings.charts, 'beatsaver');
  actions.previewActions.setChoice(3, 'aerobeat');
  actions.home();
  c.probe.selectPlaylist(playlist);
  assert.equal(c.primaryView().model.settings.charts, 'aerobeat', 'later explicit provider choice also survives');
  assert.equal(c.primaryView().model.settings.difficulty, 3);
});

test('signed-in Preview waits for the matching score post and drops a late read after sign-out', async () => {
  const { context: c, daily } = fixture();
  const post = Promise.withResolvers(), read = Promise.withResolvers();
  const requests = [];
  c.auth.athlete = { id: 'player' };
  c.friendsCtl = { state: { me: { enabled: true } } };
  const request = c.auth.api.request;
  c.auth.api.request = path => {
    if (path !== `/v1/friends/playlist/${daily.id}`) return request(path);
    requests.push(daily.id);
    return read.promise;
  };
  c.vertical.playlistPost = { id: daily.id, pending: post.promise };
  c.probe.selectPlaylist(daily);
  assert.deepEqual(requests, []);
  post.resolve();
  await new Promise(setImmediate);
  assert.deepEqual(requests, [daily.id]);
  c.auth.athlete = null;
  c.probe.selectPlaylist(daily);
  read.resolve({ status: 200, body: { mine: { points: 500 }, friends: [] } });
  await new Promise(setImmediate);
  assert.equal(c.primaryView().progress, undefined);
});

function fixture({storage, search = ''} = {}) {
  const menu = menuFixture(), kit = kitFixture(menu), calls = [];
  const daily = { id: 'daily-real', name: 'Real daily', source: 'aerobeat-api', maps: [{ id: 'map-real', songName: 'Real song', artist: 'Real artist' }] };
  const snapshot = { obstaclesEnabled: true, untouched: 'existing setup' };
  const mix = { musicVolume: 0.5, sfxVolume: 0.5 };
  const modifiers = { ...defaultWorkoutModifiers };
  // Host-intent tests start AFTER native setup for a RETURNING player. The real
  // controller loads stored geometry; permission/readyState never completes setup.
  // First-run/measurement/tracking admission is exercised by the actual hooks
  // in integration-calibration-app.test.js, not by this host/rendering fixture.
  const webcam = { version: 1, units: 'projected_world', shoulderWidthWorldUnits: 1.2,
    shoulderToWristWorldUnits: { left: 1.8, right: 1.9 }, padding: { left: .1, right: .1, top: .1, bottom: .1 } };
  const stored = new Map([[GUEST_CALIBRATION_KEY, JSON.stringify({ schemaVersion: 1, profiles: { webcam } })]]);
  const calibrationProfile = createCalibrationProfile({ storage: { getItem: key => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) }, native: { webcam: isBodyMetricsProfile, xr: isXrBodyMetrics } });
  calibrationProfile.setInputMode('webcam');
  let nativeCalibration = { source: 'webcam', status: 'restored', fresh: true, tracking: true, calibrationId: 'host-post-setup', measuredProfile: null };
  // Explicit host view/intent spies, not common-kit artwork. The actual renderer
  // is exercised in integration-settings-v2.test.js; retain all prior host assertions.
  const settingsIntentSpy = (name, display) => (kit, view, actions) => {
    calls.push([name + '-render', view, actions]);
    const screen = display(kit, view, actions), update = screen.update.bind(screen);
    screen.update = next => { calls.push([name + '-update', next]); update(next); };
    return screen;
  };
  // Utility host intent spies only; public artwork/lifetime is covered by the15 component tests.
  const utilityIntentSpy = name => (kit, view, actions) => {
    calls.push([name + '-render', view, actions]);
    const parts = view.rows.map(({ id }) => kit.add({ key: name === 'themes-v2' ? `theme-row-${id}` : `privacy-${id}`,
      onSelect: () => actions.select(id) }));
    return { parts, reveal() {}, update(next) { calls.push([name + '-update', next]); }, remove() { for (const p of parts) kit.remove(p); } };
  };
  // These spies record the current public gameplay view/actions and lifetime only.
  // No legacy gameplay display, synthetic control IDs, capability simulation or artwork.
  const gameplayIntentSpy = name => (_kit, view, actions) => {
    const screen = { parts: [], view, actions, removed: 0, reveal() {},
      update(next) { if (next) this.view = next; calls.push([name + '-update', this.view, actions, screen]); },
      remove() { this.removed++; calls.push([name + '-remove', screen]); } };
    calls.push([name + '-render', view, actions, screen]);
    return screen;
  };
  const context = {
    setCvReadoutXr: null, offlineOpening: { store() {}, pause() {} },
    networkLost: false, GUEST, accountProgressView, readAccountProgress,
    setTimeout, clearTimeout, performance, AbortController, songChartChoice, preparationFailureDetails, NEXT_SONG_LOOKAHEAD_DELAY_MS,
    // app.js musicIdentity: My Music / last-workout owner (the signed-in athlete, else none).
    musicIdentity: () => context.auth.signedIn ? context.auth.athlete?.athleteId ?? null : null,
    feverEnvelope: createFeverEnvelope(),
    createGlobalScores, leaderboardPreference, publicSharing, leaderboardBoard, leaderboardRun, crypto: webcrypto,
    boardChoices, createSongBoards, songBoard, readScore,
    // This host fixture has no renderer or AR-capable XR session.
    bindHostedSurroundings: () => ({ view: () => ({ available: false }), destroy() {} }),
    renderPrivacyV2: utilityIntentSpy('privacy-v2'),
    settingsFamilyAction, createSettingsFriends, renderSettingsFriendsV2,
    renderSettingsV2: settingsIntentSpy('settings-v2', renderSettingsV2),
    renderAudioV2, renderMoreV2, renderInfoAboutV2: settingsIntentSpy('info-v2', renderInfoAboutV2),
    renderAccountV2: settingsIntentSpy('account-v2', renderAccountV2),
    renderOptionsV2: settingsIntentSpy('options-v2', renderOptionsV2),
    previewScreenModel, playlistBeatsaverLevels, playlistCharts, BRAND_PROVIDER_LOGO_URL: 'provider.svg', pendingReview: false, pendingMusic: null, previewShareActions: () => ({}),
    // Host intent/lifetime spies only; actual shared gameplay parts are covered in integration-gameplay-v2.test.js.
    renderPlayingV2: gameplayIntentSpy('playing-v2'),
    renderPausedV2: gameplayIntentSpy('paused-v2'),
    renderBetweenV2: gameplayIntentSpy('between-v2'),
    renderResultsV2: gameplayIntentSpy('results-v2'),
    // Real preference/wrist bridge with empty native video; host tests do not fabricate CV poses.
    cameraMenuControls: createCameraMenuControls({ storage: null }), CAMERA_MENU_CONTROLS_SETTING, bindNativeWebcamWrists,
    apiContent: {}, createRunRecipe, selectedApiRecipe, fetch: () => assert.fail('no network in the host fixture'),
    beatsaverDetails: async () => new Map(), chartReadiness: async () => new Map(),
    background: { hurry() {} }, readNow: path => context.auth.api.request(path),
    backgroundRead: path => context.auth.api.request(path),
    calibrationProfile, starting: false, authReady: Promise.resolve(),
    setCvReadoutXr: null, networkLost: false, offlineOpening: { store() {}, pause() {} },
    calibrationUi: { complete: true, busy: false, recalibrating: false, error: '', status: '', generation: 0,
      lastPoll: 0, requestKey: null, native: nativeCalibration, enteredInput: 'webcam',
      returning: true, framingOk: false, inGame: false },
    webcamDrawBudget, compareDraws: false,
    playCountdown, menu, pc: {}, round5Host: null, vertical: { route: 'home', difficulty: 'auto', error: '', busy: false, page: 0 },
    buildIdentityText, settingsIdentity: { product: '0.1.3', commit: 'b9c341d6392355f158a83e942d43a17e02a0d360' },
    flatUi: { phase: null, run: null, map: null, session: null, view: null, busy: false },
    backButton: { hidden: false, click() { calls.push(['menu']); } },
    getAudioMixSnapshot: () => ({ ...mix }), setAudioMixSnapshot(value) { Object.assign(mix, value); calls.push(['mix', value]); },
    state: { mode: 'menu', beatEffects: true, athleteTier: 'paid', prefs: { regionOptOut: false }, premium: { archive: [], forYou: [] } }, content: { playlistOfTheDay: daily, recommended: [] }, contentError: '', covers: new Map(),
    camera: { session: null, video: { readyState: 0 }, busy: false, status: '', setVisible(on) { calls.push(['camera-visible', on]); } },
    friendsCtl: null, kitHost: null, overlays: { reset() {} }, premiumTip: null,
    window: { open(...args) { calls.push(['popup', ...args]); } }, stopMenuCamera() { calls.push(['camera-stop']); },
    auth: { athlete: null, async signIn() { calls.push(['sign-in']); }, api: { async request(path, options) {
      if (path === '/v1/me/leaderboard' && !options?.method) {
        calls.push(['leaderboard-read', path]);
        return { status: 200, body: { eligible: true, enabled: false } };
      }
      calls.push([path.startsWith('/v1/me?tz=') && !options ? 'week-read' : 'privacy-api', path, options]);
    } } },
    themeCatalog: JSON.parse(readFileSync(new URL('../src/integration/theme-catalog.json', import.meta.url), 'utf8')),
    ...Object.fromEntries(thumbnailImports.map(([, name, path]) => [name, new URL(path, new URL('../src/integration/app.js', import.meta.url)).href])),
    currentThemeId: 'frutiger-aqua', registry: { current: () => ({ id: context.currentThemeId }),
      get: (id) => ['frutiger-aqua', 'frutiger-aero', 'winter-holidays', 'new-years'].includes(id) ? { id } : null },
    // Real public kit style API and real picker storage rules; the switcher spy records world swaps only.
    previewQueue, shufflePreview,
    themeWorlds, setTheme, saveAthleteThemeId, isThemePickerTier, renderThemesV2: utilityIntentSpy('themes-v2'),
    knownThemeAwards, themeEquippable, themeLockRows, readMyAchievements, readAthleteThemeId, DEFAULT_THEME_ID: 'frutiger-aqua',
    switcher: { async show(id) { calls.push(['world', id]); context.currentThemeId = id; context.syncKitTheme(); } },
    ...activity, ...playlistScores, pickerStorage: () => null, readPlaylistThemeToggle: () => true,
    savePlaylistThemeToggle(...args) { calls.push(['theme-toggle', ...args]); },
    getGameSetupSnapshot: () => snapshot, setGameSetupSnapshot(value) { Object.assign(snapshot, value); calls.push(['setup', value]); },
    game: { setWebcamCalibrationCaptureEnabled(enabled) { calls.push(['webcam-capture',enabled]); }, videoElement() { return null; }, getHostedGameplayHudSnapshot() { return { score: 4321, positionSec: 12.34, durationSec: 90 }; },
      getSnapshot() { calls.push(['snapshot']); return { services: { gameplay: context.flatUi.session } }; }, hostedXrHudVisible: true, setHostedXrHudVisible(visible) { this.hostedXrHudVisible = visible; calls.push(['xr-hud-visible', visible]); }, lastGameplayRulesetId: 'flow_colliders_v1', setAthleteDifficulty(value, options) { calls.push(['difficulty', value, options.paid]);
        const effective = effectiveAthleteDifficulty(value, options);
        return effective.mode === 'fixed' ? difficultyLevels[effective.level] - 1 : 'auto'; },
      captureSettings: { optedOut: false, async setOptedOut(value) { calls.push(['capture-opt-out', value]); this.optedOut = value; } },
      // Existing public native boundaries only. A new request is pending until
      // native tracking arrives; this fixture never invents measured capture.
      getBodyTrackingSnapshot() { return { state: 'ready', error: null, progress: null, feed: null }; },
      async prepareBodyTracking() { return this.getBodyTrackingSnapshot(); }, async cancelBodyTracking() {},
      getBodyCalibrationSnapshot() { return { ...nativeCalibration }; },
      getBodyFramingSnapshot() { return { fresh: false, fullBodyVisible: false }; },
      captureBodyMetrics() { return null; },
      async requestBodyCalibration(request) { calls.push(['body-calibration', request]); nativeCalibration = { source: request.source, status: 'pending', fresh: false, tracking: false, calibrationId: null, measuredProfile: null }; return { ...nativeCalibration }; },
      async cancelBodyCalibration() { nativeCalibration = { ...nativeCalibration, status: 'cancelled', fresh: false, tracking: false }; return { ...nativeCalibration }; },
      getWorkoutModifiersSnapshot() { return {...modifiers,locked:false}; },
      async setWorkoutModifiers(next) {Object.assign(modifiers,next);calls.push(['modifiers',next]);},
      async selectGameplayAxes(id) { calls.push(['axes', id]); this.lastGameplayRulesetId = id; } },
    createMenuKit: () => kit, attachSharedMenuFraming: (_menu, _host, _visible, refresh) => { context.framingRefresh = refresh; return () => {}; }, renderHomeV2, renderWeeklyGoal, guestWeek,
    ONBOARDING_V2_ROUTES, headsetPosePrompt,
    // Record Root's actual route/view/actions while running the real public adapter.
    // Canvas/native kit doubles provide source lifecycle proof only.
    renderOnboardingV2(kit, route, view, actions) {
      assert.ok(ONBOARDING_V2_ROUTES.includes(route));
      calls.push(['onboarding-render', route, view, actions]);
      const screen = renderOnboardingV2(kit, route, view, actions);
      const update = screen.update.bind(screen), remove = screen.remove.bind(screen);
      screen.update = next => { calls.push(['onboarding-update', route, next]); update(next); };
      screen.remove = () => { calls.push(['onboarding-remove', route]); remove(); };
      return screen;
    },
    renderPreviewV2(kit, view, actions) {
      calls.push(['preview-v2-render', view, actions]);
      return renderPreviewV2(kit, view, actions);
    },
    homeCardView, feedView, profileChoices, profileIcon, isRemovedSong: () => false,
    createRound5Host(o) {
      context.sharedRoutes = o.sharedRoutes;
      return createRound5Host({ ...o, makeKit: o.makeSharedKit });
    },
    accountSummarySpec, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam, renderDeviceSignIn,
    ISSUE_CHOICES, playlistIssueContext, issueFormUrl,
    Image: class {}, HTMLVideoElement: class {}, imageQueue: [], imagesLoading: 0,
    document: { getElementById() { return null; }, querySelector() { return { click() { calls.push(['camera']); } }; } },
    nextSong: { holds: () => false, clear() { calls.push(['next-clear']); }, start(owner, map, via) { calls.push(['preview-prepare', owner, map, via]); return Promise.resolve({}); } }, // Like the real start: a promise.
    async playSong(run) { calls.push(['play-song', run, run.map, run.recipe]); },
    backToMenu() { calls.push(['back-to-menu']); },
    songEnded(...args) { calls.push(['song-ended', ...args]); },
    async startRun(...args) { calls.push(['play', ...args]); }, openRemovedPlaylist(p) { calls.push(['removed', p]); },
    applyHomeTheme() {}, previewPlaylist: () => daily, showAccountPlace() {}, startDeviceSignIn() { calls.push(['device']); },
    sms: { open: false }, smsActions: () => ({}),
    message: (e) => String(e), say(s) { calls.push(['say', s]); }, isLocalBirthday: () => false,
  };
  context.isApiPlaylist = isApiPlaylist;
  context.priorDailies = priorDailies;
  Object.assign(context, { completionKey, createCompletionHistory, deviceRecent });
  // The real cache-first toggle; the account accepts every change here (bookmark-sync.test.js covers failures).
  context.bookmarkSync = createBookmarkSync({ storage: () => context.pickerStorage(), owner: () => context.auth.athlete?.athleteId, request: async () => ({ status: 200, body: { items: [] } }) });
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('function syncBookmarks()'), source.indexOf('const musicIdentity =')), context);
  vm.runInContext(source.slice(source.indexOf('const historyRoutes ='), source.indexOf('const newMusicLibrary =')), context);
  vm.runInContext(source.slice(source.indexOf('function savedWeight()'), source.indexOf('function resetBirthdayDraft()')), context);
  vm.runInContext(source.slice(source.indexOf('function clearAccountDetails()'), source.indexOf('async function showAccountPlace()')), context);
  vm.runInContext(source.slice(source.indexOf('function dataAccountId()'), source.indexOf('function updateAccountDataView(')), context);
  vm.runInContext(source.match(/^const sessionBoards = .*;\nfunction boardKey\(playlist\) \{[\s\S]*?^\}/m)[0], context);
  context.videoPreference = videoPreference;
  vm.runInContext(source.match(/^const videos = .*;\nconst videoEnabled = .*;$/m)[0], context);
  vm.runInContext(resultsSource, context);
  for (const prefix of ['function syncWebcamInterruption(', 'function scheduleNextSong(', 'function prepareNextSong(', 'async function downloadRemainingSongs(']) {
    const start = source.indexOf(prefix);
    vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), context);
  }
  vm.runInContext(`${thumbnailBinding}\n${block}\n${tierLabelSource}\n${privacyBindingsSource}\nthis.probe = {syncKitTheme, themesView, selectThemeRow, bindRound5, showRound5, selectPlaylist, playlistView, previewChoices, previewRecipe, selectMode, selectPreviewLane, selectPreviewKnees, selectPreviewModifier, syncDifficulty, refreshRound5, leaveRound5, mountFlatGameplay, flatGameView, showFlatGameplay, flatGameCommand, syncBetween, syncFlatGameplay, stopHostedForNavigation, skipPreparingSong, exitActiveWorkout, refreshSongPreparation};`, context);
  vm.runInContext('calibrationUi.requestKey = calibrationConfigurationKey();', context);
  context.syncKitTheme = context.probe.syncKitTheme;
  if (storage) {
    Object.assign(context, {pickerStorage: () => storage, location: {search}, URLSearchParams, DEVICE_INPUT_KEY, modalPopup});
    Object.assign(context.vertical, {route:'setup', input:null});
    Object.assign(context.calibrationUi, {complete:false, enteredInput:null});
  }
  context.probe.bindRound5(menu);
  const part = (name) => [...kit.items].find((p) => p.name === name || p.key === name);
  return { context, menu, kit, calls, daily, snapshot, part };
}

function resultsFixture(xr = false, multiple = false) {
  const f = fixture(), c = f.context;
  c.menu.xr.active = xr;
  const map = { id: 'real-result', songName: 'Actual song', cover: null }, maps = [map, { id: 'next' }];
  c.state.lastResult = { purpose: 'play', map, playlist: { id: 'actual-list', name: 'Actual playlist', source: 'aerobeat-api', maps },
    total: multiple ? 2 : 1, score: 21, hits: 8, misses: 2, end: 'stopped',
    songs: [{ map, end: 'completed', score: 30, hits: 5, misses: 1 },
      { map: maps[1], end: 'stopped', score: 21, hits: 3, misses: 1 }] };
  c.myMusic = { onItem: () => false };
  c.playDownloaded = async (...args) => f.calls.push(['downloaded', ...args]);
  vm.runInContext(itemSource, c);
  return f;
}

test('Playlist Complete borrows song covers inside the Results route, before cache retirement', async () => {
  const f = resultsFixture(), c = f.context;
  const cover = { coverTexture: {} }, order = [];
  c.state.lastResult.workout = { songs: [{ coverUrl: 'song.png', coverVariants: { ktx256: 'song.ktx2' } }] };
  c.state.coverCache = { beginRoute() { order.push('begin'); return () => order.push('commit'); } };
  c.menuArtwork = (url, variants) => { order.push(variants.ktx256); return cover; };
  await c.showResults();
  assert.deepEqual(order, ['begin', 'song.ktx2', 'commit']);
  assert.equal(gameplayScreen(f, 'results').view.workout.songs[0].cover, cover);
});

test('actual Results mounts common route immediately, preserves real summary and routes existing replay/Test/Home policies', async () => {
  for (const xr of [false, true]) for (const multiple of [false, true]) {
    const f = resultsFixture(xr, multiple), c = f.context, r = c.state.lastResult;
    c.createFriendsController = () => ({ resultsLine: async () => 'Real friends result', homeCard: () => null, state: {} });
    await c.showResults();
    assert.equal(c.round5Host.route, 'results'); assert.equal(c.vertical.route, 'results');
    const screen = gameplayScreen(f, 'results');
    assert.equal(screen.view.title, multiple ? 'Actual playlist' : 'Actual song');
    assert.equal(screen.view.score, multiple ? 51 : 21); assert.equal(screen.view.end, 'stopped');
    assert.equal(screen.view.hits, 8); assert.equal(screen.view.misses, 2);
    assert.equal(screen.view.completedCount, 1); assert.equal(screen.view.total, multiple ? 2 : 1);
    assert.equal(screen.view.friendLine, multiple ? 'Real friends result' : null);
    assert.equal(f.calls.some(v => v[0] === 'place' && v[1] === 'results'), false);
    assert.equal(f.menu.screen.id, 'home', 'common route does not navigate native menu or replace world');
    screen.actions.again();
    let play = f.calls.findLast(v => v[0] === 'play');
    assert.equal(play[1], 'play'); assert.equal(play[2], r.playlist); assert.equal(play[3], r.map); assert.equal(play[4], xr);
    if (multiple) assert.equal(play[5], r.playlist.maps);
    screen.actions.test(); play = f.calls.findLast(v => v[0] === 'play'); assert.equal(play[1], 'visual_test'); assert.equal(play[3], r.map);
    r.purpose = 'visual_test'; screen.actions.again(); assert.equal(f.calls.findLast(v => v[0] === 'play')[1], 'visual_test');
    r.map.library = { collectionId: 'actual-collection', packageId: 'actual-package' };
    screen.actions.test(); assert.equal(f.calls.findLast(v => v[0] === 'downloaded')[1], r.map.library);
    screen.actions.home(); assert.equal(c.round5Host.route, 'home');
    const n = f.calls.filter(v => v[0] === 'play').length; screen.actions.again();
    assert.equal(f.calls.filter(v => v[0] === 'play').length, n, 'retired result action is inert');
    assert.equal(f.calls.some(v => v[0] === 'world'), false);
  }
});

// 1xlab: a playlist's theme (Winter) gives way to the athlete's own on leaving the playlist.
function withActualHomeTheme(c, current) {
  Object.assign(c, { resolveTheme, readAthleteThemeId, themeEquippable, currentThemeAwards: () => null, DEFAULT_THEME_ID: 'frutiger-aqua', currentThemeId: current });
  const start = source.indexOf('function resolveHomeTheme(');
  vm.runInContext(source.slice(start, source.indexOf('async function applyAthlete(', start)), c);
}
for (const xr of [false, true]) test(`1xlab: ${xr ? 'XR' : 'flat'} Playlist Complete Home restores the athlete theme; Play again keeps the playlist world`, async () => {
  const f = resultsFixture(xr, true), c = f.context;
  withActualHomeTheme(c, 'winter-holidays');
  c.createFriendsController = () => ({ resultsLine: async () => null, homeCard: () => null, state: {} });
  await c.showResults();
  const screen = gameplayScreen(f, 'results');
  screen.actions.again(); await flush();
  assert.equal(f.calls.some(v => v[0] === 'world'), false, 'Play again stays in the playlist theme');
  screen.actions.home(); await flush();
  assert.equal(c.round5Host.route, 'home');
  assert.deepEqual(f.calls.filter(v => v[0] === 'world'), [['world', 'frutiger-aqua']]);
  assert.equal(c.currentThemeId, 'frutiger-aqua');
});

test('1xlab: Preview Home and Back still restore the athlete theme from a playlist world', async () => {
  for (const action of ['home', 'back']) {
    const f = fixture(), c = f.context;
    withActualHomeTheme(c, 'winter-holidays');
    c.probe.selectPlaylist(f.daily);
    f.calls.findLast(v => v[0] === 'preview-v2-render')[2][action](); await flush();
    assert.equal(c.round5Host.route, 'home');
    assert.deepEqual(f.calls.filter(v => v[0] === 'world'), [['world', 'frutiger-aqua']], action);
  }
});

test('actual Results cannot expose legacy orb while waiting for friends or steal a newer route/run/menu', async () => {
  assert.doesNotMatch(resultsSource, /setPlace|goTo|leaveRound5/);
  assert.match(source.match(/sharedRoutes: \[([^\]]+)\]/)[1], /"results"/);
  for (const stale of ['route', 'result', 'menu', 'host']) {
    const f = resultsFixture(false, true), c = f.context; let resolve;
    c.createFriendsController = () => ({ resultsLine: () => new Promise(r => { resolve = r; }), homeCard: () => null, state: {} });
    const pending = c.showResults();
    assert.equal(c.round5Host.route, 'results', 'mounted BEFORE optional network yield');
    assert.equal(gameplayScreen(f, 'results').view.friendLine, null);
    if (stale === 'route') c.probe.showRound5('home');
    else if (stale === 'result') c.state.lastResult = { ...c.state.lastResult };
    else if (stale === 'menu') c.menu = { ...c.menu };
    else c.round5Host = { active: true, route: 'results', update() { throw new Error('stale friend response updated new host'); } };
    const updates = f.calls.filter(v => v[0] === 'results-v2-update').length;
    resolve('Late friends result'); await pending;
    assert.equal(f.calls.filter(v => v[0] === 'results-v2-update').length, updates);
  }
});

test('actual playlist theme applies for every tier, ignores unpaid cached overrides, and delegates same-session VR swapping', async () => {
  const start = source.indexOf('async function applyPlaylistTheme(');
  const implementation = source.slice(start, source.indexOf('\n}', start) + 2);
  for (const tier of [null, 'free', 'paid', 'admin']) for (const xr of [false, true])
    for (const themeId of ['new-years', null]) for (const on of [false, true]) {
      let current = 'winter-holidays'; const switches = [];
      const c = vm.createContext({ state:{athleteTier:tier}, menu:{xr:{active:false}},
        registry:{current:() => ({id:current}), get:() => ({})},
        switcher:{async show(id) { switches.push(id); current = id; }},
        isThemePickerTier, resolveTheme, readAthleteThemeId, readPlaylistThemeToggle,
        pickerStorage:() => ({getItem:key => key === 'aerobeat.playInPlaylistTheme' ? JSON.stringify({'music-free':on}) : null}),
        DEFAULT_THEME_ID:'frutiger-aqua',
        themeCatalog:JSON.parse(readFileSync(new URL('../src/integration/theme-catalog.json', import.meta.url),'utf8')) });
      vm.runInContext(implementation, c);
      await c.applyPlaylistTheme(Object.freeze({id:'music-free',themeId}), xr);
      const paid = isThemePickerTier(tier);
      const wanted = paid ? (themeId && on ? themeId : 'frutiger-aqua') : (themeId || 'winter-holidays');
      assert.equal(current, wanted);
      assert.deepEqual(switches, wanted !== 'winter-holidays' ? [wanted] : []);
      assert.equal(c.state.theme.themeId, wanted);
    }
});

test('effective paid tier is consistent for guest/free/paid/dev/admin, including an admin role with paid access off', () => {
  for (const [name, tier, roles, paid] of [
    ['guest', null, [], false], ['free', 'free', [], false], ['paid', 'paid', [], true],
    ['dev-free', 'free', ['dev'], false], ['dev-paid', 'paid', ['dev'], true],
    ['admin-on', 'admin', ['admin'], true], ['admin-off', 'free', ['admin'], false],
  ]) {
    const { context: c, daily, calls } = fixture();
    c.state.athleteTier = tier;
    c.auth.athlete = tier === null ? null : { tier, roles };
    c.probe.showRound5('home');
    assert.equal(c.primaryView().paid, paid, `${name}: Home entitlement`);
    c.probe.selectPlaylist(daily);
    assert.equal(c.primaryView().paid, paid, `${name}: Preview entitlement`);
    assert.equal(c.paidWorkoutAccess(), paid, `${name}: action eligibility agrees`);
    c.vertical.difficulty = 3; c.probe.syncDifficulty();
    assert.equal(calls.filter(call => call[0] === 'difficulty').at(-1)?.[2], paid, `${name}: native difficulty agrees`);
    assert.equal(c.vertical.difficulty, 3, `${name}: manual difficulty is free without granting paid access`);
    assert.equal(c.state.athleteTier, tier, `${name}: preserve authoritative tier`);
  }
});

test('guest and free music Play reaches the real run boundaries; Boxing and modifiers still require real paid tier', async () => {
  for (const tier of [null, 'free']) {
    const {context: c, daily, part, calls} = fixture();
    c.state.athleteTier = tier;
    c.probe.showRound5('home');
    for (const id of ['v2-nav-library', 'v2-nav-search']) {
      assert.equal(Boolean(part(id).locked), false);
      assert.equal(Boolean(part(id).disabled), false);
    }
    c.myMusic = { libraryItem: () => ({title:'My Music', sub:'Sign in'}) };
    c.isRemovedSong = song => Boolean(song.removed);
    c.removedSongItem = song => ({title:'Removed', removedSong:song});
    c.game.libraryView = {songs:[{songName:'Downloaded', collectionId:'saved', activePackageId:'package'}]};
    c.state.premium.archive = [daily];
    const libraryStart = source.indexOf('function libraryPlace(');
    vm.runInContext(source.slice(libraryStart, source.indexOf('\n}', libraryStart) + 2), c);
    const library = c.libraryPlace();
    assert.ok(library.items.some(item => item.collectionId === 'saved'));
    assert.ok(library.items.filter(item => item.action === 'premium').every(item => !item.locked));
    c.readPlaylistThemeToggle = () => false; // A previous paid override cannot disable a guest playlist theme.
    c.probe.selectPlaylist({...daily, themeId:'new-years'});
    assert.equal(c.round5Host.route, 'preview');
    assert.equal(Boolean(part('preview-workout-cta').locked), false);
    assert.equal(part('preview-theme').locked, true);
    assert.equal(c.primaryView().useTheme, true, 'defined playlist theme is truthfully On despite stale cached Off');
    part('preview-theme').onSelect(part('preview-theme'));
    assert.equal(calls.some(call => call[0] === 'theme-toggle'), false, 'unpaid theme action cannot write a toggle');
    part('preview-workout-cta').onSelect(part('preview-workout-cta'));
    assert.ok(calls.some(call => call[0] === 'play'), 'ordinary guest/free playlist Play is not a paywall');
    await c.probe.selectMode('boxing');
    assert.equal(c.game.lastGameplayRulesetId, 'flow_colliders_v1');
    await c.probe.selectPreviewModifier('noBombs', true);
    assert.equal(c.game.getWorkoutModifiersSnapshot().noBombs, false);

    c.createRunRecipe = createRunRecipe;
    c.closeCalibrationForPlay = async () => true;
    c.applyPlaylistTheme = async () => {};
    c.apiContent = { ...c.apiContent, playlistStarted() {} };
    const played = []; c.playSong = async run => played.push(run);
    for (const prefix of ['async function startRun(', 'async function playDownloaded(']) {
      const start = source.indexOf(prefix);
      vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
    }
    await c.startRun('play', daily, daily.maps[0], false);
    await c.playDownloaded({collectionId:'downloaded', packageId:'real-package', title:'Downloaded song'}, false);
    assert.equal(played.length, 2, 'both actual start functions admit baseline Flow');
    c.game.lastGameplayRulesetId = 'boxing_collider_v1';
    await c.startRun('play', daily, daily.maps[0], false);
    await c.playDownloaded({collectionId:'downloaded', packageId:'real-package', title:'Downloaded song'}, false);
    assert.equal(played.length, 2, 'stale paid mode cannot bypass either Play boundary');
    c.game.lastGameplayRulesetId = 'flow_colliders_v1';
    c.state.athleteTier = 'paid'; await c.probe.selectPreviewModifier('noBombs', true);
    c.state.athleteTier = tier;
    await c.startRun('play', daily, daily.maps[0], false);
    await c.playDownloaded({collectionId:'downloaded', packageId:'real-package', title:'Downloaded song'}, false);
    assert.equal(played.length, 4, 'withdraw stale paid modifiers and admit only the sanitized free baseline');
    assert.ok(played.slice(2).every(run => run.settings.modifiers.noBombs === true), 'free No bombs survives downgrade and Workout admission');
    c.state.athleteTier = 'paid';
    await c.playDownloaded({collectionId:'downloaded', packageId:'real-package', title:'Downloaded song'}, false);
    assert.equal(played.length, 5, 'paid baseline remains playable without resurrecting withdrawn preferences');
  }
});

test('actual free Workout applies Left/Right but ignores retired Seated through the normal host modifier port', async () => {
  for (const tier of [null, 'free']) for (const hand of ['left', 'right']) for (const seated of [false, true]) {
    const f = fixture(), c = f.context;
    c.state.athleteTier = tier;
    assert.equal(c.game.getWorkoutModifiersSnapshot().oneHanded, null);
    assert.equal(c.game.getWorkoutModifiersSnapshot().seated, false);
    c.probe.selectPreviewModifier('oneHanded', hand);
    c.probe.selectPreviewModifier('seated', seated);
    assert.equal(c.game.getWorkoutModifiersSnapshot().oneHanded, null, 'Preview is view-only');
    c.createRunRecipe = createRunRecipe; c.createSongPreparation = createSongPreparation;
    c.songChartChoice = songChartChoice;
    // Scheduling/download boundaries are outside this normal-Play modifier-port case.
    const scheduled = [], backgroundDownloads = [];
    c.scheduleNextSong = run => { scheduled.push(run); };
    c.downloadRemainingSongs = (run, via) => { backgroundDownloads.push({ run, via }); };
    c.closeCalibrationForPlay = async () => true; c.applyPlaylistTheme = async () => {};
    c.apiContent = { ...c.apiContent, playlistStarted() {} };
    c.nextSong = { clear() {}, start() {}, async take() { return { collectionId: 'real', packageId: 'selected' }; } };
    let applied;
    c.playLibrarySong = async () => { applied = c.game.getWorkoutModifiersSnapshot(); };
    for (const prefix of ['async function startRun(', 'async function playSong(']) {
      const start = source.indexOf(prefix); vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
    }
    c.showHosted = () => {}; c.refreshSongPreparation = () => {}; c.mountFlatGameplay = () => {};
    await c.startRun('play', f.daily, f.daily.maps[0], false);
    assert.equal(c.state.run.preparation, null, 'normal Play completes preparation rather than swallowing a failure');
    assert.equal(c.state.run.hostedStarted, true, 'normal Play reaches the hosted start');
    assert.equal(scheduled.length, 1); assert.equal(scheduled[0], c.state.run);
    assert.equal(backgroundDownloads.length, 1); assert.equal(backgroundDownloads[0].run, c.state.run);
    assert.equal(backgroundDownloads[0].via, 'playlist');
    assert.equal(applied?.oneHanded, hand, `${tier}: actual playSong applies chosen hand`);
    assert.equal(applied?.seated, false, `${tier}: actual playSong uses standard charts for retired Seated input`);
    assert.ok(Object.isFrozen(c.state.run.settings.modifiers));
    const captured = c.state.run.settings.modifiers;
    c.state.mode = 'menu'; c.probe.selectPreviewModifier('oneHanded', null);
    assert.equal(captured.oneHanded, hand, 'later Preview cannot mutate frozen Workout settings');
    assert.equal(f.calls.some(([key, text]) => key === 'say' && /Premium/.test(text)), false);
  }
});

test('actual host rejects every paid modifier in both directions for non-entitled tiers', async () => {
  for (const tier of [null, 'free', 'dev']) {
    const f = fixture(), c = f.context; c.state.athleteTier = tier; c.menu.xr.active = true;
    const before = JSON.stringify(c.vertical), native = c.game.getWorkoutModifiersSnapshot();
    for (const key of ['mirror', 'ghostNotes', 'noHop']) for (const value of [true, false]) c.probe.selectPreviewModifier(key, value);
    for (const value of [1.25, .75, 1]) c.probe.selectPreviewModifier('speed', value);
    for (const value of ['90', '360', 'off']) c.probe.selectPreviewLane(value);
    for (const value of [true, false]) c.probe.selectPreviewKnees(value);
    await c.probe.selectMode('boxing'); await c.probe.selectMode('mixed');
    assert.equal(JSON.stringify(c.vertical), before, `${tier}: no paid request writes preferences`);
    assert.deepEqual(c.game.getWorkoutModifiersSnapshot(), native);
    assert.equal(f.calls.filter(([key]) => key === 'say').length, 16, 'all remaining Pro directions fail at existing paid handler');
  }
});

test('paid/admin modifier controls remain deferred and native active-run lock wins over stale Preview lock', async () => {
  for (const tier of ['paid', 'admin']) {
    const f = fixture(), c = f.context; c.state.athleteTier = tier; c.menu.xr.active = true;
    c.probe.selectPlaylist(f.daily);
    for (const key of ['noObstacles', 'noBombs', 'mirror', 'ghostNotes', 'noHop', 'earlySpawn']) for (const value of [true, false]) {
      c.probe.selectPreviewModifier(key, value); assert.equal(c.primaryView().modifiers[key], value);
    }
    for (const value of [1.25, .75, 1]) { c.probe.selectPreviewModifier('speed', value); assert.equal(c.primaryView().modifiers.speed, value); }
    for (const value of ['90', '360', 'off']) { c.probe.selectPreviewLane(value); assert.equal(c.probe.previewChoices().lane, value); }
    for (const value of [true, false]) { c.probe.selectPreviewKnees(value); assert.equal(c.probe.previewChoices().knees, value); }
    assert.equal(f.calls.filter(([key]) => key === 'modifiers').length, 0, 'Preview does no native application');
    const read = c.game.getWorkoutModifiersSnapshot; c.game.getWorkoutModifiersSnapshot = () => ({ ...read(), locked: true });
    c.vertical.previewModifiers.locked = false;
    const before = JSON.stringify(c.vertical);
    c.probe.selectPreviewModifier('oneHanded', 'left'); c.probe.selectPreviewModifier('seated', true);
    c.probe.selectPreviewModifier('mirror', true); c.probe.selectPreviewModifier('ghostNotes', true); c.probe.selectPreviewLane('90'); c.probe.selectPreviewKnees(true); await c.probe.selectMode('boxing');
    assert.equal(JSON.stringify(c.vertical), before, 'every handler respects the actual native lock');
    c.probe.selectPlaylist(f.daily); assert.equal(c.primaryView().modifiers.locked, true);
  }
});

test('actual Ghost Preview row publishes native/effective state and genuine Pro lock across Flow and Mixed',async()=>{
  for(const tier of [null,'free','dev','paid','admin'])for(const mode of ['flow','mixed']){
    const f=fixture(),c=f.context;c.state.athleteTier=tier;c.vertical.previewMode=mode;
    await c.game.setWorkoutModifiers({ghostNotes:true});c.probe.selectPlaylist(f.daily);
    const row=c.primaryView().model.modifiers.find(choice=>choice.id==='ghostNotes'),paid=['paid','admin'].includes(tier);
    assert.equal(row.label,'Ghost Notes');assert.equal(Object.hasOwn(row,'kind'),false);assert.equal(row.selected,paid);assert.equal(row.locked,!paid);
    assert.equal(c.game.getWorkoutModifiersSnapshot().ghostNotes,true,'view/downgrade never rewrites live native state');
    if(paid){c.probe.selectPreviewModifier('ghostNotes',false);assert.equal(c.primaryView().model.modifiers.find(choice=>choice.id==='ghostNotes').selected,false);}
    const read=c.game.getWorkoutModifiersSnapshot;c.game.getWorkoutModifiersSnapshot=()=>({...read(),locked:true});
    assert.equal(c.primaryView().model.modifiers.find(choice=>choice.id==='ghostNotes').disabled,true);
  }
});
test('actual paid Ghost Workout applies and freezes existing native presentation choice only at normal Play',async()=>{
  for(const tier of ['paid','admin']){
    const f=fixture(),c=f.context;c.state.athleteTier=tier;c.probe.selectPreviewModifier('ghostNotes',true);
    assert.equal(c.game.getWorkoutModifiersSnapshot().ghostNotes,false,'Preview stays deferred');
    c.createRunRecipe=createRunRecipe;c.createSongPreparation=createSongPreparation;c.closeCalibrationForPlay=async()=>true;c.applyPlaylistTheme=async()=>{};
    c.apiContent={...c.apiContent,playlistStarted(){}};c.nextSong={clear(){},start(){},async take(){return{collectionId:'real',packageId:'selected'};}};
    let applied;c.playLibrarySong=async()=>{applied=c.game.getWorkoutModifiersSnapshot();};
    for(const prefix of ['async function startRun(','async function playSong(']){const start=source.indexOf(prefix);vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),c);}
    c.showHosted=()=>{};c.refreshSongPreparation=()=>{};c.mountFlatGameplay=()=>{};
    await c.startRun('play',f.daily,f.daily.maps[0],false);
    clearTimeout(c.state.run.nextSongTimer);
    assert.equal(c.state.run.hostedStarted, true);
    assert.equal(applied?.ghostNotes,true);
    const captured=c.state.run.settings.modifiers;assert.ok(Object.isFrozen(captured));c.state.mode='menu';c.probe.selectPreviewModifier('ghostNotes',false);
    assert.equal(captured.ghostNotes,true);assert.equal(c.game.getWorkoutModifiersSnapshot().ghostNotes,true);
  }
});

test('actual auth tier reset clears stale paid preferences without changing active native state or free accessibility', () => {
  const f = fixture(), c = f.context;
  c.vertical.previewModifiers = { oneHanded: 'right', seated: true, mirror: true, speed: 1.25, noBombs: true, noObstacles: true, ghostNotes: true };
  c.vertical.previewLane = '360'; c.vertical.previewKnees = true;
  c.getGameSetupSnapshot().kneeStrikesEnabled = true;
  const read = c.game.getWorkoutModifiersSnapshot; c.game.getWorkoutModifiersSnapshot = () => ({ ...read(), locked: true });
  const localBefore = c.calibrationProfile.metrics(), nativeBefore = c.calibrationUi.native;
  c.auth.tier = 'free'; c.game.setDevMode = () => {}; c.applyCaptureAccount = () => new Promise(() => {});
  let disposed = false;
  c.myMusic = { owner: 'previous', dispose() { disposed = true; } };
  c.musicIdentity = () => 'current';
  c.newMusicLibrary = () => ({ owner: c.musicIdentity() });
  const start = source.indexOf('async function applyAthlete(');
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
  void c.applyAthlete();
  assert.equal(disposed, true);
  assert.equal(c.myMusic.owner, 'current');
  assert.equal(c.vertical.previewLane, 'off'); assert.equal(c.vertical.previewKnees, false);
  assert.equal(c.vertical.previewModifiers.mirror, false); assert.equal(c.vertical.previewModifiers.speed, 1);
  assert.equal(c.vertical.previewModifiers.noBombs, true, 'No bombs remains free across tier changes'); assert.equal(c.vertical.previewModifiers.ghostNotes, false);
  assert.equal(c.vertical.previewModifiers.oneHanded, 'right'); assert.equal(c.previewModifiers().seated, false, 'stale Seated never reaches effective choices even while native state is locked');
  assert.equal(c.getGameSetupSnapshot().kneeStrikesEnabled, true, 'auth cannot rewrite active native setup');
  assert.deepEqual(c.calibrationProfile.metrics(), localBefore); assert.equal(c.calibrationUi.native, nativeBefore);
  assert.equal(c.calibrationUi.complete, true, 'auth tier changes must not reset completed local calibration');
  c.state.athleteTier = 'paid'; c.probe.selectPlaylist(f.daily);
  assert.equal(c.primaryView().modifiers.mirror, false, 'paid login does not resurrect withdrawn preferences');
});

test('preview binds both actual current theme identities to the original standalone thumbnails', () => {
  const { context: c, daily } = fixture();
  assert.equal(thumbnailImports.length, 2);
  for (const [id, name, variable, sha] of [
    ['frutiger-aqua','Frutiger Aqua','round5AquaPreview','798be7bb09f78347031723071b2c655e9ddcfe9e06c88d2ac717b1f59a5d6ad4'],
    ['frutiger-aero','Frutiger Aero','round5AeroPreview','b29183b40ed81df948b31b6242359f27cdfb9dc32dfa4cb58fe7db6c6772e012'],
  ]) {
    c.currentThemeId = id;
    const image = { width: 640, height: 360 }, url = c[variable];
    assert.match(url, new RegExp(`round5-${id}\\.jpg$`));
    assert.equal(createHash('sha256').update(readFileSync(new URL(url))).digest('hex'), sha, 'approved810 standalone JPG bytes, not a golden crop');
    c.covers.set(url, image);
    const view = c.probe.playlistView(daily);
    assert.equal(view.themeName, name); assert.equal(view.themeImage, image);
    assert.equal(daily.themeId, undefined, 'no source playlist mutation or fabricated theme assignment');
    assert.equal(view.songs[0].title, 'Real song');
  }
  c.currentThemeId = 'frutiger-aero';
  assert.equal(c.probe.playlistView({ ...daily, themeId: 'frutiger-aqua' }).themeName, 'Frutiger Aqua', 'an actual playlist theme retains precedence');
});

test('actual Root Preview supplies nullable theme/save capabilities to the public presenter without prepared readiness', () => {
  const f = fixture(), c = f.context;
  c.probe.selectPlaylist(f.daily);
  assert.equal(c.round5Host.route, 'preview');
  assert.equal(c.vertical.error, '');
  const view = c.primaryView();
  assert.equal(view.model.theme, null, 'a current world is not a playlist theme assignment');
  assert.equal(view.model.playlist.saved, false, 'Guest Bookmark opens account without claiming a save');
  assert.equal(view.model.playlist.songs[0].id, f.daily.maps[0].id);
  assert.equal(view.model.playlist.songs[0].title, f.daily.maps[0].songName);
  assert.equal(view.model.start.enabled, true, 'Workout admission is not native chart readiness');
  assert.ok(f.part('preview-workout-cta'));
  assert.equal(f.part('preview-theme'), undefined);
  assert.equal(f.calls.some(row => row[0] === 'play'), false, 'background preparation is not Play');
});

test('private downloads explain why there is no Share link on both Preview panels', () => {
  const { context: c, daily } = fixture();
  c.probe.selectPlaylist({ ...daily, source: 'library' });
  const { playlist } = c.primaryView().model;
  assert.match(playlist.description, /No public link to share/);
  assert.equal(playlist.songs[0].description, playlist.description);
});

test('Guest Preview Bookmark uses the account destination only for the active selection', () => {
  const { context: c, daily, calls } = fixture();
  let visits = 0;
  c.showAccountPlace = () => visits++;
  c.probe.selectPlaylist(daily);
  const actions = () => calls.findLast(row => row[0] === 'preview-v2-render')[2].previewActions;
  const guest = actions();
  guest.setSaved('other', true);
  assert.equal(visits, 0);
  guest.setSaved(daily.id, true);
  assert.equal(visits, 1);
  c.auth.athlete = { friends: { handle: 'ActualAthlete#1234' } };
  guest.setSaved(daily.id, true);
  assert.equal(visits, 1);
  c.probe.selectPlaylist(daily);
  assert.equal(actions().setSaved, undefined);
  assert.equal(c.primaryView().model.playlist.saved, null);
});

test('Signed-in Preview Bookmark survives a fresh host, stays private and can be removed', () => {
  const values = new Map();
  function open(athleteId) {
    const { context: c, daily, part } = fixture();
    c.pickerStorage = () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) });
    c.auth.athlete = { athleteId };
    c.probe.selectPlaylist(daily);
    const button = part('preview-bookmark');
    assert.equal(button.disabled, false);
    return { c, daily, toggle: () => button.onSelect(button), saved: () => c.primaryView().model.playlist.saved,
      bookmarks: () => Array.from(c.libraryView('library').libraryFeeds.bookmarks, p => p.id) };
  }
  const first = open('one');
  assert.equal(first.saved(), false);
  first.toggle();
  assert.equal(first.saved(), true);
  assert.deepEqual(first.bookmarks(), [first.daily.id]);
  first.c.auth.athlete = { athleteId: 'two' };
  first.toggle(); // Stale action must not write to either account.
  assert.equal(open('two').saved(), false);
  const fresh = open('one');
  assert.equal(fresh.saved(), true);
  fresh.toggle();
  assert.deepEqual(fresh.bookmarks(), []);
  assert.equal(open('one').saved(), false);
});

test('8ok2: a signed-in Preview Bookmark the account refuses is undone with the existing message', async () => {
  const values = new Map();
  const { context: c, daily, part, calls } = fixture();
  c.pickerStorage = () => ({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) });
  const sent = [];
  c.bookmarkSync = createBookmarkSync({ storage: () => c.pickerStorage(), owner: () => c.auth.athlete?.athleteId, request: async (path, options) => {
    sent.push([path, options?.method]); throw Object.assign(new Error('HTTP 503'), { status: 503 }); } });
  c.auth.athlete = { athleteId: 'one' };
  c.probe.selectPlaylist(daily);
  const button = part('preview-bookmark');
  button.onSelect(button);
  assert.equal(c.primaryView().model.playlist.saved, true, 'shown at once');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(sent, [[`/v1/me/bookmarks/${daily.id}`, 'PUT']]);
  assert.equal(c.primaryView().model.playlist.saved, false);
  assert.equal(values.size, 0);
  assert.deepEqual(calls.filter(([kind]) => kind === 'say').map(([, text]) => text), ["Couldn't update this bookmark. Please try again."]);
});

test('Preview host delegates Issue without overlaying legacy account/utility chrome', () => {
  const { context: c, daily, part, calls } = fixture();
  c.auth.athlete = { friends: { handle: 'ActualAthlete#1234' } }; c.probe.selectPlaylist(daily);
  assert.equal(part('preview-report').disabled, false);
  assert.deepEqual(c.primaryView().model.playlist.reportOptions, ISSUE_CHOICES);
  assert.equal(part('playlist-issue'), undefined);
  for (const key of ['account-chip','strip-fullscreen','strip-settings']) assert.equal(part(key),undefined);
  assert.equal(calls.some(call=>call[0]==='popup'),false);
  const { reportPlaylist } = calls.findLast(row => row[0] === 'preview-v2-render')[2].previewActions;
  reportPlaylist('wrong', 'broken');
  reportPlaylist(daily.id, 'unknown');
  // Song Issue (5x2lj) opens the same form, scoped to only that song.
  const song = c.primaryView().model.playlist.songs[0];
  assert.deepEqual(song.reportOptions, ISSUE_CHOICES);
  const { reportSong } = calls.findLast(row => row[0] === 'preview-v2-render')[2].previewActions;
  reportSong('missing', 'broken');
  assert.equal(calls.some(call => call[0] === 'popup'), false);
  reportSong(song.id, 'broken');
  const form = new URL(calls.filter(call => call[0] === 'popup').at(-1)[1]);
  assert.equal(form.searchParams.get('category'), 'broken');
  assert.equal(form.searchParams.getAll('songKey').length <= 1, true);
  calls.splice(0, calls.length, ...calls.filter(call => call[0] !== 'popup'));
  c.vertical.busy = true;
  reportPlaylist(daily.id, 'broken');
  c.vertical.busy = false;
  c.probe.showRound5('home');
  reportPlaylist(daily.id, 'broken');
  assert.equal(calls.some(call => call[0] === 'popup'), false);
});

test('real Preview preserves default-Off and explicit paid knee choices through every mode/lane without fabricated readiness', async()=>{
  const f=fixture(),c=f.context;c.probe.selectPlaylist(f.daily);
  assert.equal(c.probe.previewChoices().knees,false);
  assert.equal(JSON.stringify(c.probe.previewRecipe()),JSON.stringify({musicalVariants:{profile:'selected-v1',mode:'flow',lane:'off',knees:false}}));
  c.probe.selectPreviewKnees(true);
  assert.equal(c.probe.previewChoices().knees,true,'paid user explicitly enables canonical knees');
  c.probe.selectPreviewLane('90');assert.equal(c.probe.previewChoices().lane,'off','webcam cannot turn away');
  c.menu.xr.active=true;c.probe.selectPreviewKnees(false);
  for(const mode of ['flow','boxing','mixed'])for(const lane of ['off','90','360']){
    await c.probe.selectMode(mode);c.probe.selectPreviewLane(lane);
    assert.deepEqual({...c.probe.previewChoices()},{mode,lane,knees:false});
    assert.equal(JSON.stringify(c.probe.previewRecipe()),JSON.stringify({musicalVariants:{profile:'selected-v1',mode,lane,knees:false}}),'exact approved selector, not six unrelated runtime modifiers');
    if(mode==='mixed'||lane!=='off'){
      const before=f.calls.filter(v=>v[0]==='play').length;
      f.part('preview-workout-cta').onSelect(f.part('preview-workout-cta'));
      const starts=f.calls.filter(v=>v[0]==='play');
      assert.equal(starts.length,before+1,'supported paid XR choice reaches the existing run starter');
      assert.equal(starts.at(-1)[1],'play');assert.equal(starts.at(-1)[2],f.daily);
      assert.equal(starts.at(-1)[3],f.daily.maps[0]);assert.equal(starts.at(-1)[4],true);
      // This host double proves admission, not chart readiness. The real selected
      // API/package/native composition is covered in integration-next-song-recipe.
    }
  }
  c.menu.xr.active=false;
  const beforeExit=f.calls.filter(v=>v[0]==='play').length;
  f.part('preview-workout-cta').onSelect(f.part('preview-workout-cta'));
  assert.equal(f.calls.filter(v=>v[0]==='play').length,beforeExit,'stale lane choice cannot start after XR exit');
  assert.ok(f.calls.filter(v=>v[0]==='axes').every(v=>['flow_colliders_v1','boxing_collider_v1'].includes(v[1])));
  assert.equal(f.snapshot.untouched,'existing setup');
});

test('real Preview modifier requests preserve native fields as deferred choices without changing readiness',async()=>{
  const f=fixture(),c=f.context;c.probe.selectPlaylist(f.daily);
  await c.probe.selectPreviewModifier('noObstacles',true);
  await c.probe.selectPreviewModifier('noBombs',true);
  await c.probe.selectPreviewModifier('oneHanded','right');
  await c.probe.selectPreviewModifier('seated',true);
  assert.deepEqual({...c.primaryView().modifiers},{seated:false,oneHanded:'right',speed:1,mirror:false,noObstacles:true,noBombs:true,ghostNotes:false,noHop:false,earlySpawn:'off',beatEffects:true,locked:false});
  assert.equal(c.game.getWorkoutModifiersSnapshot().seated,false);
  assert.equal(f.snapshot.obstaclesEnabled,true);assert.equal(f.snapshot.untouched,'existing setup');
  assert.equal(f.calls.filter(v=>v[0]==='modifiers').length,0);
  assert.equal(f.calls.some(v=>v[0]==='play'||v[0]==='camera'),false);
});

test('actual loaded Preview mode/modifier/difficulty callbacks never await native work or replace its CTA',async()=>{
  const f=fixture(),c=f.context;let actions;
  const render=c.renderPreviewV2;
  c.renderPreviewV2=(kit,view,callbacks)=>{actions=callbacks;return render(kit,view,callbacks);};
  for(const failure of ['deferred','rejected']){
    let nativeCalls=0;
    c.game.selectGameplayAxes=c.game.setWorkoutModifiers=()=>{nativeCalls++;return failure==='deferred'?new Promise(()=>{}):Promise.reject(new Error('native preparation unavailable'));};
    c.probe.selectPlaylist(f.daily);
    const cta=f.part('preview-workout-cta'),screen=c.round5Host.kit,clears=f.kit.clears;
    for(const mode of ['flow','boxing','flow']){
      await actions.selectMode(mode);
      actions.setModifier('mirror',true);actions.setModifier('mirror',false);
      actions.setDifficulty(3);actions.setUseTheme(false);
      assert.equal(c.primaryView().mode,mode);assert.equal(c.primaryView().loading,false);
      assert.equal(c.primaryView().playDisabled,false);assert.equal(c.vertical.busy,false);
      assert.equal(f.part('preview-workout-cta'),cta);assert.equal(c.round5Host.kit,screen);assert.equal(f.kit.clears,clears);
      assert.equal(c.vertical.playlist,f.daily);assert.equal(nativeCalls,0);
    }
    assert.equal(f.calls.filter(call=>call[0]==='play').length,0);
  }
});

for(const warm of ['deferred','rejected','stale'])test(`Workout snapshots latest view and starts a fresh correct request despite ${warm} old prefetch`,async()=>{
  const f=fixture(),c=f.context;let actions,entered;
  const render=c.renderPreviewV2;
  c.renderPreviewV2=(kit,view,callbacks)=>{actions=callbacks;return render(kit,view,callbacks);};
  c.probe.selectPlaylist(f.daily);
  const requests=[],started=new Promise(resolve=>{entered=resolve;});
  c.nextSong=createNextSongPreparation(async(map,via,options,run)=>{
    requests.push({map,run,background:options.background});
    if(options.background && run===old){entered();if(warm==='rejected')throw new Error('old warm failed');if(warm==='deferred')return new Promise(()=>{});}
    return {collectionId:'source-boundary-only',packageId:'source-boundary-only'};
  });
  const old={recipe:createRunRecipe({mode:'boxing',lane:'off',knees:false})};
  c.nextSong.start(old,f.daily.maps[0],'playlist');await started;
  for(const mode of ['flow','boxing','flow'])await actions.selectMode(mode);
  actions.setModifier('mirror',true);actions.setDifficulty(4);
  c.createRunRecipe=createRunRecipe;c.closeCalibrationForPlay=async()=>true;c.applyPlaylistTheme=async()=>{};c.apiContent={...c.apiContent,playlistStarted(){}};
  const played=[];c.playSong=async run=>{played.push(run);await c.nextSong.take(run,run.map,'playlist');};
  const start=source.indexOf('async function startRun(');
  vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),c);
  actions.play();
  actions.selectMode('boxing');actions.setModifier('mirror',false);actions.setDifficulty(1);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(played.length,1);const run=played[0];
  assert.equal(run.recipe.musicalVariants.mode,'flow');assert.equal(run.recipe.musicalVariants.knees,false);
  assert.equal(run.settings.modifiers.mirror,true);assert.equal(run.settings.difficulty,4);
  assert.ok(Object.isFrozen(run.recipe));assert.ok(Object.isFrozen(run.settings.modifiers));
  const fresh=requests.filter(request=>!request.background);
  assert.equal(fresh.length,1);assert.equal(fresh[0].run,run);assert.equal(fresh[0].map,f.daily.maps[0]);
  assert.equal(c.vertical.playlist,f.daily);assert.equal(c.vertical.busy,false);
  c.nextSong.clear();
});

test('Settings hides Family and limits Friends to eligible athletes and verified services', async () => {
  for (const ageBand of [null, 'child', 'teen', 'adult']) {
    const f = fixture(), c = f.context;
    let reads = 0;
    if (ageBand) c.auth.athlete = { athleteId: 'owner', ageRequired: false, friends: { ageBand } };
    c.auth.api.friends = { async list() { reads++; return { friends: [{ athleteId: 'other', handle: 'Sam' }], incoming: [] }; } };
    c.probe.showRound5('settings');
    assert.equal(f.part('v2-settings-family'), undefined);
    const friends = f.part('v2-settings-friends');
    if (!['teen', 'adult'].includes(ageBand)) {
      assert.equal(friends, undefined);
      assert.equal(reads, 0);
      continue;
    }
    assert.ok(friends, ageBand);
    friends.onSelect(friends);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(c.round5Host.route, 'settings-friends');
    assert.equal(reads, 1);
    for (const key of ['friends', 'requests', 'card-other']) assert.ok(f.part(`social-${key}`), key);
    for (const key of ['add', 'show', 'scan', 'sent']) assert.equal(f.part(`social-${key}`), undefined);
    c.probe.showRound5('settings');
    assert.equal(f.part('social-card-other'), undefined);
  }
});

function signedPhone(t) {
  const f = fixture(), c = f.context;
  const viewport = { width: 412, height: 810 };
  Object.defineProperties(f.kit, {
    metrics: { get: () => menuMetrics(f.menu, undefined, viewport) },
    layout: { get: () => menuLayout(f.menu, { viewport }) },
  });
  Object.assign(c, { renderDestinationV2, renderIconV2, renderSettingsAchievementsV2, readSettingsAchievements });
  c.auth.athlete = { athleteId: 'owner', ageRequired: false, friends: { ageBand: 'adult' } };
  c.auth.signedIn = true;
  t.after(() => c.round5Host.dispose());
  return { ...f, click(name) { const p = f.part(name); assert.ok(p, name); p.onSelect(p); },
    rotate() { Object.assign(viewport, { width: 810, height: 412 }); c.framingRefresh(); } };
}

for (const outcome of ['save', 'back', 'offline', 'changed account']) test(`Add Song checks the account pledge: ${outcome}`, async t => {
  const f = signedPhone(t), c = f.context;
  f.kit.batch = build => build();
  c.setup = {};
  c.myMusic = { state: {}, subscribe(fn) { fn({ songs: [{ sha: 'failed', state: 'failed', title: 'Previous upload' }] }); }, refresh() {}, closeOverlay() {} };
  const start = source.indexOf('function showRightsSetup(');
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
  let saved = false;
  c.auth.api.request = async (path, options) => {
    if (path === '/v1/me/rights') {
      assert.equal(options.method, 'PUT'); assert.equal(options.body.accepted, true); saved = true;
    } else assert.equal(path, '/v1/music');
    return { status: outcome === 'offline' ? 503 : 200, body: { rightsAcceptedAt: saved ? 'accepted' : null } };
  };
  const flush = () => new Promise(resolve => setImmediate(resolve));
  c.probe.showRound5('create', { openUpload: true });
  if (outcome === 'changed account') c.auth.athlete = { athleteId: 'other' };
  await flush();
  assert.ok(!f.part('upload-link'));
  if (outcome === 'offline' || outcome === 'changed account') { assert.equal(c.round5Host.route, 'create'); return; }
  assert.equal(c.round5Host.route, 'rights', JSON.stringify(f.calls.slice(-2)));
  assert.ok(!f.part('ob-tracker'));
  if (outcome === 'back') f.click('back');
  else { f.click('rights-checkbox'); f.click('rights-continue'); }
  await flush();
  assert.equal(c.round5Host.route, 'create');
  assert.equal(saved, outcome === 'save');
  assert.equal(Boolean(f.part('upload-link')), saved);
  assert.equal(c.auth.signedIn, true);
  if (saved) {
    f.click('upload-close');
    await flush();
    assert.ok(!f.part('upload-link'));
    assert.ok(f.part('create-retry-0'), 'Close returns to upload history with Retry');
  }
});

test('Create reframing retains the open upload and typed link', async t => {
  const f = signedPhone(t), c = f.context;
  f.kit.batch = build => build();
  let entry;
  c.createTextEntry = () => ({ requestQuery(options) { entry = options; } });
  c.myMusic = { state: {}, subscribe() {}, refresh() {}, closeOverlay() {} };
  c.auth.api.request = async path => { assert.equal(path, '/v1/music'); return { status: 200, body: { rightsAcceptedAt: 'accepted' } }; };
  c.probe.showRound5('create', { openUpload: true });
  await new Promise(resolve => setImmediate(resolve));
  const screen = c.round5Host.screen;
  assert.ok(f.part('upload-link'), JSON.stringify(f.calls.slice(-2)));
  f.click('upload-link');
  entry.onSubmit('https://example.test/song');
  f.rotate();
  f.click('upload-link');
  assert.equal(entry.value, 'https://example.test/song');
  assert.equal(c.round5Host.screen, screen);
});

test('Achievements reframing retains Earned and loaded awards', async t => {
  const f = signedPhone(t), c = f.context;
  c.auth.api.request = async () => ({ status: 200, body: { achievements: [
    { id: 'won', name: 'Won', earnedAt: '2026-12-01' }, { id: 'locked', name: 'Locked' },
  ] } });
  c.probe.showRound5('achievements');
  await new Promise(resolve => setImmediate(resolve));
  const screen = c.round5Host.screen;
  f.click('settings-achievements-tab-categories');
  f.click('achievement-categories-1');
  assert.ok(f.part('settings-achievements-won') && !f.part('settings-achievements-locked'));
  f.rotate();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(f.part('settings-achievements-won') && !f.part('settings-achievements-locked'));
  assert.equal(c.round5Host.screen, screen);
});

test('Icon reframing retains List instead of reopening Grid', t => {
  const f = signedPhone(t), c = f.context;
  c.probe.showRound5('icon');
  const screen = c.round5Host.screen;
  f.click('icon-tab-list');
  assert.ok(f.part('icon-category-0'));
  f.rotate();
  assert.ok(f.part('icon-category-0'));
  assert.equal(c.round5Host.screen, screen);
});

test('Friends reframing retains Requests and both mounted lists', async () => {
  const f = fixture(), c = f.context;
  c.auth.athlete = { athleteId: 'owner', ageRequired: false, friends: { ageBand: 'adult' } };
  c.auth.api.friends = { async list() { return { friends: [], incoming: [{ athleteId: 'other', handle: 'Sam' }] }; } };
  c.probe.showRound5('settings-friends');
  await new Promise(resolve => setImmediate(resolve));
  const requests = f.part('social-requests');
  requests.onSelect(requests);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(f.part('social-card-other'));
  const settings = c.round5Host.screen;
  c.framingRefresh();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(f.part('social-card-other'), 'incoming request survives rotation');
  assert.equal(c.round5Host.screen, settings);
  c.auth.athlete = { ...c.auth.athlete, athleteId: 'new-owner' };
  c.framingRefresh();
  assert.notEqual(c.round5Host.screen, settings);
  c.probe.showRound5('friends');
  const list = c.round5Host.screen;
  c.framingRefresh();
  assert.equal(c.round5Host.screen, list);
});

test('shared Settings root has no host footer or Back in flat and XR', () => {
  for (const xr of [false, true]) {
    const f = fixture(), c = f.context;
    c.menu.xr.active = xr;
    c.probe.showRound5('settings');
    const panel = f.part('v2-settings');
    assert.ok(panel && !panel.hidden, `public settings body present for xr=${xr}`);
    assert.equal(panel.onSelect, undefined);
    assert.equal(f.calls.findLast(row=>row[0]==='settings-v2-render')[1].versionText, undefined);
    assert.equal(f.part('v2-utility-back'), undefined);
    c.probe.showRound5('home');
    assert.equal(panel.alive, false); assert.equal(f.part('v2-settings'), undefined);
    assert.equal(c.menu.hiddenCalls.length, 0);
  }
});

test('production host suppresses only stock, restores legacy and disposes subscriptions once', () => {
  const menu = menuFixture(), kit = kitFixture(menu);
  const host = createRound5Host({ menu, pc: {}, makeKit: () => kit });
  const build = () => ({ parts: [], reveal() {}, remove() {}, update() {} });
  host.show('home', build); menu.tick();
  assert.equal(menu.stock.root.enabled, false); assert.equal(menu.stock.handle.disabled, true);
  assert.equal(menu.extra.disabled, false); assert.deepEqual(menu.hiddenCalls, []);
  host.suspend(); host.suspend();
  assert.equal(menu.stock.root.enabled, true); assert.equal(menu.stock.handle.disabled, false);
  host.show('preview', build); menu.destroy(); host.dispose();
  assert.equal(kit.disposals, 1); assert.equal(menu.updates.size, 0); assert.equal(menu.destroyListeners.size, 0);
});

test('post-native-setup Home → preview → Options never starts; only explicit Play starts', () => {
  const f = fixture(), { context: c, part, calls } = f;
  // First-run and fresh native Continue gates belong to the actual calibration
  // hook suite. Camera permission/decoded video cannot establish calibration.
  assert.equal(c.calibrationProfile.inputMode(), 'webcam');
  assert.equal(c.camera.video.readyState, 0);
  assert.equal(c.round5Host.route, 'home');
  const daily = part('v2-card-0-0'); daily.onSelect(daily);
  assert.equal(c.round5Host.route, 'preview');
  calls.findLast(row => row[0] === 'preview-v2-render')[2].options();
  assert.equal(c.round5Host.route, 'options'); part('opt-difficulty-1').onSelect(part('opt-difficulty-1'));
  assert.equal(c.vertical.difficulty, 1); part('opt-obstaclesOff').onSelect(part('opt-obstaclesOff'));
  assert.equal(f.snapshot.obstaclesEnabled, true); assert.equal(c.primaryView().obstaclesOff,true); assert.equal(f.snapshot.untouched, 'existing setup');
  assert.equal(part('opt-oneHanded').disabled, true);
  assert.equal(part('opt-seated'), undefined, 'retired Seated has no Options target');
  assert.equal(calls.filter(([k]) => k === 'play').length, 0);
  part('opt-done').onSelect(part('opt-done')); part('preview-workout-cta').onSelect(part('preview-workout-cta'));
  const run = calls.find(([k]) => k === 'play');
  assert.equal(run[1], 'play'); assert.equal(run[2], f.daily); assert.equal(run[3], f.daily.maps[0]); assert.equal(run[5], f.daily.maps);
  assert.deepEqual(f.menu.hiddenCalls, [], 'no hidden production input');
});

test('native preview Issue opens only the chosen canonical website form and preserves its world/selection', () => {
  const { context: c, part, calls, daily, menu, kit } = fixture();
  Object.assign(daily.maps[0], { provider: 'beatsaver', mapId: 'ABC' });
  c.probe.selectPlaylist(daily);
  const select = key => part(key).onSelect(part(key), { source: 'native' });
  select('preview-report');
  assert.equal(calls.some(([key]) => key === 'popup'), false);
  for (const category of ['offensive', 'broken', 'copyright', 'other']) {
    select(`preview-report-option-${category}`);
    const popup = calls.filter(([key]) => key === 'popup').at(-1);
    const url = new URL(popup[1]);
    assert.equal(url.origin, 'https://www.aerobeat-workouts.com');
    assert.equal(url.pathname, category === 'copyright' ? '/help/copyright/' : '/help/report/');
    assert.equal(url.searchParams.get('category'), category);
    assert.equal(url.searchParams.get('playlistId'), daily.id);
    assert.equal(url.searchParams.get('playlistSource'), 'aerobeat');
    assert.deepEqual(url.searchParams.getAll('songKey'), ['beatsaver:abc']);
    assert.deepEqual(popup.slice(2), ['_blank', 'noopener,noreferrer']);
    assert.equal(c.round5Host.route, 'preview');
  }
  select('preview-overlay-close');
  assert.equal(calls.filter(([key]) => key === 'popup').length, 4);
  assert.equal(c.round5Host.route, 'preview'); assert.equal(c.round5Host.kit, kit);
  assert.equal(c.vertical.playlist, daily); assert.deepEqual(menu.hiddenCalls, []);
  assert.equal(calls.some(([key]) => key === 'play'), false);
});

test('real Host song-center Play/Stop publishes media acknowledgement without changing prepared ownership; pending Close and leaving stop it', async t => {
  const f=fixture(),c=f.context;let release,musicChanged;
  class Media extends EventTarget { paused=true;plays=0;currentTime=0;pause(){this.paused=true;}removeAttribute(){this.src='';}load(){}play(){this.plays++;this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve();} }
  const media=new Media(),gain={gain:{value:1},connect(){},disconnect(){}},context={destination:{},resume:async()=>{},close:async()=>{},createGain:()=>gain,createMediaElementSource:()=>({connect(){},disconnect(){}})};
  // Positive source dB belongs to existing hosted package audio, not BeatSaver's published preview.
  const map={id:'upload:preview-source',provider:'upload',mapId:'preview-source',songName:'Preview source',cover:null};
  const {bundle}=await serverFinalFixture();bundle.audioManifest.source.provider='upload';bundle.audioManifest.source.mapId=map.mapId;bundle.audioManifest.edits.gainDb=6;
  const api={getJson:async path=>({status:200,body:path.endsWith('/package')?bundle:{url:'https://owned.example/existing.ogg?signature=test'}})};
  const source=await resolveSongAudioPreview(map,{paid:true,api});assert.equal(source.gainDb,6);assert.equal(source.maximumSeconds,10);
  c.songAudioPreviewAvailable=songAudioPreviewAvailable;c.subscribeAudioMix=listener=>{musicChanged=listener;return()=>{};};
  c.createSongAudioPreview=options=>createSongAudioPreview({...options,createMedia:()=>media,createContext:()=>context});
  c.apiContent.previewAudioSource=(selected,paid)=>{assert.equal(selected.provider,'upload');assert.equal(selected.mapId,map.mapId);assert.equal(paid,true);return new Promise(resolve=>{release=resolve;});};
  c.probe.selectPlaylist({...f.daily,id:'preview-only',maps:[map]});c.vertical.previewPreparation=null;
  t.after(()=>c.vertical.songAudioPreview?.dispose());
  f.part(`preview-song-${map.id}`).onSelect(f.part(`preview-song-${map.id}`),{source:'native'});
  const actual=f.part('preview-song-preview');actual.onSelect(actual,{source:'native'});
  assert.equal(c.vertical.songAudioPreview.snapshot().playing,false);
  assert.equal(actual.disabled,false,'known pending/unavailable audio retains native hover');assert.equal(actual.selectionDisabled,true);
  const pendingOwner=c.vertical.songAudioPreview.snapshot();actual.onSelect(actual,{source:'native'});
  assert.deepEqual(c.vertical.songAudioPreview.snapshot(),pendingOwner,'hoverable pending Preview cannot start a second action');
  assert.equal(c.vertical.previewPreparation,null);
  release(source);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(c.vertical.songAudioPreview.snapshot().playing,true);assert.equal(f.part('preview-song-preview'),actual);assert.equal(actual.disabled,false);
  assert.equal(vm.runInContext('primaryView().model.playlist.songs[0].audioPreview.playing',c),true);
  assert.equal(gain.gain.value,c.getAudioMixSnapshot().musicVolume*10**(6/20));assert.equal(c.vertical.previewPreparation,null,'audio acknowledgement cannot start or change prepared work');
  assert.equal(media.crossOrigin,'anonymous');assert.equal(media.volume,1,'hosted source dB uses Web Audio, not a second media volume multiplier');
  c.setAudioMixSnapshot({musicVolume:.75});musicChanged(c.getAudioMixSnapshot());
  assert.equal(gain.gain.value,.75*10**(6/20));assert.ok(gain.gain.value>1,'live hosted gain must not clamp positive source dB');
  actual.onSelect(actual,{source:'native'});assert.equal(media.paused,true);assert.equal(c.vertical.songAudioPreview.snapshot().playing,false);
  actual.onSelect(actual,{source:'native'});f.part('preview-song-close').onSelect(f.part('preview-song-close'),{source:'native'});
  release(source);await new Promise(resolve=>setImmediate(resolve));assert.equal(media.plays,1,'pending Close must prevent a late native play call');
  c.apiContent.previewAudioSource=async()=>source;
  f.part(`preview-song-${map.id}`).onSelect(f.part(`preview-song-${map.id}`),{source:'native'});
  f.part('preview-song-preview').onSelect(f.part('preview-song-preview'),{source:'native'});await new Promise(resolve=>setImmediate(resolve));
  c.probe.leaveRound5();assert.equal(media.paused,true);assert.equal(c.vertical.songAudioPreview.snapshot().playing,false);
});

test('manual difficulty is free for every tier; public options preserve native IDs on refresh', () => {
  const { context: c, part, calls } = fixture(); c.probe.selectPlaylist(c.content.playlistOfTheDay);
  calls.findLast(row => row[0] === 'preview-v2-render')[2].options();
  const id = part('opt-difficulty-1').id; part('opt-difficulty-1').onSelect(part('opt-difficulty-1'));
  assert.equal(part('opt-difficulty-1').id, id);
  for (const tier of [null, 'free', 'paid', 'admin']) {
    c.state.athleteTier = tier; c.vertical.difficulty = 'auto'; c.probe.refreshRound5();
    assert.equal(part('opt-difficulty-5').locked, false);
    part('opt-difficulty-5').onSelect(part('opt-difficulty-5'));
    assert.equal(c.vertical.difficulty, 5, `${tier}: manual difficulty selection is free`);
    assert.equal(part('opt-difficulty-5').disabled, true, 'selected public option is disabled');
    assert.equal(part('opt-oneHanded').disabled, true);
    assert.equal(part('opt-difficulty-1').id, id, 'entitlement refresh preserves native target identity');
  }
  // Account-profile binding now precedes the existing reset; the synchronous
  // tier normalizer above and the playSong guard below retain their coverage.
  assert.match(source, /async function applyAthlete\(\) \{\s*(?:\/\/[^\n]*\n\s*)*const accountSetup = [^\n]+;\s*vertical.songAudioPreview\?\.stop\(\);\s*clearPreviewPreparation\(\);\s*vertical.previewAuthGeneration = [^\n]+;\s*state.athleteTier = auth.tier;\s*(?:\/\/[^\n]*\n\s*)*syncGameWeight\(\);\s*if \(auth.athlete\?\.athleteId\) try \{ pickerStorage\(\)\?\.setItem\(LAST_ACCOUNT_KEY, auth.athlete.athleteId\); \} catch \{[^\n]*\}\s*void checkOffline\(\);\s*completion.reset\(musicIdentity\(\)\);\s*if \(historyRoutes.includes\(vertical.route\) && !auth.athlete\?\.ageRequired\) completion.ensure\(musicIdentity\(\)\);\s*syncBookmarks\(\);\s*if \(vertical.lastWorkout && vertical.lastWorkout.owner !== musicIdentity\(\)\) \{[\s\S]*?\n  \}\s*accountChoices\(\);\s*if \(myMusic.owner !== musicIdentity\(\)\) \{\s*myMusic.dispose\(\);\s*myMusic = newMusicLibrary\(\);[\s\S]*?\n  \}\s*if \(!paidWorkoutAccess\(\)\) \{ previewChoices\(\); previewModifiers\(\); \}\s*vertical.progress = undefined; vertical.progressMine = null;\s*syncDifficulty\(\);/);
  assert.match(source, /if \(run.settings\) game.setAthleteDifficulty\(run.settings.songEdits\?\.get\(run.map\)\?\.difficulty \?\? run.settings.difficulty, \{ paid: paidWorkoutAccess\(\) \}\);/);
});

test('native Library stays host-owned and Library/results Back re-enter production Home without another world', () => {
  const { context: c, menu, part, kit, calls } = fixture();
  c.myMusic={libraryItem:()=>({title:'My Music',sub:'Sign in'})};c.game.libraryView={songs:[]};
  const start=source.indexOf('function libraryPlace(');vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),c);
  // Host-intent spy only; actual pinned Library artwork/parts run in navigation-recovery.test.
  c.renderLibraryV2=(owner,view,actions)=>{calls.push(['library-render',view,actions]);
    const parts=[owner.add({key:'library-body'}),owner.add({key:'library-back',onSelect:actions.back})];
    return{parts,reveal(){},update(){},remove(){for(const p of parts)owner.remove(p);}};};
  c.probe.showRound5('home'); part('v2-nav-library').onSelect();
  assert.equal(c.round5Host.active,true);assert.equal(c.round5Host.route,'library');assert.equal(c.vertical.route,'library');
  assert.equal(menu.screen.id,'home','Library never enters the disabled stock renderer');menu.tick();
  assert.equal(c.round5Host.route,'library','native tick must not replace the actual Library');
  const library=calls.findLast(call=>call[0]==='library-render')[1];
  assert.equal(library.libraryState.filter,'recent');
  assert.deepEqual(Object.keys(library.libraryFeeds).sort(), ['bookmarks', 'your-workouts']);
  assert.deepEqual([library.deviceRecent.length, library.libraryFeeds.bookmarks.length, library.libraryFeeds['your-workouts'].length], [0, 0, 0]);
  const actions=calls.findLast(call=>call[0]==='library-render')[2];
  const saved={query:'artist',filter:'daily',row:3};
  actions.rememberLibrary(saved);
  c.probe.showRound5('home');part('v2-nav-library').onSelect();
  assert.equal(calls.findLast(call=>call[0]==='library-render')[1].libraryState,saved);
  part('library-back').onSelect();menu.tick();assert.equal(c.round5Host.route,'home');
  c.probe.leaveRound5(); menu.goTo({ id: 'results' }); menu.tick();
  menu.goTo({ id: 'home' }); menu.tick(); assert.equal(c.round5Host.route, 'home');
  assert.equal(c.round5Host.kit, kit); assert.equal(menu.extra.disabled, false);
  assert.equal(calls.some(call=>call[0]==='world'),false,'navigation preserves the same world');
});

test('guest Account uses genuine existing hosted auth and XR device entry', async () => {
  const { context: c, part, calls } = fixture(); c.probe.showRound5('account');
  part('account-signin').onSelect(part('account-signin'),'click'); await Promise.resolve(); assert.ok(calls.some(([k]) => k === 'sign-in'));
  c.menu.xr.active = true; part('account-signin').onSelect(part('account-signin'),'click'); assert.ok(calls.some(([k]) => k === 'device'));
});

test('host dispatch updates the same actual public onboarding adapter and disposes it on route exit', () => {
  const { context: c, part, calls } = fixture();
  const a = { action() {}, cancel() {} }, v = { month: 1, day: null, year: 2000 };
  c.probe.showRound5('birthday', v, a); const id = part('month').id;
  assert.equal(calls.filter(call => call[0] === 'onboarding-render' && call[1] === 'birthday').length, 1);
  c.probe.showRound5('birthday', { ...v, month: 2 }, a); assert.equal(part('month').id, id);
  assert.equal(calls.filter(call => call[0] === 'onboarding-update').at(-1)[2].month, 2);
  assert.equal(calls.filter(call => call[0] === 'onboarding-remove').length, 0);
  c.probe.showRound5('home'); assert.equal(calls.filter(call => call[0] === 'onboarding-remove').length, 1);
  c.probe.showRound5('birthday', v, a); assert.notEqual(part('month').id, id);
});

test('Demo menu uses the Latest banner after loader entry and exit changes', () => {
  for (const exit of [false, true]) {
    const {context:c} = fixture();
    c.probe.showRound5('home');
    const link = {textContent:'2D VR emulator', href:'?vr=emulate'};
    const banner = new EventTarget();
    let version;
    banner.querySelector = selector => selector === 'a' && link;
    banner.prepend = button => { assert.equal(version, undefined); version = button; };
    c.document = {readyState:'interactive', createElement:() => ({style:{}}),
      querySelector:selector => selector === '#aerobeat-latest-banner' && banner};
    const urls = [];
    c.window = Object.assign(new EventTarget(), {location:{assign:url => urls.push(url)}});
    c.window.addEventListener('DOMContentLoaded', () => {
      if (exit) Object.assign(link, {textContent:'Exit 2D VR emulator', href:'/latest/'});
    });
    c.bindLatestBanner();
    assert.equal(version, undefined);
    c.window.dispatchEvent(new Event('DOMContentLoaded'));
    c.window.dispatchEvent(new Event('load'));
    assert.equal(version.textContent, 'Version 0.1.3 (build b9c341d6)');
    assert.match(version.style.cssText, /pointer-events:auto/);
    c.modalPopup = (_, options) => {
      assert.equal(options.rows[1].label, exit ? 'Exit 2D VR emulator' : 'Enter 2D VR emulator');
      options.onSelect('emulator');
    };
    assert.equal(banner.dispatchEvent(new Event('click', {cancelable:true})), false);
    assert.deepEqual(urls, [exit ? '/latest/' : '?vr=emulate']);
  }
});

test('Demo menu retains emulator and forgets only input across reload', () => {
  const {context:c, part} = fixture();
  const data = new Map([['calibration', 'saved'], [DEVICE_INPUT_KEY, '"vr"']]);
  const storage = {getItem:key => data.get(key), removeItem:key => data.delete(key)};
  Object.assign(c, {modalPopup, DEVICE_INPUT_KEY, pickerStorage:() => storage});
  let launches = 0, reloads = 0;
  c.window.location = {assign:href => { assert.equal(href, '?vr=emulate'); launches++; }, reload:() => reloads++};
  c.probe.showRound5('home');
  for (const action of ['emulator', 'setup']) {
    const event = new Event('click', {cancelable:true});
    c.openDemoMenu(event, 'Enter 2D VR emulator', '?vr=emulate');
    assert.ok(event.defaultPrevented);
    const button = part(`demo-menu-${action}`);
    button.onSelect(button, 'click');
    if (action === 'emulator') assert.ok(data.has(DEVICE_INPUT_KEY));
  }
  assert.equal(launches, 1);
  assert.equal(reloads, 1);
  assert.deepEqual([...data], [['calibration', 'saved']]);
  assert.equal(createCalibrationProfile({storage, native:{}}).inputMode(), null);
});

for (const mode of ['mouse', 'touch']) test(`${mode} enters Home directly and admits Preview, catalog and downloaded workouts without calibration`, async () => {
  const data = new Map([['theme','winter'], ['calibration','saved']]);
  const storage = {getItem:key => data.get(key), setItem:(key,value) => data.set(key,value), removeItem:key => data.delete(key)};
  const {context:c, calls, part, daily} = fixture({storage});
  Object.assign(c.calibrationUi, {complete:false, enteredInput:null, requestKey:null, native:null, returning:false});
  c.arDevice = {kind: () => mode === 'touch' ? 'handheld' : 'desktop'};
  c.showMenuToast = (_, text) => assert.fail(text);
  c.modalPopup = () => assert.fail('mouse workout notice must not block browsing');
  const press = name => {
    assert.ok(part(name), `${name}: ${calls.findLast(([key]) => key === 'say')?.[1]}`);
    part(name).onSelect(part(name), 'click');
  };
  c.probe.showRound5('setup');
  press('setup-mouse');
  assert.equal(c.vertical.pointerMode, mode);
  assert.equal(c.round5Host.route, 'home');
  assert.equal(c.calibrationUi.complete, false);
  assert.equal(c.calibrationProfile.inputMode(), 'webcam', 'remembered device remains untouched');
  assert.equal(calls.some(([key,value]) => key === 'webcam-capture' && value), false);
  c.vertical.playlist = daily;
  c.probe.showRound5('preview'); press('preview-workout-cta');
  assert.ok(calls.some(([key]) => key === 'play'), 'Preview starts a workout');
  const played = [];
  c.createRunRecipe = createRunRecipe;
  c.applyPlaylistTheme = async () => {};
  c.apiContent = { ...c.apiContent, playlistStarted() {} };
  c.playSong = async run => played.push(run.settings.modifiers.oneHanded);
  for (const prefix of ['async function closeCalibrationForPlay(', 'async function startRun(', 'async function playDownloaded(']) {
    const start = source.indexOf(prefix);
    vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
  }
  await c.startRun('play', daily, daily.maps[0], false);
  await c.playDownloaded({collectionId:'downloaded', packageId:'package', title:'Song'}, false);
  const hand = mode === 'mouse' ? 'right' : null;
  assert.deepEqual(played, [hand, hand]);
  assert.equal(c.round5Host.route, 'preview');
  assert.equal(data.has('aerobeat.mouseMenu.v1'), false);
  data.set('aerobeat.mouseMenu.v1', '1'); // Existing browsers may still have the old flag.
  const fresh = fixture({storage});
  assert.equal(fresh.context.round5Host.route, 'setup');
  assert.equal(fresh.context.vertical.input, null);
  data.delete('aerobeat.mouseMenu.v1');
  assert.equal(fresh.calls.some(([key,value]) => key === 'webcam-capture' && value), false);
  assert.equal(fixture({storage, search:'?vr=emulate'}).context.round5Host.route, 'setup');
  fresh.context.window.location = {reload() {}};
  fresh.context.openDemoMenu(new Event('click'), 'Enter 2D VR emulator', '?vr=emulate');
  const back = fresh.part('demo-menu-setup');
  back.onSelect(back, 'click');
  assert.deepEqual([...data], [['theme','winter'], ['calibration','saved']]);
  assert.equal(fixture({storage}).context.round5Host.route, 'setup');
  assert.equal(c.round5Host.route, 'preview');
  assert.equal(c.state.mode, 'menu');
  c.probe.showRound5('home'); assert.equal(c.round5Host.route, 'home');
});

test('mouse hand stays session-only and other saved input preferences survive comfort edits', () => {
  const {context:c} = fixture();
  const values = new Map();
  c.pickerStorage = () => ({getItem:key => values.get(key), setItem:(key,value) => values.set(key,value)});
  c.state.athleteTier = 'paid';
  c.vertical.previewModifiers = {oneHanded:null, mirror:true};
  c.vertical.pointerMode = 'mouse';
  c.probe.selectPreviewModifier('oneHanded', 'left');
  c.probe.selectPreviewModifier('oneHanded', null);
  c.probe.selectPreviewModifier('noBombs', true);
  assert.equal(c.previewModifiers().oneHanded, 'left');
  assert.equal(c.previewModifiers().mirror, false);
  const saved = c.readPreviewChoices().modifiers;
  assert.equal(saved.oneHanded, null);
  assert.equal(saved.mirror, true);
  assert.equal(saved.noBombs, true);
});

test('host passes the selected pointer mode only to flat play', async () => {
  const {context:c} = fixture();
  const start = source.indexOf('async function playLibrarySong(');
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), c);
  c.applyRunAuthoredSelection = async () => {};
  c.songBoard = () => null;
  const received = [];
  c.game.playInHosted = (_, __, options) => received.push(options.pointerMode);
  c.game.playInHostedVr = (_, __, options) => received.push(options.pointerMode);
  for (const [pointerMode, xr] of [['mouse', false], ['touch', false], [undefined, false], [null, true]]) {
    c.vertical.pointerMode = pointerMode;
    await c.playLibrarySong({purpose:'play', playlist:{}, xr}, {}, {onProgress() {}}, () => {});
  }
  assert.deepEqual(received, ['mouse', 'touch', null, undefined]);
});

test('host binds all six public onboarding routes to actual actions without manufacturing native readiness', () => {
  const { context: c, calls } = fixture();
  const actions = { action() {}, cancel() {}, back() {}, pick() {}, more() {}, toggle() {}, save() {} };
  const view = { month: 1, day: null, year: 2000, names: ['Existing#1234'], checked: false };
  const expected = { setup: ['selectInput', 'signIn', 'switchAccount'], 'setup-webcam': ['allowCamera', 'retry', 'back', 'continue'],
    'setup-vr': ['enterVr', 'back'], birthday: ['action', 'cancel'], handle: ['pick', 'more', 'cancel'], rights: ['toggle', 'save', 'back'] };
  for (const route of ONBOARDING_V2_ROUTES) {
    c.probe.showRound5(route, view, actions);
    const rendered = calls.filter(call => call[0] === 'onboarding-render' && call[1] === route).at(-1);
    assert.ok(rendered, `actual host dispatches ${route} to the public binding`);
    assert.notEqual(rendered[2].firstRun, true, 'post-native host fixture is not first-run artwork evidence');
    for (const name of expected[route]) assert.equal(typeof rendered[3][name], 'function', `${route}.${name}`);
  }
  c.probe.showRound5('setup');
  const setup = calls.filter(call => call[0] === 'onboarding-render' && call[1] === 'setup').at(-1);
  setup[3].selectInput('vr');
  assert.equal(c.calibrationProfile.inputMode(), 'webcam'); assert.equal(c.calibrationUi.complete, true);
  assert.equal(c.round5Host.route, 'setup');
  assert.ok(calls.some(call => call[0] === 'say' && call[1].includes('Refresh this page')),'post-entry input swap is refused');
  assert.equal(calls.some(call => call[0] === 'play'), false, 'input choice cannot manufacture gameplay readiness');
});

test('returning Webcam selection requires a fresh measured T pose despite compatible saved geometry', async () => {
  const { context: c, calls } = fixture({ storage: new Map() });
  const saved = c.calibrationProfile.metrics().profiles.webcam;
  assert.equal(c.calibrationProfile.setup({ activeHand: c.game.getWorkoutModifiersSnapshot().oneHanded }).needsCalibration, false);
  c.chooseCalibrationInput('webcam');
  await flush();
  const request = calls.findLast(row => row[0] === 'body-calibration')[1];
  assert.equal(request.source, 'webcam');
  assert.equal('profile' in request, false);
  assert.equal(calls.findLast(row => row[0] === 'webcam-capture')[1], true);
  assert.equal(c.round5Host.route, 'setup-webcam');
  const pending = calls.findLast(row => row[0] === 'onboarding-render' && row[1] === 'setup-webcam');
  assert.equal(pending[2].continueEnabled, false);
  pending[3].continue();
  assert.equal(c.round5Host.route, 'setup-webcam');

  const measured = { ...saved, shoulderWidthWorldUnits: 1.3 };
  c.game.getBodyCalibrationSnapshot = () => ({ source: 'webcam', status: 'measured', fresh: true,
    tracking: true, calibrationId: 'new-pose', measuredProfile: measured });
  c.game.captureBodyMetrics = () => measured;
  let now = Date.now();
  c.Date = class extends Date { static now() { return now; } };
  c.pollCalibrationSetup();
  await flush();
  assert.deepEqual(c.calibrationProfile.metrics().profiles.webcam, measured);
  now += 934;
  c.pollCalibrationSetup();
  assert.equal(c.round5Host.route, 'setup-webcam');
  now += 66; // Next eligible poll, exactly one second after measurement.
  c.pollCalibrationSetup();
  await flush();
  assert.equal(c.round5Host.route, 'home');
});

test('actual VR host exposes truthful progress and keeps genuinely saved geometry ready after arms lower', async () => {
  const {context:c}=fixture();c.menu.xr.active=true;c.calibrationProfile.setInputMode('vr');c.calibrationUi.enteredInput='vr';
  const measured={version:1,units:'metres',armSpanM:1.6,shoulderHeightM:1.45,eyeToShoulderM:.25,spanMeasurement:'both'};
  await c.calibrationProfile.saveMeasured({schemaVersion:1,profiles:{xr:measured}},{calibrationMethod:'measured_t_pose'});
  const saved=c.calibrationProfile.metrics(),view=()=>vm.runInContext('vrSetupView()',c);
  const lowered=Object.freeze({source:'xr',status:'pending',fresh:false,tracking:false,progress:.4});c.calibrationUi.native=lowered;
  assert.equal(view().progress,.4);assert.equal(view().continueEnabled,true,'durable geometry is independent of current tracking');
  assert.equal(c.calibrationUi.native,lowered);assert.equal(lowered.tracking,false,'view must not fabricate tracking');
  c.calibrationUi.busy=true;assert.equal(view().continueEnabled,false);c.calibrationUi.busy=false;
  assert.deepEqual(c.calibrationProfile.metrics(),saved,'view never replaces stored geometry');
  c.calibrationProfile.clearMode('xr');assert.equal(view().continueEnabled,false,'explicit current-mode clear removes saved readiness');
  c.calibrationUi.native=null;assert.equal(view().continueEnabled,false);assert.equal(view().progress,null);
});

test('onboarding host view and actual Continue retain completed local geometry without pretending lost tracking is live', () => {
  const { context: c, calls } = fixture(), saved = c.calibrationProfile.metrics();
  const pending = Object.freeze({ source: 'webcam', status: 'pending', fresh: false, tracking: false, calibrationId: null, measuredProfile: null });
  // Existing public boundary only: geometry was previously restored, but the
  // current frame is no longer fresh. No native method/helper grants readiness.
  c.game.getBodyCalibrationSnapshot = () => pending; c.calibrationUi.native = pending;
  c.probe.showRound5('setup-webcam');
  const rendered = calls.filter(call => call[0] === 'onboarding-render' && call[1] === 'setup-webcam').at(-1);
  assert.ok(rendered); assert.equal(rendered[2].continueEnabled, true);
  rendered[3].continue();
  assert.equal(c.round5Host.route, 'home'); assert.equal(c.calibrationUi.complete, true);
  assert.equal(pending.fresh, false); assert.equal(pending.tracking, false);
  assert.deepEqual(c.calibrationProfile.metrics(), saved); assert.equal(calls.some(call => call[0] === 'play'), false);
});

test('Workout calories include live completion once; only song end credits the same athlete', async () => {
  const f = fixture(), c = f.context, run = runFixture(f, true);
  const values = new Map();
  c.pickerStorage = () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
  c.auth.athlete = { athleteId: 'one', ageRequired: false, friends: { ageBand: 'adult' } };
  c.auth.api = { friends: { async me() { return { ageBand: 'adult' }; } } };
  c.game.sessionInputKind = 'xr';
  run.calorieOwner = 'one';
  run.queue.push({ id: 'second' }, { id: 'third' }); // nxvov: a non-final song keeps its Up Next dwell
  run.songs.push({ index: 0, map: run.map, end: 'completed', caloriesEstimate: 2.45 });
  run.position = 1; run.map = run.queue[1];
  c.probe.mountFlatGameplay(run);
  const completed = { session: { purpose: 'play', state: 'completed' }, scorePartitions: [{ hits: 30 }] };
  for (let i = 0; i < 2; i++) {
    c.probe.syncFlatGameplay(completed);
    assert.equal(c.flatUi.view.caloriesEstimate, 5);
    assert.equal(values.size, 0);
  }
  c.CustomEvent = CustomEvent; c.dispatchEvent = () => {}; c.game.setAthleteApi = () => {};
  vm.runInContext(source.slice(source.indexOf('function songEnded(run,'), source.indexOf('// Flat and VR: hosted teardown')), c);
  const summary = activity.songActivity(completed.session, 'xr', completed.scorePartitions[0]);
  c.songEnded(run, 'completed', summary); c.songEnded(run, 'stopped', summary);
  assert.equal(run.songs.length, 2);
  assert.equal(activity.calorieTotal(c.pickerStorage(), 'one'), 2);
  c.auth.athlete.athleteId = 'two';
  c.songEnded({ ...run, songEnding: null, songs: [] }, 'stopped', summary);
  assert.equal(activity.calorieTotal(c.pickerStorage(), 'one'), 2);
  assert.equal(activity.calorieTotal(c.pickerStorage(), 'two'), undefined);
  c.auth.athlete.athleteId = 'one'; c.state.mode = 'menu'; c.state.run = null;
  vm.runInContext(source.slice(source.indexOf('async function showAccountPlace()'), source.indexOf('function saveAccountJson(')), c);
  await c.showAccountPlace();
  assert.equal(f.calls.findLast(v => v[0] === 'account-v2-update')[1].progress.estimatedCalories, 2);
});

test('Workout totals survive preparation failure, retry, countdown and native completion dwell', () => {
  const f = fixture(), c = f.context, run = runFixture(f, true);
  run.queue.push({ id: 'second' }, { id: 'third' }, { id: 'fourth' }); // nxvov: non-final dwell
  run.songs.push({ index: 0, map: run.map, end: 'completed', hits: 7, timelinePositionMs: 90000 },
    { index: 1, map: run.queue[1], end: 'completed', hits: 12, timelinePositionMs: 120000 });
  run.position = 2; run.map = run.queue[2];
  for (const status of ['error', 'loading']) {
    run.preparation = { status, dirty: true };
    c.probe.refreshSongPreparation();
    assert.equal(c.flatUi.view.minutesSoFar, 3.5); assert.equal(c.flatUi.view.hitsSoFar, 19);
  }
  run.preparation = null;
  c.game.graph = { gameplay: { getSnapshot: () => ({ session: { state: 'countdown' }, countdown: { value: 3 } }) } };
  c.probe.mountFlatGameplay(run);
  assert.equal(c.flatUi.view.remainingSec, 3);
  assert.equal(c.flatUi.view.minutesSoFar, 3.5); assert.equal(c.flatUi.view.hitsSoFar, 19);
  c.probe.syncFlatGameplay({ session: { state: 'completed', timelinePositionMs: 60000 }, scorePartitions: [{ hits: 5 }] });
  assert.equal(c.flatUi.view.minutesSoFar, 4.5); assert.equal(c.flatUi.view.hitsSoFar, 24);
  assert.equal(run.songs.length, 2);
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} incoming subscription keeps outgoing result, native cancel/fresh three, lifetime and sole gameplay owner`, async () => {
  const f = fixture(), c = f.context; const run = runFixture(f, xr);
  const next = { id: 'next-real', songName: 'Incoming', artist: 'Incoming artist' };
  run.queue.push(next); run.songs.push({ map: run.map, end: 'completed', score: 987, hits: 7, misses: 1, maxCombo: 5 }); run.position = 1; run.map = next;
  let listener, subscriptions = 0, disposals = 0;
  const snapshot = (state, value, timestampMs = 0) => ({ session: { state }, countdown: { state: value === 3 ? 'three' : value === 1 ? 'one' : 'cancelled', value, timestampMs } });
  c.game.graph = { gameplay: { getSnapshot: () => snapshot('countdown', 3), subscribe(fn) { subscriptions++; listener = fn; fn(snapshot('countdown', 3)); return () => { disposals++; }; } } };
  f.menu.tick(); c.probe.mountFlatGameplay(run);
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(c.flatUi.view.score, 987);
  assert.equal(c.game.hostedXrHudVisible, false, 'only mounted XR Between replaces the native HUD');
  assert.equal(c.flatUi.view.lastSong.title, 'Real song'); assert.equal(c.flatUi.view.nextSong.title, 'Incoming');
  assert.equal(c.flatUi.view.minutesSoFar, undefined); assert.equal(c.flatUi.view.hitsSoFar, 7); assert.equal(c.flatUi.view.caloriesEstimate, undefined);
  const screen = gameplayScreen(f, 'between');
  for (let i = 0; i < 20; i++) { listener(snapshot('countdown', 3, i)); f.menu.tick(); }
  assert.equal(subscriptions, 1); assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(gameplayScreen(f, 'between'), screen);
  listener(snapshot('countdown', 1)); assert.equal(c.flatUi.view.remainingSec, 1);
  let pauses = 0, resumes = 0;
  c.game.pause = async (reason) => { pauses++; assert.equal(reason, 'round5_pause'); return { services: { gameplay: snapshot('paused_manual', null) } }; };
  c.game.resume = async () => { resumes++; return { services: { gameplay: snapshot('countdown', 3) } }; };
  await c.probe.flatGameCommand('pause');
  assert.equal(c.round5Host.route, 'paused'); assert.equal(c.flatUi.view.remainingSec, undefined);
  assert.equal(c.game.hostedXrHudVisible, false, 'Pause does not hand presentation back while the card remains');
  await c.probe.flatGameCommand('resume');
  assert.equal(pauses, 1); assert.equal(resumes, 1); assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(c.flatUi.view.countdownPaused, false);
  assert.equal(c.game.hostedXrHudVisible, false, 'Resume countdown keeps the same host presentation owner');
  assert.equal(c.flatUi.view.xr, xr); assert.equal(c.flatUi.view.outgoingSummary, run.songs[0]);
  assert.equal(run.position, 1); assert.equal(run.map, next);
  assert.equal(screen.removed, 1, 'Pause retires the prior Between once');
  assert.equal(c.flatUi.view.nextReady, false, 'native countdown is not a public Start-now capability');
  assert.equal(c.flatUi.view.progressPercent, undefined);
  listener(snapshot('playing', null)); assert.equal(c.round5Host.route, 'playing');
  assert.equal(c.game.hostedXrHudVisible, false, 'shared Playing replaces the native bitmap HUD in both modes');
  assert.equal(screen.removed, 1);
  listener(snapshot('countdown', 3)); assert.equal(c.round5Host.route, 'between', 'every genuine native countdown remains visible without advancing the song');
  assert.equal(f.menu.hidden, false); assert.equal(f.menu.stock.root.enabled, false); assert.equal(f.menu.stock.handle.disabled, true);
  listener(snapshot('paused_manual', null)); f.menu.tick();
  assert.equal(c.round5Host.route, 'paused'); assert.equal(c.game.hostedXrHudVisible, false);
  assert.equal(typeof gameplayActions(f, 'paused').resume, 'function');
  const reads = f.calls.filter((p) => p[0] === 'snapshot').length;
  for (let i = 0; i < 20; i++) { listener(snapshot('paused_manual', null)); f.menu.tick(); }
  assert.equal(f.calls.filter((p) => p[0] === 'snapshot').length, reads, 'no per-frame full snapshots');
  listener(snapshot('countdown', 3));
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.game.hostedXrHudVisible, false);
  c.round5Host.dispose(); assert.equal(disposals, 1);
  f.menu.destroy(); assert.equal(disposals, 1); listener(snapshot('countdown', 1)); assert.equal(c.round5Host.active, false);
});

for (const phase of ['playing', 'between', 'paused']) for (const cleanup of ['leave', 'dispose', 'menu-destroy', 'invalid-run']) test(`mounted XR ${phase} returns native HUD ownership on ${cleanup}`, () => {
  const f = fixture(), c = f.context, run = runFixture(f, true);
  if (phase === 'between') {
    const next = { id: 'next-real', songName: 'Incoming' };
    run.queue.push(next); run.songs.push({ map: run.map, end: 'completed' }); run.position = 1; run.map = next;
    c.flatUi.session = { session: { state: 'countdown' }, countdown: { state: 'three', value: 3 } };
    c.probe.mountFlatGameplay(run);
  } else if (phase === 'paused') c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  assert.equal(c.round5Host.route, phase); assert.equal(c.game.hostedXrHudVisible, false);
  if (cleanup === 'leave') c.probe.leaveRound5();
  if (cleanup === 'dispose') c.round5Host.dispose();
  if (cleanup === 'menu-destroy') f.menu.destroy();
  if (cleanup === 'invalid-run') { c.state.run = null; f.menu.tick(); }
  assert.equal(c.round5Host.active, false); assert.equal(c.game.hostedXrHudVisible, true);
  if (cleanup === 'dispose') {
    c.probe.mountFlatGameplay(run);
    assert.equal(c.round5Host.active, false);
    assert.equal(c.game.hostedXrHudVisible, true, 'a retired host cannot hide HUD without mounting a card');
  }
});

for(const exit of ['home','leave','dispose','destroy'])test(`actual ${exit} path disables only webcam measurement through the approved native seam`,()=>{
  const f=fixture(),c=f.context,before=f.calls.length;
  if(exit==='home')c.probe.showRound5('home');
  if(exit==='leave')c.probe.leaveRound5();
  if(exit==='dispose')c.round5Host.dispose();
  if(exit==='destroy')f.menu.destroy();
  assert.ok(f.calls.slice(before).some(row=>row[0]==='webcam-capture'&&row[1]===false));
  assert.equal(f.calls.slice(before).some(row=>row[0]==='webcam-capture'&&row[1]===true),false);
});
for (const replacement of ['menu', 'host', 'both']) for (const cleanup of ['dispose', 'destroy']) test(`stale ${cleanup} cannot restore HUD after ${replacement} replacement`, () => {
  const f = fixture(), c = f.context;
  runFixture(f, true);
  const oldHost = c.round5Host, oldDestroy = [...f.menu.destroyListeners].at(-1), oldTick = [...f.menu.updates].at(-1);
  let staleListener, unsubscribed = 0;
  c.game.graph = { gameplay: { subscribe(fn) { staleListener = fn; return () => { unsubscribed++; }; } } };
  f.menu.tick();
  const oldListener = staleListener;
  const replacementMenu = replacement === 'host' ? f.menu : menuFixture();
  c.menu = replacementMenu;
  if (replacement !== 'menu') c.probe.bindRound5(replacementMenu);
  // Replacement presentation already owns the native HUD visibility.
  c.game.setHostedXrHudVisible(false);
  const owner = c.round5Host, route = owner.route, writes = f.calls.filter(v => v[0] === 'xr-hud-visible').length;
  const captureWrites=f.calls.filter(v=>v[0]==='webcam-capture').length;
  const retire = cleanup === 'dispose' ? () => oldHost.dispose() : oldDestroy;
  retire(); retire();
  assert.equal(f.calls.filter(v=>v[0]==='webcam-capture').length,captureWrites,'stale teardown cannot disable replacement measurement');
  oldListener({ session: { state: 'paused_manual' } });
  oldTick();
  assert.equal(unsubscribed, 1);
  assert.equal(c.game.hostedXrHudVisible, false);
  assert.equal(f.calls.filter(v => v[0] === 'xr-hud-visible').length, writes, 'stale callbacks never write replacement HUD ownership');
  assert.equal(c.round5Host, owner);
  if (replacement !== 'menu') assert.equal(owner.route, route);
});

function runFixture(f, xr = false) {
  const c = f.context, run = { xr, purpose: 'play', recipe: createRunRecipe({ mode: 'flow', lane: 'off', knees: true }), map: f.daily.maps[0], playlist: f.daily, queue: [...f.daily.maps], position: 0, songs: [] };
  c.probe.leaveRound5(); c.state.mode = 'game'; c.state.run = run; f.menu.xr.active = xr; f.menu.setHidden(true);
  c.flatUi.session = { session: { state: 'playing', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] };
  c.probe.mountFlatGameplay(run);
  return run;
}
const flush = () => new Promise((resolve) => setImmediate(resolve));

function gameplayScreen(f, phase) {
  const call = f.calls.findLast(v => v[0] === phase + '-v2-render');
  assert.ok(call, `actual host selected public ${phase}V2`);
  return call[3];
}
function gameplayActions(f, phase) { return gameplayScreen(f, phase).actions; }

for (const xr of [false, true]) for (const reason of ['initial_start', 'manual_resume', 'tracking_resume']) test(`${xr ? 'XR' : 'flat'} ${reason} fills from native 3–2–1 snapshots, never Up Next`, async () => {
  const f = fixture(), { context: c } = f;
  const frame = (value, timestampMs) => ({ session: { state: 'countdown' }, countdown: { reason, value, timestampMs } });
  runFixture(f, xr);
  if (reason === 'manual_resume') {
    c.game.resume = async () => ({ services: { gameplay: frame(3, 100) } });
    c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
    gameplayActions(f, 'paused').resume();
    assert.equal(c.flatUi.view.resumeCountdown, undefined);
    await flush();
  }
  let sign;
  for (const [digit, at, progress] of [[3, 100, 0], [3, 600, 1/6], [2, 1100, 1/3], [2, 1600, .5], [1, 2100, 2/3], [1, 3000, 2.9/3]]) {
    c.probe.syncFlatGameplay(frame(digit, at)); f.menu.tick();
    assert.equal(c.round5Host.route, 'playing');
    assert.equal(c.game.hostedXrHudVisible, false);
    assert.equal(c.flatUi.view.resumeCountdown, undefined, 'no duplicate pause plate');
    sign = playCountdown(frame(digit, at), sign);
    assert.equal(sign.label, String(digit));
    assert.equal(sign.progress, progress);
  }
  c.probe.syncFlatGameplay({ session: { state: 'playing' } });
  assert.equal(c.round5Host.route, 'playing'); assert.equal(c.flatUi.view.resumeCountdown, undefined);
});

test('webcam start and tracking recovery keep the HUD and retire preparation on the first digit', () => {
  const f = fixture(), { context: c } = f, run = runFixture(f);
  c.vertical.input = 'webcam';
  for (const state of ['calibrating', 'paused_tracking']) {
    c.probe.syncFlatGameplay({ session: { state } });
    assert.equal(c.round5Host.route, 'playing');
  }
  const preparation = run.preparation = { status: 'loading' };
  const count = reason => c.probe.syncFlatGameplay({ session: { state: 'countdown' }, countdown: { reason, value: 3, timestampMs: 100 } });
  count('tracking_resume');
  assert.equal(c.round5Host.route, 'playing');
  count('initial_start');
  assert.equal(c.round5Host.route, 'playing');
  assert.equal(c.flatUi.view.resumeCountdown, undefined);
  assert.equal(run.preparation, preparation);
});

test('webcam preparation recovery survives cached and late countdown frames', () => {
  const f = fixture(), { context: c } = f, run = runFixture(f);
  c.vertical.input = 'webcam';
  const frame = { session: { state: 'countdown' }, countdown: { reason: 'initial_start', value: 3, timestampMs: 100 } };
  run.preparation = { status: 'loading', dirty: true };
  c.probe.refreshSongPreparation();
  c.probe.syncFlatGameplay(frame);
  assert.equal(c.round5Host.route, 'playing');
  Object.assign(run.preparation, { status: 'error', dirty: true });
  c.probe.refreshSongPreparation();
  assert.equal(c.round5Host.route, 'between');
  f.menu.tick();
  c.probe.syncFlatGameplay(frame);
  assert.equal(c.round5Host.route, 'between');
  assert.equal(c.flatUi.view.canRetry, true);
  assert.equal(c.flatUi.view.canEnd, true);
});

test('yx7sj: a VR song waiting for its controllers says so instead of a loading label', () => {
  const f = fixture(), { context: c } = f, run = runFixture(f);
  run.xr = true; c.menu.xr = { ...c.menu.xr, active: true };
  const label = () => { c.probe.syncFlatGameplay({ session: { state: 'paused_tracking' } }); return c.flatUi.view; };
  assert.equal(label().loadingPhase, 'body-readiness'); assert.equal(label().needsPose, false); assert.equal(c.round5Host.route, 'between');
  c.game.hostedNeedsPose = true; assert.equal(label().needsPose, true);
  c.game.radioCountIdle = () => true; assert.equal(label().loadingPhase, 'session-start');
});

test('Pause projects whole audio steps without rewriting saved gains and round-trips each channel', () => {
  const f = fixture(), { context: c } = f;
  runFixture(f, false);
  assert.deepEqual({ ...c.probe.flatGameView().volume }, { music: 5, sfx: 5 });
  const saved = { musicVolume: 0.51, sfxVolume: 0.36 };
  c.setAudioMixSnapshot(saved);
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  assert.deepEqual({ ...c.flatUi.view.volume }, { music: 5, sfx: 4 });
  assert.deepEqual(c.getAudioMixSnapshot(), saved);
  const actions = gameplayActions(f, 'paused');
  actions.volume('music', 6);
  assert.deepEqual(c.getAudioMixSnapshot(), { musicVolume: 0.6, sfxVolume: 0.36 });
  assert.deepEqual({ ...c.flatUi.view.volume }, { music: 6, sfx: 4 });
  actions.volume('sfx', 3);
  assert.deepEqual(c.getAudioMixSnapshot(), { musicVolume: 0.6, sfxVolume: 0.3 });
  actions.volume('music', -1); actions.volume('sfx', 11);
  assert.deepEqual({ ...c.probe.flatGameView().volume }, { music: 0, sfx: 10 });
});

test('XR Pause binds supported public intents, never camera recovery, and resumes into shared Playing', async () => {
  const f = fixture(), { context: c, menu, calls } = f;
  c.game.forceCalibrate = () => { throw new Error('camera recovery must never run in XR'); };
  c.game.exitVr = async () => { calls.push(['exit-vr']); };
  c.game.resume = async () => { calls.push(['resume']); return { services: { gameplay: { session: { state: 'playing' } } } }; };
  runFixture(f, true);
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] });
  const screen = gameplayScreen(f, 'paused'), actions = screen.actions;
  assert.equal(c.flatUi.view.xr, true); assert.equal(c.flatUi.view.score, 4321);
  assert.equal(c.game.hostedXrHudVisible, false);
  assert.equal(c.flatUi.view.canRecalibrate, false);
  assert.equal(actions.recalibrate, undefined, 'missing native paused-calibration API stays unavailable');
  for (const command of ['calibrate', 'recalibrate', 'recenter', 'rewind', 'seek', 'songJump', 'bogus']) await c.probe.flatGameCommand(command);
  assert.equal(calls.filter(([key]) => key === 'resume').length, 0, 'unknown/unsupported commands must not fall through to Resume');
  actions.volume('music', 7); assert.equal(c.getAudioMixSnapshot().musicVolume, 0.7);
  actions.volume('sfx', 7); assert.equal(c.getAudioMixSnapshot().sfxVolume, 0.7);
  for (let i = 0; i < 20; i++) menu.tick();
  assert.equal(gameplayScreen(f, 'paused'), screen); assert.equal(menu.extra.disabled, false);
  const reads = calls.filter(([key]) => key === 'snapshot').length;
  actions.resume(); await flush();
  assert.equal(calls.filter(([key]) => key === 'resume').length, 1);
  assert.equal(calls.filter(([key]) => key === 'snapshot').length, reads, 'reuse Resume return instead of another snapshot');
  assert.equal(c.round5Host.route, 'playing'); assert.equal(c.game.hostedXrHudVisible, false); assert.equal(menu.hidden, false);
});

test('unified queued start binds native incoming observer only after owned ready hosted start', () => {
  const play = source.slice(source.indexOf('async function playSong('), source.indexOf('async function playDownloaded('));
  assert.match(play, /await playLibrarySong\(run, selection, options, check, recipe, choice\.charts\);\s*check\(\);/);
  assert.match(play, /if \(!owns\(\)\) return;\s*run\.preparation = null;\s*run\.hostedStarted = true;\s*say\(""\);\s*mountFlatGameplay\(run\);/);
  assert.match(play, /const playOptions = \{ \.\.\.options, purpose: run\.purpose, awaitReady: true, afterCompletedSong \}/);
  assert.match(play, /mountFlatGameplay\(run\);\s*scheduleNextSong\(run\);/, 'next-song prep is armed only after the owned ready start');
  assert.match(play, /if \(run\.xr\) await game\.playInHostedVr\(host, selection, playOptions\);\s*else await game\.playInHosted\(host, selection, playOptions\);\s*check\(\);/);
});

test('flat public Playing/Pause intents reuse lifecycle snapshots and the same shared kit/native input', async () => {
  const f = fixture(), { context: c, menu, calls, kit } = f;
  c.game.pause = async (reason) => { calls.push(['pause', reason]); return { services: { gameplay: { session: { state: 'paused_manual', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] }, audio: { durationSeconds: 90 } } }; };
  c.game.resume = async () => { calls.push(['resume']); return { services: { gameplay: { session: { state: 'countdown', timelinePositionMs: 12340 } } } }; };
  c.game.getSnapshot = () => { throw new Error('must reuse pause return, not take another snapshot'); };
  runFixture(f);
  assert.equal(menu.hidden, false); assert.equal(c.backButton.hidden, true);
  assert.equal(c.flatUi.view.canPause, true);
  gameplayActions(f, 'playing').pause(); await flush();
  assert.equal(c.round5Host.route, 'paused'); assert.equal(c.flatUi.view.score, 4321);
  assert.equal(c.flatUi.view.positionSec, 12.34); assert.equal(c.flatUi.view.durationSec, 90);
  assert.equal(c.flatUi.view.playlist.songs[0].title, 'Real song');
  assert.equal(c.flatUi.view.canRecalibrate, false);
  assert.equal(gameplayActions(f, 'paused').recalibrate, undefined);
  gameplayActions(f, 'paused').volume('music', 7); assert.equal(c.getAudioMixSnapshot().musicVolume, 0.7);
  for (let i = 0; i < 20; i++) menu.tick();
  assert.equal(menu.stock.root.enabled, false); assert.equal(menu.stock.handle.disabled, true); assert.equal(menu.extra.disabled, false);
  gameplayActions(f, 'paused').resume(); await flush(); assert.equal(c.round5Host.route, 'between');
  assert.equal(c.flatUi.view.remainingSec, undefined, 'missing native countdown value stays unavailable');
  assert.equal(calls.filter(([k]) => k === 'pause').length, 1); assert.equal(calls.filter(([k]) => k === 'resume').length, 1);
  assert.equal(c.round5Host.kit, kit); assert.deepEqual(menu.hiddenCalls, [true, false]);
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} stale Pause completion cannot replace a newer menu`, async () => {
  const f = fixture(), { context: c } = f;
  let finish; c.game.pause = () => new Promise((resolve) => { finish = resolve; });
  runFixture(f, xr); gameplayActions(f, 'playing').pause();
  c.state.mode = 'menu'; c.state.run = null; c.probe.showRound5('home');
  finish({ services: { gameplay: { session: { state: 'paused_manual' } } } }); await flush();
  assert.equal(c.round5Host.route, 'home');
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} external Pause reads no repeated full snapshot; completed/stopped retain genuine dwell`, () => {
  const f = fixture(), { context: c, menu } = f; runFixture(f, xr).queue.push({ id: 'second', songName: 'Second song' });
  let reads = 0;
  c.game.getSnapshot = () => { reads++; return { services: { gameplay: { session: { state: 'paused_manual', timelinePositionMs: 2000 } } } }; };
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 2000 } });
  const transitionReads = reads;
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 2000 } });
  for (let i = 0; i < 20; i++) menu.tick();
  assert.ok(transitionReads <= 1); assert.equal(reads, transitionReads, 'no repeated full snapshot after Pause transition'); assert.equal(c.round5Host.route, 'paused');
  for (const state of ['completed', 'stopped']) {
    c.probe.syncFlatGameplay({ session: { state } }); menu.tick();
    // nxvov: only a completed song with a next song advances, so only it shows Up Next.
    assert.equal(c.round5Host.active, true); assert.equal(c.round5Host.route, state === 'completed' ? 'between' : 'playing'); assert.equal(menu.hidden, false);
    assert.equal(c.game.hostedXrHudVisible, false);
    assert.equal(c.flatUi.view.loadingPhase, state === 'completed' ? 'Song complete' : undefined);
    assert.equal(c.flatUi.view.remainingSec, undefined);
    assert.equal(c.state.mode, 'game', 'authoritative hosted-end still owns advancement');
    assert.equal(f.calls.some(v => ['song-ended', 'play-song'].includes(v[0])), false);
  }
});

// nxvov: Derrick saw Up Next flash before Playlist Complete on the final song.
// A stopped song never advances either (songEnded), so it must not flash Up Next.
for (const xr of [false, true]) for (const [state, last] of [['completed', true], ['stopped', true], ['stopped', false]]) test(`${xr ? 'XR' : 'flat'} ${last ? 'final' : 'non-final'} ${state} dwell never shows Up Next`, () => {
  const f = fixture(), { context: c, menu } = f, run = runFixture(f, xr);
  if (!last) run.queue.push({ id: 'second', songName: 'Second song' });
  c.probe.syncFlatGameplay({ session: { state } }); menu.tick();
  assert.equal(c.round5Host.route, 'playing', 'inert Playing stays through the native dwell, no Up Next panel');
  assert.equal(f.calls.some(v => v[0] === 'between-v2-render'), false);
  assert.equal(c.flatUi.view.playing, false); assert.equal(c.flatUi.view.canPause, false);
  assert.equal(c.game.hostedXrHudVisible, false);
  assert.equal(c.state.mode, 'game', 'the native hosted end still owns the move to Playlist Complete');
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} actual Playing binds lightweight native HUD values and clears unknown feedback without full frame snapshots`, () => {
  const f = fixture(), c = f.context;
  let hud = Object.freeze({ score: 8765, combo: 12, multiplier: 'x8', sign: Object.freeze({ kind: 'left', label: 'TURN LEFT', direction: 'left' }),
    level: 3, positionSec: 8.25, durationSec: 91, feedback: Object.freeze({ label: 'Good', ageSec: 0.23 }) });
  let reads = 0;
  c.game.getHostedGameplayHudSnapshot = () => { reads++; return hud; };
  c.game.getSnapshot = () => { throw new Error('Playing must never read the full game snapshot'); };
  runFixture(f, xr);
  const screen = gameplayScreen(f, 'playing');
  for (const key of ['score', 'combo', 'multiplier', 'sign', 'level', 'positionSec', 'durationSec', 'feedback']) assert.deepEqual(c.flatUi.view[key], hud[key], key);
  assert.equal(c.game.hostedXrHudVisible, false);
  const mountReads = reads, updateCount = f.menu.updates.size;
  for (let i = 0; i < 20; i++) f.menu.tick();
  assert.equal(gameplayScreen(f, 'playing'), screen, 'updates do not remount the shared presenter');
  assert.equal(c.round5Host.active, true); assert.equal(c.round5Host.route, 'playing');
  assert.equal(c.game.hostedXrHudVisible, false, 'XR ticks never restore the native HUD over common Playing');
  assert.equal(reads, mountReads + 20, 'existing tick reads the lightweight HUD once per frame');
  assert.equal(f.menu.updates.size, updateCount, 'no additional listener or render loop');
  hud = { ...hud, score: 9000, multiplier: 'x2', positionSec: 9.75, feedback: { label: 'Good', ageSec: 0.51 } };
  f.menu.tick();
  assert.equal(screen.view, c.flatUi.view); assert.equal(screen.view.score, 9000); assert.equal(screen.view.positionSec, 9.75);
  assert.equal(c.flatUi.view.feedback.ageSec, 0.51, 'real age is refreshed by the existing tick, never reset');
  assert.equal(c.flatUi.view.multiplier, 'x2'); assert.equal(c.flatUi.view.combo, 12);
  hud = { ...hud, multiplier: null }; f.menu.tick();
  assert.equal(c.flatUi.view.multiplier, null, 'unknown native multiplier stays null, not inferred from combo');
  hud = null;
  c.flatUi.session = { session: { state: 'playing' }, scorePartitions: [{ score: 999999 }] };
  f.menu.tick();
  for (const key of ['score', 'positionSec', 'durationSec', 'combo', 'multiplier', 'sign', 'level', 'feedback']) assert.ok(c.flatUi.view[key] == null, `${key} remains unknown, not synthetic or stale`);
  assert.notEqual(c.flatUi.view.score, 999999, 'an arbitrary native partition is not the HUD score owner');
  delete c.game.getHostedGameplayHudSnapshot;
  f.menu.tick();
  for (const key of ['score', 'positionSec', 'durationSec', 'combo', 'multiplier', 'sign', 'level', 'feedback']) assert.ok(screen.view[key] == null, `${key} stays unavailable when the public method is missing`);
  assert.equal(c.game.hostedXrHudVisible, false); assert.equal(c.round5Host.active, true);
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} initial native countdown is visible Between with no fabricated timer or outgoing result`, () => {
  const f = fixture(), c = f.context, run = runFixture(f, xr);
  c.flatUi.session = { session: { state: 'countdown' }, countdown: { state: 'three', value: 3 } };
  c.probe.mountFlatGameplay(run);
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.game.hostedXrHudVisible, false);
  assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(c.flatUi.view.nextReady, false, 'no public Start-now action');
  assert.equal(c.flatUi.view.nextSong.title, 'Real song'); assert.equal(c.flatUi.view.nextSongIndex, 0);
  for (const key of ['lastSong', 'outgoingSummary', 'progressPercent', 'minutesSoFar', 'movesLastSong', 'caloriesEstimate']) assert.ok(c.flatUi.view[key] == null, key);
  for (let i = 0; i < 20; i++) f.menu.tick();
  assert.equal(c.flatUi.view.remainingSec, 3, 'only native countdown events may advance the number');
  c.probe.syncFlatGameplay({ session: { state: 'countdown' }, countdown: { state: 'one', value: 1 } });
  assert.equal(c.flatUi.view.remainingSec, 1);
  c.probe.syncFlatGameplay({ session: { state: 'playing' } });
  assert.equal(c.round5Host.route, 'playing'); assert.equal(run.songs.length, 0);
});

function navigationFixture(xr) {
  const f = fixture(), c = f.context;
  c.game.hostedAdvance = true;
  c.game.endHostedPlay = async reason => { f.calls.push(['end-hosted', reason]); };
  c.game.resume = async () => { throw new Error('navigation must not auto-resume the outgoing song'); };
  const run = runFixture(f, xr), prior = { id: 'prior', songName: 'Completed prior' }, next = { id: 'next', songName: 'Actual next' };
  run.queue = [prior, run.map, next]; run.position = 1;
  const history = Object.freeze({ index: 0, map: prior, end: 'completed', score: 987, hits: 7 });
  run.songs.push(history);
  c.probe.mountFlatGameplay(run);
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  return { ...f, run, history, next };
}

for (const xr of [false, true]) for (const action of ['restart', 'nextSong']) test(`${xr ? 'XR' : 'flat'} actual Pause ${action} single-flights native stop, preserves prior history and SAME immutable recipe`, async () => {
  const f = navigationFixture(xr), c = f.context, { run, history } = f, recipe = run.recipe, oldMap = run.map;
  let finish;
  c.game.endHostedPlay = reason => new Promise(resolve => { f.calls.push(['end-hosted', reason]); finish = resolve; });
  let cancelled = 0;
  run.preparation = { status: 'loading', operation: { cancel() { cancelled++; } } };
  const actions = gameplayActions(f, 'paused');
  // A Preview's speculative prep may already have been cleared on entering the run.
  const clearsBefore = f.calls.filter(v => v[0] === 'next-clear').length;
  assert.equal(typeof actions[action], 'function');
  if (action === 'nextSong') assert.equal(c.flatUi.view.canNextSong, true);
  actions[action]();
  assert.equal(f.calls.filter(v => v[0] === 'end-hosted').length, 0, 'a stale Pause action cannot replace preparation');
  assert.equal(cancelled, 0);
  run.preparation = null;
  actions[action](); actions[action]();
  assert.equal(f.calls.filter(v => v[0] === 'end-hosted').length, 1); assert.equal(cancelled, 0);
  assert.equal(f.calls.filter(v => v[0] === 'next-clear').length - clearsBefore, 1);
  assert.equal(f.calls.filter(v => v[0] === 'play-song').length, 0);
  assert.equal(run.exiting, true);
  const view = c.flatUi.view;
  c.probe.syncFlatGameplay({ session: { state: 'completed' }, scorePartitions: [{ score: 1000000 }] });
  assert.equal(c.flatUi.view, view, 'native events while exiting cannot replace the navigation owner');
  finish(); await flush();
  const plays = f.calls.filter(v => v[0] === 'play-song'); assert.equal(plays.length, 1);
  assert.equal(plays[0][1], run); assert.equal(plays[0][2], action === 'restart' ? oldMap : f.next);
  assert.equal(plays[0][3], recipe); assert.equal(run.recipe, recipe); assert.ok(Object.isFrozen(recipe));
  assert.equal(run.position, action === 'restart' ? 1 : 2);
  assert.deepEqual(run.songs, [history], 'no erased prior result or invented skipped/completed score');
});

for (const stale of ['run', 'map']) test(`navigation completion cannot launch playback after ${stale} replacement`, async () => {
  const f = navigationFixture(false), c = f.context;
  let finish; c.game.endHostedPlay = () => new Promise(resolve => { finish = resolve; });
  gameplayActions(f, 'paused').nextSong();
  if (stale === 'run') c.state.run = { ...f.run };
  else f.run.map = { id: 'replacement-map' };
  finish(); await flush();
  assert.equal(f.calls.filter(v => v[0] === 'play-song').length, 0);
  assert.equal(f.run.position, 1); assert.deepEqual(f.run.songs, [f.history]);
});

test('native stop rejection preserves current map/history, clears single-flight and never auto-resumes', async () => {
  const f = navigationFixture(false), c = f.context, map = f.run.map, recipe = f.run.recipe;
  c.game.endHostedPlay = async () => { throw new Error('native stop rejected'); };
  gameplayActions(f, 'paused').restart(); await flush();
  assert.equal(f.run.map, map); assert.equal(f.run.position, 1); assert.equal(f.run.recipe, recipe);
  assert.deepEqual(f.run.songs, [f.history]); assert.equal(f.run.exiting, false); assert.equal(c.flatUi.busy, false);
  assert.equal(f.calls.filter(v => v[0] === 'play-song').length, 0);
  assert.ok(f.calls.some(v => v[0] === 'say' && /Could not/.test(v[1])));
});

for (const outcome of ['success', 'stale', 'rejected']) test(`Guest preparation sign-in waits for explicit action and hosted stop: ${outcome}`, async () => {
  const f = navigationFixture(false), c = f.context;
  let finish;
  c.game.endHostedPlay = () => new Promise((resolve, reject) => {
    f.calls.push(['stop']);
    finish = () => outcome === 'rejected' ? reject(new Error('stop failed')) : resolve();
  });
  f.run.preparation = { status: 'error', dirty: true, signInRequired: true, operation: { cancel() {} } };
  c.probe.refreshSongPreparation();
  assert.equal(c.flatUi.view.signInRequired, true);
  const events = () => f.calls.map(call => call[0]).filter(name => ['stop', 'back-to-menu', 'sign-in', 'play-song'].includes(name));
  assert.deepEqual(events(), []);
  const actions = gameplayActions(f, 'between');
  actions.retry(); actions.retry();
  assert.deepEqual(events(), ['stop']);
  if (outcome === 'stale') c.state.run = null;
  finish(); await flush();
  assert.deepEqual(events(), outcome === 'success' ? ['stop', 'back-to-menu', 'sign-in'] : ['stop']);
  if (outcome === 'rejected') assert.equal(c.flatUi.view.canRetry, true);
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} actual preparation Skip cancels once and routes the next native countdown through Between`, async () => {
  const f = navigationFixture(xr), c = f.context, recipe = f.run.recipe;
  let cancelled = 0;
  f.run.preparation = { status: 'loading', dirty: true, phase: 'Downloading', loadedBytes: 50, totalBytes: 100,
    operation: { cancel() { cancelled++; } } };
  c.probe.refreshSongPreparation();
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.flatUi.view.canSkip, true);
  assert.equal(c.flatUi.view.loadingPhase, 'Downloading'); assert.equal(c.flatUi.view.loadedBytes, 50);
  assert.equal(c.flatUi.view.progressPercent, undefined, 'download byte ratio is not whole-operation percent');
  assert.equal(c.flatUi.view.remainingSec, undefined, 'loading has no fabricated countdown');
  await c.probe.skipPreparingSong();
  assert.equal(cancelled, 1); assert.equal(f.run.map, f.next); assert.equal(f.run.recipe, recipe);
  assert.deepEqual(f.run.songs, [f.history]);
  f.run.preparation = null;
  c.flatUi.session = { session: { state: 'countdown' }, countdown: { state: 'three', value: 3 } };
  c.probe.mountFlatGameplay(f.run);
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.flatUi.view.remainingSec, 3);
  assert.equal(c.flatUi.view.nextSong.title, 'Actual next');
  assert.notEqual(c.flatUi.view.lastSong?.title, 'Real song', 'skipped current song has no invented completed summary');
});

test('actual preparing Exit single-flights native stop and cancellation without synthesizing a score', async () => {
  const f = navigationFixture(false), c = f.context;
  c.game.graph = { gameplay: { getSnapshot() { return { scorePartitions: [{ score: 123 }] }; } } };
  let finish, cancelled = 0;
  c.game.endHostedPlay = () => new Promise(resolve => { f.calls.push(['end-hosted']); finish = resolve; });
  f.run.preparation = { operation: { cancel() { cancelled++; } } };
  const first = c.probe.exitActiveWorkout(), duplicate = c.probe.exitActiveWorkout();
  assert.equal(f.calls.filter(v => v[0] === 'end-hosted').length, 1); assert.equal(cancelled, 1);
  finish(); await Promise.all([first, duplicate]);
  assert.equal(f.calls.filter(v => v[0] === 'back-to-menu').length, 1);
  assert.equal(f.calls.filter(v => v[0] === 'song-ended').length, 0);
  assert.deepEqual(f.run.songs, [f.history]);
});

test('XR navigation without public hostedAdvance remains unavailable even with a real stop method and next song', async () => {
  const f = navigationFixture(true), c = f.context;
  c.game.hostedAdvance = false;
  c.probe.showFlatGameplay('playing', c.probe.flatGameView());
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  const actions = gameplayActions(f, 'paused');
  assert.equal(c.flatUi.view.canNextSong, false);
  assert.equal(actions.restart, undefined); assert.equal(actions.nextSong, undefined);
  await c.probe.flatGameCommand('restart'); await c.probe.flatGameCommand('nextSong');
  assert.equal(f.calls.some(v => ['end-hosted', 'play-song', 'camera'].includes(v[0])), false);
});

test('Pause missing real native actions and last-song Next remain honestly unavailable', async () => {
  const f = fixture(), c = f.context;
  c.game.forceCalibrate = () => { throw new Error('camera recovery is not return-to-Pause recalibration'); };
  runFixture(f); c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  const actions = gameplayActions(f, 'paused');
  assert.equal(c.flatUi.view.canNextSong, false); assert.equal(c.flatUi.view.canRecalibrate, false);
  assert.equal(actions.nextSong, undefined); assert.equal(actions.restart, undefined); assert.equal(actions.recalibrate, undefined);
  await c.probe.flatGameCommand('restart'); await c.probe.flatGameCommand('nextSong');
  assert.equal(f.calls.filter(v => v[0] === 'play-song').length, 0);
});

test('Home waits for the calibration fade only after headset or webcam setup', () => {
  const kit = kitFixture(), delays = [];
  const host = createRound5Host({ menu: menuFixture(), pc: {}, makeKit: () => kit });
  for (const route of ['setup-webcam', 'home', 'setup-vr', 'home', 'setup', 'home']) {
    host.show(route, () => ({ remove() {}, reveal({ delay }) { delays.push(delay); } }));
  }
  assert.deepEqual(delays, [0.15, 0.32, 0.15, 0.32, 0.15, 0.15]);
  host.dispose();
});

test('registered actual onboarding routes retain one shared kit and retire it before an unported route',()=>{
  const menu=menuFixture(),shared=[],legacy=[],screens=[];
  const host=createRound5Host({menu,pc:{},sharedRoutes:['home','preview',...ONBOARDING_V2_ROUTES],
    makeSharedKit(){const kit=kitFixture();shared.push(kit);return kit;},
    makeKit(){const kit=kitFixture();legacy.push(kit);return kit;}});
  const build=kit=>{
    const p=kit.add({kind:'panel',key:'host-lifetime-only'}),screen={parts:[p],removed:0,
      remove(){this.removed++;kit.remove(p);},reveal(){},update(){}};screens.push(screen);return screen;
  };
  for(const route of ['setup','setup-webcam','setup-vr','birthday','handle','rights','home','preview']){
    host.show(route,build);assert.equal(host.route,route);assert.equal(host.kit,shared[0]);
    assert.equal(shared.length,1);assert.equal(legacy.length,0);assert.equal(menu.stock.root.enabled,false);
  }
  assert.ok(screens.slice(0,-1).every(s=>s.removed===1));assert.equal(shared[0].disposals,0);
  host.show('settings',build);assert.equal(shared[0].disposals,1);assert.equal(legacy.length,1);
  host.show('setup-webcam',build);assert.equal(legacy[0].disposals,1);assert.equal(shared.length,2);
  host.suspend();assert.equal(menu.stock.root.enabled,true);assert.equal(menu.extra.disabled,false);
  host.dispose();assert.equal(shared[1].disposals,1);assert.equal(menu.updates.size,0);
});

test('unbound onboarding stays on the old supplier until the owner installs its real renderer binding',()=>{
  const menu=menuFixture(),legacy=kitFixture(),shared=kitFixture();
  const host=createRound5Host({menu,pc:{},makeKit:()=>legacy,makeSharedKit:()=>shared});
  host.show('setup',()=>({remove(){},reveal(){},update(){}}));
  assert.equal(host.kit,legacy,'constructor opt-in prevents an old renderer inside a common frame');
  host.dispose();assert.equal(legacy.disposals,1);assert.equal(shared.disposals,0);
});

function installDevice(f) {
  const c = f.context, pending = [];
  c.deviceFlow = { signal: null, start: null, polls: [], result: null };
  c.auth.device = {}; c.auth.deviceSignedIn = async () => { f.calls.push(['device-approved']); c.auth.athlete = { athleteId: 'actual-approved-fixture' }; };
  c.applyAthlete = async () => {}; c.tierLabel = () => 'Free';
  c.runDeviceSignIn = (options) => new Promise((resolve) => pending.push({ options, resolve }));
  const start = source.indexOf('async function startDeviceSignIn()');
  const end = source.indexOf('\n/**', source.indexOf('function cancelDeviceSignIn()', start));
  vm.runInContext(`${source.slice(start, end)}\nthis.deviceProbe = {startDeviceSignIn, cancelDeviceSignIn};`, c);
  return pending;
}

test('device presenter uses display-only actual controller values; pending/cancel/stale/retry remain signal owned', async () => {
  const f = fixture(), { context: c, part } = f, pending = installDevice(f);
  assert.ok(c.sharedRoutes.includes('sign-in'), 'device sign-in uses the shared kit');
  const first = c.deviceProbe.startDeviceSignIn();
  assert.equal(c.round5Host.route, 'sign-in'); assert.equal(c.vertical.device.status, 'starting');
  const start = { deviceCode: 'PRIVATE-CONTROLLER-ONLY', userCode: 'REAL8', verificationUri: 'https://example.test/link/', verificationUriComplete: 'https://example.test/link/?userCode=REAL8', expiresIn: 600 };
  pending[0].options.onStart(start); const id = part('device-code').id;
  assert.equal(c.vertical.device.userCode, 'REAL8'); assert.equal(c.vertical.device.deviceCode, undefined);
  assert.equal(JSON.stringify(c.vertical.device).includes(start.deviceCode), false);
  pending[0].options.onPoll('authorization_pending'); assert.equal(part('device-code').id, id);
  part('signin-cancel').onSelect(); assert.equal(pending[0].options.signal.cancelled, true); assert.equal(c.round5Host.route, 'settings');
  const second = c.deviceProbe.startDeviceSignIn();
  pending[0].options.onStart(start); pending[0].resolve('approved'); await first;
  assert.equal(c.vertical.device.status, 'starting'); assert.equal(f.calls.some(([k]) => k === 'device-approved'), false);
  pending[1].options.onStart(start); pending[1].resolve('expired'); await second;
  assert.equal(c.vertical.device.status, 'expired'); assert.equal(part('signin-new-code').disabled, false);
  const third = c.deviceProbe.startDeviceSignIn(); pending[2].resolve('approved'); await third;
  assert.equal(c.round5Host.route, 'settings'); assert.equal(f.calls.filter(([k]) => k === 'device-approved').length, 1);
});

test('actual Settings/Account/Options bindings pass real identity/intents and return before legacy chrome', () => {
  const f = fixture(), c = f.context;
  c.auth.athlete = { athleteId: 'source-athlete', friends: { handle: 'ActualAthlete#1234' } };
  c.vertical.error = 'Unrelated playlist error';
  for (const route of ['settings', 'account', 'options']) {
    const supplied = route === 'account' ? { signedIn: true, rows: [{ id: 'download-data', label: 'Download my data' }] } : null;
    c.probe.showRound5(route, supplied);
    const call = f.calls.findLast(v => v[0] === route + '-v2-render');
    assert.ok(call, f.calls.findLast(v => v[0] === 'say')?.[1] ?? route);
    const [, view, actions] = call;
    assert.equal(view.signedIn, true); assert.equal(view.paid, true);
    assert.equal(view.handle, 'ActualAthlete#1234'); assert.equal(view.tierLabel, 'Pro');
    assert.ok(f.part('v2-top-bar'), route);
    assert.equal(f.part('v2-utility-back'), undefined, route);
    for (const key of ['account-chip', 'strip-fullscreen', 'strip-settings']) assert.equal(f.part(key), undefined);
    for (const name of ['home', 'search', 'library', 'friends', 'account', 'settings', 'calibrate', 'fullscreen']) assert.equal(typeof actions[name], 'function');
    if (route === 'settings') {
      assert.equal(view.groups, undefined); assert.equal(view.error, undefined);
      for (const key of ['theme', 'camera-menu-controls', 'privacy']) assert.equal(typeof actions[key], 'function');
      assert.equal(actions.select, undefined);
    }
    if (route === 'account') { assert.equal(view.rows[0].id, 'download-data'); assert.equal(view.error, undefined); }
  }
  c.probe.refreshRound5();
  const updated = f.calls.findLast(v => v[0] === 'options-v2-update')[1];
  assert.equal(updated.handle, 'ActualAthlete#1234'); assert.equal(updated.tierLabel, 'Pro');
  c.auth.athlete = null; c.probe.showRound5('settings');
  assert.equal(f.calls.findLast(v => v[0] === 'settings-v2-render')[2].privacy, undefined);
  assert.equal(f.part('settings-privacy'), undefined);
});

test('real async Account snapshots and every patch receive current metadata; native reframe retains actual rows', async () => {
  const f = fixture(), c = f.context;
  c.auth.athlete = { athleteId: 'source-athlete', ageRequired: false, friends: { handle: 'ActualAthlete#1234', ageBand: 'adult' } };
  c.auth.api = { friends: { async me() { return { handle: 'ActualAthlete#1234', code: 'SYNTHETIC', ageBand: 'adult' }; } } };
  const account = source.slice(source.indexOf('async function showAccountPlace()'), source.indexOf('function saveAccountJson('));
  const handleRow = ['handleCooldownDate', 'handleRowValue'].map(n => source.slice(source.indexOf(`function ${n}(`), source.indexOf('\n}\n', source.indexOf(`function ${n}(`)) + 3)).join('\n');
  vm.runInContext(`${handleRow}\n${account}\nthis.accountProbe = {showAccountPlace,updateAccountDataView};`, c);
  c.vertical.error = 'Unrelated playlist error';
  const pending = c.accountProbe.showAccountPlace();
  assert.equal(f.calls.findLast(v => v[0] === 'account-v2-render')[1].saving, true);
  await pending;
  for (const id of ['download-data', 'delete-account', 'sms']) assert.ok(c.vertical.account.rows.some(v => v.id === id));
  c.accountProbe.updateAccountDataView({ saving: true, error: 'Actual export failure' });
  c.accountProbe.updateAccountDataView({ saving: false, rows: [{ id: 'delete-confirm', label: 'Delete my account' }, { id: 'delete-cancel', label: 'Keep my account' }] });
  const updates = f.calls.filter(v => v[0] === 'account-v2-update').map(v => v[1]);
  assert.equal(updates.length, 3);
  for (const view of updates) { assert.equal(view.signedIn, true); assert.equal(view.paid, true); assert.equal(view.handle, 'ActualAthlete#1234'); assert.equal(view.tierLabel, 'Pro'); }
  assert.equal(updates[0].error, undefined); assert.equal(updates[1].error, 'Actual export failure');
  c.framingRefresh();
  const reframed = f.calls.findLast(v => v[0] === 'account-v2-render')[1];
  assert.equal(reframed.rows[0].id, 'delete-confirm'); assert.equal(reframed.error, 'Actual export failure');
  assert.equal(c.round5Host.route, 'account'); assert.equal(c.calibrationUi.native.fresh, true);
});

test('activated Friends/Privacy/Themes retain the same shared factory/framing', () => {
  const menu = menuFixture(), legacy = [], shared = [];
  const factory = into => () => { const kit = kitFixture(); into.push(kit); return kit; };
  const host = createRound5Host({ menu, pc: {}, makeKit: factory(legacy), makeSharedKit: factory(shared) });
  const build = () => ({ parts: [], update() {}, remove() {}, reveal() {} });
  host.show('library', build);
  for (const route of ['friends', 'privacy', 'settings', 'account', 'options']) { host.show(route, build); assert.equal(host.kit, shared[0]); }
  assert.equal(legacy.length, 1); assert.equal(legacy[0].disposals, 1); assert.equal(shared.length, 1);
  host.show('themes', build); assert.equal(host.kit, shared[0]); assert.equal(shared[0].disposals, 0); assert.equal(legacy.length, 1);
  const framing = readFileSync(new URL('../src/integration/home-kit.js', import.meta.url), 'utf8');
  assert.match(framing, /framedScreens: new Set\(\['home', 'weekly-goal', 'preview', 'station', 'results', 'search', 'library', 'create', 'lobby', 'recordings', 'archive', 'for-you', 'settings', 'audio', 'avatar', 'icon', 'achievements', 'multiplayer', 'settings-more', 'settings-friends', 'privacy-policy', 'info', 'history', 'friends', 'account', 'options', 'privacy', 'themes', 'camera-menu-controls', \.\.\.ONBOARDING_V2_ROUTES\]\)/);
  const routes = source.match(/sharedRoutes: \[([^\]]+)\]/)?.[1];
  assert.ok(routes);
  for (const route of ['home', 'preview', 'search', 'library', 'lobby', 'create', 'recordings', 'removed', 'sign-in', 'settings', 'friends', 'account', 'options', 'privacy', 'themes', 'playing', 'paused', 'between']) assert.ok(routes.includes(`"${route}"`), `shared route ${route}`);
  assert.ok(routes.includes('...ONBOARDING_V2_ROUTES'));
  // bfbg.50: every route showRound5 opens renders on the shared kit; Workout history (utilityScreen
  // reads kit.metrics) silently failed on the legacy kit and left Account on screen.
  const opened = source.match(/if \(!\[([^\]]+)\]\.includes\(route\)\) \{\n    say\(`Could not open/)?.[1];
  assert.ok(opened);
  for (const route of opened.match(/"[\w-]+"/g)) assert.ok(routes.includes(route), `showRound5 route ${route} uses the shared kit`);
  assert.doesNotMatch(routes, /["']more["']/);
  assert.doesNotMatch(source, /route === "more"/); // No standalone More destination.
  assert.match(source, /route === "settings-more"/);
  assert.match(source, /import \{ renderPrivacyV2, renderThemesV2 \} from "\.\/utilities-v2\.js"/);
  assert.match(source, /import \{ createTextEntry, setTheme, themeWorlds\b[^}]*\} from "@aerobeat\/web-ui\/menu-kit"/);
  host.dispose();
});

test('actual Settings preserves identity/navigation and opens the host-owned native-data Library without old chrome', () => {
  const f = fixture(), c = f.context;
  c.myMusic={libraryItem:()=>({title:'My Music',sub:'Your songs'})};c.game.libraryView={songs:[]};
  const start=source.indexOf('function libraryPlace(');vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),c);
  // Use the real Settings footer; spy only on Library's incoming model and actions.
  c.renderLibraryV2=(owner,view,actions)=>{f.calls.push(['library-render',view,actions]);
    const parts=[owner.add({key:'library-body'}),owner.add({key:'library-home',onSelect:actions.home})];
    return{parts,reveal(){},update(){},remove(){for(const p of parts)owner.remove(p);}};};
  c.auth.athlete = { friends: { handle: 'ActualAthlete#1234' } };
  c.probe.showRound5('settings'); const call = f.calls.findLast(v => v[0] === 'settings-v2-render');
  assert.equal(call[1].signedIn, true); assert.equal(call[1].paid, true); assert.equal(call[1].handle, 'ActualAthlete#1234');
  assert.equal(call[1].tierLabel, 'Pro'); assert.equal(c.round5Host.kit, f.kit);
  for (const key of ['account-chip', 'strip-fullscreen', 'strip-settings']) assert.equal(f.part(key), undefined);
  for (const key of ['home', 'search', 'library', 'friends', 'settings', 'account', 'calibrate', 'fullscreen']) assert.equal(typeof call[2][key], 'function');
  assert.equal(typeof call[2].data, 'function');
  assert.equal(call[2].back, undefined);
  assert.ok(f.part('settings-data'));
  assert.equal(c.round5Host.route, 'settings');
  f.part('v2-nav-library').onSelect();
  assert.equal(c.round5Host.active,true);assert.equal(c.round5Host.route,'library');assert.equal(c.vertical.route,'library');
  assert.equal(f.menu.screen.id,'home','Settings cannot delegate to disabled stock Library');assert.equal(c.round5Host.kit,f.kit);
  const library=f.calls.findLast(v=>v[0]==='library-render');
  assert.equal(library[1].signedIn,true);assert.equal(library[1].handle,'ActualAthlete#1234');assert.equal(library[1].libraryState.filter,'recent');
  assert.ok(f.part('library-body'));f.part('library-home').onSelect();assert.equal(c.round5Host.route,'home');
  assert.equal(f.calls.some(v => v[0] === 'privacy-api' || v[0] === 'capture-opt-out' || v[0] === 'body-calibration'), false);
});

test('Guest Settings opens the shared weekly goal without a Back button and survives reframing', () => {
  const f = fixture(), c = f.context;
  const entries = [];
  c.renderWeeklyGoal = (kit, view, actions) => {
    entries.push(view.goalEntry);
    return renderWeeklyGoal(kit, view, actions);
  };
  c.probe.showRound5('settings');
  const goal = f.part('settings-weekly'); goal.onSelect(goal, {});
  assert.equal(c.round5Host.route, 'weekly-goal');
  assert.equal(f.part('v2-utility-back'), undefined);
  c.framingRefresh();
  assert.equal(c.round5Host.route, 'weekly-goal');
  c.probe.showRound5('home');
  c.probe.showRound5('weekly-goal');
  assert.deepEqual(entries, ['settings', 'settings', 'home']);
});

test('Guest Settings legal links stay on review only for Latest Game', () => {
  const SITE = 'https://www.aerobeat-workouts.com';
  for (const pathname of ['/review/latest-game/integration.html', '/integration.html']) {
    const f = fixture(), c = f.context, opened = [];
    Object.assign(c, { SITE, HELP_COPYRIGHT_PATH: '/help/copyright/',
      window: { location: { pathname }, open: (...args) => opened.push(args) } });
    c.probe.showRound5('settings');
    for (const id of ['settings-data', 'data-copyright', 'data-terms', 'data-policy', 'privacy-policy-open']) {
      const part = f.part(id);
      assert.ok(part, id);
      part.onSelect(part, {});
    }
    assert.deepEqual(opened, ['help/copyright', 'legal/terms', 'legal/privacy'].map(path => [
      pathname === '/integration.html' ? `${SITE}/${path}/` : `/review/latest-ui/${path}/index.html`,
      '_blank', 'noopener,noreferrer',
    ]));
  }
});

test('Guest Settings opens build identity and third-party notices and returns to Settings', () => {
  const f = fixture(), c = f.context;
  Object.assign(c, { URL, window: { location: { href: 'https://example.test/integration.html' } },
    thirdPartyLicensesText: 'Example license', thirdPartyLicensesUrl: './notices.txt' });
  c.probe.showRound5('settings');
  const more = f.part('settings-data'); more.onSelect(more, {});
  assert.equal(c.round5Host.route, 'settings-more');
  assert.equal(f.part('v2-utility-back'), undefined);
  const info = f.part('data-info');
  assert.ok(info); info.onSelect(info, {});
  assert.equal(c.round5Host.route, 'info');
  const notice = f.calls.findLast(v => v[0] === 'info-v2-render')[1].notices[0];
  assert.equal(notice.body, `Build: ${buildIdentityText(c.settingsIdentity)}\n\nExample license\n\nFull notices file: https://example.test/notices.txt`);
  assert.equal(f.part('info-back'), undefined);
  assert.equal(f.part('v2-utility-back'), undefined);
  const settings = f.part('v2-nav-settings'); settings.onSelect(settings, {});
  assert.equal(c.round5Host.route, 'settings');
  assert.ok(f.part('settings-data'));
});

test('actual Settings destination opens shared Privacy from actual two-row native place, never Friends privacy', async () => {
  const f = fixture(), c = f.context;
  c.auth.athlete = { ageRequired: false, friends: { handle: 'ActualAthlete#1234' } };
  c.probe.showRound5('settings');
  const privacy = f.part('settings-privacy');
  privacy.onSelect(privacy, {}); await flush();
  assert.equal(c.round5Host.route, 'privacy'); assert.equal(c.round5Host.kit, f.kit);
  assert.equal(f.part('v2-utility-back'), undefined);
  const call = f.calls.findLast(v => v[0] === 'privacy-v2-render'), view = call[1];
  assert.equal(view.signedIn, true); assert.equal(view.paid, true); assert.equal(view.handle, 'ActualAthlete#1234');
  assert.deepEqual(Array.from(view.rows, row => row.id), ['capture', 'region', 'leaderboard']);
  assert.equal(view.rows[2].disabled, true, 'loading never assumes consent');
  assert.equal(f.calls.filter(v => v[0] === 'leaderboard-read').length, 1);
  const sharing = f.calls.findLast(v => v[0] === 'privacy-v2-update')[1].rows[2];
  assert.equal(sharing.disabled, false); assert.equal(sharing.on, false);
  assert.equal(view.rows[0].label, 'Share my play data'); assert.equal(view.rows[1].label, 'Show my country');
  assert.equal(view.rows[0].on, true); assert.equal(view.rows[1].on, true);
  assert.deepEqual(Array.from(f.menu.places.get('privacy').items, item => item.action), ['capture', 'region']);
  for (const key of ['account-chip', 'strip-fullscreen', 'strip-settings']) assert.equal(f.part(key), undefined);
  assert.equal(f.calls.some(v => v[0] === 'privacy-api' || v[0] === 'capture-opt-out'), false, 'opening Privacy performs no save');
  call[2].back(); assert.equal(c.round5Host.route, 'settings');
  c.probe.leaveRound5(); f.menu.goTo({ id: 'privacy' }); f.menu.tick(); assert.equal(c.round5Host.route, 'privacy', 'native reentry also selects shared destination');
});

test('actual Privacy async capture/setPlace and region handlers keep complete current native view through refresh/reframe', async () => {
  const f = fixture(), c = f.context;
  c.auth.athlete = { friends: { handle: 'ActualAthlete#1234' } }; c.probe.showRound5('privacy');
  let finishCapture, finishPlace;
  c.game.captureSettings.setOptedOut = value => new Promise(resolve => {
    f.calls.push(['capture-opt-out', value]); finishCapture = () => { c.game.captureSettings.optedOut = value; resolve(); };
  });
  const actions = f.calls.findLast(v => v[0] === 'privacy-v2-render')[2], pending = actions.select('capture');
  let view = f.calls.findLast(v => v[0] === 'privacy-v2-update')[1];
  assert.equal(view.saving, true); assert.equal(view.rows[0].on, true, 'pending request never optimistically changes actual opt-out');
  await actions.select('region'); assert.equal(f.calls.filter(v => v[0] === 'privacy-api').length, 0, 'one native privacy save at a time');
  c.framingRefresh(); view = f.calls.findLast(v => v[0] === 'privacy-v2-render')[1];
  assert.equal(view.saving, true); assert.equal(view.handle, 'ActualAthlete#1234'); assert.equal(view.rows[0].on, true);
  for (const xr of [true, false]) {
    f.menu.changeXr(xr); view = f.calls.findLast(v => v[0] === 'privacy-v2-render')[1];
    assert.equal(view.saving, true); assert.equal(view.rows[0].on, true); assert.equal(view.rows[1].on, true);
    assert.equal(view.handle, 'ActualAthlete#1234'); assert.equal(c.round5Host.kit, f.kit);
  }
  f.menu.beforeSetPlace = () => new Promise(resolve => { finishPlace = resolve; });
  finishCapture(); await flush(); assert.equal(typeof finishPlace, 'function');
  c.probe.refreshRound5(); view = f.calls.findLast(v => v[0] === 'privacy-v2-update')[1];
  assert.equal(view.saving, true); assert.equal(view.rows[0].on, false, 'actual persisted native value can refresh while native setPlace is pending');
  finishPlace(); await pending; f.menu.beforeSetPlace = null;
  view = f.calls.findLast(v => v[0] === 'privacy-v2-update')[1];
  assert.equal(view.saving, false); assert.equal(view.rows[0].on, false); assert.equal(view.rows[1].on, true);
  assert.equal(view.paid, true); assert.equal(view.tierLabel, 'Pro'); assert.equal(c.round5Host.route, 'privacy');
  const capture = f.calls.find(v => v[0] === 'capture-opt-out'); assert.equal(capture[1], true);
  await f.calls.findLast(v => v[0] === 'privacy-v2-render')[2].select('region');
  const api = f.calls.find(v => v[0] === 'privacy-api');
  assert.equal(api[1], '/v1/me/prefs'); assert.equal(api[2].method, 'PUT'); assert.equal(api[2].body.regionOptOut, true);
  view = f.calls.findLast(v => v[0] === 'privacy-v2-update')[1]; assert.equal(view.rows[1].on, false); assert.equal(view.saving, false);
  c.framingRefresh(); view = f.calls.findLast(v => v[0] === 'privacy-v2-render')[1]; assert.equal(view.rows[0].on, false); assert.equal(view.rows[1].on, false);
  assert.equal(c.calibrationUi.native.fresh, true); assert.equal(c.calibrationUi.complete, true);
  assert.equal(f.calls.some(v => v[0] === 'body-calibration' || v[0] === 'play'), false);
});

test('actual Privacy failed native save retains old values; completion after route exit never steals current screen', async () => {
  const f = fixture(), c = f.context;
  c.probe.showRound5('privacy'); let complete;
  c.auth.api.request = (path, options) => new Promise((resolve, reject) => { f.calls.push(['privacy-api', path, options]); complete = () => reject(new Error('Native preference failed')); });
  const pending = f.calls.findLast(v => v[0] === 'privacy-v2-render')[2].select('region');
  c.probe.showRound5('settings'); complete(); await pending;
  assert.equal(c.round5Host.route, 'settings'); assert.equal(c.state.prefs.regionOptOut, false); assert.equal(c.vertical.privacySaving, false);
  c.probe.showRound5('privacy'); const view = f.calls.findLast(v => v[0] === 'privacy-v2-render')[1];
  assert.equal(view.rows[1].on, true); assert.equal(view.saving, false);
  assert.ok(f.calls.some(v => v[0] === 'say' && /Could not change the country setting/.test(v[1])));
});

test('Themes: only four registered worlds for every tier, including admin and XR', async () => {
  const storage = new Map();
  const { context: c, calls, menu } = fixture();
  c.pickerStorage = () => ({ getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) });
  const bases = ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero'];
  const ids = () => c.probe.themesView().rows.map(row => row.id);
  // Every tier sees the four published worlds; without server awards only Aqua is unlocked.
  assert.deepEqual(ids(), bases);
  assert.ok(c.probe.themesView().rows.every(row => row.locked === (row.id !== 'frutiger-aqua') && !row.adminOnly));
  for (const tier of [null, 'free']) {
    c.state.athleteTier = tier;
    assert.deepEqual(ids(), bases);
    assert.ok(c.probe.themesView().rows.every(row => row.locked === (row.id !== 'frutiger-aqua') && row.sub === ''));
    assert.equal(c.probe.themesView().switchLocked, true);
    const before = c.probe.themesView().error;
    await c.probe.selectThemeRow('new-years');
    assert.equal(c.probe.themesView().error, before, 'a locked row changes nothing');
    await c.probe.selectThemeRow('frutiger-aqua');
    assert.match(c.probe.themesView().error, /Switching themes.*Premium/, 'same-base actions cannot bypass the paid Switch guard');
    assert.equal(calls.some(call => call[0] === 'world'), false, `${tier}: no world switch or grant`);
    assert.equal(storage.size, 0);
  }
  // Paid athlete whose server awards include every theme.
  c.auth.athlete = { athleteId: 'paid-themes' };
  c.auth.api = { async request(path) {
    assert.equal(path, '/v1/me/achievements');
    return { status: 200, body: { earnedThemeIds: ['frutiger-aero', 'winter-holidays', 'new-years'], canEquipRewards: true, completedWorkouts: 9, achievements: [] } };
  } };
  // Seasonal previews are the real catalog URLs, not demo art.
  c.state.athleteTier = 'paid';
  assert.equal(c.probe.themesView().rows.find(row => row.id === 'winter-holidays').previewImage, 'theme-previews/winter-holidays.webp');
  // Settings opens the shared Themes route, rendered by the common utility module.
  c.probe.showRound5('themes');
  assert.equal(c.round5Host.route, 'themes');
  const rendered = calls.findLast(call => call[0] === 'themes-v2-render');
  assert.deepEqual(rendered[1].rows.map(row => row.id), bases);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(c.probe.themesView().rows.every(row => row.locked === false && row.proLocked === false));
  // A base switch: existing picker storage plus the existing world switcher, once.
  await c.probe.selectThemeRow('winter-holidays');
  assert.deepEqual(calls.filter(call => call[0] === 'world'), [['world', 'winter-holidays']]);
  assert.equal(storage.get('aerobeat.athleteThemeId'), 'winter-holidays');
  assert.equal(c.probe.themesView().currentId, 'winter-holidays');
  // Paid cannot apply an admin style even by id.
  await c.probe.selectThemeRow('winter-holidays--peppermint');
  assert.equal(c.probe.themesView().currentId, 'winter-holidays');
  // Retired variants cannot be selected even by an admin with a stale ID.
  c.state.athleteTier = 'admin';
  assert.deepEqual(ids(), bases);
  for (const id of ['winter-holidays--peppermint', 'frutiger-aero--aero-aurora']) {
    await c.probe.selectThemeRow(id);
    assert.equal(calls.filter(call => call[0] === 'world').length, 1);
    assert.equal(c.probe.themesView().currentId, 'winter-holidays');
    assert.equal(storage.get('aerobeat.athleteThemeId'), 'winter-holidays');
  }
  await c.probe.selectThemeRow('frutiger-aero');
  assert.deepEqual(calls.filter(call => call[0] === 'world').map(call => call[1]), ['winter-holidays', 'frutiger-aero']);
  assert.equal(storage.get('aerobeat.athleteThemeId'), 'frutiger-aero');
  c.state.athleteTier = 'paid'; c.probe.syncKitTheme();
  assert.equal(c.probe.themesView().currentId, 'frutiger-aero');
  assert.deepEqual(ids(), bases);
  // Root delegates VR world swaps to the existing fade switcher; host intent
  // evidence does not establish actual stereo fade or retained XR-session acceptance.
  c.state.athleteTier = 'admin'; menu.xr.active = true;
  const xrOwner = menu.xr;
  await c.probe.selectThemeRow('new-years');
  assert.equal(calls.filter(call => call[0] === 'world').length, 3);
  assert.equal(c.probe.themesView().error, '');
  assert.equal(menu.xr, xrOwner); assert.equal(menu.xr.active, true);
  await c.probe.selectThemeRow('frutiger-aero--chrome-cobalt');
  assert.equal(c.probe.themesView().currentId, 'new-years');
  assert.equal(storage.get('aerobeat.athleteThemeId'), 'new-years');
  assert.equal(calls.filter(call => call[0] === 'world').length, 3);
  menu.xr.active = false; setTheme('frutiger-aqua');
});

test('Settings → Icon retains Guest choice, gates Premium and rejects retired controls', async () => {
  const f = fixture(), c = f.context;
  c.renderIconV2 = renderIconV2;
  c.auth.athlete = null;
  const click = id => { const part = f.part(id); assert.ok(part, id); part.onSelect(part, {}); };
  c.probe.showRound5('settings');
  click('settings-icon');
  assert.equal(c.round5Host.route, 'icon');
  assert.ok(f.part('icon-premium-0').disabled);
  click('icon-free-1');
  assert.equal(c.vertical.guestIcon, 'tide-daybreak');
  const retired = f.part('icon-free-2');
  click('v2-nav-settings');
  click('settings-icon');
  retired.onSelect(retired, {});
  assert.equal(c.vertical.guestIcon, 'tide-daybreak');
  click('icon-category-2');
  assert.ok(f.part('icon-premium-0').disabled);
  click('icon-free-0');
  assert.equal(c.vertical.guestIcon, 'male-ace');
  click('icon-free-4');
  assert.equal(c.vertical.guestIcon, 'female-breeze');
  click('v2-nav-settings');
  click('settings-icon');
  click('icon-free-3');
  assert.equal(c.vertical.guestIcon, 'female-skye', 'reopens Athletes');
  click('v2-nav-settings');
  c.auth.athlete = { athleteId: 'paid-user' };
  c.state.athleteTier = 'paid';
  const paths = [], writes = [];
  c.auth.api = { request: async (path, options) => {
    paths.push(path);
    if (path === '/v1/me/prefs') {
      writes.push([options.method, options.body.profileIconId]);
      return { status: 200, body: { prefs: options.body } };
    }
    return { status: 200, body: { achievements: [{ id: 'first-steps', earnedAt: null }, { id: 'aero', earnedAt: '2026-12-18T01:00:00Z' }] } };
  } };
  // bfbg.47: signed-in athletes pick their icon in Account > Profile, not Settings.
  c.probe.showRound5('settings');
  assert.equal(f.part('settings-icon'), undefined, 'signed in: no Icon in Settings');
  assert.equal(f.part('settings-avatar'), undefined, 'signed in: no Avatar in Settings');
  const openIcon = async () => { await c.openIconPicker(); };
  await openIcon();
  assert.deepEqual(paths, ['/v1/me/achievements']);
  click('icon-category-3');
  click('icon-free-1');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(c.vertical.profile.get('profileIconId'), 'workout-jab');
  click('v2-nav-settings');
  await openIcon();
  click('icon-free-0');
  assert.equal(c.vertical.profile.get('profileIconId'), 'workout-slipstream', 'reopens Flow & Boxing');
  click('icon-category-0');
  click('icon-premium-0');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(c.vertical.profile.get('profileIconId'), 'tide-aurora');
  c.state.athleteTier = 'free';
  click('icon-premium-1');
  assert.equal(c.vertical.profile.get('profileIconId'), 'tide-aurora');
  assert.deepEqual(writes, [['PUT', 'workout-jab'], ['PUT', 'workout-slipstream'], ['PUT', 'tide-aurora']]);
  assert.equal(c.vertical.guestIcon, 'female-skye');
});

test('Settings → Avatar retains selections on reopen and isolates retired controls and owners', () => {
  const f = fixture(), c = f.context, frames = [];
  const click = id => { const part = f.part(id); assert.ok(part, id); part.onSelect(part, {}); };
  f.menu.app.graphicsDevice.canvas.addEventListener = () => {};
  f.menu.xr.onPress = () => () => {};
  c.renderAvatarV2 = renderAvatarV2;
  // Keep the SDK controls and host live; observe only the renderer boundary.
  let destroyed = 0;
  c.createActorPreview = () => ({
    update(value, mode) { frames.push([value.style, mode]); },
    destroy() { destroyed++; },
  });
  c.probe.showRound5('settings');
  click('settings-avatar');
  assert.equal(c.round5Host.route, 'avatar');
  assert.deepEqual(frames.at(-1), ['A', 'flow']);
  click('avatar-style-B');
  click('avatar-boxing');
  assert.deepEqual(frames.slice(1), [['B', 'flow'], ['B', 'boxing']]);
  const staleStyle = f.part('avatar-style-A'), staleMode = f.part('avatar-flow');
  click('v2-nav-settings');
  assert.equal(destroyed, 1);
  staleStyle.onSelect(staleStyle, {});
  staleMode.onSelect(staleMode, {});
  assert.equal(frames.length, 3);
  click('settings-avatar');
  assert.deepEqual(frames[3], ['B', 'boxing']);

  for (const athleteId of ['first', 'second', null]) {
    click('v2-nav-settings');
    c.auth.athlete = athleteId ? { athleteId, displayName: athleteId } : null;
    // bfbg.47: signed in, Avatar lives in Account > Profile (same route); guests keep it in Settings.
    c.probe.showRound5('settings');
    if (athleteId) { assert.equal(f.part('settings-avatar'), undefined, 'signed in: no Avatar in Settings'); c.probe.showRound5('avatar'); }
    else click('settings-avatar');
    assert.equal(c.vertical.avatar.owner, athleteId);
    assert.deepEqual(frames.at(-1), ['A', 'flow']);
    click('avatar-style-B');
    staleMode.onSelect(staleMode, {});
    assert.equal(c.vertical.avatar.owner, athleteId);
    assert.equal(c.vertical.avatar.value.style, 'B');
  }
  click('v2-nav-settings');
  assert.equal(destroyed, 5);
});

test('Audio opens from the primary bar and Settings, and updates the actual shared mix', () => {
  const f = fixture(), c = f.context;
  const click = id => { const part = f.part(id); assert.ok(part, id); part.onSelect(part, {}); };
  c.probe.showRound5('home');
  assert.equal(f.part('v2-utility-settings'), undefined);
  click('v2-utility-sound');
  assert.equal(c.round5Host.route, 'audio');
  assert.equal(f.part('v2-utility-back'), undefined);
  click('v2-audio-music-next');
  assert.equal(c.getAudioMixSnapshot().musicVolume, 0.6);
  const stale = f.part('v2-audio-music-next');
  click('v2-nav-settings');
  stale.onSelect(stale, {});
  assert.equal(c.getAudioMixSnapshot().musicVolume, 0.6);
  click('settings-audio');
  click('v2-audio-sfx-prev');
  assert.equal(c.getAudioMixSnapshot().sfxVolume, 0.4);
  assert.equal(c.getAudioMixSnapshot().musicVolume, 0.6);
  for (let i = 0; i < 4; i++) {
    click('v2-audio-music-next');
    click('v2-audio-sfx-prev');
  }
  assert.equal(c.getAudioMixSnapshot().musicVolume, 1);
  assert.equal(c.getAudioMixSnapshot().sfxVolume, 0);
  assert.equal(f.part('v2-audio-music-next').target.disabled, true);
  assert.equal(f.part('v2-audio-sfx-prev').target.disabled, true);
});

test('Themes source binding: four registered default imports, shared route, Settings entry and no legacy theme place', () => {
  for (const [name, id] of [['frutigerAqua', 'theme-frutiger-aqua'], ['frutigerAero', 'theme-frutiger-aero'], ['winterHolidays', 'theme-winter-holidays'], ['newYears', 'theme-new-years']]) {
    assert.match(source, new RegExp(`import ${name} from "@aerobeat/${id}";`));
    assert.match(source, new RegExp(`registry\\.register\\(${name}\\);`));
  }
  const f = fixture();
  f.context.probe.showRound5('settings');
  const theme = f.part('settings-theme');
  theme.onSelect(theme, {});
  assert.equal(f.context.round5Host.route, 'themes');
  assert.equal(f.part('v2-utility-back'), undefined);
  assert.doesNotMatch(source, /legacyPlace\("themes"\)|setPlace\("themes"/);
  const start = source.indexOf('async function applyPlaylistTheme(');
  const themeAction = source.slice(start, source.indexOf('\n}', start) + 2);
  assert.match(themeAction, /await switcher\.show\(resolved\.themeId\)/);
  assert.doesNotMatch(themeAction, /if \(xr \|\| menu\?\.xr\?\.active\) return/);
});

// App intent/lifetime/persistence tests use explicit native boundary observations;
// only body-calibration-facade.test.js exercises the actual native measured hold.
function pausedCalibrationFixture(xr=false) {
  const f=fixture(),c=f.context,calls=f.calls;
  let native={source:xr?'xr':'webcam',status:'pending',fresh:false,tracking:false,calibrationId:null,measuredProfile:null};
  const measured=xr?{version:1,units:'metres',armSpanM:1.6,shoulderHeightM:1.45,eyeToShoulderM:.25,spanMeasurement:'both'}:
    {version:1,units:'projected_world',shoulderWidthWorldUnits:1.3,shoulderToWristWorldUnits:{left:1.8,right:1.9},padding:{left:.1,right:.1,top:.1,bottom:.1}};
  Object.assign(c.game,{
    canRequestPausedBodyCalibration:()=>true,
    async requestPausedBodyCalibration(){calls.push(['paused-calibration-request']);return native;},
    advancePausedBodyCalibration(){calls.push(['paused-calibration-tick']);return native;},
    async cancelPausedBodyCalibration(){calls.push(['paused-calibration-cancel']);},
    getBodyCalibrationSnapshot:()=>({...native}),captureBodyMetrics:()=>native.measuredProfile,
    forceCalibrate(){assert.fail('camera recovery is not paused calibration');},
    async resume(){assert.fail('recalibration must never resume');},
  });
  const run=runFixture(f,xr);
  c.probe.syncFlatGameplay({session:{state:'paused_manual',timelinePositionMs:12340},scorePartitions:[{score:4321}]});
  return Object.assign(f,{run,measured,setNative(patch){native={...native,...patch};},
    complete(){native={source:xr?'xr':'webcam',status:'measured',fresh:true,tracking:true,calibrationId:'new-measured-native',measuredProfile:measured};}});
}
const pausedCalibrationActions=f=>f.calls.findLast(row=>row[0]==='onboarding-render')[3];

for(const xr of [false,true])test(`${xr?'XR':'webcam'} Pause recalibration reuses common view, requires NEW measured geometry and returns SAME Pause without Resume`,async()=>{
  const f=pausedCalibrationFixture(xr),c=f.context,world=c.currentThemeId,run=f.run,prior=c.calibrationProfile.metrics();
  assert.equal(c.flatUi.view.canRecalibrate,true);
  const beforeCalls=f.calls.length;
  gameplayActions(f,'paused').recalibrate();await flush();
  assert.equal(c.round5Host.route,xr?'setup-vr':'setup-webcam');
  assert.equal(f.calls.filter(row=>row[0]==='paused-calibration-request').length,1);
  const captureCalls=f.calls.slice(beforeCalls).filter(row=>row[0]==='webcam-capture');
  assert.equal(captureCalls.some(row=>row[1]===true),!xr,'only new webcam measurement enables capture');
  const view=f.calls.findLast(row=>row[0]==='onboarding-render')[2];
  assert.equal(view.recalibrating,true);assert.equal(view.firstRun,false);assert.equal(view.continueEnabled,false);
  for(const bad of [
    {status:'restored',fresh:true,tracking:true,calibrationId:'cached',measuredProfile:f.measured},
    {status:'measured',fresh:true,tracking:true,calibrationId:'new',measuredProfile:null},
  ]){f.setNative(bad);f.menu.tick();await flush();assert.equal(c.round5Host.route,xr?'setup-vr':'setup-webcam');}
  assert.equal(c.calibrationProfile.metrics()?.profiles[xr?'xr':'webcam'],undefined,'Recalibrate clears only current-mode persistence');
  assert.deepEqual(c.calibrationProfile.metrics()?.profiles[xr?'webcam':'xr'],prior?.profiles[xr?'webcam':'xr'],'other-mode geometry is preserved');
  pausedCalibrationActions(f).continue?.();pausedCalibrationActions(f).enterVr?.();await flush();
  assert.equal(c.flatUi.busy,true);
  f.complete();f.setNative({fresh:false,tracking:false,calibrationId:null});f.menu.tick();await flush();f.menu.tick();await flush();
  assert.equal(c.round5Host.route,'paused');assert.equal(c.flatUi.busy,false);assert.equal(c.flatUi.calibration,null);
  assert.equal(c.state.run,run);assert.equal(c.state.run.map,run.map);assert.equal(c.currentThemeId,world);
  assert.equal(c.flatUi.session.session.state,'paused_manual');assert.equal(c.flatUi.session.session.timelinePositionMs,12340);
  assert.deepEqual(c.calibrationProfile.metrics().profiles[xr?'xr':'webcam'],f.measured);
  assert.equal(f.calls.filter(row=>row[0]==='paused-calibration-cancel').length,1);
  assert.deepEqual(f.calls.findLast(row=>row[0]==='webcam-capture'),['webcam-capture',false]);
  assert.equal(f.calls.slice(beforeCalls).some(row=>['world','play-song','camera','body-calibration','exit-vr'].includes(row[0])),false);
});

for(const xr of [false,true])test(`${xr?'XR':'webcam'} paused calibration Back and startup error return Pause without restoring the cleared mode`,async()=>{
  const f=pausedCalibrationFixture(xr),c=f.context,prior=c.calibrationProfile.metrics();
  gameplayActions(f,'paused').recalibrate();await flush();
  const cleared=c.calibrationProfile.metrics();
  assert.equal(cleared?.profiles[xr?'xr':'webcam'],undefined);
  assert.deepEqual(cleared?.profiles[xr?'webcam':'xr'],prior?.profiles[xr?'webcam':'xr']);
  pausedCalibrationActions(f).back();await flush();
  assert.equal(c.round5Host.route,'paused');assert.deepEqual(c.calibrationProfile.metrics(),cleared);
  c.game.requestPausedBodyCalibration=async()=>{throw new Error('native unavailable');};
  gameplayActions(f,'paused').recalibrate();await flush();
  assert.equal(c.round5Host.route,'paused');assert.equal(c.flatUi.busy,false);assert.deepEqual(c.calibrationProfile.metrics(),cleared);
  assert.ok(f.calls.some(row=>row[0]==='say'&&row[1].includes('native unavailable')));
});

for(const change of ['run','map','menu','host','exit','dispose','destroy'])test(`paused calibration late start/completion cannot affect ${change} replacement`,async()=>{
  const f=pausedCalibrationFixture(true),c=f.context;let finish;
  c.game.requestPausedBodyCalibration=()=>new Promise(resolve=>{finish=resolve;});
  gameplayActions(f,'paused').recalibrate();const prior=c.calibrationProfile.metrics(),oldHost=c.round5Host;
  if(change==='run')c.state.run={...f.run};
  if(change==='map')f.run.map={...f.run.map};
  if(change==='menu')c.menu=menuFixture();
  if(change==='host')c.round5Host={active:false,update(){assert.fail('old flow touched replacement host');}};
  if(change==='exit')f.run.exiting=true;
  if(change==='dispose')oldHost.dispose();
  if(change==='destroy')f.menu.destroy();
  f.complete();finish();await flush();f.menu.tick();await flush();
  assert.deepEqual(c.calibrationProfile.metrics(),prior,'stale start cannot persist or navigate');
  assert.equal(f.calls.filter(row=>row[0]==='paused-v2-render').length,1,'never rebuilds old Pause after owner change/disposal');
});

test('completed paused local save stays ready after arms lower; rejection returns Pause honestly',async()=>{
  const f=pausedCalibrationFixture(),c=f.context;let save;
  c.calibrationProfile.saveMeasured=()=>new Promise(resolve=>{save=resolve;});
  gameplayActions(f,'paused').recalibrate();await flush();f.complete();f.menu.tick();await flush();
  f.setNative({fresh:false,tracking:false});save();await flush();f.menu.tick();await flush();
  assert.equal(c.round5Host.route,'paused','completed geometry does not depend on transient tracking');
  assert.equal(c.flatUi.session.session.state,'paused_manual');
  c.calibrationProfile.saveMeasured=async()=>{throw new Error('storage unavailable');};
  gameplayActions(f,'paused').recalibrate();await flush();f.complete();f.menu.tick();await flush();
  assert.equal(c.round5Host.route,'paused');assert.equal(c.flatUi.busy,false);
  assert.ok(f.calls.some(row=>row[0]==='say'&&row[1].includes('storage unavailable')));
});

test('XR same-request newly measured candidate may finish after durable local save without tracking recovery',async()=>{
  const f=pausedCalibrationFixture(true),c=f.context;let save;
  c.calibrationProfile.saveMeasured=()=>new Promise(resolve=>{save=resolve;});
  gameplayActions(f,'paused').recalibrate();await flush();f.complete();f.menu.tick();await flush();
  f.setNative({status:'pending',fresh:false,tracking:false,calibrationId:null});save();await flush();f.menu.tick();await flush();
  assert.equal(c.round5Host.route,'paused');assert.equal(c.state.run,f.run);
});

test('late save completion cannot navigate or unbusy a new run after paused calibration exit',async()=>{
  const f=pausedCalibrationFixture(),c=f.context;let save;
  c.calibrationProfile.saveMeasured=()=>new Promise(resolve=>{save=resolve;});
  gameplayActions(f,'paused').recalibrate();await flush();f.complete();f.menu.tick();await flush();
  c.state.run={...f.run};c.flatUi.busy=true;
  f.menu.tick();await flush();save();await flush();
  assert.equal(c.flatUi.busy,true,'new run preparation remains owned by new run');
  assert.equal(f.calls.filter(row=>row[0]==='paused-v2-render').length,1);
});

test('Home exposes actual API playlist images and identities, never downloaded-song Hero proxies', () => {
  const f = fixture(), c = f.context;
  const art = { width: 64, height: 64 };
  f.daily.cover = 'https://actual.example/daily-cover.jpg';
  c.covers.set(f.daily.cover, art);
  f.daily.maps[0].seconds = 125;
  c.game.libraryView = { songs: [{ collectionId: 'downloaded-not-a-playlist', songName: 'Local song' }] };
  const view = c.primaryView();
  assert.equal(view.daily.id, f.daily.id);
  assert.equal(view.daily.coverImage, art);
  assert.equal(view.daily.songs[0].id, 'map-real');
  assert.equal(view.daily.songs[0].length, '2:05');
  assert.equal(view.library.length, 0);
  c.probe.selectPlaylist(view.daily);
  assert.equal(c.vertical.route, 'preview');
  assert.equal(c.vertical.playlist, f.daily, 'Preview owns the original API playlist, not a view DTO');
  c.probe.showRound5('home');
  assert.equal(c.vertical.route, 'home');
  assert.equal(c.primaryView().daily.coverImage, art, 'Home return uses the same decoded real art');
});

test('stock-disabled runtime boots independently of real API archive count', async () => {
  const real = { playlistOfTheDay: { source: 'aerobeat-api' }, recommended: [] };
  const placeholder = source.slice(source.indexOf('function placeholderContent()'), source.indexOf('// Hooks for scripts/e2e-integration.mjs.'));
  const start = source.slice(source.indexOf('const m = await createMenu('), source.indexOf('// The switcher has destroyed'));
  const options = await vm.runInNewContext(`${placeholder}\n(async()=>{${start}\nreturn m;})()`, {
    pc: {}, canvas: {}, theme: {}, content: real, createMenu: async options => options, onPlay() {}, onItem() {}, game: {},
  });
  assert.equal(options.stockUi, false, 'private loading records cannot draw a stock body');
  assert.equal(options.content.recommended.length, 3, 'legacy runtime shape cannot reject an empty real archive');
  assert.ok(options.content.recommended.every(p => p.source === 'loading'));
  assert.equal(real.recommended.length, 0, 'no fake records added to actual shared-screen content');
});

test('loading/error Home never publishes boot placeholder playlists as real cards', () => {
  const f = fixture(), c = f.context;
  c.content = { playlistOfTheDay: { id: 'boot', name: 'Loading', source: 'loading', maps: [] },
    recommended: [{ id: 'boot-rec', source: 'loading', maps: [] }] };
  let view = c.primaryView();
  assert.equal(view.loading, true); assert.equal(view.daily, null); assert.equal(view.cards.length, 0);
  c.contentError = 'Could not load playlists: HTTP 503';
  view = c.primaryView();
  assert.equal(view.loading, true, 'wait for the offline library before displaying the error');
  assert.equal(view.daily, null); assert.equal(view.cards.length, 0);
  vm.runInContext('offline = { items: [] };', c);
  view = c.primaryView();
  assert.equal(view.offline.kind, 'unavailable');
  assert.equal(view.loading, false); assert.match(view.error, /HTTP 503/);
  assert.equal(view.daily, null); assert.equal(view.cards.length, 0);
});

function contentPublicationFixture(route) {
  let resolve, reject;
  const pending = new Promise((yes, no) => { resolve = yes; reject = no; });
  const updates = [], failures = [];
  const c = vm.createContext({ content: { playlistOfTheDay: { source: 'loading' }, recommended: [] }, contentError: '', networkLost: false,
    checkOffline: async () => {}, setTimeout() {}, setInterval() {}, addEventListener() {}, DAILY_WAIT_MS: 0, DAILY_RETRY_MS: 0,
    apiContent: { load: () => pending }, vertical: { route }, dailyCaption: null,
    menu: { setContent() { throw new Error('shared screens must not rebuild legacy textures or reset the route'); } },
    refreshRound5() { updates.push(c.vertical.route); }, say(text) { failures.push(text); },
    openRemovedPlaylist() { throw new Error('ordinary content is not a removed review'); },
  });
  const load = source.slice(source.indexOf('const contentReady ='), source.indexOf('\n\nawait customElements.whenDefined'));
  const publish = source.slice(source.indexOf('const contentShown ='), source.indexOf('\nrefreshLibraryPlace();'));
  vm.runInContext(`${load}\n${publish}`, c);
  return { c, resolve, reject, updates, failures };
}

test('deferred real content updates the current Home or Preview without route reset/remount/legacy texture wait', async () => {
  for (const route of ['home', 'preview']) {
    const f = contentPublicationFixture(route);
    const actual = { playlistOfTheDay: { id: 'service-daily', source: 'aerobeat-api' }, recommended: [] };
    f.resolve(actual); await flush();
    assert.equal(f.c.content, actual);
    assert.equal(f.c.vertical.route, route);
    assert.deepEqual(f.updates, [route]);
    assert.equal(f.failures.length, 0);
  }
});

test('failed initial content request exposes its real error and refreshes the mounted Home', async () => {
  const f = contentPublicationFixture('home');
  f.reject(new Error('Daily HTTP 503')); await flush();
  assert.match(f.c.contentError, /Daily HTTP 503/);
  assert.deepEqual(f.updates, ['home']);
  assert.equal(f.failures.length, 1);
});

test('a BeatSaver Search song can be bookmarked like a playlist and appears in Library Bookmarks (a4to5)', () => {
  const values = new Map();
  const storage = { get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const song = { id: '29BE2', provider: 'beatsaver', mapId: '29BE2', versionHash: '1d206e4bf8e982160562e895917cc19d06de9fbc',
    name: 'Im Here', songName: 'Im Here', artist: 'Sonic Frontiers OST', mapper: 'Flower_Power', seconds: 101, beatsaverDifficulties: [5] };
  const open = () => {
    const { context: c, part } = fixture();
    c.pickerStorage = () => storage;
    c.auth.athlete = { athleteId: 'one' };
    c.musicIdentity = () => null; c.myMusic = { owner: null };
    c.probe.selectPlaylist({ id: `beatsaver:29BE2@${song.versionHash}`, name: song.songName, owner: song.mapper,
      source: 'beatsaver-search', cover: null, maps: [{ ...song }] });
    return { c, button: part('preview-bookmark'), saved: () => c.primaryView().model.playlist.saved,
      bookmarks: () => Array.from(c.libraryView('library').libraryFeeds.bookmarks, p => p.maps[0].mapId) };
  };
  const first = open();
  assert.equal(first.button.disabled, false);
  assert.equal(first.saved(), false);
  first.button.onSelect(first.button);
  assert.equal(first.saved(), true);
  assert.deepEqual(first.bookmarks(), ['29BE2']);
  const fresh = open();
  assert.equal(fresh.saved(), true);
  assert.equal(fresh.c.libraryView('library').libraryFeeds.bookmarks[0].source, 'beatsaver-search');
  fresh.button.onSelect(fresh.button);
  assert.deepEqual(fresh.bookmarks(), []);
});

test('8ok2: a song bookmark without a version hash appears in Library and toggles off and on under the same key', () => {
  const key = `aerobeat.bookmark.v1:${JSON.stringify(['one', 'beatsaver:29be2'])}`;
  const values = new Map([[key, JSON.stringify({ id: '29BE2', provider: 'beatsaver', mapId: '29BE2', name: 'Im Here', songName: 'Im Here', mapper: 'Flower_Power' })],
    [`aerobeat.bookmark.v1:${JSON.stringify(['two', 'beatsaver:aaa'])}`, JSON.stringify({ provider: 'beatsaver', mapId: 'aaa', songName: 'Other' })]]);
  const storage = { get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const { context: c, part } = fixture();
  c.pickerStorage = () => storage;
  c.auth.athlete = { athleteId: 'one' };
  c.musicIdentity = () => null; c.myMusic = { owner: null };
  const [listed, ...others] = c.libraryView('library').libraryFeeds.bookmarks;
  assert.equal(others.length, 0, "another athlete's bookmark is not listed");
  assert.equal(listed.id, 'beatsaver:29BE2');
  c.probe.selectPlaylist(listed);
  assert.equal(c.vertical.playlist, listed);
  assert.equal(c.primaryView().model.playlist.saved, true);
  const button = part('preview-bookmark');
  button.onSelect(button);
  assert.equal(values.has(key), false);
  assert.equal(c.libraryView('library').libraryFeeds.bookmarks.length, 0);
  button.onSelect(button);
  assert.equal(c.primaryView().model.playlist.saved, true);
  assert.deepEqual([...values.keys()].filter(k => k.includes('"one"')), [key]);
  assert.equal(JSON.parse(values.get(key)).versionHash, undefined);
});

test('8yh0: a song bookmarked without a cover shows its BeatSaver cover in Library, looked up once', async () => {
  const key = `aerobeat.bookmark.v1:${JSON.stringify(['one', 'beatsaver:8d90'])}`;
  const covered = `aerobeat.bookmark.v1:${JSON.stringify(['one', 'beatsaver:b7aa'])}`;
  const values = new Map([[key, JSON.stringify({ id: '8d90', provider: 'beatsaver', mapId: '8d90', songName: 'Freesia' })],
    [covered, JSON.stringify({ id: 'b7aa', provider: 'beatsaver', mapId: 'b7aa', songName: 'Kept', cover: 'https://cdn.example/kept.jpg' })]]);
  const storage = { get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const { context: c } = fixture();
  c.pickerStorage = () => storage;
  c.auth.athlete = { athleteId: 'one' };
  c.musicIdentity = () => null; c.myMusic = { owner: null };
  const looked = [];
  c.beatsaverDetails = async lists => { looked.push(...lists[0].songs.map(s => s.mapId));
    return new Map([['8d90', { id: '8d90', cover: 'https://cdn.example/8d90.jpg' }]]); };
  const covers = () => Object.fromEntries(c.libraryView('library').libraryFeeds.bookmarks.map(p => [p.maps[0].mapId, p.cover]));
  assert.deepEqual(covers(), { '8d90': null, b7aa: 'https://cdn.example/kept.jpg' });
  await new Promise(setImmediate);
  assert.deepEqual(covers(), { '8d90': 'https://cdn.example/8d90.jpg', b7aa: 'https://cdn.example/kept.jpg' });
  assert.equal(c.libraryView('library').libraryFeeds.bookmarks.find(p => p.maps[0].mapId === '8d90').maps[0].cover, 'https://cdn.example/8d90.jpg');
  assert.deepEqual(looked, ['8d90'], 'only the song without a cover is looked up, and only once');
  assert.equal(JSON.parse(values.get(key)).cover, undefined, 'the stored bookmark is not rewritten');
});

test('wlds: a Preview song bookmark stores the lowercase map id in both id and mapId', () => {
  const at = source.indexOf('setSongSaved: (id, saved) => {'), body = source.slice(at, source.indexOf('\n          },', at));
  const songBookmarkValue = song => JSON.stringify({ id: song.id, mapId: song.mapId, provider: song.provider });
  const stored = [];
  const setSongSaved = vm.runInNewContext(`({ ${body}\n} }).setSongSaved`, {
    current: () => true, playlist: { maps: [{ id: '29BE2', mapId: '29BE2', provider: 'beatsaver' }, { id: 'up-1', mapId: 'ABC', provider: 'beatsaver' }] },
    bookmarkableSong: m => m, auth: { athlete: { athleteId: 'one' } }, songBookmarkKey: m => `k:${m.mapId.toLowerCase()}`,
    toggleBookmark: (key, saved, value) => stored.push([key, JSON.parse(value)]), songBookmarkValue, showAccountPlace() {},
  });
  setSongSaved('29BE2', true);
  setSongSaved('up-1', true);
  assert.deepEqual(stored, [['k:29be2', { id: '29be2', mapId: '29be2', provider: 'beatsaver' }], ['k:abc', { id: 'up-1', mapId: 'abc', provider: 'beatsaver' }]]);
});

test('irbkq: phone Requests survives portrait->desktop->portrait reframing', async t => {
  const f = signedPhone(t), c = f.context;
  c.auth.api.friends = { async list() { return { friends: [{ athleteId: 'pal', handle: 'Pal' }], incoming: [{ athleteId: 'other', handle: 'Sam' }] }; } };
  c.probe.showRound5('settings-friends');
  await new Promise(resolve => setImmediate(resolve));
  const requests = f.part('social-requests');
  requests.onSelect(requests);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(f.part('social-card-other'));
  const settings = c.round5Host.screen;
  f.rotate();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(c.round5Host.screen, settings);
  assert.ok(f.part('social-card-other'), 'Requests kept on desktop');
  assert.ok(!f.part('social-card-pal'), 'Friends list not shown instead');
});

test('66iaw: a menu page builds inside one kit batch, and a kit without batch still builds', () => {
  const listeners = new Set(), menu = { app: { on: (_, fn) => listeners.add(fn), off: (_, fn) => listeners.delete(fn) }, onDestroy: () => () => {}, targets: [] };
  for (const batched of [true, false]) {
    const calls = [];
    const kit = { items: new Set(), clear() {}, dispose() {},
      ...(batched && { batch(build) { calls.push('start'); const page = build(); calls.push('end'); return page; } }) };
    const host = createRound5Host({ menu, pc: {}, makeKit: () => kit, makeSharedKit: () => kit });
    host.show('home', () => { calls.push('build'); return { reveal() { calls.push('reveal'); }, remove() {} }; });
    assert.deepEqual(calls, batched ? ['start', 'build', 'end', 'reveal'] : ['build', 'reveal']);
    host.dispose();
  }
});
