// @ts-check
// Source-boundary regression tests, not browser/input/fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRound5Host } from '../src/integration/round5-host.js';
import { renderHome, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam } from '../src/integration/round5-primary.js';
import { renderIssueChooser, playlistIssueContext, issueFormUrl } from '../src/integration/round5-issue.js';
import { renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights } from '../src/integration/round5-account.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('function bindRound5('), source.indexOf('// Menu → game'));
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
  const context = {
    menu, pc: {}, round5Host: null, vertical: { route: 'setup', difficulty: 'auto', error: '', busy: false, page: 0 },
    state: { mode: 'menu', athleteTier: 'paid', premium: { archive: [], forYou: [] } }, content: { playlistOfTheDay: daily, recommended: [] }, covers: new Map(),
    camera: { session: null, video: { readyState: 0 }, busy: false, status: '', setVisible(on) { calls.push(['camera-visible', on]); } },
    friendsCtl: null, kitHost: null, overlays: { reset() {} },
    window: { open(...args) { calls.push(['popup', ...args]); } }, stopMenuCamera() { calls.push(['camera-stop']); },
    auth: { athlete: null, async signIn() { calls.push(['sign-in']); } },
    themeCatalog: { themes: [] }, pickerStorage: () => null, readPlaylistThemeToggle: () => true,
    savePlaylistThemeToggle(...args) { calls.push(['theme-toggle', ...args]); },
    getGameSetupSnapshot: () => snapshot, setGameSetupSnapshot(value) { Object.assign(snapshot, value); calls.push(['setup', value]); },
    game: { lastGameplayRulesetId: 'flow_colliders_v1', setAthleteDifficulty(value, { paid }) { calls.push(['difficulty', value, paid]); return paid ? value : 'auto'; },
      async selectGameplayAxes(id) { calls.push(['axes', id]); this.lastGameplayRulesetId = id; } },
    createRound5Host: (o) => createRound5Host({ ...o, makeKit: () => kit }),
    renderHome, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam,
    renderIssueChooser, playlistIssueContext, issueFormUrl, renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights,
    Image: class {}, HTMLVideoElement: class {},
    document: { querySelector() { return { click() { calls.push(['camera']); } }; } },
    async startRun(...args) { calls.push(['play', ...args]); }, openRemovedPlaylist(p) { calls.push(['removed', p]); },
    applyHomeTheme() {}, previewPlaylist: () => daily, showAccountPlace() {}, startDeviceSignIn() { calls.push(['device']); },
    message: (e) => String(e), say(s) { calls.push(['say', s]); }, isLocalBirthday: () => false,
  };
  vm.createContext(context);
  vm.runInContext(`${block}\nthis.probe = {bindRound5, showRound5, selectPlaylist, syncDifficulty, refreshRound5, leaveRound5};`, context);
  context.probe.bindRound5(menu);
  const part = (name) => [...kit.items].find((p) => p.key === name);
  return { context, menu, kit, calls, daily, snapshot, part };
}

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
  c.probe.showRound5('birthday', v, a); const id = part('age-month').id;
  c.probe.showRound5('birthday', { ...v, month: 2 }, a); assert.equal(part('age-month').id, id);
  c.probe.showRound5('home'); c.probe.showRound5('birthday', v, a); assert.notEqual(part('age-month').id, id);
});
