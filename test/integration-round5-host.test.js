// @ts-check
// Source-boundary regression tests, not browser/input/fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRound5Host } from '../src/integration/round5-host.js';
import { buildIdentityText } from '../src/integration/build-identity.js';
import { accountSummarySpec, renderHome, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam } from '../src/integration/round5-primary.js';
import { renderIssueChooser, playlistIssueContext, issueFormUrl } from '../src/integration/round5-issue.js';
import { renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights } from '../src/integration/round5-account.js';
import { renderPlaying, renderPaused, renderBetween } from '../src/integration/round5-gameplay.js';
import { renderDeviceSignIn } from '../src/integration/round5-account-extra.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('function bindRound5('), source.indexOf('// Menu → game'));
const thumbnailImports = [...source.matchAll(/import (round5(?:Aqua|Aero)Preview) from "([^"]+)";/g)];
const thumbnailBinding = source.split('\n').find(line => line.startsWith('const round5ThemePreviews ='));
const tierStart = source.indexOf('function tierLabel(');
const tierLabelSource = source.slice(tierStart, source.indexOf('\n', tierStart));
let kitSerial = 0;
function kitFixture() {
  const items = new Set(), serial = kitSerial++;
  let next = 0;
  return { items, clears: 0, disposals: 0, tokens: { soft: '#4E7A93', palette: { ink: '#0B4566' }, typeface: 'Aqua Sans' },
    draw: { makeCanvas(_w, _h, draw) { draw({ measureText: (s) => ({ width: s.length * 10 }) }); }, T() {}, coverDisc() {}, wrapLines: (_g, s) => [s] },
    add(spec) { const p = { ...spec, id: `${spec.key}#${serial}:${next++}`, alive: true, set(patch) { Object.assign(this, patch); }, redraw() {} }; items.add(p); return p; },
    remove(p) { p.alive = false; items.delete(p); },
    clear() { this.clears++; for (const p of [...items]) this.remove(p); }, reveal() {},
    dispose() { this.disposals++; this.clear(); },
  };
}
function menuFixture() {
  const updates = new Set(), destroyed = new Set(), xrListeners = new Set();
  const stock = { root: { enabled: true }, handle: { disabled: false } };
  const extra = { name: 'unported-extra', disabled: false };
  return { targets: [stock], hands: { targets: [stock.handle, extra] }, stock, extra,
    app: { on(_event, fn) { updates.add(fn); }, off(_event, fn) { updates.delete(fn); } }, updates, destroyListeners: destroyed,
    onDestroy(fn) { destroyed.add(fn); return () => destroyed.delete(fn); },
    xr: { active: false, available: true, onChange(fn) { xrListeners.add(fn); return () => xrListeners.delete(fn); }, async enter() {}, async exit() {} },
    hidden: false, screen: { id: 'home', index: 0 }, hiddenCalls: [],
    setHidden(value) { this.hiddenCalls.push(value); this.hidden = value; this.screen = { id: value ? 'hidden' : 'home' }; },
    goTo(value) { this.screen = value; this.hidden = false; },
    tick() { for (const fn of [...updates]) fn(); },
    destroy() { for (const fn of [...destroyed]) fn(); },
  };
}
function fixture() {
  const menu = menuFixture(), kit = kitFixture(), calls = [];
  const daily = { id: 'daily-real', name: 'Real daily', source: 'aerobeat-api', maps: [{ id: 'map-real', songName: 'Real song', artist: 'Real artist' }] };
  const snapshot = { obstaclesEnabled: true, untouched: 'existing setup' };
  const mix = { musicVolume: 0.5, sfxVolume: 0.5 };
  const context = {
    menu, pc: {}, round5Host: null, vertical: { route: 'setup', difficulty: 'auto', error: '', busy: false, page: 0 },
    buildIdentityText, settingsIdentity: { product: '0.1.3', commit: 'b9c341d6392355f158a83e942d43a17e02a0d360' },
    flatUi: { phase: null, run: null, map: null, session: null, view: null, busy: false },
    backButton: { hidden: false, click() { calls.push(['menu']); } },
    getAudioMixSnapshot: () => ({ ...mix }), setAudioMixSnapshot(value) { Object.assign(mix, value); calls.push(['mix', value]); },
    state: { mode: 'menu', athleteTier: 'paid', premium: { archive: [], forYou: [] } }, content: { playlistOfTheDay: daily, recommended: [] }, covers: new Map(),
    camera: { session: null, video: { readyState: 0 }, busy: false, status: '', setVisible(on) { calls.push(['camera-visible', on]); } },
    friendsCtl: null, kitHost: null, overlays: { reset() {} },
    window: { open(...args) { calls.push(['popup', ...args]); } }, stopMenuCamera() { calls.push(['camera-stop']); },
    auth: { athlete: null, async signIn() { calls.push(['sign-in']); } },
    themeCatalog: JSON.parse(readFileSync(new URL('../src/integration/theme-catalog.json', import.meta.url), 'utf8')),
    ...Object.fromEntries(thumbnailImports.map(([, name, path]) => [name, new URL(path, new URL('../src/integration/app.js', import.meta.url)).href])),
    currentThemeId: 'frutiger-aqua', registry: { current: () => ({ id: context.currentThemeId }) },
    pickerStorage: () => null, readPlaylistThemeToggle: () => true,
    savePlaylistThemeToggle(...args) { calls.push(['theme-toggle', ...args]); },
    getGameSetupSnapshot: () => snapshot, setGameSetupSnapshot(value) { Object.assign(snapshot, value); calls.push(['setup', value]); },
    game: { getSnapshot() { calls.push(['snapshot']); return { services: { gameplay: context.flatUi.session } }; }, hostedXrHudVisible: true, setHostedXrHudVisible(visible) { this.hostedXrHudVisible = visible; calls.push(['xr-hud-visible', visible]); }, lastGameplayRulesetId: 'flow_colliders_v1', setAthleteDifficulty(value, { paid }) { calls.push(['difficulty', value, paid]); return paid ? value : 'auto'; },
      async selectGameplayAxes(id) { calls.push(['axes', id]); this.lastGameplayRulesetId = id; } },
    createRound5Host: (o) => createRound5Host({ ...o, makeKit: () => kit }),
    accountSummarySpec, renderHome, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam, renderPlaying, renderPaused, renderBetween, renderDeviceSignIn,
    renderIssueChooser, playlistIssueContext, issueFormUrl, renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights,
    Image: class {}, HTMLVideoElement: class {},
    document: { querySelector() { return { click() { calls.push(['camera']); } }; } },
    async startRun(...args) { calls.push(['play', ...args]); }, openRemovedPlaylist(p) { calls.push(['removed', p]); },
    applyHomeTheme() {}, previewPlaylist: () => daily, showAccountPlace() {}, startDeviceSignIn() { calls.push(['device']); },
    message: (e) => String(e), say(s) { calls.push(['say', s]); }, isLocalBirthday: () => false,
  };
  vm.createContext(context);
  vm.runInContext(`${thumbnailBinding}\n${block}\n${tierLabelSource}\nthis.probe = {bindRound5, showRound5, selectPlaylist, playlistView, syncDifficulty, refreshRound5, leaveRound5, mountFlatGameplay, flatGameCommand, syncFlatGameplay};`, context);
  context.probe.bindRound5(menu);
  const part = (name) => [...kit.items].find((p) => p.key === name);
  return { context, menu, kit, calls, daily, snapshot, part };
}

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

test('approved Issue placement clears unchanged paid account and hero geometry', () => {
  const { context: c, daily, part } = fixture();
  c.auth.athlete = { friends: { handle: 'ActualAthlete#1234' } }; c.probe.selectPlaylist(daily);
  const issue = part('playlist-issue'), account = part('account-chip'), hero = part('playlist-cover');
  assert.deepEqual([issue.x,issue.y,issue.w,issue.h,issue.kind,issue.size], [1100,160,220,60,'pill',20]);
  assert.deepEqual([account.x,account.y,account.w,account.h,account.depth], [1390,96,320,130,1.75]);
  assert.deepEqual([hero.x,hero.y,hero.w,hero.h,hero.depth], [800,250,380,300,2.1]);
  for (const original of [account, hero]) assert.equal(
    Math.abs(issue.x-original.x) < (issue.w+original.w)/2 && Math.abs(issue.y-original.y) < (issue.h+original.h)/2, false);
});

test('host binds existing build identity to the same noninteractive Settings footer in flat and XR', () => {
  for (const xr of [false, true]) {
    const f = fixture(), c = f.context, text = [];
    c.menu.xr.active = xr;
    f.kit.draw.T = (_g, value) => text.push(value);
    c.probe.showRound5('settings');
    const footer = f.part('settings-version');
    assert.ok(footer && !footer.hidden, `footer present for xr=${xr}`);
    assert.equal(footer.onSelect, undefined);
    footer.draw({}, footer.w, footer.h);
    assert.ok(text.includes('Version 0.1.3 (build b9c341d6)'));
    c.probe.showRound5('home');
    assert.equal(footer.alive, false); assert.equal(f.part('settings-version'), undefined);
    assert.equal(c.menu.hiddenCalls.length, 0);
  }
});

test('production host suppresses only stock, restores legacy and disposes subscriptions once', () => {
  const menu = menuFixture(), kit = kitFixture();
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

test('default Setup → real camera → Home → preview → Options never starts; only explicit Play starts', () => {
  const f = fixture(), { context: c, part, calls } = f;
  assert.equal(c.round5Host.route, 'setup'); part('setup-webcam').onSelect();
  part('allow-camera').onSelect(); assert.equal(calls.filter(([k]) => k === 'camera').length, 1);
  part('camera-continue').onSelect(); assert.equal(c.round5Host.route, 'setup-webcam');
  c.camera.session = {}; part('camera-continue').onSelect();
  assert.equal(c.round5Host.route, 'setup-webcam', 'session alone is not a decoded camera frame');
  c.camera.video.readyState = 2; part('camera-continue').onSelect();
  assert.equal(c.round5Host.route, 'home'); part('daily').onSelect();
  assert.equal(c.round5Host.route, 'preview'); part('options').onSelect();
  assert.equal(c.round5Host.route, 'options'); part('opt-difficulty').onSelect();
  assert.equal(c.vertical.difficulty, 1); part('opt-obstaclesOff').onSelect();
  assert.equal(f.snapshot.obstaclesEnabled, false); assert.equal(f.snapshot.untouched, 'existing setup');
  assert.equal(part('opt-oneHanded').disabled, true); assert.equal(part('opt-seated').disabled, true);
  assert.equal(calls.filter(([k]) => k === 'play').length, 0);
  part('opt-done').onSelect(); part('play').onSelect();
  const run = calls.find(([k]) => k === 'play');
  assert.equal(run[1], 'play'); assert.equal(run[2], f.daily); assert.equal(run[3], f.daily.maps[0]); assert.equal(run[5], f.daily.maps);
  assert.deepEqual(f.menu.hiddenCalls, [], 'no hidden production input');
});

test('native preview Issue opens only the chosen canonical website form and preserves its world/selection', () => {
  const { context: c, part, calls, daily, menu, kit } = fixture();
  Object.assign(daily.maps[0], { provider: 'beatsaver', mapId: 'ABC' });
  c.probe.selectPlaylist(daily); part('playlist-issue').onSelect();
  assert.equal(c.round5Host.route, 'issue');
  for (const category of ['offensive', 'broken', 'copyright', 'other']) {
    part(`issue-${category}`).onSelect();
    const popup = calls.filter(([key]) => key === 'popup').at(-1);
    const url = new URL(popup[1]);
    assert.equal(url.origin, 'https://www.aerobeat-workouts.com');
    assert.equal(url.pathname, category === 'copyright' ? '/help/copyright/' : '/help/report/');
    assert.equal(url.searchParams.get('category'), category);
    assert.equal(url.searchParams.get('playlistId'), daily.id);
    assert.equal(url.searchParams.get('playlistSource'), 'aerobeat');
    assert.deepEqual(url.searchParams.getAll('songKey'), ['beatsaver:abc']);
    assert.deepEqual(popup.slice(2), ['_blank', 'noopener,noreferrer']);
    assert.equal(c.round5Host.route, 'issue', 'no false submitted/opened acknowledgement');
  }
  part('issue-back').onSelect();
  assert.equal(c.round5Host.route, 'preview'); assert.equal(c.round5Host.kit, kit);
  assert.equal(c.vertical.playlist, daily); assert.deepEqual(menu.hiddenCalls, []);
  assert.equal(calls.some(([key]) => key === 'play'), false);
});

test('effective fixed difficulty synchronously clears on free/admin/guest; options preserve native IDs on refresh', () => {
  const { context: c, part } = fixture(); c.probe.selectPlaylist(c.content.playlistOfTheDay); part('options').onSelect();
  const id = part('opt-difficulty').id; part('opt-difficulty').onSelect();
  assert.equal(part('opt-difficulty').id, id);
  for (const tier of ['free', 'admin', null]) {
    c.vertical.difficulty = 5; c.state.athleteTier = tier; c.probe.syncDifficulty(); c.probe.refreshRound5();
    assert.equal(c.vertical.difficulty, 'auto'); assert.equal(part('opt-difficulty').locked, true);
    assert.equal(part('opt-oneHanded').disabled, true);
  }
  assert.match(source, /async function applyAthlete\(\) \{\s*state.athleteTier = auth.tier;\s*vertical.progress = undefined; vertical.progressMine = null;\s*syncDifficulty\(\);/);
  assert.match(source, /async function playSong\(run\) \{\s*syncDifficulty\(\);/);
});

test('legacy Library/More and results Back re-enter production Home without another world', () => {
  const { context: c, menu, part, kit } = fixture(); c.probe.showRound5('home'); part('library').onSelect();
  assert.equal(c.round5Host.active, false); assert.equal(menu.screen.id, 'library'); menu.tick();
  menu.goTo({ id: 'home' }); menu.tick(); assert.equal(c.round5Host.route, 'home');
  c.probe.leaveRound5(); menu.goTo({ id: 'results' }); menu.tick();
  menu.goTo({ id: 'home' }); menu.tick(); assert.equal(c.round5Host.route, 'home');
  assert.equal(c.round5Host.kit, kit); assert.equal(menu.extra.disabled, false);
});

test('guest Account uses genuine existing hosted auth and XR device entry', async () => {
  const { context: c, part, calls } = fixture(); c.probe.showRound5('account');
  part('account-signin').onSelect(); await Promise.resolve(); assert.ok(calls.some(([k]) => k === 'sign-in'));
  c.menu.xr.active = true; part('account-signin').onSelect(); assert.ok(calls.some(([k]) => k === 'device'));
});

test('same-route birthday uses presenter updates and keeps live native identity', () => {
  const { context: c, part } = fixture();
  const a = { action() {}, cancel() {} }, v = { month: 1, day: null, year: 2000 };
  c.probe.showRound5('birthday', v, a); const id = part('age-month-value').id;
  c.probe.showRound5('birthday', { ...v, month: 2 }, a); assert.equal(part('age-month-value').id, id);
  c.probe.showRound5('home'); c.probe.showRound5('birthday', v, a); assert.notEqual(part('age-month-value').id, id);
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} incoming subscription keeps outgoing result, native cancel/fresh three, lifetime and sole gameplay owner`, async () => {
  const f = fixture(), c = f.context; const run = runFixture(f, xr);
  const next = { id: 'next-real', songName: 'Incoming', artist: 'Incoming artist' };
  run.queue.push(next); run.songs.push({ map: run.map, end: 'completed', score: 987, hits: 7, misses: 1, maxCombo: 5 }); run.position = 1; run.map = next;
  let listener, subscriptions = 0, disposals = 0;
  const snapshot = (state, value, timestampMs = 0) => ({ session: { state }, countdown: { state: value === 3 ? 'three' : value === 1 ? 'one' : 'cancelled', value, timestampMs } });
  c.game.graph = { gameplay: { subscribe(fn) { subscriptions++; listener = fn; fn(snapshot('countdown', 3)); return () => { disposals++; }; } } };
  f.menu.tick(); c.probe.mountFlatGameplay(run);
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(c.flatUi.view.score, 987);
  assert.equal(c.game.hostedXrHudVisible, !xr, 'only mounted XR Between replaces the native HUD');
  assert.equal(c.flatUi.view.lastSong.title, 'Real song'); assert.equal(c.flatUi.view.nextSong.title, 'Incoming');
  assert.equal(c.flatUi.view.minutesSoFar, undefined); assert.equal(c.flatUi.view.movesLastSong, undefined); assert.equal(c.flatUi.view.caloriesEstimate, undefined);
  const view = c.flatUi.view, id = f.part('between-panel').id;
  for (let i = 0; i < 20; i++) { listener(snapshot('countdown', 3, i)); f.menu.tick(); }
  assert.equal(subscriptions, 1); assert.equal(c.flatUi.view, view); assert.equal(f.part('between-panel').id, id);
  listener(snapshot('countdown', 1)); assert.equal(c.flatUi.view.remainingSec, 1);
  let pauses = 0, resumes = 0;
  c.game.pause = async (reason) => { pauses++; assert.equal(reason, 'round5_pause'); return { services: { gameplay: snapshot('paused_manual', null) } }; };
  c.game.resume = async () => { resumes++; return { services: { gameplay: snapshot('countdown', 3) } }; };
  f.part('between-pause').onSelect(); await flush();
  assert.equal(c.round5Host.route, 'between'); assert.equal(c.flatUi.view.countdownPaused, true); assert.equal(c.flatUi.view.remainingSec, undefined);
  assert.equal(c.game.hostedXrHudVisible, !xr, 'Pause does not hand presentation back while the card remains');
  f.part('between-pause').onSelect(); await flush();
  assert.equal(pauses, 1); assert.equal(resumes, 1); assert.equal(c.flatUi.view.remainingSec, 3); assert.equal(c.flatUi.view.countdownPaused, false);
  assert.equal(c.game.hostedXrHudVisible, !xr, 'Resume countdown keeps the same host presentation owner');
  assert.equal(c.flatUi.view.xr, xr); assert.equal(c.flatUi.view.outgoingSummary, run.songs[0]);
  assert.equal(run.position, 1); assert.equal(run.map, next); assert.equal(f.part('between-panel').id, id);
  assert.equal(f.part('between-next').hidden, true); assert.equal(f.part('hud-pause'), undefined);
  listener(snapshot('playing', null)); assert.equal(c.round5Host.route, xr ? null : 'playing');
  assert.equal(c.game.hostedXrHudVisible, true, 'leaving Between restores native HUD before ordinary gameplay Pause');
  listener(snapshot('countdown', 3)); assert.equal(c.round5Host.route, xr ? null : 'playing', 'later manual resume is not another between-song transition');
  if (xr) {
    assert.equal(f.menu.hidden, true); assert.equal(c.round5Host.active, false);
    listener(snapshot('paused_manual', null)); f.menu.tick();
    assert.equal(c.round5Host.route, 'paused', 'ordinary native XR Pause now mounts the registered Pause card');
    assert.equal(c.game.hostedXrHudVisible, false);
    assert.equal(f.part('hud-pause'), undefined); assert.ok(f.part('pause-resume'));
    assert.equal(f.menu.stock.root.enabled, false); assert.equal(f.menu.stock.handle.disabled, true);
    const reads = f.calls.filter((p) => p[0] === 'snapshot').length;
    for (let i = 0; i < 20; i++) { listener(snapshot('paused_manual', null)); f.menu.tick(); }
    assert.equal(f.calls.filter((p) => p[0] === 'snapshot').length, reads, 'no per-frame full snapshots');
    listener(snapshot('countdown', 3));
    assert.equal(c.round5Host.route, null); assert.equal(c.game.hostedXrHudVisible, true);
    assert.equal(f.menu.hidden, true);
  }
  c.round5Host.dispose(); assert.equal(disposals, 1);
  f.menu.destroy(); assert.equal(disposals, 1); listener(snapshot('countdown', 1)); assert.equal(c.round5Host.active, false);
});

for (const phase of ['between', 'paused']) for (const cleanup of ['leave', 'dispose', 'menu-destroy', 'invalid-run', 'stopped']) test(`mounted XR ${phase} returns native HUD ownership on ${cleanup}`, () => {
  const f = fixture(), c = f.context, run = runFixture(f, true);
  if (phase === 'between') {
    const next = { id: 'next-real', songName: 'Incoming' };
    run.queue.push(next); run.songs.push({ map: run.map, end: 'completed' }); run.position = 1; run.map = next;
    c.flatUi.session = { session: { state: 'countdown' }, countdown: { state: 'three', value: 3 } };
    c.probe.mountFlatGameplay(run);
  } else c.probe.syncFlatGameplay({ session: { state: 'paused_manual' } });
  assert.equal(c.round5Host.route, phase); assert.equal(c.game.hostedXrHudVisible, false);
  if (cleanup === 'leave') c.probe.leaveRound5();
  if (cleanup === 'dispose') c.round5Host.dispose();
  if (cleanup === 'menu-destroy') f.menu.destroy();
  if (cleanup === 'invalid-run') { c.state.run = null; f.menu.tick(); }
  if (cleanup === 'stopped') c.probe.syncFlatGameplay({ session: { state: 'stopped' } });
  assert.equal(c.round5Host.active, false); assert.equal(c.game.hostedXrHudVisible, true);
  if (cleanup === 'dispose') {
    c.probe.mountFlatGameplay(run);
    assert.equal(c.round5Host.active, false);
    assert.equal(c.game.hostedXrHudVisible, true, 'a retired host cannot hide HUD without mounting a card');
  }
});

function runFixture(f, xr = false) {
  const c = f.context, run = { xr, map: f.daily.maps[0], playlist: f.daily, queue: f.daily.maps, position: 0, songs: [] };
  c.probe.leaveRound5(); c.state.mode = 'game'; c.state.run = run; f.menu.xr.active = xr; f.menu.setHidden(true);
  c.flatUi.session = { session: { state: 'playing', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] };
  c.probe.mountFlatGameplay(run);
  return run;
}
const flush = () => new Promise((resolve) => setImmediate(resolve));

test('XR Pause binds only public supported actions and releases presentation on native Resume', async () => {
  const f = fixture(), { context: c, part, menu, calls } = f;
  c.game.forceCalibrate = () => { throw new Error('camera recovery must never run in XR'); };
  c.game.exitVr = async () => { calls.push(['exit-vr']); };
  c.game.resume = async () => { calls.push(['resume']); return { services: { gameplay: { session: { state: 'countdown' }, countdown: { value: 3 } } } }; };
  runFixture(f, true);
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] });
  const resumeId = part('pause-resume').id;
  assert.equal(c.flatUi.view.xr, true); assert.equal(c.flatUi.view.score, 4321);
  assert.equal(part('pause-fullscreen'), undefined); assert.equal(c.game.hostedXrHudVisible, false);
  for (const key of ['pause-restart', 'pause-calibrate', 'pause-recenter', 'rewind', 'seek-25', 'seek-50', 'seek-75', 'pause-song-0']) {
    assert.equal(part(key).disabled, true); assert.ok(part(key).sub); part(key).onSelect();
  }
  await c.probe.flatGameCommand('calibrate');
  part('vol-music').onSelect(); assert.equal(c.getAudioMixSnapshot().musicVolume, 0.7);
  part('vol-sfx').onSelect(); assert.equal(c.getAudioMixSnapshot().sfxVolume, 0.7);
  part('pause-exitvr').onSelect(); part('pause-quit').onSelect(); await flush();
  assert.equal(calls.filter(([key]) => key === 'exit-vr').length, 1);
  assert.equal(calls.filter(([key]) => key === 'menu').length, 1);
  for (let i = 0; i < 20; i++) menu.tick();
  assert.equal(part('pause-resume').id, resumeId); assert.equal(menu.extra.disabled, false);
  assert.equal(calls.filter(([key]) => key === 'snapshot').length, 1, 'full snapshot once on Pause transition only');
  part('pause-resume').onSelect(); await flush();
  assert.equal(calls.filter(([key]) => key === 'resume').length, 1);
  assert.equal(calls.filter(([key]) => key === 'snapshot').length, 1, 'reuse Resume return instead of another snapshot');
  assert.equal(c.round5Host.route, null); assert.equal(c.game.hostedXrHudVisible, true); assert.equal(menu.hidden, true);
});

test('both queued XR start paths bind the native incoming observer after the existing hosted start', () => {
  const start = source.indexOf('  if (xr) {\n    // One VR scene:');
  const beatSaver = source.slice(start, source.indexOf('\n  state.mode = "game";', start));
  assert.match(beatSaver, /await game\.playInHostedVr\([\s\S]*?if \(state\.run === run && run\.map === map\) mountFlatGameplay\(run\)/);
  const imported = source.slice(source.indexOf('async function playLibrarySong('), source.indexOf('async function playDownloaded('));
  assert.match(imported, /if \(run\.xr\) await game\.playInHostedVr\(/);
  assert.match(imported, /\n    }\n    if \(state\.run === run\) mountFlatGameplay\(run\);/);
});

test('flat native Pause/Resume/Menu use public lifecycle once and preserve exact hud geometry/native input', async () => {
  const f = fixture(), { context: c, menu, calls, part, kit } = f;
  c.game.pause = async (reason) => { calls.push(['pause', reason]); return { services: { gameplay: { session: { state: 'paused_manual', timelinePositionMs: 12340 }, scorePartitions: [{ score: 4321 }] }, audio: { durationSeconds: 90 } } }; };
  c.game.resume = async () => { calls.push(['resume']); return { services: { gameplay: { session: { state: 'countdown', timelinePositionMs: 12340 } } } }; };
  c.game.getSnapshot = () => { throw new Error('must reuse pause return, not take another snapshot'); };
  runFixture(f); const pause = part('hud-pause');
  assert.deepEqual([pause.x, pause.y, pause.w, pause.h, pause.depth], [260, 892, 440, 74, 1.55]);
  assert.equal(menu.hidden, false); assert.equal(c.backButton.hidden, true);
  pause.onSelect(); await flush();
  assert.equal(c.round5Host.route, 'paused'); assert.equal(c.flatUi.view.score, 4321);
  assert.equal(c.flatUi.view.positionSec, 12.34); assert.equal(c.flatUi.view.durationSec, 90);
  assert.equal(c.flatUi.view.playlist.songs[0].title, 'Real song');
  assert.equal(part('pause-restart').disabled, true); assert.equal(part('rewind').disabled, true);
  part('vol-music').onSelect(); assert.equal(c.getAudioMixSnapshot().musicVolume, 0.7);
  for (let i = 0; i < 20; i++) menu.tick();
  assert.equal(menu.stock.root.enabled, false); assert.equal(menu.stock.handle.disabled, true); assert.equal(menu.extra.disabled, false);
  part('pause-resume').onSelect(); await flush(); assert.equal(c.round5Host.route, 'playing');
  part('hud-pause').onSelect(); await flush(); part('pause-quit').onSelect();
  assert.equal(calls.filter(([k]) => k === 'menu').length, 1);
  assert.equal(calls.filter(([k]) => k === 'pause').length, 2); assert.equal(calls.filter(([k]) => k === 'resume').length, 1);
  assert.equal(c.round5Host.kit, kit); assert.deepEqual(menu.hiddenCalls, [true, false]);
});

test('flat pause stale completion cannot replace a newer menu; XR keeps its sole existing owner', async () => {
  const f = fixture(), { context: c, menu, part } = f;
  let finish; c.game.pause = () => new Promise((resolve) => { finish = resolve; });
  runFixture(f); part('hud-pause').onSelect();
  c.state.mode = 'menu'; c.state.run = null; c.probe.showRound5('home');
  finish({ services: { gameplay: { session: { state: 'paused_manual' } } } }); await flush();
  assert.equal(c.round5Host.route, 'home');
  const run = runFixture(f); run.xr = true; menu.xr.active = true; menu.tick();
  assert.equal(c.round5Host.active, false); assert.equal(part('hud-pause'), undefined);
});

test('external flat pause snapshots once on transition; completed preserves genuine dwell without a fabricated clock', () => {
  const f = fixture(), { context: c, menu } = f; runFixture(f);
  let reads = 0;
  c.game.getSnapshot = () => { reads++; return { services: { gameplay: { session: { state: 'paused_manual', timelinePositionMs: 2000 } } } }; };
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 2000 } });
  c.probe.syncFlatGameplay({ session: { state: 'paused_manual', timelinePositionMs: 2000 } });
  for (let i = 0; i < 20; i++) menu.tick();
  assert.equal(reads, 1); assert.equal(c.round5Host.route, 'paused');
  c.probe.syncFlatGameplay({ session: { state: 'completed' } });
  assert.equal(c.round5Host.active, false); assert.equal(menu.hidden, true);
  assert.equal(c.state.mode, 'game', 'authoritative hosted-end still owns advancement');
});

function installDevice(f) {
  const c = f.context, pending = [];
  c.deviceFlow = { signal: null, start: null, polls: [], result: null };
  c.auth.device = {}; c.auth.deviceSignedIn = async () => { f.calls.push(['device-approved']); };
  c.applyAthlete = async () => {}; c.tierLabel = () => 'Free';
  c.runDeviceSignIn = (options) => new Promise((resolve) => pending.push({ options, resolve }));
  const start = source.indexOf('async function startDeviceSignIn()');
  const end = source.indexOf('\n/**', source.indexOf('function cancelDeviceSignIn()', start));
  vm.runInContext(`${source.slice(start, end)}\nthis.deviceProbe = {startDeviceSignIn, cancelDeviceSignIn};`, c);
  return pending;
}

test('device presenter uses display-only actual controller values; pending/cancel/stale/retry remain signal owned', async () => {
  const f = fixture(), { context: c, part } = f, pending = installDevice(f);
  const first = c.deviceProbe.startDeviceSignIn();
  assert.equal(c.round5Host.route, 'sign-in'); assert.equal(c.vertical.device.status, 'starting');
  const start = { deviceCode: 'PRIVATE-CONTROLLER-ONLY', userCode: 'REAL8', verificationUri: 'https://example.test/link/', verificationUriComplete: 'https://example.test/link/?userCode=REAL8', expiresIn: 600 };
  pending[0].options.onStart(start); const id = part('device-code').id;
  assert.equal(c.vertical.device.userCode, 'REAL8'); assert.equal(c.vertical.device.deviceCode, undefined);
  assert.equal(JSON.stringify(c.vertical.device).includes(start.deviceCode), false);
  pending[0].options.onPoll('authorization_pending'); assert.equal(part('device-code').id, id);
  part('back').onSelect(); assert.equal(pending[0].options.signal.cancelled, true); assert.equal(c.round5Host.route, 'settings');
  const second = c.deviceProbe.startDeviceSignIn();
  pending[0].options.onStart(start); pending[0].resolve('approved'); await first;
  assert.equal(c.vertical.device.status, 'starting'); assert.equal(f.calls.some(([k]) => k === 'device-approved'), false);
  pending[1].options.onStart(start); pending[1].resolve('expired'); await second;
  assert.equal(c.vertical.device.status, 'expired'); assert.equal(part('signin-new-code').disabled, false);
  const third = c.deviceProbe.startDeviceSignIn(); pending[2].resolve('approved'); await third;
  assert.equal(c.round5Host.route, 'settings'); assert.equal(f.calls.filter(([k]) => k === 'device-approved').length, 1);
});
