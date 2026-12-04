// @ts-check
import { exactGameplayVariant, gameplayRulesetIds, preferredBoxingColliderVariant } from "./gameplay-mode-selection.js";
import { defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "./workout-modifiers.js";
import { createAuthoredTransitionTimeline } from "./authored-transition-timeline.js";

/** Explicit next-run selection, bound to one package; annotations alone never opt in. @param {unknown} value */
export function normalizeAuthoredTransitionSelection(value) {
  if (value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Authored transition selection is invalid");
  const fields = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(fields);
  if (!keys.every(key => ["packageId", "mode", "direction", "cueTheme"].includes(String(key))) || !["packageId", "mode", "direction"].every(key => fields[key]?.enumerable && "value" in fields[key]) || keys.some(key => !fields[key].enumerable || !("value" in fields[key]))) throw new TypeError("Authored transition selection requires packageId, mode and direction, with optional cueTheme");
  const packageId = fields.packageId.value, cueTheme = Object.hasOwn(fields, "cueTheme") ? fields.cueTheme.value : "aqua";
  if (typeof packageId !== "string" || !packageId || packageId.length > 512 || fields.mode.value !== "mixed" || fields.direction.value !== "ninety" || !["aqua", "winter", "newyear"].includes(cueTheme)) throw new TypeError("Expected one package's authored Mixed and ninety plans and an approved sign theme");
  return Object.freeze({ packageId, mode: "mixed", direction: "ninety", cueTheme });
}

/** Select both real native streams while the normal transport is idle. No chart is invented or rewritten.
 * @param {ReturnType<import('@aerobeat/web-content').createAeroContentRuntime>} content
 * @param {{selection:NonNullable<ReturnType<typeof normalizeAuthoredTransitionSelection>>,xr?:boolean,workoutModifiers?:ReturnType<typeof import('./workout-modifiers.js').normalizeWorkoutModifiers>}} options
 */
export async function prepareAuthoredTransitionContent(content, options) {
  const original = content.getSnapshot();
  if (original.state !== "ready" || original.packageId !== options.selection.packageId) throw new Error("Authored selection does not match the selected package");
  const annotations = content.getMusicalVariants();
  if (!annotations) throw new Error("The selected package has no loaded musical annotations");
  const modePlan = annotations.plans.find(plan => plan.variant === "mixed");
  const headingPlan = annotations.plans.find(plan => plan.variant === "ninety");
  if (!modePlan || !headingPlan) throw new Error("The selected package must carry both Mixed and ninety plans");
  const timeline = createAuthoredTransitionTimeline(annotations);
  const flow = exactGameplayVariant(original.variants, gameplayRulesetIds.flow, null);
  const boxing = preferredBoxingColliderVariant(original.variants, options.xr === true);
  if (!flow || !boxing) throw new Error("Authored Mixed requires native Flow and Boxing charts");
  const requested = original.selectedVariant?.provenance?.requestedModifierIds ?? [];
  const choices = options.workoutModifiers ?? defaultWorkoutModifiers;
  const streams = {}, renderStreams = {};
  const renderProjection = content[Symbol.for("aerobeat.web-content.internal-render-projection")];
  try {
    for (const [mode, variant] of [["flow", flow], ["boxing", boxing]]) {
      const modifierIds = [...requested.filter(id => !workoutRuntimeModifierIds.includes(id) && !(mode === "boxing" && id === "no_bombs")), ...workoutModifierIds(choices, mode)].sort();
      await content.selectVariant(variant.provenance?.baseVariantId ?? variant.variantId, { modifierIds });
      const snapshot = content.getSnapshot();
      if (snapshot.packageId !== original.packageId || snapshot.generation !== original.generation) throw new Error("Content changed during authored transition preparation");
      streams[mode] = snapshot;
      renderStreams[mode] = typeof renderProjection === "function" ? renderProjection.call(content) : snapshot.resolvedEvents;
    }
  } finally {
    // Leave the real normal content selection at the plan's initial Flow stream.
    if (content.getSnapshot().packageId === original.packageId && content.getSnapshot().generation === original.generation) {
      const selected = streams.flow?.selectedVariant ?? original.selectedVariant;
      if (selected) await content.selectVariant(selected.provenance?.baseVariantId ?? selected.variantId, { modifierIds: selected.provenance?.requestedModifierIds ?? selected.modifierIds });
    }
  }
  const boundaries = [0, ...timeline.modeTransitions.map(cut => cut.cutTimeMs)];
  const segments = Object.freeze(boundaries.map((startMs, index) => {
    const endMs = boundaries[index + 1] ?? Infinity;
    const mode = index % 2 === 0 ? "flow" : "boxing", stream = streams[mode];
    const inSegment = event => event.centerTimestampMs >= startMs && event.centerTimestampMs < endMs;
    return Object.freeze({ startMs, endMs, content: Object.freeze({ ...stream, resolvedEvents: Object.freeze(stream.resolvedEvents.filter(inSegment)) }), renderEvents: Object.freeze(renderStreams[mode].filter(inSegment)) });
  }));
  return Object.freeze({ packageId: original.packageId, generation: original.generation, timeline, annotations, modePlan, headingPlan, segments, flow: streams.flow, boxing: streams.boxing });
}

/** Pause/countdown never advance from a transport snapshot that is still stopping.
 * @param {{state?:string,timelinePositionMs?:number}} session @param {{playing?:boolean,positionSeconds?:number}|null} clock
 */
export function authoredFrameSongMs(session, clock) {
  return session.state === "playing" && clock?.playing === true ? Number(clock.positionSeconds) * 1000 : Number(session.timelinePositionMs ?? 0);
}

/** The renderer and prospective equipment use the exact same immutable authored segment as the SDK.
 * @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs
 */
export function authoredContentAt(prepared, songMs) { return authoredSegmentAt(prepared, songMs).content; }

/** Preserve the real private render projection (including song colours), not public scoring records.
 * @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs
 */
export function authoredRenderEventsAt(prepared, songMs) { return authoredSegmentAt(prepared, songMs).renderEvents; }

/** @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs */
function authoredSegmentAt(prepared, songMs) {
  if (!Number.isFinite(songMs) || songMs < 0) throw new TypeError("Authored song time must be nonnegative");
  return prepared.segments.find(entry => songMs >= entry.startMs && songMs < entry.endMs);
}
