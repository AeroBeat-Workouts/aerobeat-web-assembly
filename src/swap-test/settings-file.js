// @ts-check
// Values and files for the equipment swap tester. Pure: no DOM except pickJsonFile.
// The chosen swap animation, each animation's duration and the auto-swap option.
// Load JSON reads a file saved by Download JSON. A file that is not valid JSON, comes from
// another page, or misses or breaks a value is refused whole, with a plain message.

export const SWAP_SETTINGS_SCHEMA = "aerobeat/equipment_swap_tuning", SWAP_SETTINGS_VERSION = 1;
/** retract: the blade slides into the hilt while the glove grows from the fist. glow: flash and fade. spin: scale out and in with a slight spin. */
export const SWAP_ANIMATIONS = Object.freeze(/** @type {const} */ (["retract", "glow", "spin"]));
export const SWAP_ANIMATION_NAMES = Object.freeze({ retract: "Retract", glow: "Glow", spin: "Spin" });
export const SWAP_RANGES = Object.freeze({ durationMs: Object.freeze({ min: 50, max: 2000 }), autoSwapEveryMs: Object.freeze({ min: 1000, max: 30000 }) });

/** @typedef {"retract"|"glow"|"spin"} SwapAnimation */
/** @typedef {{animation:SwapAnimation,durationsMs:Record<SwapAnimation,number>,autoSwap:{enabled:boolean,everyMs:number}}} SwapSettings */

/** The page's starting values, as a fresh editable copy. @returns {SwapSettings} */
export function defaultSwapSettings() {
  return { animation: "retract", durationsMs: { retract: 300, glow: 300, spin: 300 }, autoSwap: { enabled: false, everyMs: 3000 } };
}

/** The Download JSON file text. @param {SwapSettings} settings */
export function swapSettingsJson(settings) {
  return JSON.stringify({ schema: SWAP_SETTINGS_SCHEMA, version: SWAP_SETTINGS_VERSION, animation: settings.animation,
    durationsMs: { ...settings.durationsMs }, autoSwap: { enabled: settings.autoSwap.enabled, everyMs: settings.autoSwap.everyMs } }, null, 2);
}

/**
 * @param {string} text The file's contents.
 * @returns {{ok:true,settings:SwapSettings}|{ok:false,message:string}}
 */
export function parseSwapSettingsFile(text) {
  const no = (/** @type {string} */ message) => ({ ok: /** @type {false} */ (false), message: `${message} Nothing was changed.` });
  let data;
  try { data = JSON.parse(text); } catch { return no("That file is not valid JSON."); }
  if (!data || typeof data !== "object" || data.schema !== SWAP_SETTINGS_SCHEMA) return no("That file is not equipment swap settings (it may be from another tuning page).");
  if (data.version !== SWAP_SETTINGS_VERSION) return no(`Swap settings version ${data.version} is not supported (this page reads version ${SWAP_SETTINGS_VERSION}).`);
  if (!SWAP_ANIMATIONS.includes(data.animation)) return no(`Animation must be one of ${SWAP_ANIMATIONS.join(", ")}.`);
  /** @param {unknown} value @param {string} name @param {{min:number,max:number}} range */
  const number = (value, name, range) => {
    if (typeof value !== "number" || !Number.isFinite(value)) return `${name} is missing or not a number.`;
    return value < range.min || value > range.max ? `${name} ${value} is outside ${range.min} to ${range.max}.` : null;
  };
  /** @type {Record<string,number>} */ const durationsMs = {};
  for (const key of SWAP_ANIMATIONS) {
    const problem = number(data.durationsMs?.[key], `${SWAP_ANIMATION_NAMES[key]} duration`, SWAP_RANGES.durationMs);
    if (problem) return no(problem);
    durationsMs[key] = data.durationsMs[key];
  }
  if (typeof data.autoSwap?.enabled !== "boolean") return no("Auto swap on or off is missing.");
  const problem = number(data.autoSwap.everyMs, "Auto swap interval", SWAP_RANGES.autoSwapEveryMs);
  if (problem) return no(problem);
  return { ok: true, settings: { animation: data.animation, durationsMs: /** @type {Record<SwapAnimation,number>} */ (durationsMs), autoSwap: { enabled: data.autoSwap.enabled, everyMs: data.autoSwap.everyMs } } };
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
