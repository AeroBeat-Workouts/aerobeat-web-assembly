// @ts-check

// Theme kit → gameplay renderer settings. Gameplay shapes (notes, arrows, equipment) are always
// AeroBeat's; the active theme supplies only the left/right note colours, the playfield (track)
// colour and, in VR, the floor the track runs onto at north. A song never colours gameplay.
import { themeKitFloorLimits } from "@aerobeat/web-contracts";

/** Default theme kit id: used when no kit is set (and after setThemeKit(null)). */
export const defaultThemeKitId = "frutiger-aero";

/**
 * @typedef {{noteColors: {left: string, right: string}, playfieldColor: string}} ThemeKitGameplayTheme
 * @typedef {{radius: number, topHeight: number, trackJoin: {bearing: 0, width: number}}} ThemeKitXrFloor
 * @typedef {{id: string, gameplayTheme: ThemeKitGameplayTheme, xrFloor: ThemeKitXrFloor}} ThemeKitGameplay
 */

/** frutiger-aero values (aerobeat-web-contracts test/fixtures/theme-kit/frutiger-aero.json). */
export const defaultThemeKitGameplay = deepFreeze(/** @type {ThemeKitGameplay} */ ({
  id: defaultThemeKitId,
  gameplayTheme: { noteColors: { left: "#1C9BE8", right: "#7CD43A" }, playfieldColor: "#E8F6FF" },
  xrFloor: { radius: 1.0, topHeight: 0, trackJoin: { bearing: 0, width: 1.2 } }
}));

const isRecord = (/** @type {unknown} */ value) => typeof value === "object" && value !== null && !Array.isArray(value);
const hex = (/** @type {unknown} */ value, /** @type {string} */ path) => {
  if (typeof value !== "string" || !/^#[0-9A-Fa-f]{6}$/u.test(value)) throw new TypeError(`theme kit ${path} must be #RRGGBB`);
  return value.toUpperCase();
};
const within = (/** @type {unknown} */ value, /** @type {{min:number,max:number}} */ range, /** @type {string} */ path) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < range.min || value > range.max) throw new TypeError(`theme kit ${path} must be ${range.min} to ${range.max} metres`);
  return value;
};

/**
 * Read the parts of a theme kit (aerobeat/theme_kit v1) the game uses: `gameplay` (note and
 * playfield colours) and `floor` (radius, top height, north track join). Only those blocks are
 * validated, with the contract's hex rule and floor limits; art, budget and other manifest
 * problems never block the colours. `null`/`undefined` gives the frutiger-aero defaults.
 * @param {unknown} kit
 * @returns {Readonly<ThemeKitGameplay>}
 * @throws {TypeError} when the gameplay or floor block is missing or invalid.
 */
export function themeKitGameplay(kit) {
  if (kit === null || kit === undefined) return defaultThemeKitGameplay;
  if (!isRecord(kit)) throw new TypeError("theme kit must be an object or null");
  const record = /** @type {Record<string, any>} */ (kit);
  const id = typeof record.id === "string" && record.id.length > 0 && record.id.length <= 128 ? record.id : "custom";
  const gameplay = record.gameplay;
  if (!isRecord(gameplay) || !isRecord(gameplay.noteColors)) throw new TypeError("theme kit gameplay.noteColors must be an object");
  const floor = record.floor;
  if (!isRecord(floor) || !isRecord(floor.trackJoin)) throw new TypeError("theme kit floor.trackJoin must be an object");
  if (floor.trackJoin.bearing !== themeKitFloorLimits.trackJoinBearing) throw new TypeError("theme kit floor.trackJoin.bearing must be 0: the track meets the floor at north");
  return deepFreeze({
    id,
    gameplayTheme: {
      noteColors: { left: hex(gameplay.noteColors.left, "gameplay.noteColors.left"), right: hex(gameplay.noteColors.right, "gameplay.noteColors.right") },
      playfieldColor: hex(gameplay.playfieldColor, "gameplay.playfieldColor")
    },
    xrFloor: {
      radius: within(floor.radius, themeKitFloorLimits.radius, "floor.radius"),
      topHeight: within(floor.topHeight, themeKitFloorLimits.topHeight, "floor.topHeight"),
      trackJoin: { bearing: 0, width: within(floor.trackJoin.width, themeKitFloorLimits.trackJoinWidth, "floor.trackJoin.width") }
    }
  });
}

/**
 * Apply theme gameplay settings to a gameplay renderer (webcam and VR alike).
 * @param {{setGameplayTheme(theme: ThemeKitGameplayTheme|null): unknown, setXrFloor(floor: ThemeKitXrFloor|null): unknown}} renderer
 * @param {Readonly<ThemeKitGameplay>} settings
 */
export function applyThemeKitGameplay(renderer, settings) {
  renderer.setGameplayTheme(settings.gameplayTheme);
  renderer.setXrFloor(settings.xrFloor);
}

/** @template T @param {T} value @returns {T} */
function deepFreeze(value) {
  if (typeof value === "object" && value !== null) { for (const child of Object.values(value)) deepFreeze(child); Object.freeze(value); }
  return value;
}
