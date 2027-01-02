// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readMyAchievements, readSettingsAchievements } from '../src/integration/settings-achievements-read.js';

const rows = [{ id: 'first-steps', earnedAt: '2026-12-20T12:00:00.000Z' }];
function setup(request) {
  let current = true;
  const published = [], errors = [], paths = [];
  return { published, errors, paths, leave: () => { current = false; },
    read: () => readSettingsAchievements({
      request: path => { paths.push(path); return request(); },
      isCurrent: () => current,
      publish: value => published.push(value), unavailable: () => errors.push('unavailable'),
    }) };
}

test('signed collection read publishes the entire server array, including empty', async () => {
  for (const achievements of [rows, []]) {
    const a = setup(async () => ({ status: 200, body: { achievements } }));
    await a.read();
    assert.deepEqual(a.paths, ['/v1/me/achievements']);
    assert.deepEqual(a.published, [achievements]);
    assert.deepEqual(a.errors, []);
  }
});

test('navigation/account changes suppress late success and errors', async () => {
  for (const fail of [false, true]) {
    let resolve;
    const a = setup(() => new Promise(r => { resolve = r; }));
    const pending = a.read();
    a.leave();
    resolve(fail ? { status: 500 } : { status: 200, body: { achievements: rows } });
    await pending;
    assert.deepEqual(a.published, []);
    assert.deepEqual(a.errors, []);
  }
});

test('a rejected old-account request stays silent after the screen is removed', async () => {
  let reject;
  const a = setup(() => new Promise((_resolve, fail) => { reject = fail; }));
  const pending = a.read();
  a.leave();
  reject(Error('old account'));
  await pending;
  assert.deepEqual(a.published, []);
  assert.deepEqual(a.errors, []);
});

test('HTTP, malformed collection and network failures never invent awards', async () => {
  for (const request of [async () => ({ status: 403 }), async () => ({ status: 200, body: {} }),
    async () => { throw Error('private network detail'); }]) {
    const a = setup(request);
    await a.read();
    assert.deepEqual(a.published, []);
    assert.deepEqual(a.errors, ['unavailable']);
  }
});

test('host wires route-entry read and clears mounted data on identity changes', () => {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const route = app.slice(app.indexOf('if (route === "achievements") {'), app.indexOf('else if (route === "multiplayer")'));
  assert.match(route, /if \(owner\) void readSettingsAchievements/);
  assert.match(route, /mounted && auth\.athlete === owner && vertical\.route === route/);
  assert.match(route, /mounted = false; remove\(\)/);
  assert.match(route, /achievementsScreen\.update\(menuIdentityView\(\{ achievements, focusId \}\)\)/);
  const apply = app.slice(app.indexOf('async function applyAthlete('));
  assert.match(apply, /"search", "achievements"\]\.includes\(vertical\.route\)/);
});

test('the whole-body reader publishes theme award facts and keeps the same guards', async () => {
  const body = { earnedThemeIds: ['frutiger-aero'], canEquipRewards: false, completedWorkouts: 5, achievements: rows };
  const published = [], errors = [];
  await readMyAchievements({ request: async () => ({ status: 200, body }), isCurrent: () => true,
    publish: value => published.push(value), unavailable: () => errors.push('unavailable') });
  assert.deepEqual(published, [body]);
  let resolve, current = true;
  const late = readMyAchievements({ request: () => new Promise(r => { resolve = r; }), isCurrent: () => current,
    publish: value => published.push(value), unavailable: () => errors.push('unavailable') });
  current = false;
  resolve({ status: 200, body });
  await late;
  await readMyAchievements({ request: async () => ({ status: 200, body: { earnedThemeIds: [] } }), isCurrent: () => true,
    publish: value => published.push(value), unavailable: () => errors.push('unavailable') });
  assert.deepEqual(published, [body]);
  assert.deepEqual(errors, ['unavailable']);
});
