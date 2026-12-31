// @ts-check

/** Read both the original switch and the three Preview choices. @param {unknown} value */
export function normalizeEarlySpawn(value) {
  if (value === true || value === 'full') return 'full';
  if (value === 'half') return 'half';
  return 'off';
}

/** Next-run choices; ghostNotes, noHop and beatEffects affect presentation only, not content IDs. */
export const defaultWorkoutModifiers = Object.freeze({ seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false, ghostNotes: false, noHop: false, earlySpawn: 'off', beatEffects: true });
// Include retired IDs here so acquired legacy charts have them stripped before composition.
export const workoutRuntimeModifierIds = Object.freeze(["seated", "one_handed_left", "one_handed_right", "speed_slow", "speed_fast", "mirror", "no_obstacles", "no_bombs"]);

/** @param {unknown} value */
export function normalizeWorkoutModifiers(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Workout modifiers require a record");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(value).some((key) => typeof key !== "string" || !Object.hasOwn(defaultWorkoutModifiers, key) || !Object.hasOwn(descriptors[key], "value") || !descriptors[key].enumerable)) throw new TypeError("Workout modifiers contain unsupported fields");
  const result = { ...defaultWorkoutModifiers, ...Object.fromEntries(Object.entries(descriptors).map(([key, descriptor]) => [key, descriptor.value])) };
  if (![true, false].includes(result.seated) || ![true, false].includes(result.mirror) || ![true, false].includes(result.noObstacles) || ![true, false].includes(result.noBombs) || ![true, false].includes(result.ghostNotes) || typeof result.noHop !== 'boolean' || ![false, true, 'off', 'half', 'full'].includes(result.earlySpawn) || typeof result.beatEffects !== 'boolean' || ![null, "left", "right"].includes(result.oneHanded) || ![0.75, 1, 1.25].includes(result.speed)) throw new TypeError("Workout modifier value is unsupported");
  // Retired choice: old saved/API records use ordinary charts, never the crowded Seated transform.
  result.seated = false;
  result.earlySpawn = normalizeEarlySpawn(result.earlySpawn);
  if (result.mirror && result.oneHanded !== null) throw new TypeError("Mirror and one-handed mode cannot be combined");
  return Object.freeze(result);
}

/** @param {ReturnType<typeof normalizeWorkoutModifiers>} settings @param {"flow" | "boxing"} [mode] */
export function workoutModifierIds(settings, mode) {
  return Object.freeze([...(settings.oneHanded ? [`one_handed_${settings.oneHanded}`] : []), ...(settings.speed === 0.75 ? ["speed_slow"] : settings.speed === 1.25 ? ["speed_fast"] : []), ...(settings.mirror ? ["mirror"] : []), ...(settings.noObstacles ? ["no_obstacles"] : []), ...(settings.noBombs && (mode === undefined || mode === "flow") ? ["no_bombs"] : [])].sort());
}

/** Chosen physical hand wins after chart mirroring. Never swap measured inputs. @param {readonly string[]} ids */
export function activeWorkoutHand(ids) {
  return ids.includes("one_handed_left") ? "left" : ids.includes("one_handed_right") ? "right" : null;
}

/** Fresh/held scoring frames contain exactly the real active hand roles.
 * @param {readonly {role:string}[]} poses @param {readonly string[]} ids */
export function workoutEquipmentPosesMatch(poses, ids) {
  const hand = activeWorkoutHand(ids);
  const roles = hand ? [`${hand}_wrist`] : ["left_wrist", "right_wrist"];
  return poses.length === roles.length && roles.every((role) => poses.some((pose) => pose.role === role));
}
