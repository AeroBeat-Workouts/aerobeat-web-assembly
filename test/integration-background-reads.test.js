import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { readScore } from '../src/integration/score-read.js';
import { createBackgroundReads } from '../src/integration/background-reads.js';
import { createFriendsController } from '../src/integration/friends.js';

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

// The real Home loader and Preview reader over the real queue.
const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const slice = (from, to) => app.slice(app.indexOf(from), app.indexOf(to));
function home() {
  const sent = [], open = [], shown = [];
  let peak = 0;
  const athlete = id => ({ athleteId: id });
  const auth = { athlete: athlete('one'), api: { request: path => new Promise((resolve, reject) => {
    const call = { path, id: path.split('/').at(-1).split('?')[0], resolve, reject };
    sent.push(call); open.push(call); peak = Math.max(peak, open.length);
  }), friends: {} } };
  const vertical = { route: 'home' };
  const days = Array.from({ length: 9 }, (_, i) => ({ id: `day-${i + 1}` }));
  const context = vm.createContext({ auth, vertical, readScore, createBackgroundReads, contentReady: Promise.resolve(),
    content: { playlistOfTheDay: { id: 'today' } }, priorDailies: () => days, friendsCtl: undefined, round5Host: { active: true },
    refreshRound5: () => shown.push([...vertical.homeChecks.scores]), refreshScores() {} });
  vm.runInContext([slice('// Non-urgent reads share', '/** The public site'),
    'const requestScores = (path, options) => auth.api.request(path, options);',
    slice('async function loadHomeChecks()', 'function homePlaylistView('),
    slice('async function loadPlaylistProgress(', '// Three independent axes')].join('\n'), context);
  const answer = async (body = { mine: { points: 1 } }, call = open[0]) => {
    open.splice(open.indexOf(call), 1); call.resolve({ status: 200, body }); await flush();
  };
  return { auth, athlete, vertical, sent, open, shown, answer, context, get peak() { return peak; },
    ids: () => sent.map(call => call.id), load: () => vm.runInContext('loadHomeChecks()', context),
    async drain() { while (open.length) await answer(); } };
}
const order = ['today', ...Array.from({ length: 9 }, (_, i) => `day-${i + 1}`)];

test('Home reads today then the previous dailies in order, three at a time, and fills in completely', async () => {
  const h = home();
  const done = h.load(); await flush();
  assert.deepEqual(h.ids(), order.slice(0, 3));
  await h.answer();
  assert.deepEqual([...h.shown.at(-1)[0]], ['today', true], 'the first mark is drawn before the rest arrive');
  await h.drain(); await done;
  assert.deepEqual(h.ids(), order);
  assert.equal(h.peak, 3);
  assert.deepEqual([...h.vertical.homeChecks.scores].map(row => [...row]), order.map(id => [id, true]));
});

test('a failed Home read stays unmarked, is retried on the next visit, and does not stall the rest', async () => {
  const h = home();
  const done = h.load(); await flush();
  const call = h.open.shift(); call.reject(new Error('503')); await flush();
  await h.drain(); await done;
  assert.equal(h.sent.length, 10);
  assert.ok(!h.vertical.homeChecks.scores.has('today'));
  const again = h.load(); await flush(); await h.drain(); await again;
  assert.deepEqual(h.ids().slice(10), ['today']);
});

test('leaving Home drops the reads that have not started; returning fills in what is missing', async () => {
  const h = home();
  const done = h.load(); await flush();
  h.vertical.route = 'settings';
  await h.drain(); await done;
  assert.equal(h.sent.length, 3);
  h.vertical.route = 'home';
  const again = h.load(); await flush(); await h.drain(); await again;
  assert.deepEqual(h.ids(), order);
  assert.equal(h.vertical.homeChecks.scores.size, 10);
});

test('switching account drops the old account\'s queued reads and loads the new one in full', async () => {
  const h = home();
  const first = h.load(); await flush();
  h.auth.athlete = h.athlete('two');
  const second = h.load(); await flush();
  await h.drain(); await first; await second;
  assert.equal(h.sent.length, 13);
  assert.deepEqual(h.ids().slice(3), order);
  assert.equal(h.vertical.homeChecks.athlete, h.auth.athlete);
  assert.equal(h.vertical.homeChecks.scores.size, 10);
  assert.equal(h.peak, 3);
});

test('signing out drops every queued read', async () => {
  const h = home();
  const done = h.load(); await flush();
  h.auth.athlete = null;
  await h.drain(); await done;
  assert.equal(h.sent.length, 3);
});

test('Preview reads a still-queued daily at once, without sending it twice', async () => {
  const h = home();
  const done = h.load(); await flush();
  const playlist = { id: 'day-9' };
  h.vertical.playlist = playlist; h.vertical.route = 'preview';
  const preview = vm.runInContext('loadPlaylistProgress(vertical.playlist)', h.context); await flush();
  assert.deepEqual(h.ids(), ['today', 'day-1', 'day-2', 'day-9']);
  await h.drain(); await preview; await done;
  assert.equal(h.vertical.progress.mine.points, 1);
  assert.equal(h.sent.filter(call => call.id === 'day-9').length, 1);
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
