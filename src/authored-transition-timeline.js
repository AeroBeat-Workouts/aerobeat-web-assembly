// @ts-check

/** @typedef {{clockPosition:number,headingDegrees:number}} AuthoredHeading */
/** @typedef {{id:string,cueTimeMs:number,cutTimeMs:number,state:{mode?:'flow'|'boxing',clockPosition?:number,headingDegrees?:number}}} AuthoredCut */
/** @typedef {{id:string,actionType:'stance_switch',targetStance:'left-front'|'right-front',startTimeMs:number,endTimeMs:number}} AuthoredStance */
/** @typedef {{variant:string,initialState:{mode?:'flow'|'boxing',clockPosition?:number,headingDegrees?:number},transitions:readonly AuthoredCut[]}} AuthoredPlan */
/** @typedef {{schema:string,schemaVersion:number,plannerVersion:string,durationMs:number,plans:readonly AuthoredPlan[],stanceActions?:readonly AuthoredStance[]}} AuthoredAnnotations */
/** @typedef {{id:string,kind:'flow'|'boxing'|'left'|'right'|'stance',startMs:number,endMs:number,targetStance?:'left_front'|'right_front'}} RendererCue */
/** @typedef {{shoulderHeightM:number,armSpanM:number,facingYawRad:number,hitPlaneDistanceM:number,bodyCentreM:{x:number,z:number},cellMetres:number}} Calibration */

/** Build renderer windows from loaded, package-validated v2/v3/v4 annotations.
 * This adapter is not a second sidecar decoder: content owns binding/validation.
 * Copies retained state so neither the loader nor renderer can mutate the other.
 * Display windows are authored cue→cut, not animation lengths. The renderer's
 * default 2400ms mode / 600ms arrow animation runs once and holds to that end.
 * Null means no loaded authored plan; it produces the ordinary forward Flow state.
 * @param {AuthoredAnnotations|null} annotations
 * @param {{mode:'mixed'|null,direction:'ninety'|'full-circle'|'lane-turns'|null,initialMode?:'flow'|'boxing'}} [selection]
 */
export function createAuthoredTransitionTimeline(annotations, selection = { mode: 'mixed', direction: 'ninety' }) {
  if (annotations !== null && (annotations.schema !== 'aerobeat.musical-variants' || !((annotations.schemaVersion === 2 && annotations.plannerVersion === '2.0.0') || (annotations.schemaVersion === 3 && annotations.plannerVersion === '3.0.0') || (annotations.schemaVersion === 4 && annotations.plannerVersion === '4.0.0') || (annotations.schemaVersion === 5 && annotations.plannerVersion === '5.0.0')))) throw new TypeError('Unsupported authored transition annotations');
  const durationMs = annotations?.durationMs ?? 0;
  if (!nonnegative(durationMs)) throw new TypeError('Invalid authored duration');
  const mixed = selection.mode === null ? null : annotations?.plans.find(plan => plan.variant === selection.mode);
  const headingPlan = selection.direction === null ? null : annotations?.plans.find(plan => plan.variant === selection.direction);
  const initialMode = mode(mixed?.initialState.mode ?? selection.initialMode ?? 'flow');
  const initialHeading = heading(headingPlan?.initialState ?? { clockPosition: 12, headingDegrees: 0 });
  /** @type {RendererCue[]} */
  const cues = [];
  let previousMode = initialMode;
  const modeTransitions = (mixed?.transitions ?? []).map(cut => {
    checkCut(cut, durationMs);
    const next = mode(cut.state.mode);
    if (next !== previousMode) cues.push({ id: cut.id, kind: next, startMs: cut.cueTimeMs, endMs: cut.cutTimeMs });
    previousMode = next;
    return Object.freeze({ cutTimeMs: cut.cutTimeMs, mode: next });
  });
  let previousHeading = initialHeading;
  const headingTransitions = (headingPlan?.transitions ?? []).map(cut => {
    checkCut(cut, durationMs);
    const next = heading(cut.state);
    // The authored clock is clockwise: 12=0, 1=30, ... 11=330.
    const delta = (next.headingDegrees - previousHeading.headingDegrees + 540) % 360 - 180;
    if (delta !== 0) cues.push({ id: cut.id, kind: delta < 0 ? 'left' : 'right', startMs: cut.cueTimeMs, endMs: cut.cutTimeMs });
    previousHeading = next;
    return Object.freeze({ cutTimeMs: cut.cutTimeMs, ...next });
  });
  const stanceActions = (annotations?.stanceActions ?? []).map(action => {
    if (action.actionType !== 'stance_switch' || (action.targetStance !== 'left-front' && action.targetStance !== 'right-front') || !nonnegative(action.startTimeMs) || action.endTimeMs !== action.startTimeMs + 1000) throw new TypeError('Invalid authored stance action');
    const targetStance = action.targetStance === 'left-front' ? 'left_front' : 'right_front';
    cues.push({ id: action.id, kind: 'stance', startMs: action.startTimeMs, endMs: action.endTimeMs, targetStance });
    return Object.freeze({ startTimeMs: action.startTimeMs, endTimeMs: action.endTimeMs, targetStance });
  });
  cues.sort((a, b) => a.startMs - b.startMs);
  let previousEnd = 0;
  const ids = new Set();
  for (const cue of cues) {
    if (!cue.id || ids.has(cue.id) || cue.startMs < previousEnd || cue.endMs > durationMs) throw new RangeError('Authored renderer cue windows overlap or exceed song duration');
    previousEnd = cue.endMs;
    ids.add(cue.id);
    Object.freeze(cue);
  }
  return Object.freeze({ durationMs, cues: Object.freeze(cues), initialMode, initialHeading, modeTransitions: Object.freeze(modeTransitions), headingTransitions: Object.freeze(headingTransitions), stanceActions: Object.freeze(stanceActions) });
}

/** XR can draw one destination lane during its warning. Later turns and mode
 * changes must stay hidden; the judge still changes only at the cut.
 * @param {ReturnType<typeof createAuthoredTransitionTimeline>} timeline
 * @param {number} songMs
 * @param {boolean} [xr]
 */
export function nextRenderCutMs(timeline, songMs, xr = false) {
  for (const cue of timeline.cues) {
    if (cue.kind === 'stance' || cue.endMs <= songMs) continue;
    if (xr && cue.startMs <= songMs && (cue.kind === 'left' || cue.kind === 'right')) continue;
    return cue.endMs;
  }
  return Infinity;
}

/** Absolute song-clock query: no hidden clock, callbacks, accumulated rotation or loops.
 * Cuts apply at their timestamp. Cues use [start,end), matching the renderer.
 * A stance target becomes current when its one-way action completes.
 * @param {ReturnType<typeof createAuthoredTransitionTimeline>} timeline
 * @param {number} songMs
 */
export function authoredTransitionStateAt(timeline, songMs) {
  if (!Number.isFinite(songMs)) throw new TypeError('Authored song time must be finite');
  let currentMode = timeline.initialMode;
  let currentHeading = timeline.initialHeading;
  for (const cut of timeline.modeTransitions) {
    if (cut.cutTimeMs > songMs) break;
    currentMode = cut.mode;
  }
  for (const cut of timeline.headingTransitions) {
    if (cut.cutTimeMs > songMs) break;
    currentHeading = cut;
  }
  /** @type {'left_front'|'right_front'|null} */
  let targetStance = null;
  for (const action of timeline.stanceActions) {
    if (action.endTimeMs > songMs) break;
    targetStance = action.targetStance;
  }
  const cue = timeline.cues.find(item => item.startMs <= songMs && songMs < item.endMs) ?? null;
  return Object.freeze({ mode: currentMode, clockPosition: currentHeading.clockPosition, headingDegrees: currentHeading.headingDegrees, targetStance, cue });
}

/** Turn the HUD along the short arc during the last 350 ms of a turn warning.
 * Derive the pose from song time so pause and seek never accumulate drift.
 * @param {ReturnType<typeof createAuthoredTransitionTimeline>} timeline
 * @param {number} songMs
 */
export function authoredHudYawAt(timeline, songMs) {
  const { headingDegrees, cue } = authoredTransitionStateAt(timeline, songMs);
  let heading = headingDegrees;
  if (cue?.kind === 'left' || cue?.kind === 'right') {
    const duration = Math.min(350, cue.endMs - cue.startMs);
    const t = Math.max(0, 1 - (cue.endMs - songMs) / duration);
    const next = authoredTransitionStateAt(timeline, cue.endMs).headingDegrees;
    const delta = (next - headingDegrees + 540) % 360 - 180;
    heading += delta * t * t * (3 - 2 * t);
  }
  return clean((540 - heading) % 360 - 180);
}

/** lss: degrees the visible lane has turned past the submitted lane yaw. `view` is the renderer's
 * visible lane switch (from/to yaw and new-glass reveal 0..1), or null when none is showing.
 * Before the cut the submitted lane is the old one, after it the new one; both give the same visible yaw.
 * @param {{fromYawDegrees:number,toYawDegrees:number,progress:number}|null} view @param {number} laneYawDegrees */
export function laneSwitchYawOffset(view, laneYawDegrees) {
  if (!view || ![view.fromYawDegrees, view.toYawDegrees, view.progress, laneYawDegrees].every(Number.isFinite)) return 0;
  const turn = ((view.toYawDegrees - view.fromYawDegrees + 540) % 360) - 180;
  const offset = ((view.fromYawDegrees + turn * Math.min(1, Math.max(0, view.progress)) - laneYawDegrees + 540) % 360) - 180;
  return Math.abs(offset) < 1e-9 ? 0 : offset;
}

/** Derive both judge axes and the lane presentation from the SAME committed body.
 * Heading degrees are clockwise in the authored clock; XR +Y yaw turns left.
 * The XR rig/head/world remain in the baseline calibration frame. Only the lane
 * rotates, about the fixed body (0,0,hitDistance/cell) in baseline render WU.
 * Formula follows xrPointToJudge/xrRendererRig in xr-equipment-source.js.
 * @param {Calibration} baseCalibration
 * @param {number} headingDegrees
 */
export function authoredXrLaneState(baseCalibration, headingDegrees) {
  const b = baseCalibration;
  if (!b || ![b.shoulderHeightM, b.armSpanM, b.facingYawRad, b.hitPlaneDistanceM, b.cellMetres, b.bodyCentreM?.x, b.bodyCentreM?.z].every(Number.isFinite) || b.shoulderHeightM <= 0 || b.armSpanM <= 0 || b.cellMetres <= 0 || b.hitPlaneDistanceM < 0 || !Number.isFinite(headingDegrees)) throw new TypeError('Invalid authored XR lane calibration/heading');
  const yawDegrees = ((-headingDegrees + 180) % 360 + 360) % 360 - 180;
  const angle = yawDegrees * Math.PI / 180;
  const distance = b.hitPlaneDistanceM / b.cellMetres;
  const calibration = Object.freeze({ ...b, bodyCentreM: Object.freeze({ ...b.bodyCentreM }), facingYawRad: b.facingYawRad + angle });
  const lane = Object.freeze({ pivot: Object.freeze({ x: 0, y: 0, z: distance }), yawDegrees: clean(yawDegrees) });
  return Object.freeze({ calibration, lane });
}

/** @param {number} value */
function clean(value) { return Math.abs(value) < 1e-12 ? 0 : value; }

/** The sign and incoming targets can use the destination while the judge stays on the current heading.
 * @param {ReturnType<typeof createAuthoredTransitionTimeline>} timeline
 * @param {number} songMs
 * @param {Calibration} calibration
 */
export function authoredXrLaneFrames(timeline, songMs, calibration) {
  const { headingDegrees, cue } = authoredTransitionStateAt(timeline, songMs);
  const gameplayLaneFrame = authoredXrLaneState(calibration, headingDegrees).lane;
  if (cue?.kind !== 'left' && cue?.kind !== 'right') return { gameplayLaneFrame };
  const destination = authoredTransitionStateAt(timeline, cue.endMs);
  return { gameplayLaneFrame, transitionDestinationLaneFrame: authoredXrLaneState(calibration, destination.headingDegrees).lane };
}

/** @param {number} value */
function nonnegative(value) { return Number.isFinite(value) && value >= 0; }
/** @param {unknown} value @returns {'flow'|'boxing'} */
function mode(value) {
  if (value !== 'flow' && value !== 'boxing') throw new TypeError('Invalid authored Mixed mode');
  return value;
}
/** @param {{clockPosition?:number,headingDegrees?:number}} value @returns {Readonly<AuthoredHeading>} */
function heading(value) {
  const { clockPosition, headingDegrees } = value;
  if (!Number.isInteger(clockPosition) || !Number.isInteger(headingDegrees) || clockPosition === undefined || headingDegrees === undefined || clockPosition < 1 || clockPosition > 12 || headingDegrees !== (clockPosition % 12) * 30) throw new TypeError('Invalid authored clock heading');
  return Object.freeze({ clockPosition, headingDegrees });
}
/** @param {AuthoredCut} cut @param {number} durationMs */
function checkCut(cut, durationMs) {
  if (!nonnegative(cut.cueTimeMs) || !nonnegative(cut.cutTimeMs) || cut.cueTimeMs >= cut.cutTimeMs || cut.cutTimeMs > durationMs) throw new TypeError('Invalid authored transition time');
}
