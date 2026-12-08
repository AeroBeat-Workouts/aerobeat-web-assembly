// @ts-check
// Source/config tests only. Import does not create accounts or launch a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKOUT_ACCOUNT_KINDS, workoutAccountConfig, workoutAccountContract, createOwnedWorkoutFixtures } from '../scripts/workout-account-fixture.mjs';
const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
const helper = readFileSync(new URL('../scripts/workout-account-fixture.mjs', import.meta.url), 'utf8');
const flags = (kind, cleared = true) => key => ({ 'workout-account': kind, 'workout-account-cleared': cleared })[key];
const forbidden = new Proxy({}, { get() { throw new Error('credential input unexpectedly read'); } });
test('seven cases use raw tier and separate roles, never a fabricated toggle', () => {
  assert.deepEqual(WORKOUT_ACCOUNT_KINDS, ['guest', 'free', 'paid', 'dev-free', 'dev-paid', 'admin-on', 'admin-off']);
  assert.deepEqual(WORKOUT_ACCOUNT_KINDS.map(k => { const c = workoutAccountContract(k); return [k, c.tier, c.role, c.paid]; }), [
    ['guest', null, null, false], ['free', 'free', null, false], ['paid', 'paid', null, true],
    ['dev-free', 'free', 'dev', false], ['dev-paid', 'paid', 'dev', true],
    ['admin-on', 'admin', 'admin', true], ['admin-off', 'free', 'admin', false],
  ]);
});
test('unselected journeys and guest never inspect credential inputs', () => {
  assert.equal(workoutAccountConfig(['home'], flags('paid'), forbidden), null);
  assert.equal(workoutAccountConfig(['workout-entitlements'], flags('guest'), forbidden).token, null);
});
test('missing clearance, unknown case and missing token fail before any runtime', () => {
  for (const [kind, cleared] of [['paid', false], ['dev', true], ['admin', true]]) assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags(kind, cleared), forbidden), /requires --workout-account/);
  assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags('paid'), {}), /Missing owned genuine/);
  assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags('paid'), { AEROBEAT_WORKOUT_ACCOUNT_TOKEN: ' ' }), /Missing owned genuine/);
});
test('account creation is inert without parent GO', async () => {
  await assert.rejects(createOwnedWorkoutFixtures(), /explicit parent GO/);
});
test('existing runner reuses native setup, token hook, real targets, PNGs and actual Flow', () => {
  const branch = source.slice(source.indexOf('    if (workoutOnly) {'), source.indexOf('    if (accountOnly) {'));
  for (const contract of ['window.__integration.setApiToken(token)', "x.auth.api.request('/v1/music')", "await select('preview-workout-cta')", "session?.state === 'playing'", "await snapshot('playing-flow')", "await select('hud-pause')", "await button('b-button')", "await select(vrMode ? 'pause-exit' : 'pause-quit')", "audio.getStatus().state === 'playing'"]) assert.ok(branch.includes(contract), contract);
  assert.match(source, /accountOnly \|\| workoutOnly/);
  assert.match(source, /if \(vrSmoke \|\| workoutOnly\) \{\s*\/\/ Actual supplier calibration/);
  assert.ok(source.includes("journey === 'workout-entitlements' || vrSmoke ? 'metaQuest2'"));
  assert.match(source, /'workout-entitlements': round5FirstVertical/);
  assert.match(source, /OPTIONS\['workout-entitlements'\] = OPTIONS\['round5-first-vertical'\]/);
  assert.doesNotMatch(branch, /\.fulfill\(|setBodyCalibration|setAthleteDifficulty\(|setWorkoutModifiers\(|\.athlete\s*=(?!=)|\.tier\s*=(?!=)|showRound5\(|startRun\(/);
});
test('owned fixture uses genuine Cognito and full account DELETE, not charged recording smoke', () => {
  for (const call of ['AdminCreateUserCommand', "MessageAction: 'SUPPRESS'", 'AdminSetUserPasswordCommand', 'InitiateAuthCommand', 'AdminGetUserCommand', 'athletes.setTier', 'athletes.setRoles', "call('DELETE', '/v1/me'", "['/v1/me', '/v1/me/data']", "status: 'failed'"]) assert.ok(helper.includes(call), call);
  assert.doesNotMatch(helper, /import\([^\n]*smoke-installed|workout-recordings|client-batch|ClientSecret\s*:/);
  assert.ok(helper.indexOf('await owned(a)') < helper.indexOf("call('DELETE', '/v1/me'"));
  assert.ok(helper.indexOf('const row = await owned(a)') < helper.indexOf('await athletes.setTier'));
  assert.match(helper, /AEROBEAT_WORKOUT_ACCOUNT_TOKEN: a\?\.token/);
  assert.match(helper, /finally \{[\s\S]*await fixtures.cleanup\(\)/);
});
