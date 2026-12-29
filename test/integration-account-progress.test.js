// @ts-check
// bfbg.36: Account "Your progress" reads only existing server data, in parallel; unknown stays null.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isoWeek, weeklyMinutes, accountProgressView, readAccountProgress, recommendedDifficulty, favoriteMode, PROGRESS_WEEKS } from '../src/integration/account-progress.js';

test('isoWeek matches the server week keys (Monday start, Thursday year)', () => {
  assert.equal(isoWeek('2026-12-28'), '2026-W53');
  assert.equal(isoWeek('2026-12-07'), '2026-W50');
  assert.equal(isoWeek('2027-01-03'), '2026-W53');
  assert.equal(isoWeek('2027-01-04'), '2027-W01');
});

test('weeklyMinutes keeps the last 12 server weeks, oldest first, and zero-fills missing weeks', () => {
  const now = Date.parse('2026-12-28T17:00:00Z');
  const weeks = weeklyMinutes([{ week: '2026-W30', minutes: 99 }, { week: '2026-W45', minutes: 20 }, { week: '2026-W53', minutes: 35.5 }, { week: '2026-W52', minutes: -4 }], now);
  assert.equal(weeks.length, PROGRESS_WEEKS);
  assert.deepEqual(weeks, [0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 0, 35.5]);
  assert.equal(weeklyMinutes(undefined, now), null);
  assert.deepEqual(weeklyMinutes([], now), Array(12).fill(0));
});

test("weeklyMinutes follows the server's 05:00 UTC day at week boundaries, whatever the browser zone", () => {
  const trends = [{ week: '2026-W52', minutes: 10 }, { week: '2026-W53', minutes: 20 }];
  // Sunday 22:30 Pacific = Monday 06:30 UTC: the server already files plays under W53.
  assert.equal(weeklyMinutes(trends, Date.parse('2026-12-28T06:30:00Z')).at(-1), 20);
  // Monday 08:30 Tokyo = Sunday 23:30 UTC (server day still Sunday): this week is still W52.
  assert.equal(weeklyMinutes(trends, Date.parse('2026-12-27T23:30:00Z')).at(-1), 10);
  // Monday 04:59 UTC is still the server's Sunday.
  assert.equal(weeklyMinutes(trends, Date.parse('2026-12-28T04:59:00Z')).at(-1), 10);
  assert.equal(weeklyMinutes(trends, Date.parse('2026-12-28T05:00:00Z')).at(-1), 20);
});

test('accountProgressView prefers server calories, never invents values, and locks trends for free athletes', () => {
  const loading = accountProgressView({ server: { lifetimeWorkoutMinutes: 269.2 }, localCalories: 300, paid: false });
  assert.deepEqual(loading, { lifetimeWorkoutMinutes: 269.2, completedWorkouts: null, estimatedCalories: 300, recommendedDifficulty: null, favoriteMode: null, weeklyMinutes: null, trendsLocked: false, trendsUnavailable: false });
  const free = accountProgressView({ server: { lifetimeWorkoutMinutes: 269.2, lifetimeEstimatedCalories: null }, localCalories: 300, paid: false, reads: { stats: false, workouts: 3, recommended: 'Hard', favorite: 'Flow', weeks: null } });
  assert.equal(free.trendsLocked, true); assert.equal(free.weeklyMinutes, null); assert.ok(!('currentStreakDays' in free), 'no streak tiles without stats');
  const pro = accountProgressView({ server: { lifetimeEstimatedCalories: 5123 }, localCalories: 300, paid: true, reads: { stats: false, workouts: 0, recommended: 'Expert', favorite: 'Boxing', weeks: [1, 2], trendsFailed: false } });
  assert.equal(pro.estimatedCalories, 5123); assert.equal(pro.completedWorkouts, 0); assert.equal(pro.recommendedDifficulty, 'Expert'); assert.equal(pro.favoriteMode, 'Boxing');
  assert.deepEqual(pro.weeklyMinutes, [1, 2]); assert.equal(pro.trendsLocked, false);
  assert.equal(accountProgressView({ server: undefined, paid: true }).lifetimeWorkoutMinutes, null);
  assert.equal(accountProgressView({ server: undefined, paid: true, reads: { stats: false, weeks: null, trendsFailed: true } }).trendsUnavailable, true);
});

test('accountProgressView with /v1/me/stats: its time, workouts, streaks and weeks for every athlete', () => {
  const reads = { stats: true, minutes: 42.5, workouts: 7, recommended: 'Medium', favorite: 'Flow', currentStreakDays: 0, bestStreakDays: null, weeks: [0, 12.5] };
  const free = accountProgressView({ server: { lifetimeWorkoutMinutes: 999, lifetimeEstimatedCalories: 880 }, localCalories: 5, paid: false, reads });
  assert.deepEqual(free, { lifetimeWorkoutMinutes: 42.5, completedWorkouts: 7, estimatedCalories: 880, recommendedDifficulty: 'Medium', favoriteMode: 'Flow',
    currentStreakDays: 0, bestStreakDays: null, weeklyMinutes: [0, 12.5], trendsLocked: false, trendsUnavailable: false });
  assert.equal(accountProgressView({ server: { lifetimeWorkoutMinutes: 999 }, paid: true, reads: { ...reads, minutes: null } }).lifetimeWorkoutMinutes, null, 'stats null stays unknown');
});

test('bfbg.47: recommended difficulty uses the five labels from targetLevel; favorite mode is Flow or Boxing', () => {
  assert.deepEqual([1.2, 2, 2.6, 3.2, 4.1, 5.3, 5.99, 6.4, 9].map(recommendedDifficulty), ['Easy', 'Easy', 'Easy', 'Medium', 'Hard', 'Expert', 'Expert', 'Expert+', 'Expert+']);
  assert.equal(recommendedDifficulty(null), null); assert.equal(recommendedDifficulty(Number.NaN), null); assert.equal(recommendedDifficulty(undefined), null);
  assert.equal(favoriteMode({ 'flow-vr': 9496, 'flow-webcam': 1728, 'boxing-vr': 426, 'boxing-webcam': 303 }), 'Flow');
  assert.equal(favoriteMode({ 'flow-vr': 10, 'boxing-webcam': 11 }), 'Boxing');
  assert.equal(favoriteMode({}), null); assert.equal(favoriteMode(null), null); assert.equal(favoriteMode({ 'flow-vr': 0, 'boxing-vr': -3 }), null);
});

const STATS = { totalWorkoutMinutes: 42.5, workoutsCompleted: 7, currentStreakDays: 3, bestStreakDays: 9,
  favoritePlaylist: { id: 'winter', title: 'Winter Nights', plays: 4 }, topGenre: { tag: 'electronic', name: 'Electronic', plays: 11 },
  weeklyMinutes: Array.from({ length: 12 }, (_, i) => ({ week: `2026-W${42 + i}`, minutes: i === 11 ? 12.5 : 0 })) };

test('readAccountProgress uses /v1/me/stats when it answers 200 (no achievements/trends calls)', async () => {
  const seen = []; let open = 0, peak = 0;
  const request = async path => { seen.push(path); open++; peak = Math.max(peak, open); await new Promise(r => setTimeout(r, 5)); open--;
    return path.startsWith('/v1/me/stats') ? { status: 200, body: STATS } : path === '/v1/rating' ? { status: 200, body: { score: 90, blended: 5.99, playSeconds30d: { 'flow-vr': 9496, 'boxing-vr': 426 } } } : { status: 500, body: null }; };
  for (const paid of [false, true]) {
    seen.length = 0;
    const reads = await readAccountProgress(request, { paid, tz: 'America/New_York' });
    assert.deepEqual(seen.sort(), ['/v1/me/stats?tz=America%2FNew_York&weeks=12', '/v1/rating']);
    assert.equal(peak, 2, 'stats and rating are read in parallel');
    assert.deepEqual(reads, { stats: true, recommended: 'Expert', favorite: 'Flow', minutes: 42.5, workouts: 7, currentStreakDays: 3, bestStreakDays: 9, weeks: [...Array(11).fill(0), 12.5], trendsFailed: false });
  }
  const nulls = await readAccountProgress(async path => path.startsWith('/v1/me/stats')
    ? { status: 200, body: { totalWorkoutMinutes: null, workoutsCompleted: 0, currentStreakDays: null, bestStreakDays: null, favoritePlaylist: null, topGenre: null, weeklyMinutes: [] } }
    : { status: 200, body: {} }, { paid: false, tz: null });
  assert.deepEqual(nulls, { stats: true, recommended: null, favorite: null, minutes: null, workouts: 0, currentStreakDays: null, bestStreakDays: null, weeks: [], trendsFailed: false });
});

test('readAccountProgress falls back to achievements and (Pro) trends on stats 404, a network error or no route', async () => {
  const now = Date.parse('2026-12-28T17:00:00Z');
  const reply = { '/v1/me/achievements': { status: 200, body: { completedWorkouts: 42 } }, '/v1/rating': { status: 200, body: { score: 10, blended: 2, playSeconds30d: { 'boxing-webcam': 300, 'flow-webcam': 120 } } },
    '/v1/me/trends': { status: 200, body: { weeks: [{ week: '2026-W53', minutes: 30 }] } } };
  // 404, a network error, or today's live answer for the undeployed route (web-api throws on 400 'no route').
  const noRoute = Object.assign(new Error('no route for GET /v1/me/stats'), { status: 400, code: 'invalid_request' });
  for (const missing of [async () => ({ status: 404, body: null }), async () => { throw new TypeError('Failed to fetch'); }, async () => { throw noRoute; }]) {
    const seen = [];
    const request = async path => { seen.push(path); return path.startsWith('/v1/me/stats') ? missing() : reply[path]; };
    const pro = await readAccountProgress(request, { paid: true, now, tz: 'UTC' });
    assert.deepEqual(seen.sort(), ['/v1/me/achievements', '/v1/me/stats?tz=UTC&weeks=12', '/v1/me/trends', '/v1/rating']);
    assert.deepEqual(pro, { stats: false, recommended: 'Easy', favorite: 'Boxing', workouts: 42, weeks: [...Array(11).fill(0), 30], trendsFailed: false });
    seen.length = 0;
    const free = await readAccountProgress(request, { paid: false, now, tz: 'UTC' });
    assert.ok(!seen.includes('/v1/me/trends'), 'free athletes do not call the Pro-only trends route');
    assert.deepEqual(free, { stats: false, recommended: 'Easy', favorite: 'Boxing', workouts: 42, weeks: null, trendsFailed: false });
  }
  const failing = await readAccountProgress(async path => { if (path === '/v1/rating') throw new Error('offline'); return path === '/v1/me/trends' ? { status: 403, body: { code: 'forbidden_tier' } } : { status: 404, body: null }; }, { paid: true, now });
  assert.deepEqual(failing, { stats: false, recommended: null, favorite: null, workouts: null, weeks: null, trendsFailed: true });
});

test('showAccountPlace starts progress reads before awaiting the profile and updates the page afterwards', () => {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('async function showAccountPlace()'), source.indexOf('// Invite links open'));
  const start = body.indexOf('readAccountProgress('), wait = body.search(/await (Promise\.all\(\[)?auth\.api\.friends\.me\(\)/);
  assert.ok(start > 0 && wait > start, 'progress reads start before the profile read is awaited');
  assert.ok(!/await progressReads|await readAccountProgress/.test(body), 'the page never waits on progress reads');
  assert.match(body, /refreshHomeWeek\(\)/, '/v1/me?tz= is refreshed for lifetime minutes and calories');
});
