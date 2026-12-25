// @ts-check
// Imported BEFORE ../knee-tuning/isolate.js, which swaps localStorage for an in-memory copy so the
// game's own saved settings stay untouched. Only the saber tuning values use the real storage.
const real = globalThis.localStorage;
const KEY = "aerobeat.saberTune.v1";
/** @returns {Record<string, number>|null} */
export function loadSaved() { try { const value = JSON.parse(real.getItem(KEY) ?? "null"); return value && typeof value === "object" ? value : null; } catch { return null; } }
/** @param {object|null} value */
export function save(value) { try { if (value === null) real.removeItem(KEY); else real.setItem(KEY, JSON.stringify(value)); } catch { /* storage unavailable */ } }
