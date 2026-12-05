// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ageView } from '../src/integration/friends.js';
import { daysInMonth, ownBirthday, birthdayDateError, birthdayPayload, stepBirthdayDay, isLocalBirthday } from '../src/integration/birthday.js';

test('Gregorian month lengths include century leap rules', () => {
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(daysInMonth(1900, 2), 28);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2025, 2), 28);
  assert.equal(daysInMonth(2025, 4), 30);
  assert.equal(daysInMonth(2025, 12), 31);
  assert.equal(daysInMonth(2025, 13), 0);
});
test('unknown legacy birthday stays unknown; normalize only month/day', () => {
  assert.equal(ownBirthday(null), null);
  assert.equal(ownBirthday({}), null);
  assert.equal(ownBirthday({ birthday: null }), null);
  assert.deepEqual(ownBirthday({ birthday: { month: 2, day: 29, year: 2000 } }), { month: 2, day: 29 });
  for (const birthday of [{ month: 2, day: 30 }, { month: 0, day: 1 }, { month: 1, day: '1' }]) assert.equal(ownBirthday({ birthday }), null);
});
test('optional day omitted, never sent as null; a valid supplied day is sent', () => {
  assert.deepEqual(birthdayPayload({ year: 2000, month: 2, day: null }), { year: 2000, month: 2 });
  assert.deepEqual(birthdayPayload({ year: 2000, month: 2, day: 29 }), { year: 2000, month: 2, day: 29 });
  for (const day of [0, 30, 1.5, '1']) assert.throws(() => birthdayPayload({ year: 2000, month: 2, day }));
});
test('changing month/year never silently changes the selected day', () => {
  const draft = { year: 2000, month: 2, day: 29 };
  assert.equal(birthdayDateError(draft), '');
  draft.year = 2001;
  assert.match(birthdayDateError(draft), /valid day/);
  assert.equal(draft.day, 29);
  assert.throws(() => birthdayPayload(draft));
});
test('native day stepping handles unknown, valid bounds and an invalid draft', () => {
  assert.equal(stepBirthdayDay(null, 1, 2001, 2), 1);
  assert.equal(stepBirthdayDay(null, -1, 2001, 2), 28);
  assert.equal(stepBirthdayDay(1, -1, 2000, 2), 29);
  assert.equal(stepBirthdayDay(29, 1, 2000, 2), 1);
  assert.equal(stepBirthdayDay(29, -1, 2001, 2), 28);
});
test('birthday follows local calendar, not UTC; no substitute leap birthday', () => {
  const old = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    const now = new Date('2026-12-03T01:00:00Z');
    assert.equal(now.getDate(), 2);
    assert.equal(isLocalBirthday({ month: 12, day: 2 }, now), true);
    assert.equal(isLocalBirthday({ month: 12, day: 3 }, now), false);
    assert.equal(isLocalBirthday(null, now), false);
    assert.equal(isLocalBirthday({ month: 2, day: 29 }, new Date(2025, 1, 28)), false);
    assert.equal(isLocalBirthday({ month: 2, day: 29 }, new Date(2025, 2, 1)), false);
    assert.equal(isLocalBirthday({ month: 2, day: 29 }, new Date(2024, 1, 29)), true);
  } finally { if (old === undefined) delete process.env.TZ; else process.env.TZ = old; }
});

// Execute the real controller functions with source-level dependencies, not installed proof.
const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function controller(band = 'adult', status = 200) {
  const writes = [], views = [], events = [];
  const host = { show(build) { build({}); }, close() { events.push('close'); } };
  const auth = { tier: null, athlete: { athleteId: 'source-only' }, api: {
    async request(path, options) { writes.push({ path, ...options }); return { status, body: { band } }; },
    async refresh() { events.push('refresh'); },
  }, async signOut() { events.push('signOut'); auth.athlete = null; await runtime.applyAthlete(); } };
  const context = {
    auth, state: {}, menu: null, pc: null, kitHost: host, overlays: { reset() {} }, sms: { open: false },
    friendsCtl: { async refresh() {} }, isPremium: () => false,
    applyCaptureAccount: async () => {}, applyHomeTheme: async () => {}, refreshOwnBirthday: async () => {},
    syncFriendsOverlays() {}, refreshRound5() {}, closeSms() {},
    showAccountPlace: async () => { events.push('account'); }, showHandlePlace: async () => { events.push('handle'); },
    showRound5: (route, view) => { events.push(route); if (route === 'birthday') views.push({ ...view }); },
    birthdayDateError, birthdayPayload, stepBirthdayDay, isLocalBirthday, ageView,
    message: (error) => error.message,
  };
  const setupLine = app.slice(app.indexOf('const setup ='), app.indexOf('\n', app.indexOf('const setup =')));
  const reset = app.slice(app.indexOf('function resetBirthdayDraft()'), app.indexOf('async function editBirthday()'));
  const cancel = app.slice(app.indexOf('async function cancelSetup()'), app.indexOf('/** @param {boolean} [goHome] */'));
  const age = app.slice(app.indexOf('async function showAgePlace()'), app.indexOf('async function showHandlePlace()'));
  const apply = app.slice(app.indexOf('async function applyAthlete()'), app.indexOf('// Friends tab (glass kit'));
  const runtime = vm.runInNewContext(`${setupLine}\n${reset}\n${cancel}\n${age}\n${apply}\n({setup,ageAction,showAgePlace,cancelSetup,applyAthlete})`, context);
  Object.assign(runtime.setup, { year: 2000, month: 2, day: 29, editing: true, ageOpen: true });
  return { ...runtime, writes, views, events };
}

test('Save confirms inline without writing; Change unlocks and only Yes saves the exact draft', async () => {
  const c = controller();
  await c.ageAction('confirm');
  assert.equal(c.writes.length, 0, 'a stale Yes cannot bypass Save');
  await c.ageAction('save');
  assert.equal(c.setup.confirming, true);
  assert.equal(c.writes.length, 0);
  await c.ageAction('year-up');
  assert.equal(c.setup.year, 2000, 'confirmation freezes the selected date');
  await c.ageAction('edit');
  assert.equal(c.setup.confirming, false);
  await c.ageAction('save');
  await c.ageAction('confirm');
  assert.equal(c.writes.length, 1);
  assert.equal(c.writes[0].path, '/v1/me/age');
  assert.deepEqual(JSON.parse(JSON.stringify(c.writes[0].body)), { year: 2000, month: 2, day: 29 });
  assert.ok(c.events.includes('account'));
  assert.equal(c.setup.day, null, 'transient saved draft is cleared');
});

test('invalid draft does not confirm or save; a failed real request keeps correction available', async () => {
  const invalid = controller();
  invalid.setup.year = 2001;
  await invalid.ageAction('save');
  assert.equal(invalid.setup.confirming, false);
  assert.equal(invalid.writes.length, 0);
  const failed = controller('adult', 503);
  await failed.ageAction('save'); await failed.ageAction('confirm');
  assert.equal(failed.setup.ageOpen, true);
  assert.equal(failed.setup.ageSaving, false);
  assert.match(failed.views.at(-1).error, /Could not save your birthday/);
  await failed.ageAction('edit');
  assert.equal(failed.setup.confirming, false);
});

test('today prompt comes from the real local month/day, not the entered year', async () => {
  const c = controller(), now = new Date();
  Object.assign(c.setup, { month: now.getMonth() + 1, day: now.getDate(), year: 1988 });
  await c.ageAction('save');
  assert.equal(c.views.at(-1).happyBirthday, true);
  c.setup.day = null;
  await c.showAgePlace();
  assert.equal(c.views.at(-1).happyBirthday, false);
});

test('under13 explanation survives both guest refreshes and closes only on guest continuation', async () => {
  const c = controller('under13');
  await c.ageAction('save'); await c.ageAction('confirm');
  assert.equal(c.writes.length, 1);
  assert.ok(c.events.includes('signOut'));
  assert.equal(c.events.includes('close'), false, 'auth refresh must not silently close the explanation');
  assert.equal(c.events.includes('home'), false, 'both guest refreshes preserve the native birthday route');
  assert.equal(c.setup.ageOpen, true);
  assert.equal(c.setup.under13Notice, true);
  assert.equal(c.views.at(-1).under13Notice, true);
  await c.ageAction('save');
  assert.equal(c.writes.length, 1, 'guest notice cannot submit another age');
  await c.ageAction('guest');
  assert.equal(c.setup.under13Notice, false);
  assert.equal(c.setup.ageOpen, false);
  assert.equal(c.events.filter(x => x === 'close').length, 1);
  assert.equal(c.events.filter(x => x === 'home').length, 1, 'Continue as guest returns to native Home exactly once');
});
