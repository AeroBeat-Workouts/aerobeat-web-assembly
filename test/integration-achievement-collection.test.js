// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAchievementCollection, REWARD_THEME_IDS } from '../src/integration/achievement-collection.js';
import { resolveTheme, saveAthleteThemeId, settingsPlaceSpec } from '../src/integration/theme-picker.js';

const collection = (earnedThemeIds = [], completedWorkouts = 0, canEquipRewards = false) => ({
  completedWorkouts, earnedThemeIds, canEquipRewards,
  achievements: [{ id: 'aero', name: 'Aero', requirement: { completedWorkouts: 5 },
    earnedAt: earnedThemeIds.includes('frutiger-aero') ? '2026-12-03T20:00:00.000Z' : null,
    reward: { kind: 'theme', id: 'frutiger-aero' } }],
  grandfathering: { status: 'no_reliable_server_evidence' }
});
const response = (body) => ({ status: 200, body });
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
const catalog = { schema: 'aerobeat/theme_catalog', version: 1, themes: [{ id: 'frutiger-aqua', name: 'Aqua' }, { id: 'frutiger-aero', name: 'Aero' }] };

test('guest starts locked and never requests an account collection', async () => {
  const calls = [];
  const loader = createAchievementCollection({ request: async (path) => { calls.push(path); return response(collection()); } });
  assert.equal(loader.getSnapshot().status, 'guest');
  assert.deepEqual(loader.eligibility(), { rewardThemeIds: REWARD_THEME_IDS, earnedThemeIds: [] });
  await loader.refresh(null);
  assert.deepEqual(calls, []);
});

test('reads actual agreed route and retains server awards for Free without granting equip', async () => {
  const calls = [];
  const loader = createAchievementCollection({ request: async (path) => { calls.push(path); return response(collection(['frutiger-aero'], 5, false)); } });
  const snapshot = await loader.refresh('account-free');
  assert.deepEqual(calls, ['/v1/me/achievements']);
  assert.equal(snapshot.status, 'ready');
  assert.equal(snapshot.collection.completedWorkouts, 5);
  assert.equal(snapshot.collection.canEquipRewards, false);
  const choice = { tier: 'free', themeId: 'frutiger-aero', catalog, ...loader.eligibility() };
  assert.equal(saveAthleteThemeId(null, choice), false);
  assert.equal(settingsPlaceSpec({ ...choice, currentId: 'frutiger-aqua' }).items[1].sub, 'Earned / Pro required');
  assert.equal(saveAthleteThemeId(null, { ...choice, tier: 'paid' }), true);
  // Even a stale server equip flag never replaces the host's actual current tier.
  snapshot.collection.canEquipRewards = true;
  assert.equal(saveAthleteThemeId(null, choice), false);
});

test('five-workout count or a saved Aero hint alone never manufactures an award', async () => {
  const loader = createAchievementCollection({ request: async () => response(collection([], 5, true)) });
  await loader.refresh('account');
  const policy = loader.eligibility();
  assert.deepEqual(policy.earnedThemeIds, []);
  assert.equal(saveAthleteThemeId(null, { tier: 'paid', themeId: 'frutiger-aero', catalog, ...policy }), false);
  assert.equal(resolveTheme({ context: 'home', athleteTier: 'paid', athleteThemeId: 'frutiger-aero',
    catalog, defaultThemeId: 'frutiger-aqua', ...policy }).themeId, 'frutiger-aqua');
});

test('refresh clears effective earnings synchronously, including same-account refresh', async () => {
  const pending = deferred(); let calls = 0;
  const loader = createAchievementCollection({ request: async () => ++calls === 1 ? response(collection(['frutiger-aero'])) : pending.promise });
  await loader.refresh('account');
  const load = loader.refresh('account');
  assert.equal(loader.getSnapshot().status, 'loading');
  assert.deepEqual(loader.eligibility().earnedThemeIds, []);
  pending.resolve(response(collection([])));
  await load;
  assert.equal(loader.getSnapshot().status, 'ready');
});

test('account switch and late old-account response cannot restore old awards', async () => {
  const old = deferred(); let calls = 0;
  const loader = createAchievementCollection({ request: async () => ++calls === 1 ? old.promise : response(collection([])) });
  const loadOld = loader.refresh('old-account');
  await loader.refresh('new-account');
  old.resolve(response(collection(['frutiger-aero'], 100, true)));
  await loadOld;
  assert.equal(loader.getSnapshot().accountId, 'new-account');
  assert.deepEqual(loader.eligibility().earnedThemeIds, []);
});

test('sign-out invalidates pending response and clears collection data', async () => {
  const pending = deferred();
  const loader = createAchievementCollection({ request: async () => pending.promise });
  const load = loader.refresh('account'); loader.clear();
  pending.resolve(response(collection(['frutiger-aero'])));
  await load;
  assert.deepEqual(loader.getSnapshot(), { accountId: null, status: 'guest', collection: null, earnedThemeIds: [] });
});

test('network, HTTP and malformed reads fail closed without retaining prior awards', async () => {
  for (const fail of [async () => { throw new Error('network'); }, async () => ({ status: 401, body: collection(['frutiger-aero']) }),
    async () => response(null), async () => response({ ...collection(), earnedThemeIds: 'frutiger-aero' }),
    async () => response({ ...collection(), achievements: [{ id: 'aero', name: 'Aero' }] })]) {
    let first = true;
    const loader = createAchievementCollection({ request: async () => {
      if (first) { first = false; return response(collection(['frutiger-aero'])); } return fail();
    } });
    await loader.refresh('account');
    assert.equal((await loader.refresh('account')).status, 'error');
    assert.deepEqual(loader.eligibility().earnedThemeIds, []);
  }
});

test('snapshot copies cannot alter the instance or another loader', async () => {
  const body = collection(['frutiger-aero']);
  const loader = createAchievementCollection({ request: async () => response(body) });
  const other = createAchievementCollection({ request: async () => response(collection()) });
  const view = await loader.refresh('account');
  view.earnedThemeIds.length = 0; view.collection.earnedThemeIds.length = 0; body.earnedThemeIds.length = 0;
  assert.deepEqual(loader.eligibility().earnedThemeIds, ['frutiger-aero']);
  assert.deepEqual(other.eligibility().earnedThemeIds, []);
});
