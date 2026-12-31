// @ts-check
// Simulated webcam athlete for desktop tuning: ONE wrist follows the mouse over the lane, the other rests.
// It only supplies body landmarks, so the game's own calibration, judging and glove-state choice run unchanged.
const sourceId = "glove-tuning-mouse";
/** Resting wrists in the game's body-grid cells (x -0.5..3.5 left to right, y -0.5..2.5 bottom to top). */
export const REST = Object.freeze({ left: Object.freeze({ x: .6, y: .55 }), right: Object.freeze({ x: 2.4, y: .55 }) });

/**
 * @param {{hand:()=>"left"|"right", point:()=>({x:number,y:number}|null), bounds:()=>({left:number,right:number,top:number,bottom:number}|null)}} game
 * `point` is the mouse on the body grid, normalized like renderer.projectDebugEquipmentAnchor ({x:0..1 left to right, y:0..1 top to bottom}), or null to hold.
 */
export function createMouseAthlete(game) {
  let running = false, lastMs = -Infinity; /** @type {object|null} */ let pose = null;
  /** The mouse wrist's last cell; it stays there while the mouse is over the panel or off the lane. @type {{x:number,y:number}} */ let held = { ...REST.right };
  /** @param {"left"|"right"} hand */
  const wrist = (hand) => {
    if (hand !== game.hand()) return REST[hand];
    const p = game.point();
    if (p) held = { x: Math.max(-.5, Math.min(3.5, p.x * 4 - .5)), y: Math.max(-.5, Math.min(2.5, 2.5 - p.y * 3)) };
    return held;
  };
  const landmarks = () => {
    const box = game.bounds(), shoulders = { left: { x: .35, y: .4 }, right: { x: .65, y: .4 } };
    const point = (/** @type {"left"|"right"} */ hand) => {
      if (!box) return { x: hand === "left" ? .05 : .95, y: .4 }; // T-pose until the game has calibrated
      const at = wrist(hand);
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
    /** Where the mouse wrist sits now, in body-grid cells. */
    get wrist() { return { ...held }; },
    /** Move the mouse wrist back to its resting cell (for example after switching hands). */
    rest() { held = { ...REST[game.hand()] }; },
    cv: { get running() { return running; }, async start() { running = true; }, async stop() { running = false; }, async dispose() { running = false; }, getStatus: () => ({ lifecycleState: running ? "running" : "stopped", running }),
      getLatestPoseFrame() { const now = performance.now(); if (running && now - lastMs >= 30) { lastMs = now; pose = { sourceId, timestampMs: now, mirrored: true, landmarks: Object.entries(landmarks()).map(([name, at]) => ({ name, ...at, confidence: .99 })) }; } return running ? pose : null; } },
    video: { getRetainedCameraStream: () => stream, async requestCamera() { stream = document.createElement("canvas").captureStream(1); return { status: "granted", message: "Mouse glove" }; },
      attachCameraStream: () => ({ ...surface, currentTimeSeconds: 0 }), async play() {}, pause() {}, activateLease() {}, pauseForLease() {}, releaseLease({ releaseStream = false } = {}) { if (releaseStream) drop(); },
      describeStatus: () => ({ state: "ready", sourceChangeId: 1 }), describeSurface: () => surface, setDocumentHidden() {}, destroy: drop }
  };
}
