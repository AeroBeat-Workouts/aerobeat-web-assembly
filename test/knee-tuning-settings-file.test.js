// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseKneeSettingsFile } from "../src/knee-tuning/settings-file.js";

const shape = { modes: ["flow", "boxing"], levels: ["Easy", "Hard"], ranges: { ringLeadMs: { min: 700, max: 5000 }, sizeScale: { min: .4, max: 2.5 } } };
const pairs = { flow: { Easy: { ringLeadMs: 1200, sizeScale: 1.3 }, Hard: { ringLeadMs: 900, sizeScale: 1 } }, boxing: { Easy: { ringLeadMs: 1500, sizeScale: .8 }, Hard: { ringLeadMs: 2000, sizeScale: 2 } } };
const file = (body) => JSON.stringify(body);

test("a downloaded file loads back exactly", () => {
  const result = parseKneeSettingsFile(file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs }), shape);
  assert.deepEqual(result, { ok: true, pairs });
});
test("bad files are refused whole with a plain message", () => {
  for (const [text, words] of [["{nope", "not valid JSON"], [file({ schema: "aerobeat/glove_rotation_tuning", version: 1 }), "another tuning page"],
    [file({ schema: "aerobeat/knee_strike_tuning", version: 9, pairs }), "version 9"],
    [file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: { flow: pairs.flow } }), "no settings for boxing Easy"],
    [file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: { ...pairs, boxing: { ...pairs.boxing, Hard: { ringLeadMs: 2000, sizeScale: 9 } } } }), "outside"],
    [file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: { ...pairs, flow: { ...pairs.flow, Easy: { ringLeadMs: "1200", sizeScale: 1 } } } }), "not a number"]]) {
    const result = parseKneeSettingsFile(text, shape);
    assert.equal(result.ok, false); assert.match(/** @type {any} */ (result).message, new RegExp(words)); assert.match(/** @type {any} */ (result).message, /Nothing was changed/);
  }
});

test("a key added later may be missing from an older file and takes its default; a present bad value is still refused", () => {
  const withRumble = { ...shape, ranges: { ...shape.ranges, rumbleStrength: { min: 0, max: 1 } }, optional: { rumbleStrength: .25 } };
  const loaded = parseKneeSettingsFile(file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs }), withRumble);
  assert.equal(loaded.ok, true); assert.equal(/** @type {any} */ (loaded).pairs.flow.Easy.rumbleStrength, .25);
  const bad = { ...pairs, flow: { ...pairs.flow, Easy: { ...pairs.flow.Easy, rumbleStrength: 3 } } };
  assert.equal(parseKneeSettingsFile(file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: bad }), withRumble).ok, false);
});

test("a file saved with the removed Guide start still loads; guideStartMs is ignored (Derrick Jan 1)", () => {
  const old = Object.fromEntries(Object.entries(pairs).map(([m, levels]) => [m, Object.fromEntries(Object.entries(levels).map(([l, p]) => [l, { ...p, guideStartMs: 1500 }]))]));
  assert.deepEqual(parseKneeSettingsFile(file({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: old }), shape), { ok: true, pairs });
});
