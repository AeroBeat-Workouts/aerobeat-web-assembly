import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { readScore } from '../src/integration/score-read.js';
import { createBackgroundReads } from '../src/integration/background-reads.js';
import { createFriendsController } from '../src/integration/friends.js';
import { createCompletionHistory } from '../src/integration/completion-history.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
/** Calls that stay open until the test answers them. */
function wire() {
  const sent = [], open = new Map();
  let peak = 0;
  const send = name => () => new Promise((resolve, reject) => {
    sent.push(name); open.set(name, { resolve, reject }); peak = Math.max(peak, open.size);
  });
  const settle = async (name, how, value) => { const call = open.get(name); open.delete(name); call[how](value); await flush(); };
  return { sent, open, send, get peak() { return peak; },
    ok: (name, value = name) => settle(name, 'resolve', value), fail: name => settle(name, 'reject', new Error('503')),
    async drain() { while (open.size) await settle([...open.keys()][0], 'resolve', 'ok'); } };
}

test('never more than three in flight, lowest priority number first, and everything completes', async () => {
  const reads = createBackgroundReads(), w = wire();
  const names = ['a', 'b', 'c', 'late-10', 'day-3', 'day-4'], priority = [0, 1, 2, 10, 3, 4];
  const results = names.map((name, i) => reads.read(name, w.send(name), { priority: priority[i] }));
  await flush();
  assert.deepEqual(w.sent, ['a', 'b', 'c']);
  await w.drain();
  assert.deepEqual(w.sent, ['a', 'b', 'c', 'day-3', 'day-4', 'late-10']);
  assert.equal(w.peak, 3);
  assert.equal((await Promise.all(results)).length, 6);
});

test('a failed call rejects its caller and frees its slot; a throwing send does too', async () => {
  const reads = createBackgroundReads(), w = wire();
  const first = assert.rejects(reads.read('a', w.send('a')), /503/);
  const thrown = assert.rejects(reads.read('boom', () => { throw new Error('boom'); }), /boom/);
  for (const name of ['b', 'c', 'd', 'e']) void reads.read(name, w.send(name));
  await flush();
  await w.fail('a');
  await first; await thrown;
  assert.equal(w.open.size, 3);
  await w.drain();
  assert.deepEqual(w.sent.sort(), ['a', 'b', 'c', 'd', 'e']);
});

test('a silent call gives up its slot so the queue never stalls', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const reads = createBackgroundReads({ stallMs: 1000 }), w = wire();
  for (const name of ['a', 'b', 'c', 'd']) void reads.read(name, w.send(name));
  await flush();
  assert.equal(w.sent.length, 3);
  t.mock.timers.tick(1000);
  await flush();
  assert.deepEqual(w.sent, ['a', 'b', 'c', 'd']);
});

test('a player read starts a queued copy at once, shares one in flight, and is sent once', async () => {
  const reads = createBackgroundReads(), w = wire();
  const background = ['a', 'b', 'c', 'preview'].map(name => reads.read(name, w.send(name)));
  await flush();
  assert.ok(!w.sent.includes('preview'));
  const action = reads.now('preview', () => assert.fail('the queued copy is used'));
  await flush();
  assert.deepEqual(w.sent, ['a', 'b', 'c', 'preview']);
  const running = reads.now('a', () => assert.fail('the running copy is used'));
  const unqueued = reads.now('other', w.send('other'));
  await w.drain();
  assert.equal(await action, 'ok'); assert.equal(await running, 'ok'); assert.equal(await unqueued, 'ok');
  await Promise.all(background);
  assert.equal(w.sent.length, 5);
});

test('opening a screen starts only the queued reads it shows', async () => {
  const reads = createBackgroundReads(), w = wire();
  for (const name of ['a', 'b', 'c']) void reads.read(name, w.send(name));
  void reads.read('archive', w.send('archive'), { screens: ['library'] });
  void reads.read('friends', w.send('friends'), { screens: ['friends'] });
  reads.hurry('library');
  await flush();
  assert.deepEqual(w.sent, ['a', 'b', 'c', 'archive']);
  await w.drain();
});

// The real Home history and Preview reader over the same queue.
const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const slice = (from, to) => app.slice(app.indexOf(from), app.indexOf(to));
const recent = '/v1/library/recent?partial=1';
const history = (...ids) => ({ status: 200, body: { plays: ids.map(playlist => ({ kind: 'playlist_play', playlist })) } });
function home() {
  const w = wire(), shown = [];
  const auth = { athlete: { athleteId: 'one' }, get signedIn() { return !!this.athlete; },
    api: { request: path => w.send(`${auth.athlete?.athleteId} ${path}`)() } };
  const vertical = { route: 'home' };
  const context = vm.createContext({ auth, vertical, readScore, createBackgroundReads, pickerStorage: () => null,
    createCompletionHistory: options => createCompletionHistory({ ...options, wait: async () => {} }),
    playlistView: playlist => playlist, friendsCtl: undefined, round5Host: { active: true },
    refreshRound5: () => shown.push(vertical.route), refreshScores() {} });
  const { completion, musicIdentity, backgroundRead, homePlaylistView, loadPlaylistProgress } = vm.runInContext([
    slice('// Non-urgent reads share', '/** The public site'),
    slice('const musicIdentity =', 'const newMusicLibrary ='),
    slice('function homePlaylistView(', 'function weekView('),
    slice('async function loadPlaylistProgress(', '// Three independent axes'),
    '({ completion, musicIdentity, backgroundRead, homePlaylistView, loadPlaylistProgress })',
  ].join('\n'), context);
  return { auth, vertical, w, shown, completion, backgroundRead, loadPlaylistProgress,
    completed: id => homePlaylistView({ id }).completed,
    async load() { completion.ensure(musicIdentity()); await flush(); },
    fill() { for (const path of ['a', 'b', 'c']) void backgroundRead(path); } };
}

test('one high-priority Recent read supplies Home covers and Library within the three-call limit', async () => {
  const h = home();
  h.fill(); void h.backgroundRead('later');
  await h.load(); await h.load();
  const library = h.completion.recent();
  assert.deepEqual(h.w.sent, ['one a', 'one b', 'one c']);
  assert.equal(h.completed('today'), null);
  await h.w.ok('one a');
  assert.equal(h.w.sent[3], `one ${recent}`);
  const response = history('today', 'day-9');
  await h.w.ok(`one ${recent}`, response);
  assert.deepEqual(await library, response.body.plays);
  assert.deepEqual(['today', 'day-1', 'day-9'].map(h.completed), [true, false, true]);
  assert.deepEqual(h.shown, ['home']);
  await h.w.drain();
  assert.equal(h.w.peak, 3);
  assert.deepEqual(h.w.sent.slice(3), [`one ${recent}`, 'one later']);
});

test('a failed Recent read frees its slot and retries without marking Home early', async () => {
  const h = home();
  await h.load(); h.fill();
  await h.w.fail(`one ${recent}`);
  assert.equal(h.completed('today'), null);
  assert.deepEqual(h.w.sent, [`one ${recent}`, 'one a', 'one b', 'one c']);
  await h.w.ok('one a');
  await h.w.ok(`one ${recent}`, history('today'));
  assert.equal(h.completed('today'), true);
  await h.w.drain();
  assert.equal(h.w.peak, 3);
});

test('Recent survives leaving Home without repainting Settings or refetching on return', async () => {
  const h = home();
  h.fill(); await h.load();
  h.vertical.route = 'settings';
  await h.w.ok('one a');
  await h.w.ok(`one ${recent}`, history('today'));
  assert.deepEqual(h.shown, []);
  h.vertical.route = 'home'; await h.load();
  assert.equal(h.completed('today'), true);
  assert.equal(h.w.sent.length, 4);
  await h.w.drain();
});

test('switching accounts drops queued work and ignores late history from the first account', async () => {
  const h = home();
  await h.load();
  void h.backgroundRead('a'); void h.backgroundRead('b');
  const dropped = assert.rejects(h.backgroundRead('c'), /background read dropped/);
  h.auth.athlete = { athleteId: 'two' };
  await h.load();
  await h.w.ok('one a');
  await dropped;
  assert.deepEqual(h.w.sent, [`one ${recent}`, 'one a', 'one b', `two ${recent}`]);
  await h.w.ok(`two ${recent}`, history('day-1'));
  await h.w.ok(`one ${recent}`, history('today'));
  assert.deepEqual(['today', 'day-1'].map(h.completed), [false, true]);
  assert.deepEqual(h.shown, ['home']);
  await h.w.drain();
});

test('signing out drops queued Recent and uses guest history', async () => {
  const h = home();
  h.fill(); await h.load();
  h.auth.athlete = null; await h.load();
  await h.w.drain();
  assert.deepEqual(h.w.sent, ['one a', 'one b', 'one c']);
  assert.equal(h.completed('today'), false);
});

test('Preview starts a queued personal read immediately and shares it independently of Recent', async () => {
  const h = home();
  h.fill(); await h.load();
  const path = '/v1/leaderboards/playlists/day-9?audience=personal';
  const queued = h.backgroundRead(path);
  h.vertical.playlist = { id: 'day-9' }; h.vertical.route = 'preview';
  const preview = h.loadPlaylistProgress(h.vertical.playlist);
  await flush();
  assert.deepEqual(h.w.sent, ['one a', 'one b', 'one c', `one ${path}`]);
  await h.w.ok(`one ${path}`, { status: 200, body: { mine: { points: 1 } } });
  await preview; await queued;
  assert.equal(h.vertical.progress.mine.points, 1);
  await h.w.ok('one a');
  await h.w.ok(`one ${recent}`, history());
  await h.w.drain();
  assert.equal(h.completed('day-9'), false);
  assert.equal(h.w.sent.filter(name => name === `one ${path}`).length, 1);
});

test('Friends social reads use the given queue and a slow old load never replaces a newer one', async () => {
  const slow = [], api = { athlete: { athleteId: 'one' }, friends: { me: async () => ({ enabled: true }) } };
  for (const name of ['list', 'view', 'feed', 'news', 'referrals']) api.friends[name] = async () => ({ fresh: name });
  const controller = createFriendsController({ api });
  const old = controller.refresh(name => new Promise(resolve => slow.push(() => resolve({ stale: name })))); await flush();
  assert.equal(slow.length, 5);
  await controller.refresh();
  for (const answer of slow) answer();
  await old;
  assert.deepEqual(controller.state.list, { fresh: 'list' });
});
