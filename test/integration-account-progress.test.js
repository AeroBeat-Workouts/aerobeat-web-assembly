// @ts-check
// bfbg.36: Account "Your progress" reads only existing server data, in parallel; unknown stays null.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isoWeek, weeklyMinutes, accountProgressView, readAccountProgress, PROGRESS_WEEKS } from '../src/integration/account-progress.js';

test('isoWeek matches the server week keys (Monday start, Thursday year)', () => {
  assert.equal(isoWeek(new Date(2026, 11, 28)), '2026-W53');
  assert.equal(isoWeek(new Date(2026, 11, 7)), '2026-W50');
  assert.equal(isoWeek(new Date(2027, 0, 3)), '2026-W53');
  assert.equal(isoWeek(new Date(2027, 0, 4)), '2027-W01');
});

test('weeklyMinutes keeps the last 12 weeks, oldest first, and zero-fills missing weeks', () => {
  const now = new Date(2026, 11, 28);
  const weeks = weeklyMinutes([{ week: '2026-W30', minutes: 99 }, { week: '2026-W45', minutes: 20 }, { week: '2026-W53', minutes: 35.5 }, { week: '2026-W52', minutes: -4 }], now);
  assert.equal(weeks.length, PROGRESS_WEEKS);
  assert.deepEqual(weeks, [0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 0, 35.5]);
  assert.equal(weeklyMinutes(undefined, now), null);
  assert.deepEqual(weeklyMinutes([], now), Array(12).fill(0));
});

test('accountProgressView prefers server calories, never invents values, and locks trends for free athletes', () => {
  const free = accountProgressView({ server: { lifetimeWorkoutMinutes: 269.2, lifetimeEstimatedCalories: null }, localCalories: 300, paid: false });
  assert.deepEqual(free, { lifetimeWorkoutMinutes: 269.2, completedWorkouts: null, estimatedCalories: 300, athleteScore: null, weeklyMinutes: null, trendsLocked: true, trendsUnavailable: false });
  const pro = accountProgressView({ server: { lifetimeEstimatedCalories: 5123 }, localCalories: 300, paid: true, reads: { workouts: 0, score: 57, weeks: [1, 2], trendsFailed: false } });
  assert.equal(pro.estimatedCalories, 5123); assert.equal(pro.completedWorkouts, 0); assert.equal(pro.athleteScore, 57);
  assert.deepEqual(pro.weeklyMinutes, [1, 2]); assert.equal(pro.trendsLocked, false);
  assert.equal(accountProgressView({ server: undefined, paid: true }).lifetimeWorkoutMinutes, null);
  assert.equal(accountProgressView({ server: undefined, paid: true, reads: { weeks: null, trendsFailed: true } }).trendsUnavailable, true);
});

test('readAccountProgress reads achievements, rating and (Pro only) trends in parallel; each failure stays unknown', async () => {
  const seen = []; let open = 0, peak = 0;
  const reply = { '/v1/me/achievements': { status: 200, body: { completedWorkouts: 42 } }, '/v1/rating': { status: 200, body: { score: 57 } },
    '/v1/me/trends': { status: 200, body: { weeks: [{ week: '2026-W53', minutes: 30 }] } } };
  const request = async path => { seen.push(path); open++; peak = Math.max(peak, open); await new Promise(r => setTimeout(r, 5)); open--; return reply[path]; };
  const now = new Date(2026, 11, 28);
  const pro = await readAccountProgress(request, { paid: true, now });
  assert.deepEqual([...seen].sort(), ['/v1/me/achievements', '/v1/me/trends', '/v1/rating']);
  assert.equal(peak, 3, 'reads run in parallel');
  assert.deepEqual(pro, { workouts: 42, score: 57, weeks: [...Array(11).fill(0), 30], trendsFailed: false });
  seen.length = 0;
  const free = await readAccountProgress(request, { paid: false, now });
  assert.ok(!seen.includes('/v1/me/trends'), 'free athletes do not call the Pro-only trends route');
  assert.deepEqual(free, { workouts: 42, score: 57, weeks: null, trendsFailed: false });
  const failing = await readAccountProgress(async path => { if (path === '/v1/rating') throw new Error('offline'); return path === '/v1/me/trends' ? { status: 403, body: { code: 'forbidden_tier' } } : { status: 200, body: {} }; }, { paid: true, now });
  assert.deepEqual(failing, { workouts: null, score: null, weeks: null, trendsFailed: true });
});

test('showAccountPlace starts progress reads before awaiting the profile and updates the page afterwards', () => {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('async function showAccountPlace()'), source.indexOf('// Invite links open'));
  const start = body.indexOf('readAccountProgress('), wait = body.indexOf('await auth.api.friends.me()');
  assert.ok(start > 0 && wait > start, 'progress reads start before the profile read is awaited');
  assert.ok(!/await progressReads|await readAccountProgress/.test(body), 'the page never waits on progress reads');
  assert.match(body, /refreshHomeWeek\(\)/, '/v1/me?tz= is refreshed for lifetime minutes and calories');
});
