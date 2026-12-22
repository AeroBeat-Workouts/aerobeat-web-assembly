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
  if (typeof packageId !== "string" || !packageId || packageId.length > 512 || ![null, "mixed", "boxing"].includes(mode) || (mode === "boxing" && direction !== null) || ![null, "ninety", "full-circle", "lane-turns"].includes(direction) || (mode === null && direction === null)) throw new TypeError("Expected one package's selected authored mode and/or direction plans");
  return Object.freeze({ packageId, mode, direction });
}

/** Select only required real native streams while transport is idle. No chart is invented or rewritten.
 * @param {ReturnType<import('@aerobeat/web-content').createAeroContentRuntime>} content
 * @param {{selection:NonNullable<ReturnType<typeof normalizeAuthoredTransitionSelection>>,xr?:boolean,workoutModifiers?:ReturnType<typeof import('./workout-modifiers.js').normalizeWorkoutModifiers>,composeKneeContent?:(snapshot:any)=>Promise<any>}} options
 */
export async function prepareAuthoredTransitionContent(content, options) {
  const original = content.getSnapshot();
  if (original.state !== "ready" || original.packageId !== options.selection.packageId) throw new Error("Authored selection does not match the selected package");
  assertAuthoredTransitionInput(options.selection, options.xr === true);
  if (typeof content.getMusicalVariants !== "function") throw new Error("Content runtime does not support authored transition annotations");
  let annotations = content.getMusicalVariants();
  // Apply once before scoring, render segments and cues diverge. Stored packages
  // can contain late cuts, so this must also cover songs already in the library.
  if (options.selection.mode === 'mixed' && annotations) {
    const mixed = annotations.plans.find(plan => plan.variant === 'mixed');
    const cutoff = annotations.durationMs - 10_000;
    const firstLate = mixed?.transitions.find(cut => cut.cutTimeMs >= cutoff);
    if (firstLate) {
      const transitions = Object.freeze(mixed.transitions.filter(cut => cut.cutTimeMs < cutoff));
      const retained = Object.freeze({ ...mixed, transitions });
      const plans = Object.freeze(annotations.plans.map(plan => plan === mixed ? retained : plan));
      // A cancelled entry into Boxing must not leave a stance prompt in Flow.
      const finishMode = transitions.at(-1)?.state.mode ?? mixed.initialState.mode;
      const stanceActions = finishMode === 'flow' && annotations.stanceActions
        ? Object.freeze(annotations.stanceActions.filter(action => action.startTimeMs < firstLate.cutTimeMs))
        : annotations.stanceActions;
      annotations = Object.freeze({ ...annotations, plans, ...(stanceActions ? { stanceActions } : {}) });
    }
  }
  const stanceOnly = options.selection.mode === "boxing";
  if (!annotations && !stanceOnly) throw new Error("The selected package has no loaded musical annotations");
  // Previously generated Boxing Off packages have no annotations. Never invent cues.
  if (stanceOnly && annotations) {
    const [plan] = annotations.plans;
    if (annotations.plans.length !== 1 || plan.variant !== "mixed" || plan.initialState.mode !== "boxing" || plan.transitions.length) throw new Error("Boxing Off requires a constant Boxing plan");
  }
  // Both current lane choices receive the closed V4/V5 lane-turns packet. The
  // existing 360 selection name remains compatible with genuinely stored V3.
  const direction = options.selection.direction === "full-circle" && [4, 5].includes(annotations.schemaVersion) ? "lane-turns" : options.selection.direction;
  const mode = stanceOnly ? null : options.selection.mode;
  const modePlan = mode === null ? null : annotations.plans.find(plan => plan.variant === mode);
  const headingPlan = direction === null ? null : annotations.plans.find(plan => plan.variant === direction);
  if (mode !== null && !modePlan || options.selection.direction !== null && !headingPlan) throw new Error("The selected package is missing a selected authored plan");
  const flow = modePlan ? exactGameplayVariant(original.variants, gameplayRulesetIds.flow, null) : null;
  const boxing = modePlan ? preferredBoxingColliderVariant(original.variants, false, options.xr === true) : null;
  if (modePlan && (!flow || !boxing)) throw new Error("Authored Mixed requires native Flow and Boxing charts");
  const selected = original.selectedVariant;
  if (!modePlan && (!selected || ![gameplayRulesetIds.flow, gameplayRulesetIds.boxingCollider, gameplayRulesetIds.boxingColliderVr].includes(selected.rulesetId))) throw new Error("Authored heading requires the selected native Flow or Boxing chart");
  if (stanceOnly && selected.mode !== "boxing") throw new Error("Boxing Off requires native Boxing");
  const timeline = createAuthoredTransitionTimeline(annotations, { mode, direction, initialMode: selected?.mode });
  const requested = original.selectedVariant?.provenance?.requestedModifierIds ?? original.selectedVariant?.modifierIds ?? [];
  const choices = options.workoutModifiers ?? defaultWorkoutModifiers;
  const streams = {}, renderStreams = {}, kneeStreams = {};
  const renderProjection = content[Symbol.for("aerobeat.web-content.internal-render-projection")];
  try {
    for (const [mode, variant] of modePlan ? [["flow", flow], ["boxing", boxing]] : [[selected.mode, selected]]) {
      const modifierIds = !modePlan && options.workoutModifiers === undefined ? requested : [...requested.filter(id => !workoutRuntimeModifierIds.includes(id) && !(mode === "boxing" && id === "no_bombs")), ...workoutModifierIds(choices, mode)].sort();
      await content.selectVariant(variant.provenance?.baseVariantId ?? variant.variantId, { modifierIds });
      const snapshot = content.getSnapshot();
      if (snapshot.packageId !== original.packageId || snapshot.generation !== original.generation) throw new Error("Content changed during authored transition preparation");
      streams[mode] = snapshot;
      renderStreams[mode] = typeof renderProjection === "function" ? renderProjection.call(content) : snapshot.resolvedEvents;
      kneeStreams[mode] = options.composeKneeContent ? await options.composeKneeContent(snapshot) : snapshot;
      if (content.getSnapshot().packageId !== original.packageId || content.getSnapshot().generation !== original.generation) throw new Error("Content changed during authored transition preparation");
    }
  } finally {
    // Restore the actual initial stream, including direction-only Boxing.
    if (content.getSnapshot().packageId === original.packageId && content.getSnapshot().generation === original.generation) {
      const selected = streams[timeline.initialMode]?.selectedVariant ?? original.selectedVariant;
      if (selected) await content.selectVariant(selected.provenance?.baseVariantId ?? selected.variantId, { modifierIds: selected.provenance?.requestedModifierIds ?? selected.modifierIds });
    }
  }
  const kneeContent = Object.keys(streams).some(mode => kneeStreams[mode] !== streams[mode]) ? Object.freeze(kneeStreams) : null;
  // Stored packages can still carry a stance switch at the very end of the song.
  const guarded = guardLateStanceActions(annotations, lastPlayedTargetMs(timeline, streams));
  const guardedTimeline = guarded === annotations ? timeline : createAuthoredTransitionTimeline(guarded, { mode, direction, initialMode: selected?.mode });
  return preparedFamily({ packageId: original.packageId, generation: original.generation, timeline: guardedTimeline, annotations: guarded, modePlan, headingPlan, kneesBound: false, ...(kneeContent ? { kneeContent } : {}) }, streams, Object.freeze(renderStreams));
}

/** No stance prompt may overlap this final part of a song. */
export const stanceEndGuardMs = 4000;

/** Drop stance switches that would still show in the final guard window, or that
 * finish after the last played target, when no later note needs the new stance.
 * @template {{durationMs:number,stanceActions?:readonly {endTimeMs:number}[]}} T
 * @param {T} annotations @param {number} lastTargetMs @returns {T} */
export function guardLateStanceActions(annotations, lastTargetMs) {
  const actions = annotations?.stanceActions;
  if (!actions?.length) return annotations;
  const kept = actions.filter(action => action.endTimeMs <= annotations.durationMs - stanceEndGuardMs && action.endTimeMs <= lastTargetMs);
  return kept.length === actions.length ? annotations : Object.freeze({ ...annotations, stanceActions: Object.freeze(kept) });
}

/** Latest target the athlete actually plays: each stream counts only inside its own mode segments.
 * @param {ReturnType<typeof createAuthoredTransitionTimeline>} timeline @param {Record<string, {resolvedEvents: readonly {centerTimestampMs:number}[]}>} streams */
function lastPlayedTargetMs(timeline, streams) {
  let last = -Infinity;
  for (const [mode, stream] of Object.entries(streams)) for (const event of stream.resolvedEvents) {
    const at = event.centerTimestampMs;
    const playing = timeline.modeTransitions.findLast(cut => cut.cutTimeMs <= at)?.mode ?? timeline.initialMode;
    if (playing === mode && at > last) last = at;
  }
  return last;
}

/** Bind every canonical mode atomically after calibration; never admit a partial family.
 * @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared
 * @param {(snapshot:any)=>any} bind
 */
export function bindAuthoredTransitionContent(prepared, bind) {
  if (!prepared.kneeContent || prepared.kneesBound) return prepared;
  const streams = {}, renderStreams = {};
  for (const [mode, canonical] of Object.entries(prepared.kneeContent)) {
    const bound = bind(canonical);
    if (bound === null) return null;
    streams[mode] = bound;
    const ordinary = new Map(prepared.renderEvents[mode].map(event => [event.eventId, event]));
    renderStreams[mode] = Object.freeze(bound.resolvedEvents.map(event => Object.freeze({ ...ordinary.get(event.eventId), ...event })));
  }
  return preparedFamily({ ...prepared, kneesBound: true }, streams, Object.freeze(renderStreams));
}

// Shared once-per-family construction for both ordinary preparation and bound knees.
function preparedFamily(family, streams, renderEvents) {
  const { timeline } = family;
  const boundaries = [0, ...timeline.modeTransitions.map(cut => cut.cutTimeMs)];
  const segments = Object.freeze(boundaries.map((startMs, index) => {
    const endMs = boundaries[index + 1] ?? Infinity;
    const mode = index === 0 ? timeline.initialMode : timeline.modeTransitions[index - 1].mode, stream = streams[mode];
    const inSegment = event => event.centerTimestampMs >= startMs && event.centerTimestampMs < endMs;
    return Object.freeze({ startMs, endMs, mode, content: Object.freeze({ ...stream, resolvedEvents: Object.freeze(stream.resolvedEvents.filter(inSegment)) }), renderEvents: Object.freeze(renderEvents[mode].filter(inSegment)) });
  }));
  return Object.freeze({ ...family, segments, renderEvents, initial: streams[timeline.initialMode], flow: streams.flow, boxing: streams.boxing });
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
  const loadedPlans = ready ? (content.getMusicalVariants?.()?.plans ?? []).map(plan => plan.variant) : [];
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

const earlyRenderCache = new WeakMap();
/** Early Spawn shows notes further ahead than any switch warning. Draw the current segment's
 * events, the previous segment's last `tailMs` (still being judged at the cut) and each later
 * segment's events that spawn before this segment ends. The list is fixed per segment, and
 * `modeByEventId` names each event's own mode.
 * @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs @param {number} leadMs @param {number} tailMs
 * @returns {{events: readonly any[], modeByEventId: ReadonlyMap<string, 'flow'|'boxing'>}} */
export function authoredEarlyRenderEventsAt(prepared, songMs, leadMs, tailMs) {
  const segment = authoredSegmentAt(prepared, songMs), index = prepared.segments.indexOf(segment);
  let cache = earlyRenderCache.get(prepared);
  if (!cache) earlyRenderCache.set(prepared, cache = new Map());
  const key = `${index}|${leadMs}|${tailMs}`;
  let entry = cache.get(key);
  if (!entry) {
    const events = [], modeByEventId = new Map();
    const add = (event, mode) => { if (modeByEventId.has(event.eventId)) return; modeByEventId.set(event.eventId, mode); events.push(event); };
    const previous = prepared.segments[index - 1];
    if (previous) for (const event of previous.renderEvents) if (event.centerTimestampMs >= segment.startMs - tailMs) add(event, previous.mode);
    for (const event of segment.renderEvents) add(event, segment.mode);
    for (const later of prepared.segments.slice(index + 1)) {
      if (later.startMs >= segment.endMs + leadMs) break;
      for (const event of later.renderEvents) if (event.centerTimestampMs < segment.endMs + leadMs) add(event, later.mode);
    }
    events.sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
    entry = Object.freeze({ events: Object.freeze(events), modeByEventId });
    if (cache.size > 64) cache.clear();
    cache.set(key, entry);
  }
  return entry;
}

/** @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs */
function authoredSegmentAt(prepared, songMs) {
  if (!Number.isFinite(songMs) || songMs < 0) throw new TypeError("Authored song time must be nonnegative");
  return prepared.segments.find(entry => songMs >= entry.startMs && songMs < entry.endMs);
}
