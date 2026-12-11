// @ts-check
// Executes real façade/capture bodies using the established source-only method pattern.
// This is not a browser or installed entitlement result.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { difficultyLevels, effectiveAthleteDifficulty } from "../src/athlete-adaptive.js";
import { createRunRecipe } from "../src/integration/run-recipe.js";

const production = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const start = production.indexOf("\n  setAthleteDifficulty(");
const end = production.indexOf("\n  }\n", start) + 5;
assert.ok(start >= 0 && end > start);
const setAthleteDifficulty = Function("effectiveAthleteDifficulty", "difficultyLevels", `return ({${production.slice(start, end).trim()}}).setAthleteDifficulty;`)(effectiveAthleteDifficulty, difficultyLevels);

const hostSource = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
const snapshotStart = hostSource.indexOf("function workoutPreparationSnapshot(");
const snapshotEnd = hostSource.indexOf("\n}\n", snapshotStart) + 2;
assert.ok(snapshotStart >= 0 && snapshotEnd > snapshotStart);

for (const paid of [false, undefined, true]) test(`real public façade preserves free manual difficulty and captured recipe; paid=${paid}`, () => {
  const game = { graph: {}, connectedGeneration: 1, athleteDifficulty: effectiveAthleteDifficulty(null) };
  const vertical = { difficulty: "auto", previewAuthGeneration: 1 };
  for (let value = 1; value <= 5; value++) {
    assert.equal(setAthleteDifficulty.call(game, value, { paid }), value);
    assert.deepEqual(game.athleteDifficulty, { mode: "fixed", level: Object.keys(difficultyLevels)[value - 1] });
  }
  vertical.difficulty = setAthleteDifficulty.call(game, 4, { paid });
  const selected = game.athleteDifficulty;
  const bindings = {
    vertical, game, state: { athleteTier: paid === true ? "paid" : "free" }, auth: { athlete: null },
    menu: {}, calibrationUi: { generation: 1, accountId: null, savedCommit: null },
    previewModifiers: () => ({ locked: false, noObstacles: false, noBombs: false, speed: 1 }),
    createRunRecipe, isThemePickerTier: () => paid === true, readPlaylistThemeToggle: () => true,
    pickerStorage: () => null
  };
  const capture = Function(...Object.keys(bindings), `${hostSource.slice(snapshotStart, snapshotEnd)}; return workoutPreparationSnapshot;`)(...Object.values(bindings));
  const choices = { mode: "flow", lane: "off", knees: false };
  const snapshot = capture({ id: "original-playlist" }, choices);
  assert.equal(snapshot.settings.difficulty, 4);
  assert.equal(snapshot.tier, paid === true ? "paid" : "free", "difficulty does not fabricate paid access");
  assert.deepEqual(snapshot.recipe.musicalVariants, { profile: "selected-v1", ...choices });
  assert.ok(Object.isFrozen(snapshot.settings));
  assert.ok(Object.isFrozen(snapshot.recipe.musicalVariants));
  vertical.difficulty = setAthleteDifficulty.call(game, "auto", { paid: false });
  choices.mode = "boxing";
  assert.equal(vertical.difficulty, "auto");
  assert.deepEqual(game.athleteDifficulty, { mode: "automatic" });
  assert.equal(snapshot.settings.difficulty, 4, "next choices cannot mutate captured free difficulty");
  assert.equal(snapshot.recipe.musicalVariants.mode, "flow");
  assert.deepEqual(selected, { mode: "fixed", level: "Expert" });
});

test("real public façade keeps strict invalid/auto fallback without entitlement coercion", () => {
  const game = {};
  for (const difficulty of [null, undefined, "auto", "5", 0, 6, 2.5, NaN, Infinity]) {
    assert.equal(setAthleteDifficulty.call(game, difficulty, { paid: false }), "auto");
    assert.deepEqual(game.athleteDifficulty, { mode: "automatic" });
  }
});
