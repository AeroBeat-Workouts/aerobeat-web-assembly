// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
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
