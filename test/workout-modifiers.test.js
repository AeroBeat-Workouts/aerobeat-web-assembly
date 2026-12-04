// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutEquipmentPosesMatch, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";

test("default choices preserve the authored variant; bounded choices bind sorted runtime IDs", () => {
  assert.deepEqual(defaultWorkoutModifiers, { seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false });
  assert.deepEqual(normalizeWorkoutModifiers({}), defaultWorkoutModifiers);
  assert.deepEqual(workoutModifierIds(defaultWorkoutModifiers), []);
  for (const hand of ["left", "right"]) for (const speed of [0.75, 1, 1.25]) {
    const choices = normalizeWorkoutModifiers({ seated: true, oneHanded: hand, speed, mirror: false });
    assert.ok(Object.isFrozen(choices));
    const ids = workoutModifierIds(choices);
    assert.deepEqual(ids, [...ids].sort());
    assert.equal(activeWorkoutHand(ids), hand, "chosen physical hand retains its role");
    assert.equal(ids.includes("mirror"), false);
    assert.equal(ids.includes("speed_slow"), speed === 0.75);
    assert.equal(ids.includes("speed_fast"), speed === 1.25);
  }
});

test("unsupported values and removed no-fail reject without invoking accessors", () => {
  for (const value of [null, [], { seated: "true" }, { oneHanded: "both" }, { speed: 2 }, { speed: NaN }, { speed: "1" }, { mirror: 1 }, { noFail: true }]) assert.throws(() => normalizeWorkoutModifiers(value), TypeError);
  let invoked = false;
  assert.throws(() => normalizeWorkoutModifiers({ get speed() { invoked = true; return 1; } }), TypeError);
  assert.equal(invoked, false);
  for (const field of ["noObstacles", "noBombs"]) {
    for (const invalid of [undefined, null, 0, 1, "true", [], {}]) {
      assert.throws(() => normalizeWorkoutModifiers({ [field]: invalid }), TypeError);
    }
    assert.throws(() => normalizeWorkoutModifiers(Object.defineProperty({}, field, {
      enumerable: true, get() { invoked = true; return true; }
    })), TypeError);
    assert.throws(() => normalizeWorkoutModifiers(Object.defineProperty({}, field, { value: true })), TypeError);
  }
  assert.equal(invoked, false, "new field accessors are never invoked");
});

test("hazard choices compose and retain desired bombs across mode switches", () => {
  for (const noObstacles of [false, true]) for (const noBombs of [false, true]) {
    const choices = normalizeWorkoutModifiers({ seated: true, oneHanded: "left", speed: .75, mirror: false, noObstacles, noBombs });
    for (const mode of [undefined, "flow", "boxing"]) {
      const expected = ["seated", "one_handed_left", "speed_slow",
        ...(noObstacles ? ["no_obstacles"] : []),
        ...(noBombs && mode !== "boxing" ? ["no_bombs"] : [])].sort();
      const ids = workoutModifierIds(choices, mode);
      assert.deepEqual(ids, expected);
      assert.ok(Object.isFrozen(ids));
      assert.ok(ids.every((id) => workoutRuntimeModifierIds.includes(id)));
    }
    assert.equal(choices.noBombs, noBombs, "Boxing applicability does not erase desired Flow choice");
    assert.deepEqual(workoutModifierIds(choices, "flow"), workoutModifierIds(choices));
    assert.ok(Object.isFrozen(choices));
  }
});

test("mirror remains available without one-handed mode in both modes", () => {
  const choices = normalizeWorkoutModifiers({ mirror: true, seated: true, noObstacles: true, noBombs: true });
  for (const mode of ["flow", "boxing"]) {
    const ids = workoutModifierIds(choices, mode);
    assert.deepEqual(ids, ["mirror", "no_obstacles", "seated", ...(mode === "flow" ? ["no_bombs"] : [])].sort());
    assert.equal(activeWorkoutHand(ids), null);
    assert.equal(workoutEquipmentPosesMatch([{ role: "left_wrist" }, { role: "right_wrist" }], ids), true);
    assert.equal(workoutEquipmentPosesMatch([{ role: "left_wrist" }], ids), false);
  }
});

test("mirror and either one-handed choice reject atomically", () => {
  for (const hand of ["left", "right"]) {
    const accepted = normalizeWorkoutModifiers({ oneHanded: hand, seated: true, noObstacles: true, noBombs: true });
    const conflicting = { ...accepted, mirror: true };
    const before = { ...conflicting };
    assert.throws(() => normalizeWorkoutModifiers(conflicting), {
      name: "TypeError", message: "Mirror and one-handed mode cannot be combined"
    });
    assert.deepEqual(conflicting, before, "rejection does not rewrite the requested record");
    assert.equal(accepted.mirror, false, "previous accepted settings remain intact");
    assert.equal(accepted.oneHanded, hand);
    assert.ok(Object.isFrozen(accepted));
    assert.deepEqual(normalizeWorkoutModifiers({ mirror: true }), { ...defaultWorkoutModifiers, mirror: true });
  }
});

test("scoring forwarding accepts exact active roles, never stale opposite hand", () => {
  const left = [{ role: "left_wrist" }], right = [{ role: "right_wrist" }];
  for (const hand of ["left", "right"]) {
    const ids = [`one_handed_${hand}`], own = hand === "left" ? left : right, opposite = hand === "left" ? right : left;
    assert.equal(workoutEquipmentPosesMatch(own, ids), true);
    for (const poses of [[], opposite, [...left, ...right], [...own, ...own]]) assert.equal(workoutEquipmentPosesMatch(poses, ids), false);
  }
  assert.equal(workoutEquipmentPosesMatch([...right, ...left], []), true);
  for (const poses of [[], left, right, [...left, ...left]]) assert.equal(workoutEquipmentPosesMatch(poses, []), false);
});

test("full-record normalization defaults omitted hazards and rejects atomically", () => {
  const selected = normalizeWorkoutModifiers({ noObstacles: true, noBombs: true });
  assert.deepEqual(selected, { ...defaultWorkoutModifiers, noObstacles: true, noBombs: true });
  assert.deepEqual(normalizeWorkoutModifiers({ mirror: true }), { ...defaultWorkoutModifiers, mirror: true });
  assert.throws(() => normalizeWorkoutModifiers({ ...selected, noBombs: "yes" }), TypeError);
  assert.deepEqual(selected, { ...defaultWorkoutModifiers, noObstacles: true, noBombs: true });
  assert.deepEqual(defaultWorkoutModifiers, { seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false });
});
