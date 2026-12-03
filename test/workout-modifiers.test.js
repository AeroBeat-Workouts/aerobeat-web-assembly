// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutModifierIds } from "../src/workout-modifiers.js";

test("default choices preserve the authored variant; bounded choices bind sorted runtime IDs", () => {
  assert.deepEqual(workoutModifierIds(defaultWorkoutModifiers), []);
  for (const hand of ["left", "right"]) for (const speed of [0.75, 1, 1.25]) {
    const choices = normalizeWorkoutModifiers({ seated: true, oneHanded: hand, speed, mirror: true });
    assert.ok(Object.isFrozen(choices));
    const ids = workoutModifierIds(choices);
    assert.deepEqual(ids, [...ids].sort());
    assert.equal(activeWorkoutHand(ids), hand, "mirror never changes selected physical hand");
    assert.equal(ids.includes("speed_slow"), speed === 0.75);
    assert.equal(ids.includes("speed_fast"), speed === 1.25);
  }
});

test("unsupported values and removed no-fail reject without invoking accessors", () => {
  for (const value of [null, [], { seated: "true" }, { oneHanded: "both" }, { speed: 2 }, { speed: NaN }, { speed: "1" }, { mirror: 1 }, { noFail: true }]) assert.throws(() => normalizeWorkoutModifiers(value), TypeError);
  let invoked = false;
  assert.throws(() => normalizeWorkoutModifiers({ get speed() { invoked = true; return 1; } }), TypeError);
  assert.equal(invoked, false);
});
