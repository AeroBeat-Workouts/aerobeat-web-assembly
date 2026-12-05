// @ts-check
import { exactGameplayVariant, gameplayRulesetIds, preferredBoxingColliderVariant } from "./gameplay-mode-selection.js";
import { defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "./workout-modifiers.js";
import { createAuthoredTransitionTimeline } from "./authored-transition-timeline.js";

/** Explicit next-run selection, bound to one package; annotations alone never opt in. @param {unknown} value */
export function normalizeAuthoredTransitionSelection(value) {
  if (value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Authored transition selection is invalid");
  const fields = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(fields).length !== 3 || !["packageId", "mode", "direction"].every(key => fields[key]?.enumerable && "value" in fields[key])) throw new TypeError("Authored transition selection requires packageId, mode and direction");
  const packageId = fields.packageId.value;
  const mode = fields.mode.value, direction = fields.direction.value;
  if (typeof packageId !== "string" || !packageId || packageId.length > 512 || ![null, "mixed"].includes(mode) || ![null, "ninety", "full-circle", "lane-turns"].includes(direction) || (mode === null && direction === null)) throw new TypeError("Expected one package's selected authored mode and/or direction plans");
  return Object.freeze({ packageId, mode, direction });
}

/** Select only required real native streams while transport is idle. No chart is invented or rewritten.
 * @param {ReturnType<import('@aerobeat/web-content').createAeroContentRuntime>} content
 * @param {{selection:NonNullable<ReturnType<typeof normalizeAuthoredTransitionSelection>>,xr?:boolean,workoutModifiers?:ReturnType<typeof import('./workout-modifiers.js').normalizeWorkoutModifiers>}} options
 */
export async function prepareAuthoredTransitionContent(content, options) {
  const original = content.getSnapshot();
  if (original.state !== "ready" || original.packageId !== options.selection.packageId) throw new Error("Authored selection does not match the selected package");
  assertAuthoredTransitionInput(options.selection, options.xr === true);
  const annotations = content.getMusicalVariants();
  if (!annotations) throw new Error("The selected package has no loaded musical annotations");
  const modePlan = options.selection.mode === null ? null : annotations.plans.find(plan => plan.variant === options.selection.mode);
  const headingPlan = options.selection.direction === null ? null : annotations.plans.find(plan => plan.variant === options.selection.direction);
  if (options.selection.mode !== null && !modePlan || options.selection.direction !== null && !headingPlan) throw new Error("The selected package is missing a selected authored plan");
  const flow = modePlan ? exactGameplayVariant(original.variants, gameplayRulesetIds.flow, null) : null;
  const boxing = modePlan ? preferredBoxingColliderVariant(original.variants, options.xr === true) : null;
  if (modePlan && (!flow || !boxing)) throw new Error("Authored Mixed requires native Flow and Boxing charts");
  const selected = original.selectedVariant;
  if (!modePlan && (!selected || ![gameplayRulesetIds.flow, gameplayRulesetIds.boxingCollider, gameplayRulesetIds.boxingColliderVr].includes(selected.rulesetId))) throw new Error("Authored heading requires the selected native Flow or Boxing chart");
  const timeline = createAuthoredTransitionTimeline(annotations, { mode: options.selection.mode, direction: options.selection.direction, initialMode: selected?.mode });
  const requested = original.selectedVariant?.provenance?.requestedModifierIds ?? original.selectedVariant?.modifierIds ?? [];
  const choices = options.workoutModifiers ?? defaultWorkoutModifiers;
  const streams = {}, renderStreams = {};
  const renderProjection = content[Symbol.for("aerobeat.web-content.internal-render-projection")];
  try {
    for (const [mode, variant] of modePlan ? [["flow", flow], ["boxing", boxing]] : [[selected.mode, selected]]) {
      const modifierIds = !modePlan && options.workoutModifiers === undefined ? requested : [...requested.filter(id => !workoutRuntimeModifierIds.includes(id) && !(mode === "boxing" && id === "no_bombs")), ...workoutModifierIds(choices, mode)].sort();
      await content.selectVariant(variant.provenance?.baseVariantId ?? variant.variantId, { modifierIds });
      const snapshot = content.getSnapshot();
      if (snapshot.packageId !== original.packageId || snapshot.generation !== original.generation) throw new Error("Content changed during authored transition preparation");
      streams[mode] = snapshot;
      renderStreams[mode] = typeof renderProjection === "function" ? renderProjection.call(content) : snapshot.resolvedEvents;
    }
  } finally {
    // Restore the actual initial stream, including direction-only Boxing.
    if (content.getSnapshot().packageId === original.packageId && content.getSnapshot().generation === original.generation) {
      const selected = streams[timeline.initialMode]?.selectedVariant ?? original.selectedVariant;
      if (selected) await content.selectVariant(selected.provenance?.baseVariantId ?? selected.variantId, { modifierIds: selected.provenance?.requestedModifierIds ?? selected.modifierIds });
    }
  }
  const boundaries = [0, ...timeline.modeTransitions.map(cut => cut.cutTimeMs)];
  const segments = Object.freeze(boundaries.map((startMs, index) => {
    const endMs = boundaries[index + 1] ?? Infinity;
    const mode = index === 0 ? timeline.initialMode : timeline.modeTransitions[index - 1].mode, stream = streams[mode];
    const inSegment = event => event.centerTimestampMs >= startMs && event.centerTimestampMs < endMs;
    return Object.freeze({ startMs, endMs, content: Object.freeze({ ...stream, resolvedEvents: Object.freeze(stream.resolvedEvents.filter(inSegment)) }), renderEvents: Object.freeze(renderStreams[mode].filter(inSegment)) });
  }));
  return Object.freeze({ packageId: original.packageId, generation: original.generation, timeline, annotations, modePlan, headingPlan, segments, initial: streams[timeline.initialMode], flow: streams.flow, boxing: streams.boxing });
}

/** Reject unsupported input before Start changes content or acquires resources.
 * @param {ReturnType<typeof normalizeAuthoredTransitionSelection>} selection @param {boolean} xr
 */
export function assertAuthoredTransitionInput(selection, xr) {
  if (selection?.direction && !xr) throw new Error("Authored heading requires VR input; webcam heading is unsupported");
}

/** Read-only next-run facts; no annotation automatically activates a choice.
 * @param {ReturnType<import('@aerobeat/web-content').createAeroContentRuntime>} content
 * @param {ReturnType<typeof normalizeAuthoredTransitionSelection>} selection @param {boolean} locked
 */
export function authoredTransitionCapabilities(content, selection, locked) {
  const snapshot = content.getSnapshot(), ready = snapshot.state === "ready";
  const packageId = ready ? snapshot.packageId : null;
  const loadedPlans = ready ? (content.getMusicalVariants()?.plans ?? []).map(plan => plan.variant) : [];
  const nativeStreams = ready ? snapshot.variants.filter(variant => [gameplayRulesetIds.flow, gameplayRulesetIds.boxingCollider, gameplayRulesetIds.boxingColliderVr].includes(variant.rulesetId)).map(({ variantId, mode, rulesetId }) => Object.freeze({ variantId, mode, rulesetId })) : [];
  const hasFlow = nativeStreams.some(stream => stream.mode === "flow"), hasBoxing = nativeStreams.some(stream => stream.mode === "boxing");
  const supportedPlans = loadedPlans.filter(variant => variant === "mixed" ? hasFlow && hasBoxing : ["ninety", "full-circle", "lane-turns"].includes(variant) && nativeStreams.length > 0);
  return Object.freeze({ packageId, loadedPlans: Object.freeze(loadedPlans), supportedPlans: Object.freeze(supportedPlans), nativeStreams: Object.freeze(nativeStreams), selection: packageId !== null && selection?.packageId === packageId ? selection : null, locked });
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
