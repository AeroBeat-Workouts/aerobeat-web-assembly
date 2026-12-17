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
 * @param {{selection:NonNullable<ReturnType<typeof normalizeAuthoredTransitionSelection>>,xr?:boolean,mixedDifficulties?:readonly {difficultyId:string,packageId:string}[],workoutModifiers?:ReturnType<typeof import('./workout-modifiers.js').normalizeWorkoutModifiers>,composeKneeContent?:(snapshot:any)=>Promise<any>}} options
 */
export async function prepareAuthoredTransitionContent(content, options) {
  const original = content.getSnapshot();
  if (original.state !== "ready" || original.packageId !== options.selection.packageId) throw new Error("Authored selection does not match the selected package");
  assertAuthoredTransitionInput(options.selection, options.xr === true);
  if (typeof content.getMusicalVariants !== "function") throw new Error("Content runtime does not support authored transition annotations");
  const annotations = content.getMusicalVariants();
  const stanceOnly = options.selection.mode === "boxing";
  if (!annotations && !stanceOnly) throw new Error("The selected package has no loaded musical annotations");
  // Previously generated Boxing Off packages have no annotations. Never invent cues.
  if (stanceOnly && annotations) {
    const [plan] = annotations.plans;
    if (annotations.plans.length !== 1 || plan.variant !== "mixed" || plan.initialState.mode !== "boxing" || plan.transitions.length) throw new Error("Boxing Off requires a constant Boxing plan");
  }
  // Both current lane choices receive the closed V4 lane-turns packet. The
  // existing 360 selection name remains compatible with genuinely stored V3.
  const direction = options.selection.direction === "full-circle" && annotations.schemaVersion === 4 ? "lane-turns" : options.selection.direction;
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
  const mixedCharts = new Map();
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
      // Resolve each sibling while its mode, input and modifiers are selected. Never
      // mutate Content's selection during play or load a second song clock.
      if (modePlan && timeline.modeTransitions.length && original.siblingCharts) {
        for (const { difficultyId, packageId } of options.mixedDifficulties ?? []) {
          const pair = mixedCharts.get(difficultyId) ?? {};
          if (packageId === original.packageId) pair[mode] = kneeStreams[mode];
          else {
            try {
              const chart = await content.getSiblingChartEvents(difficultyId);
              if (chart.packageId !== packageId || chart.variant.mode !== mode) continue;
              const base = { ...snapshot, packageId, selectedVariant: chart.variant, resolvedEvents: chart.resolvedEvents };
              pair[mode] = options.composeKneeContent ? await options.composeKneeContent(base) : base;
            } catch (error) {
              if (error?.code === 'operation_aborted') throw error;
              continue; // One unavailable sibling must not discard the playable original.
            }
          }
          mixedCharts.set(difficultyId, pair);
        }
      }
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
  return preparedFamily({ packageId: original.packageId, generation: original.generation, timeline, annotations, modePlan, headingPlan, mixedCharts, kneesBound: false, ...(kneeContent ? { kneeContent } : {}) }, streams, Object.freeze(renderStreams));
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

// Build the replacement projection before asking gameplay to commit. The original
// clock, cue timeline, calibration and package identity stay locked to this run.
/** @param {any} prepared @param {string} difficulty @param {number} notBeforeMs
 * @param {(stream:any)=>any} bind @param {(pair:any, switchAtMs:number)=>void} commit */
export function scheduleMixedChart(prepared, difficulty, notBeforeMs, bind, commit) {
  const pair = prepared.mixedCharts?.get(difficulty);
  if (!pair?.flow || !pair.boxing) return null;
  const first = prepared.segments.findIndex(segment => segment.startMs >= notBeforeMs);
  if (first <= 0) return null;
  const switchAtMs = prepared.segments[first].startMs;
  const boundFlow = bind(pair.flow), boundBoxing = bind(pair.boxing);
  if (!boundFlow || !boundBoxing) return null;
  // Recipe/source IDs can name different Boxing notes on a denser chart.
  // As in Content's single-mode swap, keep past IDs and rename both copies
  // of a colliding future ID before scoring and rendering see the streams.
  const retained = new Set(prepared.segments.slice(0, first).flatMap(segment => segment.content.resolvedEvents.map(event => event.eventId)));
  const taken = new Set(retained);
  for (const stream of [boundFlow, boundBoxing]) for (const event of stream.resolvedEvents) taken.add(event.eventId);
  const reconcile = stream => {
    const resolvedEvents = stream.resolvedEvents.map(event => {
      if (event.centerTimestampMs < switchAtMs || !retained.has(event.eventId)) return event;
      const base = `${event.eventId}~${difficulty}`;
      let eventId = base;
      for (let suffix = 2; taken.has(eventId); suffix++) eventId = `${base}~${suffix}`;
      taken.add(eventId);
      const authoredBeat = typeof event.authoredBeat?.eventId === 'string'
        ? Object.freeze({ ...event.authoredBeat, eventId }) : event.authoredBeat;
      return Object.freeze({ ...event, eventId, authoredBeat });
    });
    return Object.freeze({ ...stream, resolvedEvents: Object.freeze(resolvedEvents) });
  };
  const flow = reconcile(boundFlow), boxing = reconcile(boundBoxing);
  const next = preparedFamily(prepared, { flow, boxing }, { flow: flow.resolvedEvents, boxing: boxing.resolvedEvents });
  const suffix = next.segments.slice(first);
  if (!suffix.some(segment => segment.content.resolvedEvents.length)) return null;
  const segments = Object.freeze([...prepared.segments.slice(0, first), ...suffix]);
  // Gameplay validates both streams against all remaining cut spans and refuses
  // duplicate event IDs. No renderer state changes on a refused swap.
  const replacement = { ...prepared, segments };
  commit({ flow, boxing }, switchAtMs);
  return { replacement, switchAtMs };
}

// Shared once-per-family construction for both ordinary preparation and bound knees.
function preparedFamily(family, streams, renderEvents) {
  const { timeline } = family;
  const boundaries = [0, ...timeline.modeTransitions.map(cut => cut.cutTimeMs)];
  const segments = Object.freeze(boundaries.map((startMs, index) => {
    const endMs = boundaries[index + 1] ?? Infinity;
    const mode = index === 0 ? timeline.initialMode : timeline.modeTransitions[index - 1].mode, stream = streams[mode];
    const inSegment = event => event.centerTimestampMs >= startMs && event.centerTimestampMs < endMs;
    return Object.freeze({ startMs, endMs, content: Object.freeze({ ...stream, resolvedEvents: Object.freeze(stream.resolvedEvents.filter(inSegment)) }), renderEvents: Object.freeze(renderEvents[mode].filter(inSegment)) });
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

/** @param {Awaited<ReturnType<typeof prepareAuthoredTransitionContent>>} prepared @param {number} songMs */
function authoredSegmentAt(prepared, songMs) {
  if (!Number.isFinite(songMs) || songMs < 0) throw new TypeError("Authored song time must be nonnegative");
  return prepared.segments.find(entry => songMs >= entry.startMs && songMs < entry.endMs);
}
