// @ts-check
// Source-only contract tests. Not a mocked substitute for the real built journey.
import test from 'node:test';
import assert from 'node:assert/strict';
import { surroundingsJourneyConfig, readSurroundingsState, assertSurroundingsIdentity, assertArPhase } from '../scripts/surroundings-journey.mjs';
import { workoutAccountContract } from '../scripts/workout-account-fixture.mjs';

const config = { journeys: ['workout-entitlements'], account: workoutAccountContract('guest'), mode: 'vr' };
test('optional hook is inert unless selected and reuses existing cleared account configuration', () => {
  assert.equal(surroundingsJourneyConfig(() => undefined, {}), false);
  const flag = k => k === 'surroundings' ? true : undefined;
  assert.equal(surroundingsJourneyConfig(flag, config), true);
  for (const patch of [{ journeys: ['home'] }, { account: null }, { mode: 'flat' }]) {
    assert.throws(() => surroundingsJourneyConfig(flag, { ...config, ...patch }), /existing cleared/);
  }
  assert.throws(() => surroundingsJourneyConfig(k => ['surroundings', 'today-daily'].includes(k) ? true : undefined, config), /separately/);
});

test('actual server and native tiers, not dev/admin role labels, decide Pro', () => {
  for (const kind of ['guest', 'free', 'paid', 'dev-free', 'dev-paid', 'admin-on', 'admin-off']) {
    const expected = workoutAccountContract(kind);
    const s = { signedIn: kind !== 'guest', tier: expected.tier, authTier: expected.tier, appliedTier: expected.tier };
    assert.equal(assertSurroundingsIdentity(s, expected), expected.paid);
    assert.throws(() => assertSurroundingsIdentity({ ...s, appliedTier: 'invented' }, expected), /host applied tier/);
  }
});

test('read-only observer uses the real host applied tier, not a nonexistent game.access API', () => {
  const prior = globalThis.window;
  try {
    globalThis.window = { __xrRec: { calls: [], ends: 0 }, __integration: {
      state: { athleteTier: 'admin' }, auth: { signedIn: true, tier: 'admin', athlete: { tier: 'admin' } },
      round5: { route: 'home', kit: { items: [] } },
      game: { graph: { gameplay: { getSnapshot: () => ({ session: null }) } } },
      menu: { app: { scene: { layers: { layerList: [] } }, xr: {} },
        context: { camera: { camera: { clearColor: { a: 1 } } } },
        xr: { active: false, isAvailable: () => false } },
    } };
    const observed = readSurroundingsState();
    assert.equal(observed.appliedTier, 'admin');
    assert.equal(observed.authTier, 'admin');
    assert.equal(observed.tier, 'admin');
  } finally {
    if (prior === undefined) delete globalThis.window;
    else globalThis.window = prior;
  }
});

const menu = { active: true, mode: 'ar', type: 'immersive-ar', blend: 'alpha-blend', starting: false,
  phase: 'menu', clearAlpha: 0, environment: false, sky: false };
test('VR relabel, opaque AR, startup and visible menu theme all fail the AR assertion', () => {
  assert.doesNotThrow(() => assertArPhase(menu, 'menu'));
  for (const patch of [{ type: 'immersive-vr' }, { mode: 'vr' }, { blend: 'opaque' }, { active: false },
    { starting: true }, { clearAlpha: 1 }, { environment: true }, { sky: true }]) {
    assert.throws(() => assertArPhase({ ...menu, ...patch }, 'menu'));
  }
});

test('gameplay requires real playing and the native world-metre feathered lane plane', () => {
  const gameplay = { ...menu, phase: 'gameplay', nativeState: 'playing', environment: true, sky: true,
    lane: { centerM: { x: 0, y: 1.4, z: -3 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, radiusM: 2.5, featherM: .5 } };
  assert.doesNotThrow(() => assertArPhase(gameplay, 'gameplay'));
  assert.throws(() => assertArPhase({ ...gameplay, nativeState: 'paused_manual' }, 'gameplay'), /real native playing/);
  assert.throws(() => assertArPhase({ ...gameplay, lane: null }, 'gameplay'), /native lane window/);
  assert.throws(() => assertArPhase({ ...gameplay, lane: { ...gameplay.lane, featherM: 0 } }, 'gameplay'), /native lane window/);
  assert.throws(() => assertArPhase({ ...gameplay, lane: { ...gameplay.lane, up: gameplay.lane.right } }, 'gameplay'), /orthogonal/);
});
