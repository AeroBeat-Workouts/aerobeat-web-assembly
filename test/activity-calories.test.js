import test from 'node:test';
import assert from 'node:assert/strict';
import { songActivity, addCalories, calorieTotal, clearCalories } from '../src/activity-calories.js';

test('local totals keep fractions and measured zero, isolate athletes and tolerate unavailable storage', () => {
  const values = new Map();
  const store = { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k) };
  for (const amount of [undefined, -1, NaN, Infinity]) addCalories(store, 'one', amount);
  addCalories(store, null, 5);
  assert.equal(values.size, 0);
  addCalories(store, 'one', 0.4);
  assert.equal(calorieTotal(store, 'one'), 0);
  addCalories(store, 'one', 0.4);
  addCalories(store, 'two', 4.9);
  assert.equal(calorieTotal(store, 'one'), 1);
  clearCalories(store, 'one');
  assert.equal(calorieTotal(store, 'one'), undefined);
  assert.equal(calorieTotal(store, 'two'), 5);
  const unavailable = () => { throw new Error('storage disabled'); };
  const denied = { getItem: unavailable, setItem: unavailable, removeItem: unavailable };
  addCalories(denied, 'one', 5);
  assert.equal(calorieTotal(denied, 'one'), undefined);
  clearCalories(denied, 'one');
});

const play = { purpose: 'play', state: 'completed' };

test('physical play scales with successful moves in this song only', () => {
  for (const input of ['xr', 'camera']) {
    assert.deepEqual(songActivity(play, input, { hits: 60 }), { caloriesEstimate: 4.9 });
    assert.deepEqual(songActivity(play, input, { hits: 30 }), { caloriesEstimate: 2.45 });
    assert.deepEqual(songActivity(play, input, { hits: 0, misses: 120 }), {});
    assert.equal(Math.round(songActivity(play, input, { hits: 1 }).caloriesEstimate), 0);
  }
});

test('elapsed time, pauses, misses and score add no credit', () => {
  for (const state of ['paused_manual', 'paused_tracking', 'completed']) {
    const session = { ...play, state, timelinePositionMs: 600000 };
    assert.deepEqual(songActivity(session, 'xr', { hits: 60, misses: 500, score: 99999 }), { caloriesEstimate: 4.9 });
  }
});

test('mouse, visual tests, replay and unknown sources omit estimates', () => {
  for (const input of ['mouse', 'replay', undefined]) assert.deepEqual(songActivity(play, input, { hits: 60 }), {});
  for (const input of ['camera', 'xr']) assert.deepEqual(songActivity({ purpose: 'visual_test' }, input, { hits: 60 }), {});
  assert.deepEqual(songActivity(null, 'xr', { hits: 60 }), {});
});

test('missing or invalid hit data is not a measured zero', () => {
  assert.deepEqual(songActivity(play, 'camera', null), {});
  for (const hits of [undefined, null, '60', -1, 0.5, NaN, Infinity, 2 ** 53]) {
    assert.deepEqual(songActivity(play, 'camera', { hits }), {});
  }
});
