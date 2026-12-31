// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { equipmentConfigDefaults } from "../src/equipment-config-defaults.js";
import { validateEquipmentConfig } from "../src/equipment-config.js";
import { defaultGloveValues, gloveEquipmentConfig, gloveSettingsJson, pairKey, parseGloveSettingsFile } from "../src/glove-tuning/settings-file.js";

test('the Dec 30 tuner defaults retain the five-state game contract', () => {
  const values = defaultGloveValues();
  assert.deepEqual(values.states.idleL, { x: 90, y: -90, z: 0 });
  assert.deepEqual(values.states.idleR, { x: 90, y: 90, z: 0 });
  const config = gloveEquipmentConfig(values);
  assert.deepEqual(Object.keys(config.boxing.glove.states).sort(), ['guard', 'hookL', 'hookR', 'straight', 'uppercut']);
  assert.deepEqual(config.boxing.glove.states.hookL.rotationEulerDeg, { x: 90, y: -90, z: -90 });
  assert.deepEqual(config.boxing.glove.states.hookR.rotationEulerDeg, { x: 90, y: 90, z: 90 });
});
test("edited values reach only the boxing glove fields of a valid config", () => {
  const values = defaultGloveValues();
  values.states.hookR = { x: -30, y: 15, z: 90 }; values.base.left = { x: 5, y: 0, z: 40 }; values.ease = { type: "linear", durationMs: 250 }; values.upcomingBeatWindowMs = 700;
  const config = gloveEquipmentConfig(values);
  assert.deepEqual(config.boxing.glove.states.hookR.rotationEulerDeg, { x: -30, y: 15, z: 90 });
  assert.deepEqual(config.boxing.perHand.left.rotationEulerDeg, { x: 5, y: 0, z: 40 });
  assert.equal(config.boxing.perHand.left.scale, equipmentConfigDefaults.boxing.perHand.left.scale);
  assert.deepEqual(config.boxing.glove.ease, { type: "linear", durationMs: 250 });
  assert.equal(config.boxing.glove.upcomingBeatWindowMs, 700);
  assert.equal(JSON.stringify(config.flow), JSON.stringify(validateEquipmentConfig(equipmentConfigDefaults).flow));
});
test("a downloaded file loads back exactly", () => {
  const values = defaultGloveValues(); values.states.uppercut = { x: 10, y: -45, z: 0 }; values.ease.type = "easeInOut";
  const text = gloveSettingsJson(values), data = JSON.parse(text);
  assert.equal(data.schema, "aerobeat/glove_rotation_tuning"); assert.equal(data.version, 1);
  assert.deepEqual(parseGloveSettingsFile(text), { ok: true, values });
});
test('Idle is independent of Guard and survives a round trip without extending the game contract', () => {
  const values = defaultGloveValues();
  const before = gloveEquipmentConfig(values);
  values.states.idleL.z = -20;
  assert.deepEqual(gloveEquipmentConfig(values), before);
  const data = JSON.parse(gloveSettingsJson(values));
  assert.deepEqual(parseGloveSettingsFile(JSON.stringify(data)), { ok: true, values });
  data.states.idleL.z = 181;
  assert.equal(parseGloveSettingsFile(JSON.stringify(data)).ok, false);
  delete data.states.idleL;
  data.states.idleR = null;
  assert.equal(parseGloveSettingsFile(JSON.stringify(data)).ok, false);
  delete data.states.idleR;
  assert.deepEqual(parseGloveSettingsFile(JSON.stringify(data)), { ok: true, values: defaultGloveValues() });
});
test('all 40 directed overrides round trip without changing shared equipment', () => {
  const values = defaultGloveValues(), before = gloveEquipmentConfig(values);
  assert.deepEqual(values.pairs, {});
  assert.equal(pairKey('right', 'hookR', 'uppercut'), 'right:hookR:uppercut');
  for (const hand of ['left', 'right']) {
    const poses = ['straight', 'guard', 'uppercut', ...(hand === 'left' ? ['idleL', 'hookL'] : ['idleR', 'hookR'])];
    for (const from of poses) for (const to of poses) {
      if (from !== to) values.pairs[pairKey(hand, from, to)] = { type: 'linear', durationMs: from < to ? 0 : 2000 };
    }
  }
  assert.equal(Object.keys(values.pairs).length, 40);
  assert.deepEqual(parseGloveSettingsFile(gloveSettingsJson(values)), { ok: true, values });
  assert.deepEqual(gloveEquipmentConfig(values), before);
  const old = JSON.parse(gloveSettingsJson(values));
  delete old.pairs;
  assert.deepEqual(parseGloveSettingsFile(JSON.stringify(old)), { ok: true, values: defaultGloveValues() });
});
test('invalid pair maps, keys and timings reject the entire file', () => {
  const file = JSON.parse(gloveSettingsJson(defaultGloveValues()));
  const ease = { type: 'linear', durationMs: 100 };
  for (const pairs of [null, [], false, 'bad',
    ...['right:hookL:guard', 'left:straight:idleR', 'left:guard:guard', 'both:straight:guard', 'left:idle:guard', 'left:guard:straight:x'].map(key => ({ [key]: ease })),
    ...[null, {}, { type: 'bounce', durationMs: 100 }, ...[-1, 2001, '100', undefined].map(durationMs => ({ type: 'linear', durationMs }))]
      .map(value => ({ 'left:guard:straight': ease, 'right:hookR:uppercut': value }))]) {
    const result = parseGloveSettingsFile(JSON.stringify({ ...file, pairs }));
    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.message, /pair.*Nothing was changed/i);
  }
});
test("bad files are refused whole with a plain message", () => {
  const good = JSON.parse(gloveSettingsJson(defaultGloveValues()));
  for (const [body, words] of [["{nope", "not valid JSON"], [{ schema: "aerobeat/knee_strike_tuning", version: 2, pairs: {} }, "another tuning page"],
    [{ ...good, version: 2 }, "version 2"], [{ ...good, states: { ...good.states, guard: undefined } }, "guard rotation is missing"],
    [{ ...good, base: { ...good.base, right: { x: 0, y: 0, z: 200 } } }, "right base rotation z 200 is outside"],
    [{ ...good, states: { ...good.states, straight: { x: "0", y: 0, z: 0 } } }, "straight rotation x is missing or not a number"],
    [{ ...good, ease: { type: "bounce", durationMs: 100 } }, "Ease type"], [{ ...good, ease: { type: "linear", durationMs: -1 } }, "Ease time -1 is outside"],
    [{ ...good, upcomingBeatWindowMs: 9000 }, "Beat window 9000 is outside"]]) {
    const result = parseGloveSettingsFile(typeof body === "string" ? body : JSON.stringify(body));
    assert.equal(result.ok, false); assert.match(/** @type {{message:string}} */ (result).message, new RegExp(/** @type {string} */ (words))); assert.match(/** @type {{message:string}} */ (result).message, /Nothing was changed/);
  }
});
