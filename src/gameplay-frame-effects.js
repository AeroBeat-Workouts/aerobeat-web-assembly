// @ts-check
//
// 0.0.52 W2 — assembly-owned hit-success aftermath FIFO (p5pr) and bounded
// hazard-contact events (dntq). The renderer validates these exact shapes in
// `gameplay-scene-model.js` (`isValidAftermathList`, `isValidHazardContactList`).
// This module derives bounded per-frame entries from resolved events, the
// gameplay snapshot, song time, and (for real Flow hits) gameplay's private
// immutable accepted-contact scalar. It retains no cross-frame state and never
// reconstructs blade contact from snapshot wrist history.
//
// Renderer tuning constants (see `defaultRendererTuning`):
//   AFTERMATH_MAX_ENTRIES = 8, AFTERMATH_EVICTED_FADE_MS = 150,
//   AFTERMATH_MAX_HAZARD_EVENTS = 32, HAZARD_GLOW_RAMP_MS = 150,
//   HAZARD_GLOW_DECAY_MS = 600.

import { activeWorkoutHand } from "./workout-modifiers.js";
import { canonicalWorldUnitsPerMs } from "./gameplay-visual-runtime.js";
import { boxingTargetHeightWorldY } from "@aerobeat/web-gameplay";
// 0.0.59 B15: the shared row-reach mapping — the SAME contract function the
// renderer uses for boxing_collider presentation rows (presentationRowY →
// boxingColliderRowY) and the gameplay judge plane (boxingColliderTargetCenter).
import { boxingColliderRowY } from "@aerobeat/web-contracts/gameplay-contracts";
// 0.0.60 F2: the renderer's 4×3 presentation grid — the SAME constant the renderer
// uses for the live note icon (worldPositionForCell → columnX). The corpse must
// spawn at the NOTE'S rendered position, which is the presentation grid, NOT the
// judge-plane column convention (placement % 4).
import { gameplayWorldGrid } from "@aerobeat/web-renderer";

/**
 * Latest committed tier caption, on the SAME song clock as rendererFrame.
 * Genuine recorded Play replay uses the native visual_test namespace; only its
 * existing owner may opt in. Ordinary Test's synthetic renderer feedback never enters here.
 * The native ledger is append-ordered and clears on seek/reset; never retain an
 * older effect or turn an absent/future commit into a fresh age-zero result.
 * The presenter owns expiry. Native target feedback keeps its independent 350ms
 * lifetime; the evidenced ledger age may outlive that visual without a new cache.
 * @param {{session?:{purpose?:string},judgements?:readonly {sessionPurpose?:string,shadow?:boolean,result?:string,tier?:string,committedTimelinePositionMs?:unknown}[]}} gameplay
 * @param {number} nowMs
 * @param {boolean} [recordedReplay=false]
 * @param {ReturnType<typeof import('./session-render-projection.js').createSessionTargetIndex>|null} [index]
 * @returns {Readonly<{label:string,ageSec:number,side?:'left'|'right'}>|null}
 */
export function projectHostedGameplayFeedback(gameplay, nowMs, recordedReplay = false, index = null) {
  const purpose = gameplay?.session?.purpose;
  if ((purpose !== "play" && !(recordedReplay && purpose === "visual_test")) || !Number.isFinite(nowMs) || nowMs < 0) return null;
  const judgement = Array.isArray(gameplay.judgements) ? gameplay.judgements.at(-1) : null;
  const commitMs = judgement?.committedTimelinePositionMs;
  if (!judgement || judgement.sessionPurpose !== purpose || judgement.shadow !== false ||
      (judgement.result !== "hit" && judgement.result !== "miss") || typeof commitMs !== "number" ||
      !Number.isFinite(commitMs) || commitMs < 0 || commitMs > nowMs) return null;
  const ageMs = nowMs - commitMs;
  // Caption the actual scoring tier, not the legacy renderer's non-Flow Almost→Good alias.
  const label = judgement.tier === "great" ? "Great" : judgement.tier === "good" ? "Good" :
    judgement.tier === "almost" ? "Almost" : judgement.tier === "miss" ? "Miss" : null;
  if (label === null) return null;
  const position = index?.eventIndices.get(String(judgement.eventId))?.[0];
  const event = position == null ? null : index?.orderedEntries[position]?.event;
  const hand = event && aftermathMappingForEvent(event)?.hand;
  const side = hand === 'right' || hand === 'left' ? { side: hand } : {};
  return Object.freeze({ label, ageSec: ageMs / 1000, ...side });
}

/** p5pr: live aftermath entries retained per frame (the 7-beat FIFO cap). */
const AFTERMATH_LIVE_CAP = 7;
/** Accepted private contact fractions are already clamped by gameplay. */
const SLICE_T_MIN = 0.15;
const SLICE_T_MAX = 0.85;
/**
 * Canonical authored Flow direction names. Integer directions use the Beat
 * Saber flow enum below; strings must match an own key of this table so
 * inherited Object prototype names never become arrow directions.
 */
const FLOW_DIRECTION_VECTORS = Object.freeze({
  up: Object.freeze([0, 1]),
  down: Object.freeze([0, -1]),
  left: Object.freeze([-1, 0]),
  right: Object.freeze([1, 0]),
  "up-left": Object.freeze([-Math.SQRT1_2, Math.SQRT1_2]),
  "up-right": Object.freeze([Math.SQRT1_2, Math.SQRT1_2]),
  "down-left": Object.freeze([-Math.SQRT1_2, -Math.SQRT1_2]),
  "down-right": Object.freeze([Math.SQRT1_2, -Math.SQRT1_2])
});
/** 0.0.63 D5: the integer enum order (Beat Saber flow convention) for integer directions. */
const FLOW_DIRECTION_ENUM = Object.freeze(["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"]);
/** p5pr: an evicted entry drops out once the fade tail plus margin fully elapsed. */
const AFTERMATH_EVICTED_FADE_TAIL_MS = 150 + 200;
/** dntq: hazard-contact event cap (renderer AFTERMATH_MAX_HAZARD_EVENTS). */
const HAZARD_CONTACT_MAX_EVENTS = 32;
/** dntq: drop an event once ramp + decay + margin have fully elapsed. */
const HAZARD_CONTACT_RETENTION_MS = 150 + 600 + 200;
/** 0.0.55 W2: bound the Test-mode committed-hit scan to the most recent N by
 *  centerTimestampMs. 64 comfortably exceeds the live-7 cap so every currently
 *  live committed hit is always included (long songs never rescan unboundedly). */
const TEST_COMMITTED_HIT_SCAN_BOUND = 64;

/**
 * p5pr box-family authored beat types → punch family/hand/mode mapping.
 * Flow note → flow/slice; guard → guard/bonk (both hands);
 * straight/hook/uppercut × left/right → punch/(mode)/(hand).
 */
const PUNCH_FAMILIES = Object.freeze({
  straight_left: Object.freeze({ hand: "left", mode: "straight" }),
  straight_right: Object.freeze({ hand: "right", mode: "straight" }),
  hook_left: Object.freeze({ hand: "left", mode: "hook" }),
  hook_right: Object.freeze({ hand: "right", mode: "hook" }),
  uppercut_left: Object.freeze({ hand: "left", mode: "uppercut" }),
  uppercut_right: Object.freeze({ hand: "right", mode: "uppercut" })
});
const GUARD_TYPES = Object.freeze(["guard"]);
const BOX_OBSTACLE_FAMILY_TYPES = Object.freeze(["squat", "weave_left", "weave_right"]);
const FLOW_OMITTED_TYPES = Object.freeze(new Set(["arc", "burst"]));

/**
 * Deterministic non-negative integer seed for one target id (FNV-1a over code
 * points). The renderer only needs determinism for its seeded tumble phase.
 *
 * @param {string} targetId
 */
export function aftermathSeedForTargetId(targetId) {
  let h = 0x811c9dc5;
  for (let i = 0; i < targetId.length; i += 1) {
    h ^= targetId.codePointAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * 0.0.58 B11a: resolve the aftermath spawn position (world WU triple) from a
 * CULL-RESISTANT source — the resolved content event's authored beat, NOT the
 * ephemeral projection `targets`. The old implementation re-derived the spawn
 * from `targets` every frame; when a committed target cullled out of the 350 ms
 * feedback window the lookup missed and the spawn degraded to the track center
 * `{x:0,y:1,z:0}`, teleporting the falling halves to the middle of the track
 * mid-fall. The authored cell is session-stable, so the spawn now holds the
 * note's column position for the entire fall+settle:
 *   - Flow note: `authoredBeat.placement` (canonical 0–11 grid cell).
 *   - Boxing punch: `authoredBeat.spatialTarget.targetCell` when present
 *     (real resolved punches carry it; synthetic fixtures may not).
 *   - Guard / no derivable cell: the lane-anchored center row default
 *     `{x:0,y:1,z:0}` — the last-resort fallback.
 *
 * 0.0.59 B15: a boxing punch spawns at the NOTE'S ACTUAL RENDERED POSITION,
 * not a re-derived flow-grid cell that can drift from where the live note sits.
 * The playtest jump had two components, both reproduced by the real-pixel
 * oracle (`validate-0.0.59-boxing-spawn-pixels.js`, note vs. corpse screen
 * centroids per frame):
 *   - X: the live note (and the gameplay judge plane via
 *     `targetCenterForPlacement`) render at world x = `placement % 4` ∈
 *     [0,1,2,3], while the old spawn used the FLOW grid columnX (−0.5 for the
 *     straight-left cell 4) — a ~48 px single-frame horizontal jump on the
 *     default camera. The spawn now uses the shared `targetCenterForPlacement`
 *     X directly (the same value the renderer derives for the punch icon), so
 *     X is identical by construction.
 *   - Y: the live note renders at the reach-row Y (`boxingColliderRowY(row)` —
 *     1 + topRowReachWU for row 0, 1 for row 1, 1 − bottomRowReachWU for row
 *     2 under the Game Setup reach fractions), while the old spawn used the
 *     legacy full-grid `rowY` (2/1/0) — up to a ~25 px vertical jump for the
 *     top/bottom rows. The spawn now resolves the SAME shared contract
 *     function the renderer's presentation uses, with the run's configured
 *     reach fractions (session-stable, defaults 0.25/0.25 when unset) —
 *     matching Y exactly at any reach setting.
 * Flow notes still use `gridCellToWorldZ0` (their presentation maps through
 * `columnX`/`rowY` without reach adjustment), so only the boxing path moved.
 *
 * @param {Record<string, unknown>} event Resolved content event (carries authoredBeat).
 * @param {Readonly<{topRowReachWU?:unknown,bottomRowReachWU?:unknown}>|null} [reach] Run-configured row-reach fractions (Game Setup v3); absent values take the 0.25 defaults.
 * @param {ReadonlyArray<number>|null} [flowRowY] VR Flow row heights (row 0 = top); null keeps the uniform grid.
 */
function spawnForEvent(event, reach, flowRowY = null) {
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  const placement = beat.placement;
  if (Number.isInteger(placement) && placement >= 0 && placement < 12) {
    const cell = gridCellToWorldZ0(placement);
    // VR Flow rows sit at the judge's Beat Saber heights (5ovqk); the halves fall from the note.
    return flowRowY ? { ...cell, y: flowRowY[Math.floor(placement / 4)] } : cell;
  }
  const spatialTarget = isRecord(beat.spatialTarget) ? beat.spatialTarget : {};
  const targetCell = spatialTarget.targetCell;
  if (Number.isInteger(targetCell) && targetCell >= 0 && targetCell < 12) {
    return punchCellToRenderedPositionZ0(targetCell, reach);
  }
  // Lane-anchored guard / cell-less fallback: center row Y 1, track center X.
  return { x: 0, y: 1, z: 0 };
}

/**
 * B3.3 (6wy4): the two guard-target world positions (left + right) at Z=0,
 * derived from the authored guardTarget leftCell/rightCell. The content
 * authoring bakes the guard spacing (0..2) into these cells, so the spacing
 * is already reflected here. Falls back to the central ±0.5 pair when the
 * cells are missing/invalid (legacy fixtures).
 * @param {Record<string, unknown>} event Resolved content event (carries authoredBeat).
 * @returns {{left:{x:number,y:number,z:number},right:{x:number,y:number,z:number}}}
 */
function guardSpawnPositionsForEvent(event) {
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  const guardTarget = isRecord(beat.guardTarget) ? beat.guardTarget : {};
  const leftCell = guardTarget.leftCell; const rightCell = guardTarget.rightCell;
  const left = Number.isInteger(leftCell) && leftCell >= 0 && leftCell < 12 ? gridCellToWorldZ0(leftCell) : { x: -0.5, y: 1, z: 0 };
  const right = Number.isInteger(rightCell) && rightCell >= 0 && rightCell < 12 ? gridCellToWorldZ0(rightCell) : { x: 0.5, y: 1, z: 0 };
  return { left, right };
}

/** Keep Play and Test aftermath at the live Boxer target height, without changing Flow spawns. */
function atBoxingHeight(position, mapping, tuning, event, hand = mapping.hand) {
  if (tuning === null || mapping.family === "flow") return position;
  const family = mapping.family === "guard" ? "guard" : mapping.mode;
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  const spatialTarget = isRecord(beat.spatialTarget) ? beat.spatialTarget : {};
  const guardTarget = isRecord(beat.guardTarget) ? beat.guardTarget : {};
  const placement = mapping.family === "guard" ? guardTarget[hand === "right" ? "rightCell" : "leftCell"] : spatialTarget.targetCell;
  return typeof tuning.offsets[family] === "number" ? { ...position, y: boxingTargetHeightWorldY(placement, family, tuning) } : position;
}

/** Convert a canonical 4×3 grid cell to its world position at Z=0. */
function gridCellToWorldZ0(cell) {
  const column = cell % 4;
  const row = Math.floor(cell / 4);
  const xs = [-1.5, -0.5, 0.5, 1.5];
  const ys = [2, 1, 0];
  return { x: xs[column], y: ys[row], z: 0 };
}

/**
 * 0.0.59 B15 / 0.0.60 F2: the rendered Z=0 world position of one boxing punch
 * target cell — the EXACT anchor the renderer places the live punch icon at
 * commit. The boxing_collider presentation renders the icon at
 * `worldPositionForCell` (X = `gameplayWorldGrid.columnX[cell % 4]` ∈
 * {−1.5, −0.5, 0.5, 1.5}) plus the reach-row Y via the shared
 * `boxingColliderRowY` contract, with z pinned to 0 at hit
 * (`iconRenderPosition`). Deriving from the authored target cell alone (plus
 * the session-stable reach settings) keeps the spawn cull-resistant while
 * guaranteeing it equals the note's rendered position: the knock/launch then
 * plays from the note, with no single-frame jump.
 *
 * 0.0.60 F2 correction: B15 used `cell % 4` for X on the false premise that
 * the renderer places the icon at the JUDGE-plane X (`targetCenterForPlacement`
 * = `placement % 4` ∈ 0..3, the athlete-grid/wrist space). The renderer never
 * renders there — the icon is at `columnX` (judge X − 1.5), so the B15 corpse
 * spawned a constant +1.5 WU right of the note on every cell (the 0.0.59
 * playtest symptom). X now uses the renderer's own grid constant.
 *
 * @param {number} cell Canonical 4×3 target cell (0–11).
 * @param {Readonly<{topRowReachWU?:unknown,bottomRowReachWU?:unknown}>|null} [reach] Run-configured row-reach fractions; absent/out-of-range values take the Game Setup 0.25 defaults.
 */
function punchCellToRenderedPositionZ0(cell, reach) {
  const row = /** @type {0|1|2} */(Math.floor(cell / 4));
  const normalized = normalizeSpawnRowReach(reach);
  // X from the RENDERER's presentation grid (the icon's real rendered X). The
  // judge-plane X (placement % 4) is a different coordinate system
  // (wrist/athlete-grid space, = presentation X + 1.5) and must NOT be used
  // for the visual spawn.
  const x = gameplayWorldGrid.columnX[cell % 4];
  // Reach-row Y from the SHARED contract (renderer presentationRowY + judge
  // plane both call this exact function): 1 + top, 1, 1 − bottom.
  const y = boxingColliderRowY(row, normalized).worldY;
  return { x, y, z: 0 };
}

const SPAWN_ROW_REACH_DEFAULT = 0.25;
/** Coerce optional run reach fractions into the plain shape `boxingColliderRowY` requires (out-of-range values fall back to the 0.25 Game Setup defaults). @param {Readonly<{topRowReachWU?:unknown,bottomRowReachWU?:unknown}>|null} [reach] */
function normalizeSpawnRowReach(reach) {
  const value = (key) => {
    const candidate = reach === null || typeof reach !== "object" ? undefined : /** @type {unknown} */(reach[key]);
    return typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0 && candidate <= 1 ? candidate : SPAWN_ROW_REACH_DEFAULT;
  };
  return { topRowReachWU: value("topRowReachWU"), bottomRowReachWU: value("bottomRowReachWU") };
}

/** t4ia3: the event list is a stable per-segment array, so index it once instead of every frame. */
const eventsByIdCache = new WeakMap();
function eventsByIdFor(events) {
  let eventsById = eventsByIdCache.get(events);
  if (eventsById) return eventsById;
  /** @type {Map<string, Record<string, unknown>>} */
  eventsById = new Map();
  for (const event of events) {
    if (isRecord(event)) eventsById.set(String(event.eventId ?? ""), event);
  }
  if (Object.isFrozen(events)) eventsByIdCache.set(events, eventsById);
  return eventsById;
}

/**
 * Derive the bounded p5pr aftermath list for one frame.
 *
 * Hit-success outcomes (Flow notes, Boxing straight/hook/uppercut Counts, guard
 * Counts in either guard mode) become one entry each at their committed timeline
 * position; misses, obstacles, and bombs never appear. Two candidate sources
 * feed the same FIFO, selected by `gameplay.session.purpose`:
 *   - `"play"` — real hit judgements from `gameplay.judgements` (persistent,
 *     cleared only on a full session reset).
 *   - `"visual_test"` — 0.0.55 W2 — the deterministic committed synthetic
 *     hits derived from the render event index. In Test Mode a target with an
 *     even `feedbackIndex` is a hit committing exactly at its
 *     `centerTimestampMs`; that is a PURE function of (renderEventIndex,
 *     nowMs) that persists across frames. The old 0.0.54 W2-B path read the
 *     projected `targets`, which cull a hit at the 350 ms feedback window, so
 *     the stateless FIFO lost each Test hit 350 ms after commit.
 * Live entries are capped at the 7 most recent by `hitCommitMs`; the
 * 8th-newest live commit stamps the oldest live entry with `evictedAtMs`;
 * evicted entries drop out after the fade tail (150 ms + 200 ms margin). The
 * live-7 cap is the ONLY cleanup: settled pieces persist until evicted by the
 * 8th hit (no time-based retention drop).
 *
 * @param {readonly Record<string, unknown>[]} events Resolved content events.
 * @param {Record<string, unknown>} gameplay Snapshot carrying `judgements` + `session`.
 * @param {number} nowMs Absolute song time (timeline ms).
 * @param {readonly Record<string, unknown>[]|null} [targets] Current projection. 0.0.58 B11a:
 * accepted for signature compatibility only — the aftermath spawn is derived from the
 * resolved content events' authored beats (cull-resistant), never from this ephemeral
 * projection, so a committed target culling from the 350 ms feedback window can no
 * longer degrade the spawn to the track center mid-fall.
 * @param {unknown} [renderEventIndex] The deterministic session target index (0.0.55 W2 Test-mode source).
 * @param {Readonly<{topRowReachWU?:unknown,bottomRowReachWU?:unknown}>|null} [rowReach] 0.0.59 B15: the run-configured row-reach fractions (Game Setup v3, emitted by the frame for the boxing_collider presentation) so the punch spawn Y matches the note's reach-row Y at ANY reach setting; absent values take the 0.25 defaults.
 * @param {((eventId:string)=>unknown)|null} [acceptedFlowSliceT] Private gameplay lookup for a committed Flow hit's immutable first-contact scalar. Missing or invalid values omit sliceT; never infer contact from snapshot wrist history.
 * @param {boolean} [visualTestSyntheticFeedbackEnabled] Enables only the
 * renderer-local Visual Test even-feedbackIndex synthetic aftermath branch;
 * defaults true. Real Play hit aftermath is independent of this option.
 * @param {Readonly<{shoulderWorldY:number,offsets:Readonly<Record<string,number>>,tierSpacingWorldUnits?:number,rowReach?:Readonly<{topRowReachWU:number,bottomRowReachWU:number}>}>|null} [boxingHeightTuning] Current live shoulder-relative Boxing Y; absent for Flow and legacy.
 * @param {ReadonlyArray<number>|null} [flowRowY] VR Flow row heights (judge Y, row 0 = top) so Flow halves spawn at the note; null keeps the uniform grid.
 */
export function projectAftermathEntries(events, gameplay, nowMs, targets, renderEventIndex, rowReach = null, acceptedFlowSliceT = null, visualTestSyntheticFeedbackEnabled = true, boxingHeightTuning = null, flowRowY = null) {
  const judgementsValue = recordValue(gameplay, "judgements");
  if (!Array.isArray(judgementsValue)) return [];
  const eventsById = eventsByIdFor(events);
  const modifierIds = recordValue(recordValue(gameplay, "selectedVariant"), "modifierIds");
  const guardHand = activeWorkoutHand(Array.isArray(modifierIds) ? modifierIds : []);
  /** @type {{targetId:string,hitCommitMs:number,family:"flow"|"punch"|"guard",hand:"left"|"right"|"both"|"neutral",mode:"straight"|"hook"|"uppercut"|"slice"|"bonk",spawn:{x:number,y:number,z:number},seed:number,shape?:"arrow"|"orb",direction?:string,sliceT?:number,evictedAtMs?:number}[]} */
  const output = [];
  /** @type {{commitMs:number,targetId:string,entry:{family:string,hand:string,mode:string,spawn:{x:number,y:number,z:number},seed:number,shape?:string,direction?:string,sliceT?:number}}[]} */
  const candidates = [];
  /** 0.0.54 W2-B: real hit judgements win; a target already covered by one produces no synthetic candidate. */
  const realHitIds = new Set();
  for (const judgement of judgementsValue) {
    if (!isRecord(judgement) || judgement.shadow === true) continue;
    if (judgement.result !== "hit") continue;
    const eventId = String(judgement.eventId ?? "");
    if (eventId.length < 1 || eventId.length > 128) continue;
    const commitMs = Number(judgement.committedTimelinePositionMs);
    if (!Number.isFinite(commitMs) || commitMs < 0) continue;
    // 0.0.54 W2-B: the live-7 cap is the ONLY aftermath cleanup; settled pieces
    // persist until evicted by the 8th hit (retention no longer drops old hits).
    const event = eventsById.get(eventId);
    if (!event) continue;
    const mapping = aftermathMappingForEvent(event);
    if (!mapping) continue;
    realHitIds.add(eventId);
    // Only gameplay's accepted first-contact result can locate a real Flow cut.
    // A snapshot wrist midpoint can differ from the swept 3D collision and must
    // never be presented as blade contact after history eviction or pause.
    const accepted = mapping.family === "flow" && mapping.mode === "slice" && typeof acceptedFlowSliceT === "function"
      ? acceptedFlowSliceT(eventId) : null;
    const sliceT = typeof accepted === "number" && Number.isFinite(accepted) && accepted >= SLICE_T_MIN && accepted <= SLICE_T_MAX ? accepted : null;
    // Never forward the source beat or contact geometry into the renderer frame.
    const direction = flowAftermathDirection(event, mapping);
    const hand = mapping.family === "guard" && guardHand ? guardHand : mapping.hand;
    const position = mapping.family === "guard" && guardHand ? guardSpawnPositionsForEvent(event)[guardHand] : spawnForEvent(event, rowReach, flowRowY);
    candidates.push({
      commitMs,
      targetId: eventId,
      entry: {
        family: mapping.family,
        hand,
        mode: mapping.mode,
        spawn: atBoxingHeight(position, mapping, boxingHeightTuning, event, hand),
        seed: aftermathSeedForTargetId(eventId),
        ...(mapping.shape ? { shape: mapping.shape } : {}),
        ...(direction !== null ? { direction } : {}),
        ...(sliceT !== null ? { sliceT } : {})
      }
    });
  }
  // 0.0.55 W2: Test-mode committed synthetic hits — a deterministic,
  // session-scoped derivation from the render event index (NOT the ephemeral
  // projection). In Test the synthetic GREAT outcomes are the ONLY hits (no
  // real judgements exist); a target with an even `feedbackIndex` is a hit
  // committing exactly at its `centerTimestampMs`. Deriving from the full index
  // (bounded to the most recent TEST_COMMITTED_HIT_SCAN_BOUND entries) means a
  // committed hit persists across frames instead of being lost when its target
  // culls from the 350 ms feedback window. The Play path above is unchanged.
  if (visualTestSyntheticFeedbackEnabled && recordValue(recordValue(gameplay, "session"), "purpose") === "visual_test") {
    const orderedEntries = isRecord(renderEventIndex) && Array.isArray(renderEventIndex.orderedEntries) ? renderEventIndex.orderedEntries : null;
    if (orderedEntries !== null) {
      const committed = orderedEntries.filter((entry) => isRecord(entry) && Number.isInteger(entry.feedbackIndex) && entry.feedbackIndex % 2 === 0)
        .map((entry) => ({ entry, commitMs: Number(entry.centerTimestampMs) }))
        .filter((item) => Number.isFinite(item.commitMs) && item.commitMs >= 0 && nowMs >= item.commitMs)
        .sort((a, b) => b.commitMs - a.commitMs);
      const scan = committed.length > TEST_COMMITTED_HIT_SCAN_BOUND ? committed.slice(0, TEST_COMMITTED_HIT_SCAN_BOUND) : committed;
      for (const item of scan) {
        const { entry, commitMs } = item;
        // The index entry carries the resolved content event (eventId, type,
        // authoredBeat) plus the deterministic feedbackIndex/centerTimestampMs.
        const targetId = String(recordValue(entry, "eventId") ?? recordValue(recordValue(entry, "event"), "eventId") ?? "");
        if (targetId.length < 1 || targetId.length > 128 || realHitIds.has(targetId)) continue;
        const event = recordValue(entry, "event");
        if (!isRecord(event)) continue;
        // Map through the resolved content event (definitive type + authoredBeat):
        // note → flow/slice, punch family → punch/mode/hand, guard
        // → guard/bonk; anything else (bombs, obstacles) → null so it never
        // appears. This matches the Play real-judgement mapping exactly.
        const mapping = aftermathMappingForEvent(event);
        if (!mapping) continue;
        // Synthetic feedback has no judged contact and must never consult the
        // private accepted-hit lookup or manufacture a contact fraction.
        const direction = flowAftermathDirection(event, mapping);
        const baseEntry = {
          family: mapping.family,
          hand: mapping.hand,
          mode: mapping.mode,
          seed: aftermathSeedForTargetId(targetId),
          ...(mapping.shape ? { shape: mapping.shape } : {}),
          ...(direction !== null ? { direction } : {})
        };
        if (mapping.family === "guard") {
          const positions = guardSpawnPositionsForEvent(event);
          if (guardHand) {
            candidates.push({ commitMs, targetId, entry: { ...baseEntry, hand: guardHand, spawn: atBoxingHeight(positions[guardHand], mapping, boxingHeightTuning, event, guardHand) } });
            continue;
          }
          candidates.push({ commitMs, targetId, entry: { ...baseEntry, hand: "left", spawn: atBoxingHeight(positions.left, mapping, boxingHeightTuning, event, "left") } });
          candidates.push({ commitMs, targetId: `${targetId}#r`, entry: { ...baseEntry, hand: "right", spawn: atBoxingHeight(positions.right, mapping, boxingHeightTuning, event, "right") } });
        } else {
          candidates.push({ commitMs, targetId, entry: { ...baseEntry, spawn: atBoxingHeight(spawnForEvent(event, rowReach, flowRowY), mapping, boxingHeightTuning, event) } });
        }
      }
    }
  }
  if (candidates.length === 0) return [];
  // Sort newest-first by (commit, then targetId) for a deterministic cap.
  candidates.sort((a, b) => b.commitMs - a.commitMs || a.targetId.localeCompare(b.targetId));
  const kept = candidates.slice(0, AFTERMATH_LIVE_CAP + 1); // one extra → evict candidate
  const evictedCommitMs = kept.length > AFTERMATH_LIVE_CAP ? kept[AFTERMATH_LIVE_CAP].commitMs : null;
  for (const item of kept) {
    if (evictedCommitMs !== null && item.commitMs === evictedCommitMs) {
      if (nowMs - item.commitMs > AFTERMATH_EVICTED_FADE_TAIL_MS) continue;
    }
    const entry = Object.freeze({
      targetId: item.targetId,
      hitCommitMs: item.commitMs,
      family: item.entry.family,
      hand: item.entry.hand,
      ...(guardHand && item.entry.family === "guard" ? { activeGuardOnly: true } : {}),
      mode: item.entry.mode,
      spawn: Object.freeze(item.entry.spawn),
      seed: item.entry.seed,
      ...(item.entry.shape ? { shape: item.entry.shape } : {}),
      ...(item.entry.direction ? { direction: item.entry.direction } : {}),
      ...(typeof item.entry.sliceT === "number" ? { sliceT: item.entry.sliceT } : {}),
      ...(evictedCommitMs !== null && item.commitMs === evictedCommitMs ? { evictedAtMs: item.commitMs } : {})
    });
    output.push(entry);
  }
  return output;
}

/** Pass only the canonical authored arrow direction into private Flow aftermath; an orb and every Boxing entry remain directionless. */
function flowAftermathDirection(event, mapping) {
  if (mapping.family !== "flow" || mapping.mode !== "slice" || mapping.shape !== "arrow") return null;
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  return directionNameFromAuthored(beat.direction);
}

/** 0.0.63 D5: resolve an authored direction (integer enum index OR string name) to its canonical name. Returns null when absent/unrecognized. */
function directionNameFromAuthored(direction) {
  if (typeof direction === "string") {
    return Object.hasOwn(FLOW_DIRECTION_VECTORS, direction) ? direction : null;
  }
  if (Number.isInteger(direction) && direction >= 0 && direction < FLOW_DIRECTION_ENUM.length) {
    return FLOW_DIRECTION_ENUM[direction];
  }
  return null;
}

/** r9y3j: a bomb explosion plays this long after contact (renderer BOMB_EXPLOSION_MS). */
const BOMB_EXPLOSION_RETENTION_MS = 650;
/** r9y3j: the renderer keeps a pool of 4 explosions. */
const BOMB_EXPLOSION_MAX = 4;
const NO_BOMB_EXPLOSIONS = Object.freeze([]);

/**
 * r9y3j: bounded bomb-explosion list for one frame: each bomb the athlete touched in the last
 * 650 ms, with its authored cell and arrival time so the renderer draws the burst where the
 * bomb was. Newest first, at most 4.
 * @param {unknown} gameplay @param {readonly unknown[]|null|undefined} events @param {number} nowMs
 * @returns {readonly {eventId:string,atMs:number,cell:number,beatCenterMs:number}[]}
 */
export function projectBombExplosions(gameplay, events, nowMs) {
  const outcomes = recordValue(gameplay, "hazardOutcomes");
  if (!Array.isArray(outcomes) || outcomes.length === 0 || !Array.isArray(events)) return NO_BOMB_EXPLOSIONS;
  /** @type {{eventId:string,atMs:number,cell:number,beatCenterMs:number}[]} */
  const out = [];
  for (let index = outcomes.length - 1; index >= 0 && out.length < BOMB_EXPLOSION_MAX; index -= 1) {
    const outcome = outcomes[index];
    if (!isRecord(outcome) || outcome.kind !== "bomb" || outcome.result !== "contact") continue;
    const atMs = Number(outcome.committedTimelinePositionMs);
    if (!Number.isFinite(atMs) || atMs < 0 || nowMs - atMs < 0) continue;
    // Outcomes append in timeline order: everything earlier is older still.
    if (nowMs - atMs > BOMB_EXPLOSION_RETENTION_MS) break;
    const eventId = String(outcome.eventId ?? "");
    if (eventId.length < 1 || eventId.length > 128 || out.some((entry) => entry.eventId === eventId)) continue;
    const event = events.find((entry) => recordValue(entry, "eventId") === eventId);
    const beat = recordValue(event, "authoredBeat");
    const cell = recordValue(isRecord(beat) ? beat : event, "placement");
    const beatCenterMs = Number(recordValue(event, "centerTimestampMs"));
    if (!Number.isInteger(cell) || Number(cell) < 0 || Number(cell) > 11 || !Number.isFinite(beatCenterMs)) continue;
    out.push(Object.freeze({ eventId, atMs, cell: Number(cell), beatCenterMs }));
  }
  return out.length ? Object.freeze(out) : NO_BOMB_EXPLOSIONS;
}

/** dntq: derive the bounded hazard-contact event list for one frame. */
export function projectHazardContactEvents(gameplay, nowMs) {
  const obstacleOutcomesValue = recordValue(gameplay, "obstacleOutcomes");
  const obstacleOutcomes = Array.isArray(obstacleOutcomesValue) ? obstacleOutcomesValue : [];
  const hazardOutcomesValue = recordValue(gameplay, "hazardOutcomes");
  const hazardOutcomes = Array.isArray(hazardOutcomesValue) ? hazardOutcomesValue : [];
  /** @type {{eventId:string,atMs:number}[]} */
  const events = [];
  const seenEventIds = new Set();
  for (const outcome of obstacleOutcomes) {
    if (!isRecord(outcome)) continue;
    // Flow obstacle head-collision contact outcome (result==="contact").
    if (outcome.result !== "contact") continue;
    const firstContactTimelinePositionMs = Number(outcome.firstContactTimelinePositionMs);
    if (!Number.isFinite(firstContactTimelinePositionMs) || firstContactTimelinePositionMs < 0) continue;
    const eventId = String(outcome.eventId ?? "");
    if (eventId.length < 1 || eventId.length > 128 || seenEventIds.has(eventId)) continue;
    if (nowMs - firstContactTimelinePositionMs > HAZARD_CONTACT_RETENTION_MS) continue;
    seenEventIds.add(eventId);
    events.push({ eventId, atMs: firstContactTimelinePositionMs });
  }
  for (const outcome of hazardOutcomes) {
    if (!isRecord(outcome)) continue;
    // Flow hazard contact: kind "bomb" (bomb touch) or kind "wall"
    // (flow_colliders_v1 nose–obstacle wall contact), result==="contact".
    if ((outcome.kind !== "bomb" && outcome.kind !== "wall") || outcome.result !== "contact") continue;
    // 0.0.90 (htsg): wall contacts prefer firstContactTimelinePositionMs (the
    // real contact instant) over committedTimelinePositionMs (the removal tick).
    // Bombs and legacy outcomes without the field fall back to committed.
    const firstContact = outcome.kind === "wall" ? outcome.firstContactTimelinePositionMs : null;
    const atMsValue = firstContact !== null && firstContact !== undefined ? Number(firstContact) : Number(outcome.committedTimelinePositionMs);
    if (!Number.isFinite(atMsValue) || atMsValue < 0) continue;
    const eventId = String(outcome.eventId ?? "");
    if (eventId.length < 1 || eventId.length > 128 || seenEventIds.has(eventId)) continue;
    if (nowMs - atMsValue > HAZARD_CONTACT_RETENTION_MS) continue;
    seenEventIds.add(eventId);
    events.push({ eventId, atMs: atMsValue });
  }
  if (events.length === 0) return [];
  // Newest-first sort for a deterministic cap; avoided/miss outcomes produce nothing.
  events.sort((a, b) => b.atMs - a.atMs || a.eventId.localeCompare(b.eventId));
  return events.slice(0, HAZARD_CONTACT_MAX_EVENTS).map(Object.freeze);
}

/**
 * 0.0.56 W2: the hit note's ACTUAL glyph shape for the aftermath "hit corpse"
 * (`"arrow"` for a Flow note with a recognized authored direction, `"orb"`
 * for a directionless Flow note or one with a malformed direction). Flow uses
 * the same canonical direction resolver as its aftermath entry, so an arrow
 * cannot lack an orientation. Boxing punches retain their existing rule:
 * a nonempty entry direction selects an arrow; an orb "any" punch stays orb.
 *
 * @param {Record<string, unknown>} event
 * @param {string} type
 * @returns {"arrow"|"orb"|string}
 */
function noteShapeForEvent(event, type) {
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  if (type === "note") {
    // Flow: use the same canonical authored direction as the aftermath entry.
    // Missing or malformed directions cannot create an arrow without its axis;
    // fall back to the existing directionless orb shape.
    return directionNameFromAuthored(beat.direction) !== null ? "arrow" : "orb";
  }
  if (PUNCH_FAMILIES[type]) {
    // Boxing punch: `authoredBeat.spatialTarget.entryDirection` is the
    // direction the punch came from; present (a string direction) → arrow,
    // absent (orb "any" note reused as a straight punch) → orb.
    const spatial = isRecord(beat.spatialTarget) ? beat.spatialTarget : null;
    const direction = spatial ? spatial.entryDirection : null;
    return typeof direction === "string" && direction.length > 0 ? "arrow" : "orb";
  }
  return "orb";
}

/**
 * Map one resolved content event to its aftermath family/hand/mode/shape.
 * Returns `null` for events that do not produce an aftermath entry (non-note
 * non-punch non-guard types, omitted arc/burst, obstacles, bombs).
 *
 * @param {Record<string, unknown>} event
 */
function aftermathMappingForEvent(event) {
  // 0.0.55 W2 follow-up: real resolved content events (content-runtime
  // timelineFor()) carry NO top-level `type` — only `authoredBeat.type`.
  // Synthetic events in unit tests DO carry a top-level `type`. Prefer the
  // top-level field when present, otherwise fall back to authoredBeat.type.
  const type = (typeof event.type === "string" ? event.type : null) ?? (typeof event.authoredBeat?.type === "string" ? event.authoredBeat.type : null);
  // 0.0.59 B13: flow corpses read flat gray because the entry `hand` was hard-coded
  // "neutral", so the renderer's corpse-color fallback resolved to the near-white
  // receptorColor. The corpse color must come from the NOTE'S HAND via the active
  // theme's note colours, as boxing does. A real authored flow note always carries
  // `authoredBeat.hand` ∈ {"left","right"} (enforced at package validation), so read
  // it directly; fall back to "left" only for synthetic/legacy fixtures missing it.
  const beat = isRecord(event.authoredBeat) ? event.authoredBeat : {};
  const flowHand = beat.hand === "right" ? "right" : "left";
  const mapping = type === "note"
    ? { family: "flow", hand: flowHand, mode: "slice", shape: noteShapeForEvent(event, "note") }
    : PUNCH_FAMILIES[type]
      ? { family: "punch", hand: PUNCH_FAMILIES[type].hand, mode: PUNCH_FAMILIES[type].mode, shape: noteShapeForEvent(event, type) }
      : GUARD_TYPES.includes(type)
        ? { family: "guard", hand: "both", mode: "bonk", shape: null }
        : null;
  // Corpse colours come from the hand and the active theme (renderer side); a
  // song never colours notes, so no per-event appearance crosses here.
  return mapping;
}

// Exported because src/index.js (rendererFrame, D5 aftermath-slice wiring) calls
// it directly — importing keeps the definition in one place (D2 fix).
/** @param {unknown} value */
export function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
/** @param {unknown} value @param {string} key */
function recordValue(value, key) { return isRecord(value) ? value[key] : undefined; }
