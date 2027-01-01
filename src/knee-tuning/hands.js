// @ts-check
// Simulated webcam athlete for flat viewing. It only supplies body landmarks;
// the game's own calibration, judge and scoring decide every result.
import { kneeGuideProgress } from "@aerobeat/web-renderer";
/** Beat Saber cut directions in judge space (y up): up, down, left, right, then the diagonals. */
const flowDirections = [[0, 1], [0, -1], [-1, 0], [1, 0], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];
const sourceId = "knee-tuning-hands", ease = (/** @type {number} */ q) => { const c = Math.max(0, Math.min(1, q)); return c * c * (3 - 2 * c); };

/** @param {{mode:()=>string,nowMs:()=>number,bounds:()=>({left:number,right:number,top:number,bottom:number}|null),strikes:()=>readonly {phases:Record<string,number>,trails:Record<string,readonly {x:number,y:number}[]>}[],notes:()=>readonly Record<string,unknown>[],auto:()=>string,look:()=>({guideCurve:number})}} game */
export function createSimulatedAthlete(game) {
  let running = false, lastMs = -Infinity; /** @type {object|null} */ let pose = null;
  // Slam progress per hand for the current strike: the judge refuses a path step above maxProgressStep (0.3)
  // between pose frames, so the perfect hands follow the dots but never step more than MAX_STEP per frame.
  const MAX_STEP = .25; /** @type {Record<string,{contactMs:number,q:number}>} */ const slam = {};
  /** @param {"left"|"right"} hand @param {number} now */
  const wrist = (hand, now) => {
    const auto = game.auto(), rest = { x: hand === "left" ? .6 : 2.4, y: .55 };
    if (auto === "miss") return rest;
    const strike = game.strikes().find(({ phases }) => now >= phases.holdStartMs - 450 && now < phases.contactMs + 450);
    if (strike) {
      const { holdStartMs, descentStartMs, contactMs } = strike.phases, trail = strike.trails[hand]; if (!trail) return rest;
      const top = trail[0], end = trail[trail.length - 1], landMs = contactMs + (auto === "good" ? 95 : 0);
      if (now < holdStartMs) { const q = ease((now - holdStartMs + 450) / 400); return { x: rest.x + (top.x - rest.x) * q, y: rest.y + (top.y - rest.y) * q }; }
      if (now < descentStartMs) return { x: top.x, y: top.y };
      // The perfect athlete slams the rings down the guide dots on the same clock the dots show.
      const last = slam[hand]?.contactMs === contactMs ? slam[hand].q : 0;
      const q = Math.min(kneeGuideProgress({ descentStartMs, contactMs: landMs }, now, game.look()), last + MAX_STEP); slam[hand] = { contactMs, q };
      const back = ease((now - landMs - 150) / 250);
      const at = { x: top.x + (end.x - top.x) * q, y: top.y + (end.y - top.y) * q };
      return { x: at.x + (rest.x - at.x) * back, y: at.y + (rest.y - at.y) * back };
    }
    const note = game.notes().find((event) => { const beat = /** @type {Record<string,unknown>} */ (event.authoredBeat), at = Number(event.centerTimestampMs), type = String(beat.type);
      // Hands follow notes, punches and guards only; weaves and squats have no target cell.
      const follows = type === "note" ? beat.hand === hand : type === "guard" || (/^(straight|hook|uppercut)_/.test(type) && type.endsWith(`_${hand}`));
      return follows && now >= at - 260 && now <= at + 260; });
    if (!note) return rest;
    const beat = /** @type {Record<string,any>} */ (note.authoredBeat), q = (now - Number(note.centerTimestampMs)) / 260;
    if (game.mode() === "flow") {
      // Swing through the note along its authored cut direction.
      const cell = beat.placement, d = flowDirections[beat.direction] ?? [0, -1];
      return { x: cell % 4 + d[0] * 1.15 * q, y: 2 - Math.floor(cell / 4) + d[1] * 1.15 * q };
    }
    // Boxing: arrive at the target moving the way the punch is thrown (hooks inward, uppercuts up), then return.
    const type = String(beat.type), cell = type === "guard" ? beat.guardTarget[hand === "left" ? "leftCell" : "rightCell"] : beat.spatialTarget.targetCell;
    const target = { x: cell % 4, y: [1.25, 1, .75][Math.floor(cell / 4)] }, d = type.startsWith("hook_") ? [hand === "left" ? 1 : -1, 0] : type.startsWith("uppercut_") ? [0, 1] : null;
    const from = d ? { x: target.x - d[0], y: target.y - d[1] } : rest, mix = (/** @type {{x:number,y:number}} */ a, /** @type {{x:number,y:number}} */ b, /** @type {number} */ k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    if (q >= 0) return mix(target, rest, q);
    return d && q < -.5 ? mix(rest, from, (q + 1) * 2) : mix(from, target, d ? (q + .5) * 2 : q + 1);
  };
  const landmarks = () => {
    const box = game.bounds(), shoulders = { left: { x: .35, y: .4 }, right: { x: .65, y: .4 } };
    const point = (/** @type {"left"|"right"} */ hand) => {
      if (!box) return { x: hand === "left" ? .05 : .95, y: .4 }; // T-pose until the game has calibrated
      const at = wrist(hand, game.nowMs());
      return { x: 1 - (box.left + (at.x + .5) / 4 * (box.right - box.left)), y: box.top + (2.5 - at.y) / 3 * (box.bottom - box.top) };
    };
    // Camera image is unmirrored: the athlete's left wrist sits on image right.
    const left = point("left"), right = point("right"), mid = (/** @type {{x:number,y:number}} */ a, /** @type {{x:number,y:number}} */ b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    return { nose: { x: .5, y: .2 }, left_shoulder: shoulders.left, right_shoulder: shoulders.right, left_elbow: mid(shoulders.left, left), right_elbow: mid(shoulders.right, right), left_wrist: left, right_wrist: right, left_hip: { x: .43, y: .68 }, right_hip: { x: .57, y: .68 } };
  };
  /** @type {MediaStream|null} */ let stream = null;
  const surface = { sourceKind: "live-camera", sourceId, mirrored: true, fitMode: "contain", intrinsicWidth: 640, intrinsicHeight: 480, sourceChangeId: 1, sourceAspectRatio: 4 / 3 };
  const drop = () => { stream?.getTracks().forEach((track) => track.stop()); stream = null; };
  return {
    cv: { get running() { return running; }, async start() { running = true; }, async stop() { running = false; }, async dispose() { running = false; }, getStatus: () => ({ lifecycleState: running ? "running" : "stopped", running }),
      getLatestPoseFrame() { const now = performance.now(); if (running && now - lastMs >= 30) { lastMs = now; pose = { sourceId, timestampMs: now, mirrored: true, landmarks: Object.entries(landmarks()).map(([name, at]) => ({ name, ...at, confidence: .99 })) }; } return running ? pose : null; } },
    video: { getRetainedCameraStream: () => stream, async requestCamera() { stream = document.createElement("canvas").captureStream(1); return { status: "granted", message: "Simulated hands" }; },
      attachCameraStream: () => ({ ...surface, currentTimeSeconds: 0 }), async play() {}, pause() {}, activateLease() {}, pauseForLease() {}, releaseLease({ releaseStream = false } = {}) { if (releaseStream) drop(); },
      describeStatus: () => ({ state: "ready", sourceChangeId: 1 }), describeSurface: () => surface, setDocumentHidden() {}, destroy: drop }
  };
}
