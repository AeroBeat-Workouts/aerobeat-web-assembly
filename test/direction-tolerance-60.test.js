// @ts-check
// 5ovqk (Derrick, Dec 24): Beat Saber's ±60° cut-direction allowance for every mode and input.
// A saved setup still holding the old 45° default moves to 60°; other saved values are kept.
import test from "node:test";
import assert from "node:assert/strict";
import { defaultAeroGameSetupSnapshot, normalizeGameSetup } from "../src/game-setup-coordinator.js";

test("default direction tolerance is 60 and a saved 45 moves to 60", () => {
  assert.equal(defaultAeroGameSetupSnapshot.directionToleranceDegrees, 60);
  const saved = (degrees) => normalizeGameSetup(JSON.parse(JSON.stringify({ ...defaultAeroGameSetupSnapshot, directionToleranceDegrees: degrees })));
  assert.equal(saved(45)?.directionToleranceDegrees, 60);
  assert.equal(saved(30)?.directionToleranceDegrees, 30);
  assert.equal(saved(75)?.directionToleranceDegrees, 75);
});
