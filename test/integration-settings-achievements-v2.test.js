// @ts-check
// Source-only adapter regression tests. The public SDK and browser are not exercised.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GUEST_THEME_LOCKS, localWindowHowTo } from '../src/integration/theme-locks.js';

const source = readFileSync(new URL('../src/integration/settings-achievements-v2.js', import.meta.url), 'utf8');
function fixture(view) {
  const factory = () => {}, kit = {}, actions = {};
  const context = vm.createContext({
    GUEST_THEME_LOCKS, localWindowHowTo,
    createSettingsAchievementsScreen: factory,
    publicUtility(actualKit, initial, actualActions, selected, actualFactory, model, intents) {
      assert.equal(actualKit, kit);
      assert.equal(actualActions, actions);
      assert.equal(selected, 'settings');
      assert.equal(actualFactory, factory);
      assert.equal(Object.keys(intents()).length, 0);
      return { model: model(initial), update(next) { this.model = model(next); } };
    },
  });
  vm.runInContext(source.replace(/^import .*;\n/gm, '').replace('export function ', 'function '), context);
  return context.renderSettingsAchievementsV2(kit, view, actions);
}
const rows = screen => Array.from(screen.model.achievements);
const earnedTime = '2026-12-18T01:00:00Z';
// Matches Backend3 domain/achievements.js catalog and view DTO.
const dto = [
  { id: 'first-steps', name: 'First Steps', requirement: { completedWorkouts: 1 } },
  { id: 'aero', name: 'Aero', requirement: { completedWorkouts: 5 }, reward: { kind: 'theme', id: 'frutiger-aero' } },
  { id: 'winter-visitor', name: 'Winter Visitor', window: { from: '2026-12-18T00:00:00.000Z', to: '2026-12-27T00:00:00.000Z' } },
  { id: 'midnight-mover', name: 'Midnight Mover', window: { from: '2026-12-28T00:00:00.000Z', to: '2027-01-03T00:00:00.000Z' } },
  ...[[10, 'Finding My Rhythm'], [25, 'On Beat'], [50, 'Half Century'], [75, 'Headliner'], [100, 'Centurion']]
    .map(([level, name]) => ({ id: `level-${level}`, name, requirement: { level } })),
].map((row, i) => ({ ...row, earnedAt: [0, 2, 4].includes(i) ? earnedTime : null }));

test('the supplied nine-row DTO drives the full list, including levels and seasonal awards', () => {
  const input = structuredClone(dto), before = structuredClone(input);
  const actual = rows(fixture({ signedIn: true, achievements: input }));
  assert.equal(actual.length, 9);
  assert.deepEqual(actual.map(row => row.id), dto.map(row => row.id));
  assert.deepEqual(actual.map(row => row.title), dto.map(row => row.name));
  assert.deepEqual(actual.filter(row => row.earned).map(row => row.id), ['first-steps', 'winter-visitor', 'level-10']);
  assert.deepEqual(actual.filter(row => row.earned === false).map(row => row.id), ['aero', 'midnight-mover', 'level-25', 'level-50', 'level-75', 'level-100']);
  assert.deepEqual(actual.map(row => row.detail), [
    'Complete 1 workout.', 'Complete 5 workouts.',
    'Complete a workout from 2026-12-18 until 2026-12-27 (UTC).',
    'Complete a workout from 2026-12-28 until 2027-01-03 (UTC).',
    'Reach level 10.', 'Reach level 25.', 'Reach level 50.', 'Reach level 75.', 'Reach level 100.',
  ]);
  assert.ok(actual.every(row => typeof row.earned === 'boolean' && !('category' in row)));
  assert.deepEqual(input, before, 'mapping does not alter account records');
});

test('local seasonal dates include the final day without inferring an award', () => {
  const achievements = [{ ...dto[3], window: { fromDate: '12-28', toDate: '01-02' } }];
  const [mover] = rows(fixture({ signedIn: true, achievements }));
  assert.equal(mover.detail, 'Do any workout Dec 28 – Jan 2');
  assert.equal(mover.earned, false);
});

test('a supplied empty collection stays empty instead of restoring informational rows', () => {
  assert.equal(rows(fixture({ signedIn: true, achievements: [] })).length, 0);
  assert.equal(rows(fixture({ signedIn: false, achievements: [] })).length, 0);
});

test('without a collection the guest fallback is informational, never inferred from workouts or tier', () => {
  for (const view of [{ signedIn: false }, { signedIn: true, tier: 'admin', workoutCount: 100, progress: { completedWorkouts: 100 } }]) {
    const actual = rows(fixture(view));
    assert.deepEqual(actual.map(row => [row.id, row.title, row.earned]), [
      ['first-steps', 'First Steps', false], ['aero', 'Aero', false],
      ['winter-visitor', 'Winter Visitor', false], ['midnight-mover', 'Midnight Mover', false],
    ]);
    assert.equal(actual[0].detail, 'Complete your first workout.');
  }
});

test('only a valid ISO earnedAt earns a row, never earned or reward availability', () => {
  for (const earnedAt of [null, undefined, '', 'invalid', '2026-99-99T01:00:00Z', 1797555600000]) {
    const actual = rows(fixture({ achievements: [{ id: 'first-steps', name: 'First Steps', earnedAt, earned: true, reward: { available: true } }] }));
    assert.equal(actual[0].earned, false, String(earnedAt));
  }
  for (const earnedAt of [earnedTime, '2026-12-18T01:00:00.123Z', '2026-12-18T01:00:00-05:00', '2024-02-29T23:59:59+05:00']) {
    assert.equal(rows(fixture({ achievements: [{ id: 'first-steps', name: 'First Steps', earnedAt, earned: false, reward: null }] }))[0].earned, true);
  }
});

test('earned badges are independent of Pro status and theme reward entitlement', () => {
  for (const tier of ['free', 'paid', 'admin']) {
    const actual = rows(fixture({ signedIn: true, tier, pro: tier !== 'free', achievements: dto.map(row => ({ ...row, reward: { available: false, requiresPro: true } })) }));
    assert.deepEqual(actual.map(row => row.earned), dto.map(row => row.earnedAt !== null));
  }
});

test('complete snapshot updates replace the list without retaining previous awards', () => {
  const screen = fixture({ signedIn: false });
  assert.equal(rows(screen).length, 4);
  screen.update({ signedIn: true, achievements: dto });
  assert.equal(rows(screen).length, 9);
  screen.update({ signedIn: true, achievements: [] });
  assert.equal(rows(screen).length, 0);
  screen.update({ signedIn: false });
  assert.ok(rows(screen).every(row => row.earned === false));
});

test('each guest theme lock focuses exactly one matching informational card', () => {
  for (const { achievementId, name, howTo } of Object.values(GUEST_THEME_LOCKS)) {
    const screen = fixture({ signedIn: false, focusId: achievementId });
    assert.equal(screen.model.focusId, achievementId);
    const matches = rows(screen).filter(row => row.id === screen.model.focusId);
    assert.equal(matches.length, 1, achievementId);
    assert.equal(matches[0].title, name);
    assert.equal(matches[0].detail, howTo);
    assert.equal(matches[0].earned, false);
  }
});

test('a theme lock View achievement link passes focusId into the screen model', () => {
  const focused = fixture({ signedIn: true, achievements: dto, focusId: 'aero' });
  assert.equal(focused.model.focusId, 'aero');
  assert.equal(rows(focused).length, 9);
  assert.equal(Object.hasOwn(fixture({ signedIn: true, achievements: dto }).model, 'focusId'), false);
  assert.equal(Object.hasOwn(fixture({ signedIn: true, achievements: dto, focusId: undefined }).model, 'focusId'), false);
});
