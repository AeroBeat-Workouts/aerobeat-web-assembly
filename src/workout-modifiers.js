// @ts-check

/** Run-scoped athlete choices. Entitlements belong to the existing menu/API owner. */
export const defaultWorkoutModifiers = Object.freeze({ seated: false, oneHanded: null, speed: 1, mirror: false });
export const workoutRuntimeModifierIds = Object.freeze(["seated", "one_handed_left", "one_handed_right", "speed_slow", "speed_fast", "mirror"]);

/** @param {unknown} value */
export function normalizeWorkoutModifiers(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Workout modifiers require a record");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(value).some((key) => typeof key !== "string" || !Object.hasOwn(defaultWorkoutModifiers, key) || !Object.hasOwn(descriptors[key], "value") || !descriptors[key].enumerable)) throw new TypeError("Workout modifiers contain unsupported fields");
  const result = { ...defaultWorkoutModifiers, ...Object.fromEntries(Object.entries(descriptors).map(([key, descriptor]) => [key, descriptor.value])) };
  if (![true, false].includes(result.seated) || ![true, false].includes(result.mirror) || ![null, "left", "right"].includes(result.oneHanded) || ![0.75, 1, 1.25].includes(result.speed)) throw new TypeError("Workout modifier value is unsupported");
  return Object.freeze(result);
}

/** @param {ReturnType<typeof normalizeWorkoutModifiers>} settings */
export function workoutModifierIds(settings) {
  return Object.freeze([...(settings.seated ? ["seated"] : []), ...(settings.oneHanded ? [`one_handed_${settings.oneHanded}`] : []), ...(settings.speed === 0.75 ? ["speed_slow"] : settings.speed === 1.25 ? ["speed_fast"] : []), ...(settings.mirror ? ["mirror"] : [])].sort());
}

/** Chosen physical hand wins after chart mirroring. Never swap measured inputs. @param {readonly string[]} ids */
export function activeWorkoutHand(ids) {
  return ids.includes("one_handed_left") ? "left" : ids.includes("one_handed_right") ? "right" : null;
}
