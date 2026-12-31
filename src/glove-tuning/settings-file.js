// @ts-check
// Values and files for the glove rotation tuning page. Pure: no DOM except pickJsonFile.
// Idle belongs to the tuner, not the shared equipment contract. Older exports lack it.
// Load JSON reads a file saved by Download JSON. A file that is not valid JSON, comes from
// another page, or misses or breaks a value is refused whole, with a plain message.
import { equipmentConfigDefaults } from "../equipment-config-defaults.js";
import { EQUIPMENT_EASE_TYPES, GLOVE_STATE_KEYS, validateEquipmentConfig } from "../equipment-config.js";

export const GLOVE_SETTINGS_SCHEMA = "aerobeat/glove_rotation_tuning", GLOVE_SETTINGS_VERSION = 1;
export const GLOVE_STATES = ['idleL', 'idleR', ...GLOVE_STATE_KEYS], GLOVE_HANDS = Object.freeze(["left", "right"]), GLOVE_AXES = Object.freeze(["x", "y", "z"]);
export const GLOVE_EASE_TYPES = EQUIPMENT_EASE_TYPES;
export const GLOVE_RANGES = Object.freeze({ angle: Object.freeze({ min: -180, max: 180 }), durationMs: Object.freeze({ min: 0, max: 2000 }), upcomingBeatWindowMs: Object.freeze({ min: 0, max: 3000 }) });

/** @typedef {{x:number,y:number,z:number}} Euler */
/** @typedef {{type:string,durationMs:number}} GloveEase */
/** @typedef {{states:Record<string,Euler>,base:Record<string,Euler>,ease:GloveEase,pairs:Record<string,GloveEase>,upcomingBeatWindowMs:number}} GloveValues */

/** @param {string} hand @param {string} from @param {string} to */
export function pairKey(hand, from, to) {
  return `${hand}:${from}:${to}`;
}

const validPairs = new Set();
for (const hand of GLOVE_HANDS) {
  const side = hand === 'left' ? 'L' : 'R';
  const poses = [`idle${side}`, 'guard', 'straight', `hook${side}`, 'uppercut'];
  for (const from of poses) for (const to of poses) {
    if (from !== to) validPairs.add(pairKey(hand, from, to));
  }
}

/** The Dec 30 tuner export, as a fresh editable copy. @returns {GloveValues} */
export function defaultGloveValues() {
  return {
    states: {
      idleL: { x: 90, y: -90, z: 0 }, idleR: { x: 90, y: 90, z: 0 },
      straight: { x: 0, y: 0, z: 0 }, uppercut: { x: 90, y: 0, z: 0 },
      hookL: { x: 90, y: -90, z: -90 }, hookR: { x: 90, y: 90, z: 90 },
      guard: { x: 90, y: 180, z: 0 }
    },
    base: { left: { x: 0, y: 0, z: 0 }, right: { x: 0, y: 0, z: 0 } },
    ease: { type: 'easeOut', durationMs: 100 },
    pairs: {},
    upcomingBeatWindowMs: 500
  };
}

/** The full validated equipment config: the defaults with these glove values in place. @param {GloveValues} values */
export function gloveEquipmentConfig(values) {
  const d = equipmentConfigDefaults, euler = (/** @type {Euler} */ e) => ({ x: e.x, y: e.y, z: e.z });
  return validateEquipmentConfig({ ...d, boxing: {
    perHand: Object.fromEntries(GLOVE_HANDS.map((hand) => [hand, { scale: d.boxing.perHand[/** @type {"left"|"right"} */ (hand)].scale, rotationEulerDeg: euler(values.base[hand]) }])),
    glove: { states: Object.fromEntries(GLOVE_STATE_KEYS.map((key) => [key, { rotationEulerDeg: euler(values.states[key]) }])), ease: { type: values.ease.type, durationMs: values.ease.durationMs }, upcomingBeatWindowMs: values.upcomingBeatWindowMs }
  } });
}

/** The Download JSON file text. @param {GloveValues} values */
export function gloveSettingsJson(values) {
  return JSON.stringify({ schema: GLOVE_SETTINGS_SCHEMA, version: GLOVE_SETTINGS_VERSION, states: values.states, base: values.base, ease: values.ease, pairs: values.pairs, upcomingBeatWindowMs: values.upcomingBeatWindowMs }, null, 2);
}

/**
 * @param {string} text The file's contents.
 * @returns {{ok:true,values:GloveValues}|{ok:false,message:string}}
 */
export function parseGloveSettingsFile(text) {
  const no = (/** @type {string} */ message) => ({ ok: /** @type {false} */ (false), message: `${message} Nothing was changed.` });
  let data;
  try { data = JSON.parse(text); } catch { return no("That file is not valid JSON."); }
  if (!data || typeof data !== "object" || data.schema !== GLOVE_SETTINGS_SCHEMA) return no("That file is not glove rotation settings (it may be from another tuning page).");
  if (data.version !== GLOVE_SETTINGS_VERSION) return no(`Glove settings version ${data.version} is not supported (this page reads version ${GLOVE_SETTINGS_VERSION}).`);
  /** @param {unknown} value @param {string} name @param {{min:number,max:number}} range */
  const number = (value, name, range) => {
    if (typeof value !== "number" || !Number.isFinite(value)) return `${name} is missing or not a number.`;
    return value < range.min || value > range.max ? `${name} ${value} is outside ${range.min} to ${range.max}.` : null;
  };
  /** @param {unknown} source @param {string} name @returns {Euler|string} */
  const euler = (source, name) => {
    if (!source || typeof source !== "object") return `${name} is missing.`;
    const record = /** @type {Record<string,unknown>} */ (source);
    for (const axis of GLOVE_AXES) { const problem = number(record[axis], `${name} ${axis}`, GLOVE_RANGES.angle); if (problem) return problem; }
    return { x: Number(record.x), y: Number(record.y), z: Number(record.z) };
  };
  /** @type {Record<string,Euler>} */ const states = {}, base = {};
  const defaults = defaultGloveValues();
  for (const key of GLOVE_STATES) {
    const input = data.states?.[key];
    const e = input === undefined && (key === 'idleL' || key === 'idleR')
      ? defaults.states[key] : euler(input, `${key} rotation`);
    if (typeof e === 'string') return no(e);
    states[key] = e;
  }
  for (const hand of GLOVE_HANDS) { const e = euler(data.base?.[hand], `${hand} base rotation`); if (typeof e === "string") return no(e); base[hand] = e; }
  if (!GLOVE_EASE_TYPES.includes(data.ease?.type)) return no(`Ease type must be one of ${GLOVE_EASE_TYPES.join(", ")}.`);
  const problem = number(data.ease?.durationMs, "Ease time", GLOVE_RANGES.durationMs) ?? number(data.upcomingBeatWindowMs, "Beat window", GLOVE_RANGES.upcomingBeatWindowMs);
  if (problem) return no(problem);
  const { pairs: overrides = {} } = data;
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return no('Pairs must be an object.');
  /** @type {Record<string,GloveEase>} */ const pairs = {};
  for (const [key, ease] of Object.entries(overrides)) {
    if (!validPairs.has(key)) return no(`Unknown glove pair: ${key}.`);
    if (!GLOVE_EASE_TYPES.includes(ease?.type)) return no(`Pair ${key} ease type must be one of ${GLOVE_EASE_TYPES.join(', ')}.`);
    const error = number(ease.durationMs, `Pair ${key} ease time`, GLOVE_RANGES.durationMs);
    if (error) return no(error);
    pairs[key] = { type: ease.type, durationMs: ease.durationMs };
  }
  return { ok: true, values: { states, base, pairs, ease: { type: data.ease.type, durationMs: data.ease.durationMs }, upcomingBeatWindowMs: data.upcomingBeatWindowMs } };
}

/** Open the browser's file picker (inside the click) and resolve the chosen file's text, or null when cancelled. @returns {Promise<string|null>} */
export function pickJsonFile() {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "application/json,.json" });
    input.style.display = "none";
    let settled = false;
    const done = (/** @type {string|null} */ value) => { if (settled) return; settled = true; input.remove(); resolve(value); };
    input.addEventListener("change", () => { const file = input.files?.[0]; if (!file) { done(null); return; } file.text().then(done, () => done(null)); });
    input.addEventListener("cancel", () => done(null));
    document.body.append(input);
    input.click();
  });
}
