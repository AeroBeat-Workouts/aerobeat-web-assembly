// @ts-check
// Load JSON for the knee tuning page: reads a file saved by its Download JSON button.
// A file that is not valid JSON, comes from another page, or misses or breaks a value
// is refused whole, with a plain message; the page keeps the values it had.

export const KNEE_SETTINGS_SCHEMA = "aerobeat/knee_strike_tuning", KNEE_SETTINGS_VERSION = 2;

/**
 * @param {string} text The file's contents.
 * @param {{modes: readonly string[], levels: readonly string[], ranges: Readonly<Record<string, {min:number,max:number}>>, optional?: Readonly<Record<string, number>>}} shape
 * Every mode × level pair must carry the keys in `ranges`, each a number inside its range. A key listed in
 * `optional` (added after older files were saved) may be missing and then takes that default.
 * @returns {{ok:true,pairs:Record<string,Record<string,Record<string,number>>>}|{ok:false,message:string}}
 */
export function parseKneeSettingsFile(text, shape) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, message: "That file is not valid JSON. Nothing was changed." }; }
  if (!data || typeof data !== "object" || data.schema !== KNEE_SETTINGS_SCHEMA)
    return { ok: false, message: "That file is not knee strike settings (it may be from another tuning page). Nothing was changed." };
  if (data.version !== KNEE_SETTINGS_VERSION) return { ok: false, message: `Knee settings version ${data.version} is not supported (this page reads version ${KNEE_SETTINGS_VERSION}). Nothing was changed.` };
  /** @type {Record<string,Record<string,Record<string,number>>>} */ const pairs = {};
  const keys = Object.keys(shape.ranges);
  for (const mode of shape.modes) {
    pairs[mode] = {};
    for (const level of shape.levels) {
      const pair = data.pairs?.[mode]?.[level];
      if (!pair || typeof pair !== "object") return { ok: false, message: `The file has no settings for ${mode} ${level}. Nothing was changed.` };
      const out = /** @type {Record<string,number>} */ ({});
      for (const key of keys) {
        const value = pair[key] === undefined && shape.optional && key in shape.optional ? shape.optional[key] : pair[key], { min, max } = shape.ranges[key];
        if (typeof value !== "number" || !Number.isFinite(value)) return { ok: false, message: `${mode} ${level}: ${key} is missing or not a number. Nothing was changed.` };
        if (value < min || value > max) return { ok: false, message: `${mode} ${level}: ${key} ${value} is outside ${min}–${max}. Nothing was changed.` };
        out[key] = value;
      }
      pairs[mode][level] = out;
    }
  }
  return { ok: true, pairs };
}

/** Open the browser's file picker (inside the click) and resolve the chosen file's text, or null when cancelled. */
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
