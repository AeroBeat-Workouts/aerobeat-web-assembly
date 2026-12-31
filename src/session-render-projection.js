// @ts-check

import { isObstacleGameplayGeometry, isObstacleGridMask, isObstacleSourceGeometry } from "@aerobeat/web-contracts/obstacle-contracts";
import { effectivePlayNoteAfterWindowMs, flowColliderSettingsBounds } from "@aerobeat/web-gameplay";

import { activeWorkoutHand } from "./workout-modifiers.js";

const FEEDBACK_DURATION_MS = 350;
const FLOW_APPROACH_LEAD_MS = 2500;
const FLOW_DIRECTIONS = Object.freeze(["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"]);
const FLOW_OMITTED_TYPES = Object.freeze(new Set(["arc", "burst"]));
const BOXING_PUNCH_TYPES=/** @type {Readonly<Record<string,Readonly<{hand:"left"|"right",family:"straight"|"hook"|"uppercut"}>>>} */(Object.freeze({straight_left:Object.freeze({hand:"left",family:"straight"}),straight_right:Object.freeze({hand:"right",family:"straight"}),hook_left:Object.freeze({hand:"left",family:"hook"}),hook_right:Object.freeze({hand:"right",family:"hook"}),uppercut_left:Object.freeze({hand:"left",family:"uppercut"}),uppercut_right:Object.freeze({hand:"right",family:"uppercut"})}));
// The renderer draws at most 64 lines and keeps the farthest, so send it only the nearest 64.
const MAXIMUM_GUIDANCE_BEAT_TIMESTAMPS = 64;
const sessionTargetIndexIdentity = Symbol("aerobeat.sessionTargetIndex");

/**
 * Pre-sort immutable resolved events and build a point-query interval tree once per content identity.
 * The index stays inside the assembly service graph and is never placed in snapshots or events.
 * @param {readonly Record<string, unknown>[]} events
 * @param {{mapBeatToTimelineMs?:(beat:number)=>number,songDurationMs?:number,bounceLeadBeats?:number,normalSpawnLeadMs?:number|null,skyMode?:"off"|"prelude",skyPreludeDurationMs?:number}} [options]
 */
export function createSessionTargetIndex(events, options = {}) {
  if (!Array.isArray(events)) throw new TypeError("Resolved events must be an array");
  const mapBeat=typeof options.mapBeatToTimelineMs==="function"?options.mapBeatToTimelineMs:null;
  const leadBeats=Number(options.bounceLeadBeats),songDurationMs=Number(options.songDurationMs),configuredNormalSpawnLeadMs=Number(options.normalSpawnLeadMs),spawnTimingAvailable=options.normalSpawnLeadMs!==null,normalSpawnLeadMs=spawnTimingAvailable?(Number.isFinite(configuredNormalSpawnLeadMs)&&configuredNormalSpawnLeadMs>=0?configuredNormalSpawnLeadMs:FLOW_APPROACH_LEAD_MS):null,skyPreludeDurationMs=Number(options.skyPreludeDurationMs),skyMode=options.skyMode==="prelude"?"prelude":"off",skyLeadMs=skyMode==="prelude"&&normalSpawnLeadMs!==null&&Number.isFinite(skyPreludeDurationMs)&&skyPreludeDurationMs>=0?skyPreludeDurationMs:0;
  let feedbackIndex = 0, timingMismatchCount=0, timingMapperUnavailableCount=0, leadLimited=false,maximumPresentationLeadMs=Number(normalSpawnLeadMs)||0,maximumAuthoredBeat=0;
  const arrivalGroupsByTimestamp=new Map();
  const orderedEntries = events.map((event, sourceIndex) => ({ event, sourceIndex })).sort(compareEventEntries).map((entry, orderedIndex) => {
    const beat=authoredBeatFor(entry.event),type = eventType(entry.event),centerTimestampValue=recordValue(entry.event, "centerTimestampMs"),centerTimestampMs=finiteNumber(centerTimestampValue),authoredStart=Number(recordValue(beat,"start")),authoredEnd=Number(recordValue(beat,"end"));
    if(Number.isFinite(authoredStart))maximumAuthoredBeat=Math.max(maximumAuthoredBeat,authoredStart);if(Number.isFinite(authoredEnd))maximumAuthoredBeat=Math.max(maximumAuthoredBeat,authoredEnd);
    let arrivalGroupIdentity=null;
    if(isRenderableFeedbackType(type)&&typeof centerTimestampValue==="number"&&Number.isFinite(centerTimestampValue)){const existing=arrivalGroupsByTimestamp.get(centerTimestampValue);arrivalGroupIdentity=existing??targetArrivalIdentity(centerTimestampValue);if(existing===undefined)arrivalGroupsByTimestamp.set(centerTimestampValue,arrivalGroupIdentity);}
    let bounceStartMs=null,normalSpawnMs=null,skyPreludeStartMs=null;
    if(isRenderableFeedbackType(type)&&normalSpawnLeadMs!==null)normalSpawnMs=Math.max(0,centerTimestampMs-normalSpawnLeadMs);
    if(normalSpawnMs!==null&&Number.isFinite(leadBeats)&&Number.isFinite(skyPreludeDurationMs)&&skyPreludeDurationMs>=0){
      const authoredStart=Number(recordValue(beat,"start"));
      if(!mapBeat)timingMapperUnavailableCount+=1;
      else if(Number.isFinite(authoredStart))try{const mappedHit=mapBeat(authoredStart);if(Math.abs(mappedHit-centerTimestampMs)<=0.001){const rawStart=mapBeat(Math.max(0,authoredStart-leadBeats)),limited=Math.max(0,centerTimestampMs-10_000,rawStart);bounceStartMs=limited;skyPreludeStartMs=Math.max(0,normalSpawnMs-(skyMode==="prelude"?skyPreludeDurationMs:0));leadLimited ||= rawStart<centerTimestampMs-10_000;}else timingMismatchCount+=1;}catch{timingMismatchCount+=1;}
      else timingMismatchCount+=1;
      maximumPresentationLeadMs=Math.max(maximumPresentationLeadMs,centerTimestampMs-(skyPreludeStartMs??normalSpawnMs));
    }
    const indexed = Object.freeze({ ...entry, orderedIndex, centerTimestampMs, feedbackIndex:isRenderableFeedbackType(type) ? feedbackIndex++ : -1, bounceStartMs,normalSpawnMs,skyPreludeStartMs,arrivalGroupIdentity });
    return indexed;
  });
  const intervals = [];
  const eventIndices = new Map();
  for (const entry of orderedEntries) {
    const eventId = String(recordValue(entry.event, "eventId") ?? "");
    const positions = eventIndices.get(eventId) ?? [];
    positions.push(entry.orderedIndex); eventIndices.set(eventId, positions);
    const type = String(recordValue(authoredBeatFor(entry.event), "type") ?? "note");
    if (type !== "obstacle" && type !== "squat" && type !== "weave_left" && type !== "weave_right") continue;
    const startMs = optionalFiniteNumber(recordValue(entry.event, "intervalStartTimestampMs"));
    const endMs = optionalFiniteNumber(recordValue(entry.event, "intervalEndTimestampMs"));
    if (normalSpawnLeadMs !== null && startMs !== null && endMs !== null && endMs > startMs) {
      const intervalSkyStartMs=Math.max(0,startMs-normalSpawnLeadMs-skyLeadMs);
      maximumPresentationLeadMs=Math.max(maximumPresentationLeadMs,startMs-intervalSkyStartMs);
      // Index visual persistence separately from the original collider interval.
      intervals.push(Object.freeze({ start:intervalSkyStartMs, end:obstacleVisualEndMs(endMs), orderedIndex:entry.orderedIndex }));
    }
  }
  const maximumWholeBeat=Math.min(100_000,Math.max(0,Math.ceil(maximumAuthoredBeat))),guidanceEndMs=Number.isFinite(songDurationMs)&&songDurationMs>=0?Math.min(86_400_000,songDurationMs):null,guidanceTimeline=[];if(mapBeat)for(let beat=0,prior=-1;beat<=100_000;beat+=1){if(guidanceEndMs===null&&beat>maximumWholeBeat)break;let timestamp;try{timestamp=Number(mapBeat(beat));}catch{break;}if(!Number.isFinite(timestamp)||timestamp<0||timestamp>86_400_000)continue;if(guidanceEndMs!==null&&timestamp>guidanceEndMs)break;if(timestamp>prior){guidanceTimeline.push(timestamp);prior=timestamp;}}
  return Object.freeze({ [sessionTargetIndexIdentity]:true, events, orderedEntries:Object.freeze(orderedEntries), eventIndices, intervalTree:buildIntervalTree(intervals), normalSpawnLeadMs, spawnTimingAvailable, skyMode, skyPreludeDurationMs, timingMismatchCount, timingMapperUnavailableCount, leadLimited, maximumPresentationLeadMs, guidanceTimeline:Object.freeze(guidanceTimeline) });
}

/**
 * a21gi/lcf: every renderable punch/flow note in a whole chart as `{id, kind, beatCenterMs}`, so lane-change
 * finals are chosen from the full chart rather than from the notes visible in one frame.
 * @param {readonly Record<string, unknown>[]} events
 */
export function laneChangeNoteCandidates(events) {
  const out = [];
  for (const event of events) {
    const type = eventType(event);
    const kind = type === "note" ? "flow" : Object.hasOwn(BOXING_PUNCH_TYPES, type) ? "punch" : null;
    if (kind) out.push({ id: String(recordValue(event, "eventId") ?? ""), kind, beatCenterMs: finiteNumber(recordValue(event, "centerTimestampMs")) });
  }
  return out;
}

/** Fraction between the same mapped song beats used by track guidance. */
export function guidanceBeatPhase(index, nowMs) {
  const beats = index?.guidanceTimeline;
  if (!beats?.length || !Number.isFinite(nowMs)) return null;
  const next = lowerBoundNumber(beats, nowMs);
  if (beats[next] === nowMs) return 0;
  if (!next || next === beats.length) return null;
  return (nowMs - beats[next - 1]) / (beats[next] - beats[next - 1]);
}

/** Return only the bounded mapped whole-beat timestamps needed by the current private renderer frame. */
export function guidanceBeatTimestamps(index,nowMs,leadMs){if(!validSessionTargetIndex(index,index?.events)||!Array.isArray(index.guidanceTimeline)||!Number.isFinite(nowMs)||!Number.isFinite(leadMs)||leadMs<0)return Object.freeze([]);const minimum=Math.max(0,nowMs),maximum=Math.min(86_400_000,minimum+leadMs),start=lowerBoundNumber(index.guidanceTimeline,minimum),values=[];for(let cursor=start;cursor<index.guidanceTimeline.length&&values.length<MAXIMUM_GUIDANCE_BEAT_TIMESTAMPS;cursor+=1){const value=index.guidanceTimeline[cursor];if(value>maximum)break;values.push(value);}return Object.freeze(values);}


/**
 * Project gameplay-owned real judgements or renderer-local visual Test outcomes.
 * Synthetic records never use the public judgement schema and never leave this module.
 * Flow obstacles are interval presentation truth and never receive synthetic or real feedback.
 * Valid authored Flow bombs are neutral, non-scoring visuals. Arcs and bursts remain explicitly omitted.
 *
 * @param {readonly Record<string, unknown>[]} events
 * @param {Record<string, unknown>} gameplay
 * @param {number} nowMs
 * @param {ReturnType<typeof createSessionTargetIndex>} [index]
 * @param {number} [timingWindowAfterMs]
 * @param {boolean} [visualTestSyntheticFeedbackEnabled] Enables renderer-local
 * Visual Test hit/miss outcomes; defaults true. Real Play judgements are
 * independent of this option.
 */
export function projectSessionTargets(events, gameplay, nowMs, index, timingWindowAfterMs = 180, visualTestSyntheticFeedbackEnabled = true, colliderDepthBackward = 1) {
  if(!Number.isFinite(timingWindowAfterMs)||timingWindowAfterMs<0||timingWindowAfterMs>flowColliderSettingsBounds.timingWindowMs.maximum)throw new TypeError("Authoritative late timing window is invalid");
  const session = recordValue(gameplay, "session");
  const visualTest = recordValue(session, "purpose") === "visual_test";
  const scoredPlay = recordValue(session, "purpose") === "play";
  const selectedVariant = recordValue(gameplay, "selectedVariant");
  const modifierValue = recordValue(selectedVariant, "modifierIds");
  const modifiers = Array.isArray(modifierValue) ? modifierValue : [];
  const judgementsValue = recordValue(gameplay, "judgements");
  const obstacleOutcomesValue = recordValue(gameplay, "obstacleOutcomes");
  const obstacleOutcomes = new Map((Array.isArray(obstacleOutcomesValue) ? obstacleOutcomesValue : []).filter(isRecord).map((entry) => [String(recordValue(entry, "eventId") ?? ""), entry]));
  const judgements = Array.isArray(judgementsValue) ? judgementsValue : [];
  const realJudgements = new Map(judgements.filter((entry) => isRecord(entry) && entry.shadow !== true && (entry.result === "hit" || entry.result === "miss")).map((entry) => [String(entry.eventId), entry]));
  const indexed=validSessionTargetIndex(index,events);if(indexed&&index.spawnTimingAvailable===false)return[];
  const normalSpawnLeadMs=indexed?Number(index.normalSpawnLeadMs):FLOW_APPROACH_LEAD_MS,skyMode=indexed&&index.skyMode==="prelude"?"prelude":"off",skyPreludeDurationMs=indexed&&skyMode==="prelude"&&Number.isFinite(index.skyPreludeDurationMs)&&index.skyPreludeDurationMs>=0?index.skyPreludeDurationMs:0,skyLeadMs=skyMode==="prelude"?skyPreludeDurationMs:0;
  const effectiveLateWindowMs=timingWindowAfterMs*colliderDepthBackward;
  // The glove's rear reach is geometry, not permission to expire a guard at
  // its exact center. Keep its existing base hit window when rear depth is 0.
  const guardLateWindowMs=Math.max(timingWindowAfterMs,effectiveLateWindowMs);
  const playNoteLateWindowMs=effectivePlayNoteAfterWindowMs(0,timingWindowAfterMs,colliderDepthBackward);
  // Unhit Test notes need the same conservative post-camera clearance as
  // scored Play; otherwise a visible note turns gray and says MISS in Test.
  const indexedLateWindowMs=scoredPlay||visualTest?playNoteLateWindowMs:effectiveLateWindowMs;
  const orderedEntries = indexed ? indexedCandidateEntries(index, nowMs, realJudgements,indexedLateWindowMs,skyLeadMs) : createOrderedEntries(events);
  const targets = [];
  let fallbackFeedbackIndex = 0;
  for (const entry of orderedEntries) {
    const { event } = entry;
    const feedbackIndex = Number.isInteger(entry.feedbackIndex) && entry.feedbackIndex >= 0 ? entry.feedbackIndex : fallbackFeedbackIndex;
    const beat = authoredBeatFor(event); const type = eventType(event);
    if (type === "obstacle") {
      // Obstacles are Enabled/Disabled only: the disabled modifier suppresses presentation. The retired visual-only modifier also disables scoring hazards, so it is honored identically for stored/stale values.
      if (modifiers.includes("no_obstacles") || modifiers.includes("obstacle_visual_only")) continue;
      const target = flowObstacleTarget(event, beat, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs, obstacleOutcomes.get(String(recordValue(event, "eventId") ?? "")) ?? null);
      if (target) targets.push(target);
    } else if (type === "squat" || type === "weave_left" || type === "weave_right") {
      const target = boxingObstacleTarget(event, beat, type, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs);
      if (target) targets.push(target);
    } else if (type === "bomb") {
      const target = flowBombTarget(event, beat, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs);
      if (target) targets.push(target);
    } else if (FLOW_OMITTED_TYPES.has(type)) {
      // Explicitly omitted: current gameplay and renderer have no truthful arc/burst presentation contract.
    } else if (type === "knee_drop_left" || type === "knee_drop_right") {
      // The native hand sequence draws the rings and knee. Only its judgement
      // crosses here, so a knee can never be drawn as an ordinary note.
      const target = kneeFeedbackTarget(event, type, realJudgements.get(String(recordValue(event, "eventId") ?? "")), nowMs);
      if (target) targets.push(target);
    } else if (isRenderableFeedbackType(type)) {
      const eventId = String(recordValue(event, "eventId") ?? "");
      const centerMs = finiteNumber(recordValue(event, "centerTimestampMs"));
      const real = realJudgements.get(eventId) ?? null;
      const syntheticFeedback = visualTest && visualTestSyntheticFeedbackEnabled && real === null;
      const noteLateWindowMs=type==="guard"?guardLateWindowMs:(scoredPlay||visualTest)&&(type==="note"||type==="knee_left"||type==="knee_right"||Object.hasOwn(BOXING_PUNCH_TYPES,type))?playNoteLateWindowMs:effectiveLateWindowMs;
      const syntheticCommitMs = syntheticFeedback ? centerMs + (feedbackIndex % 2 === 0 ? 0 : noteLateWindowMs + 1) : null;
      const commitMs = real ? finiteNumber(real.committedTimelinePositionMs) : syntheticCommitMs;
      const realResult = real?.result;
      const realCommitted = (realResult === "hit" || realResult === "miss") && commitMs !== null && nowMs >= commitMs;
      const result = realCommitted ? realResult : syntheticFeedback && commitMs !== null && nowMs >= commitMs ? feedbackIndex % 2 === 0 ? "hit" : "miss" : null;
      const feedbackActive = (result === "hit" || result === "miss") && Number.isFinite(commitMs) && nowMs < Number(commitMs) + FEEDBACK_DURATION_MS;
      const bounceStartMs=Number.isFinite(entry.bounceStartMs)?Number(entry.bounceStartMs):null,normalSpawnMs=Number.isFinite(entry.normalSpawnMs)?Number(entry.normalSpawnMs):null,skyPreludeStartMs=Number.isFinite(entry.skyPreludeStartMs)?Number(entry.skyPreludeStartMs):null;
      const presentationStartMs=skyPreludeStartMs??normalSpawnMs??bounceStartMs;
      const pendingVisible = result !== "hit" && result !== "miss" && centerMs + noteLateWindowMs >= nowMs && presentationStartMs!==null && nowMs>=presentationStartMs;
      if (pendingVisible || feedbackActive) {
        const feedbackProgress = result === "hit" && Number.isFinite(commitMs) ? clamp01((nowMs - Number(commitMs)) / FEEDBACK_DURATION_MS) : undefined,missCommitMs=result==="miss"&&Number.isFinite(commitMs)?Number(commitMs):undefined;
        // Forward the authoritative scoring tier rather than inventing a hit
        // from a close noncontact. Flow's deferred near pass stays miss/Almost;
        // historical non-Flow Almost retains its existing Good visual alias.
        // Visual Test still defaults to Great/Miss without a scoring tier.
        const realTier = result === "hit" || result === "miss" ? recordValue(real, "tier") : undefined;
        const tier = realTier === "almost" ? (type === "note" ? "almost" : "good") : typeof realTier === "string" && ["great", "good", "miss"].includes(realTier) ? realTier : (result === "hit" ? "great" : result === "miss" ? "miss" : undefined);
        const target = renderFeedbackTarget(event, type, type === "guard" ? activeWorkoutHand(modifiers) : null, result === "hit" || result === "miss" ? result : "pending", feedbackProgress,missCommitMs,bounceStartMs,normalSpawnMs,skyPreludeStartMs,typeof entry.arrivalGroupIdentity==="string"?entry.arrivalGroupIdentity:null, tier);
        if (target) targets.push(target);
      }
      fallbackFeedbackIndex += 1;
    }
    if (targets.length >= 128) break;
  }
  return targets;
}

/** @param {readonly Record<string, unknown>[]} events */
function createOrderedEntries(events) { return createSessionTargetIndex(events).orderedEntries; }
/** @param {{event:Record<string,unknown>,sourceIndex:number}} left @param {{event:Record<string,unknown>,sourceIndex:number}} right */
function compareEventEntries(left, right) { const time=finiteNumber(recordValue(left.event,"centerTimestampMs"))-finiteNumber(recordValue(right.event,"centerTimestampMs"));if(time!==0)return time;const leftId=String(recordValue(left.event,"eventId")??""),rightId=String(recordValue(right.event,"eventId")??"");return leftId<rightId?-1:leftId>rightId?1:left.sourceIndex-right.sourceIndex; }
/** @param {unknown} candidate @param {readonly Record<string, unknown>[]} events */
function validSessionTargetIndex(candidate,events){return isRecord(candidate)&&candidate[sessionTargetIndexIdentity]===true&&candidate.events===events&&Array.isArray(candidate.orderedEntries)&&candidate.eventIndices instanceof Map;}
/** @param {ReturnType<typeof createSessionTargetIndex>} index @param {number} nowMs @param {Map<string,Record<string,unknown>>} realJudgements @param {number} timingWindowAfterMs */
function indexedCandidateEntries(index,nowMs,realJudgements,timingWindowAfterMs,skyLeadMs){const entries=index.orderedEntries,positions=new Set(),start=lowerBound(entries,nowMs-(FEEDBACK_DURATION_MS+timingWindowAfterMs+1+Math.max(0,Number(index.maximumPresentationLeadMs)||0))),end=upperBound(entries,nowMs+Math.max(0,Number(index.maximumPresentationLeadMs)||0));for(let position=start;position<end;position+=1)positions.add(position);queryIntervalTree(index.intervalTree,nowMs,positions,skyLeadMs);for(const [eventId,judgement] of realJudgements){const commitMs=optionalFiniteNumber(recordValue(judgement,"committedTimelinePositionMs"));if(commitMs===null||nowMs<commitMs||nowMs>commitMs+FEEDBACK_DURATION_MS)continue;for(const position of index.eventIndices.get(eventId)??[])positions.add(position);}return [...positions].sort((left,right)=>left-right).map(position=>entries[position]);}
/** @param {readonly number[]} values @param {number} value */
function lowerBoundNumber(values,value){let low=0,high=values.length;while(low<high){const middle=(low+high)>>>1;if(values[middle]<value)low=middle+1;else high=middle;}return low;}
/** @param {readonly {centerTimestampMs:number}[]} entries @param {number} value */
function lowerBound(entries,value){let low=0,high=entries.length;while(low<high){const middle=(low+high)>>>1;if(entries[middle].centerTimestampMs<value)low=middle+1;else high=middle;}return low;}
/** @param {readonly {centerTimestampMs:number}[]} entries @param {number} value */
function upperBound(entries,value){let low=0,high=entries.length;while(low<high){const middle=(low+high)>>>1;if(entries[middle].centerTimestampMs<=value)low=middle+1;else high=middle;}return low;}
/** @param {readonly {start:number,end:number,orderedIndex:number}[]} intervals */
function buildIntervalTree(intervals){if(intervals.length===0)return null;const centers=intervals.map(interval=>(interval.start+interval.end)/2).sort((left,right)=>left-right),center=centers[centers.length>>>1],left=[],right=[],overlap=[];for(const interval of intervals){if(interval.end<center)left.push(interval);else if(interval.start>center)right.push(interval);else overlap.push(interval);}return Object.freeze({center,byStart:Object.freeze([...overlap].sort((a,b)=>a.start-b.start)),byEnd:Object.freeze([...overlap].sort((a,b)=>b.end-a.end)),left:buildIntervalTree(left),right:buildIntervalTree(right)});}
/** @param {ReturnType<typeof buildIntervalTree>} tree @param {number} point @param {Set<number>} positions */
function queryIntervalTree(tree,point,positions,span=0){if(!tree)return;if(point-span<tree.center){for(const interval of tree.byStart){if(interval.start>point)break;if(interval.end>=point-span)positions.add(interval.orderedIndex);}queryIntervalTree(tree.left,point,positions,span);return;}if(point+span>tree.center){for(const interval of tree.byEnd){if(interval.end<point-span)break;if(interval.start<=point+span)positions.add(interval.orderedIndex);}queryIntervalTree(tree.right,point,positions,span);return;}for(const interval of tree.byStart)positions.add(interval.orderedIndex);}

/** @param {Record<string, unknown>} event @param {Record<string, unknown>} beat @param {number} nowMs @param {number} normalSpawnLeadMs @param {"off"|"prelude"} skyMode @param {number} skyLeadMs @param {Record<string, unknown>|null} outcome */
function flowObstacleTarget(event, beat, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs, outcome) {
  const startMs = optionalFiniteNumber(recordValue(event, "intervalStartTimestampMs"));
  const endMs = optionalFiniteNumber(recordValue(event, "intervalEndTimestampMs"));
  const gridMask = recordValue(beat, "gridMask"); const sourceGeometry = recordValue(beat, "sourceGeometry"); const gameplayGeometry = recordValue(beat, "gameplayGeometry");
  if (startMs === null || endMs === null || endMs <= startMs || !isObstacleSourceGeometry(sourceGeometry) || !isObstacleGameplayGeometry(gameplayGeometry) || !isObstacleGridMask(gridMask, gameplayGeometry)) return null;
  const normalSpawnMs=Math.max(0,startMs-normalSpawnLeadMs),skyPreludeStartMs=skyMode==="prelude"?Math.max(0,normalSpawnMs-skyLeadMs):null,wallGateMs=skyPreludeStartMs??normalSpawnMs;
  if (nowMs < wallGateMs || nowMs > obstacleVisualEndMs(endMs)) return null;
  const firstContactMs = outcome?.result === "contact" ? optionalFiniteNumber(recordValue(outcome, "firstContactTimelinePositionMs")) : null;
  const contactPulseProgress = firstContactMs !== null && nowMs >= firstContactMs && nowMs <= firstContactMs + FEEDBACK_DURATION_MS ? clamp01((nowMs - firstContactMs) / FEEDBACK_DURATION_MS) : undefined;
  return { id:String(recordValue(event, "eventId") ?? ""), kind:"obstacle", hand:"neutral", family:"obstacle", cell:null, cells:[...gridMask], sourceGeometry, gameplayGeometry, lane:null, beatCenterMs:startMs, intervalStartMs:startMs, intervalEndMs:endMs, normalSpawnMs, ...(skyPreludeStartMs === null ? {} : { skyPreludeStartMs }), ...(contactPulseProgress === undefined ? {} : { contactPulseProgress }) };
}

/** @param {Record<string, unknown>} event @param {Record<string, unknown>} beat @param {string} type @param {number} nowMs @param {number} normalSpawnLeadMs @param {"off"|"prelude"} skyMode @param {number} skyLeadMs */
function boxingObstacleTarget(event, beat, type, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs) {
  const startMs = optionalFiniteNumber(recordValue(event, "intervalStartTimestampMs"));
  const endMs = optionalFiniteNumber(recordValue(event, "intervalEndTimestampMs"));
  const gridMask = recordValue(beat, "gridMask"); const blockedCells = recordValue(beat, "blockedCells"); const sourceGeometry = recordValue(beat, "sourceGeometry"); const gameplayGeometry = recordValue(beat, "gameplayGeometry");
  if (startMs === null || endMs === null || endMs <= startMs || !isObstacleSourceGeometry(sourceGeometry) || !isObstacleGameplayGeometry(gameplayGeometry) || !isObstacleGridMask(gridMask, gameplayGeometry) || !sameCells(blockedCells, gridMask)) return null;
  const normalSpawnMs=Math.max(0,startMs-normalSpawnLeadMs),skyPreludeStartMs=skyMode==="prelude"?Math.max(0,normalSpawnMs-skyLeadMs):null,wallGateMs=skyPreludeStartMs??normalSpawnMs;
  if (nowMs < wallGateMs || nowMs > obstacleVisualEndMs(endMs)) return null;
  const weaveHand = type === "weave_left" ? "left" : type === "weave_right" ? "right" : null;
  return { id:String(recordValue(event, "eventId") ?? ""), kind:"obstacle", hand:weaveHand ?? "neutral", family:type === "squat" ? "squat" : "weave", cell:null, cells:[...gridMask], sourceGeometry, gameplayGeometry, lane:weaveHand, beatCenterMs:startMs, intervalStartMs:startMs, intervalEndMs:endMs,normalSpawnMs,...(skyPreludeStartMs === null ? {} : { skyPreludeStartMs }) };
}

/** @param {unknown} left @param {unknown} right */
function sameCells(left, right) { return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((cell, index) => Number.isInteger(cell) && cell === right[index]); }

// The authored interval end is the trailing face's timestamp, not its removal
// time. At +1000 ms that face reaches Z=6, beyond the pinned Z=5 athlete camera.
// This is presentation-only; gameplay keeps the original interval endpoints.
function obstacleVisualEndMs(endMs) { return Math.min(86_400_000, endMs + 1000); }

/** @param {Record<string, unknown>} event @param {Record<string, unknown>} beat @param {number} nowMs @param {number} normalSpawnLeadMs @param {"off"|"prelude"} skyMode @param {number} skyLeadMs */
function flowBombTarget(event, beat, nowMs, normalSpawnLeadMs, skyMode, skyLeadMs) {
  const centerMs = optionalFiniteNumber(recordValue(event, "centerTimestampMs"));
  const placement = recordValue(beat, "placement");
  if (centerMs === null || !Number.isInteger(placement) || Number(placement) < 0 || Number(placement) > 11) return null;
  const normalSpawnMs=Math.max(0,centerMs-normalSpawnLeadMs),skyPreludeStartMs=skyMode==="prelude"?Math.max(0,normalSpawnMs-skyLeadMs):null,bombGateMs=skyPreludeStartMs??normalSpawnMs;if (nowMs < bombGateMs || nowMs > centerMs + 500) return null;
  return { id:String(recordValue(event, "eventId") ?? ""), kind:"bomb", hand:"neutral", family:"bomb", cell:Number(placement), cells:[], lane:null, beatCenterMs:centerMs,normalSpawnMs,...(skyPreludeStartMs === null ? {} : { skyPreludeStartMs }) };
}

/** @param {Record<string, unknown>} event @param {string} type @param {"left"|"right"|null} guardHand @param {"pending"|"hit"|"miss"} judgement @param {number|undefined} feedbackProgress @param {number|undefined} missCommitMs @param {number|null} bounceStartMs @param {number|null} normalSpawnMs @param {number|null} skyPreludeStartMs @param {string|null} arrivalGroupIdentity @param {"great"|"good"|"almost"|"miss"|undefined} [tier] */
function renderFeedbackTarget(event, type, guardHand, judgement = "pending", feedbackProgress,missCommitMs,bounceStartMs = null,normalSpawnMs=null,skyPreludeStartMs=null,arrivalGroupIdentity=null,tier=undefined) {
  const beat = authoredBeatFor(event);
  const eventId = String(recordValue(event, "eventId") ?? ""); const beatCenterMs = finiteNumber(recordValue(event, "centerTimestampMs"));
  const feedback = { judgement, ...(Number.isFinite(feedbackProgress) ? { feedbackProgress: clamp01(Number(feedbackProgress)) } : {}),...(judgement==="miss"&&Number.isFinite(missCommitMs)?{missCommitMs:Number(missCommitMs)}:{}),...(judgement!=="pending"&&tier!==undefined&&["great","good","almost","miss"].includes(tier)?{tier}:{}) },trajectory={...(normalSpawnMs===null?{}:{normalSpawnMs}),...(bounceStartMs===null||skyPreludeStartMs===null?{}:{bounceStartMs,skyPreludeStartMs})},group=arrivalGroupIdentity===null?{}:{arrivalGroupIdentity};
  if (type === "note") return { id: eventId, kind: "flow", hand: recordValue(beat, "hand") === "right" ? "right" : "left", family: "flow", cell: Number.isInteger(recordValue(beat, "placement")) ? Number(recordValue(beat, "placement")) : null, cells: [], lane: null, beatCenterMs, direction: flowDirection(recordValue(beat, "direction")), requiresDirection:recordValue(beat,"requiresDirection")!==false, ...trajectory, ...group, ...feedback };
  if (type === "guard") { const guardTarget = recordValue(beat, "guardTarget"); return { id: eventId, kind: "guard", hand: guardHand ?? "both", family: "guard", cell: null, cells: isRecord(guardTarget) ? [recordValue(guardTarget, "leftCell"), recordValue(guardTarget, "rightCell")].filter(Number.isInteger) : [], lane: null, beatCenterMs, ...trajectory, ...group, ...feedback }; }
  if (type === "knee_left" || type === "knee_right") { const hand=type === "knee_left" ? "left" : "right",spatialTarget=recordValue(beat,"spatialTarget");return { id:eventId,kind:"knee",family:type,hand,cell:isRecord(spatialTarget)&&Number.isInteger(recordValue(spatialTarget,"targetCell"))?Number(recordValue(spatialTarget,"targetCell")):null,cells:[],lane:hand,beatCenterMs,...trajectory,...group,...feedback }; }
  const punch=Object.hasOwn(BOXING_PUNCH_TYPES,type)?BOXING_PUNCH_TYPES[type]:null;if(!punch)return null;
  const {hand,family}=punch; const spatialTarget = recordValue(beat, "spatialTarget");
  return { id: eventId, kind: "punch", hand, family, cell: isRecord(spatialTarget) && Number.isInteger(recordValue(spatialTarget, "targetCell")) ? Number(recordValue(spatialTarget, "targetCell")) : null, cells: [], lane: hand, beatCenterMs, direction: isRecord(spatialTarget) ? recordValue(spatialTarget, "entryDirection") ?? null : null, ...trajectory, ...group, ...feedback };
}

/** Encode exact finite timestamp bits as an opaque stable private group identity. @param {number} timestampMs */
function targetArrivalIdentity(timestampMs){const bytes=new Uint8Array(8);new DataView(bytes.buffer).setFloat64(0,Object.is(timestampMs,-0)?0:timestampMs,false);return `target-arrival-${[...bytes].map((value)=>value.toString(16).padStart(2,"0")).join("")}`;}
/** @param {string} type */
function isRenderableFeedbackType(type) { return type === "note" || type === "guard" || type === "knee_left" || type === "knee_right" || Object.hasOwn(BOXING_PUNCH_TYPES,type); }
/** Timed actions such as knee drops carry their type on the event, not on an authored beat. @param {Record<string, unknown>} event */
function eventType(event) { return String(recordValue(authoredBeatFor(event), "type") ?? recordValue(event, "type") ?? "note"); }
/** @param {Record<string, unknown>} event @param {"knee_drop_left"|"knee_drop_right"} type @param {Record<string, unknown>|undefined} judgement @param {number} nowMs */
function kneeFeedbackTarget(event, type, judgement, nowMs) {
  const commitMs = optionalFiniteNumber(recordValue(judgement, "committedTimelinePositionMs"));
  if (!judgement || commitMs === null || nowMs < commitMs || nowMs >= commitMs + FEEDBACK_DURATION_MS) return null;
  const hand = type === "knee_drop_left" ? "left" : "right", hit = judgement.result === "hit", tier = recordValue(judgement, "tier");
  return { id:String(recordValue(event, "eventId") ?? ""), kind:"knee", family:hand === "left" ? "knee_left" : "knee_right", hand, cell:hand === "left" ? 9 : 10, cells:[], lane:hand,
    beatCenterMs:finiteNumber(recordValue(event, "centerTimestampMs")), judgement:hit ? "hit" : "miss", tier:hit ? (tier === "great" ? "great" : "good") : "miss",
    ...(hit ? { feedbackProgress:clamp01((nowMs - commitMs) / FEEDBACK_DURATION_MS) } : { missCommitMs:commitMs }) };
}
/** @param {Record<string, unknown>} event */
function authoredBeatFor(event) { const value = recordValue(event, "authoredBeat"); return isRecord(value) ? value : {}; }
/** @param {unknown} value */
function flowDirection(value) { if (Number.isInteger(value) && Number(value) >= 0 && Number(value) < FLOW_DIRECTIONS.length) return FLOW_DIRECTIONS[Number(value)] ?? null; return typeof value === "string" && FLOW_DIRECTIONS.includes(value) ? value : null; }
/** @param {unknown} value */
function finiteNumber(value) { const number = Number(value); return Number.isFinite(number) ? number : 0; }
/** @param {unknown} value */
function optionalFiniteNumber(value) { const number = Number(value); return Number.isFinite(number) ? number : null; }
/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
/** @param {unknown} value @param {string} key */
function recordValue(value, key) { return isRecord(value) ? value[key] : undefined; }
/** @param {number} value */
function clamp01(value) { return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)); }
