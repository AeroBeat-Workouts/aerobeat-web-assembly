// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { SWAP_SETTINGS_SCHEMA, defaultSwapSettings, parseSwapSettingsFile, swapSettingsJson } from "../src/swap-test/settings-file.js";

test("defaults: Retract, every animation 300 ms, Auto swap off every 3 s", () => {
  assert.deepEqual(defaultSwapSettings(), { animation: "retract", durationsMs: { retract: 300, glow: 300, spin: 300 }, autoSwap: { enabled: false, everyMs: 3000 } });
  assert.notEqual(defaultSwapSettings().durationsMs, defaultSwapSettings().durationsMs, "each call is a fresh editable copy");
});
test("a downloaded file loads back exactly", () => {
  const settings = defaultSwapSettings(); settings.animation = "spin"; settings.durationsMs.glow = 450; settings.autoSwap = { enabled: true, everyMs: 5000 };
  const text = swapSettingsJson(settings), data = JSON.parse(text);
  assert.equal(data.schema, SWAP_SETTINGS_SCHEMA); assert.equal(data.schema, "aerobeat/equipment_swap_tuning"); assert.equal(data.version, 1);
  assert.deepEqual(parseSwapSettingsFile(text), { ok: true, settings });
});
test("bad files are refused whole with a plain message", () => {
  const good = JSON.parse(swapSettingsJson(defaultSwapSettings()));
  for (const [body, words] of [["{nope", "not valid JSON"], [{ schema: "aerobeat/glove_rotation_tuning", version: 1 }, "another tuning page"], [null, "not equipment swap settings"],
    [{ ...good, version: 2 }, "version 2"], [{ ...good, animation: "fade" }, "Animation must be one of retract, glow, spin"],
    [{ ...good, durationsMs: { ...good.durationsMs, glow: undefined } }, "Glow duration is missing"], [{ ...good, durationsMs: { ...good.durationsMs, spin: "300" } }, "Spin duration is missing or not a number"],
    [{ ...good, durationsMs: { ...good.durationsMs, retract: 10 } }, "Retract duration 10 is outside 50 to 2000"], [{ ...good, durationsMs: { ...good.durationsMs, retract: 5000 } }, "outside 50 to 2000"],
    [{ ...good, autoSwap: { everyMs: 3000 } }, "Auto swap on or off is missing"], [{ ...good, autoSwap: { enabled: true, everyMs: 500 } }, "Auto swap interval 500 is outside"],
    [{ ...good, autoSwap: { enabled: true, everyMs: Infinity } }, "Auto swap interval is missing"]]) {
    const result = parseSwapSettingsFile(typeof body === "string" ? body : JSON.stringify(body));
    assert.equal(result.ok, false, String(words)); assert.match(/** @type {{message:string}} */ (result).message, new RegExp(/** @type {string} */ (words))); assert.match(/** @type {{message:string}} */ (result).message, /Nothing was changed/);
  }
});
test("the edge values are accepted", () => {
  const good = JSON.parse(swapSettingsJson(defaultSwapSettings()));
  const result = parseSwapSettingsFile(JSON.stringify({ ...good, durationsMs: { retract: 50, glow: 2000, spin: 300 }, autoSwap: { enabled: true, everyMs: 30000 } }));
  assert.equal(result.ok, true);
});
