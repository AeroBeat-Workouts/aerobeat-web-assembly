// @ts-check
import { createSimulatedAthlete } from "../knee-tuning/hands.js";

/** Supply landmarks only; never inject hit or obstacle outcomes into the game.
 * @param {{mode:()=>string,nowMs:()=>number,bounds:()=>({left:number,right:number,top:number,bottom:number}|null),notes:()=>readonly Record<string,any>[],contact:()=>boolean}} source */
export function createHazardAthlete(source) {
  // Hazard avoidance needs measured coverage through the back face. Sample each
  // display read rather than reusing knee tuning's 30 ms cached measurements.
  const athlete = createSimulatedAthlete({ ...source, sampleIntervalMs: 0, auto: () => "perfect", strikes: () => [], notes: () => source.notes().filter(event => event.authoredBeat.type === "note" || /^(straight|hook|uppercut)_/.test(event.authoredBeat.type)) });
  const latest = athlete.cv.getLatestPoseFrame.bind(athlete.cv);
  return { ...athlete, cv: { ...athlete.cv, get running() { return athlete.cv.running; }, getLatestPoseFrame() {
    const frame = latest(), bounds = source.bounds();
    if (!frame || !bounds) return frame;
    const now = source.nowMs(), hazard = source.notes().find(event => {
      const type = event.authoredBeat.type;
      return ["obstacle", "squat", "weave_left", "weave_right", "bomb"].includes(type) && now >= Number(event.intervalStartTimestampMs ?? event.centerTimestampMs) - 350 && now <= Number(event.intervalEndTimestampMs ?? event.centerTimestampMs) + 250;
    });
    if (!hazard) return frame;
    const beat = hazard.authoredBeat, contact = source.contact();
    const point = (cell) => ({ x: 1 - (bounds.left + (cell % 4 + .5) / 4 * (bounds.right - bounds.left)), y: bounds.top + (Math.floor(cell / 4) + .5) / 3 * (bounds.bottom - bounds.top) });
    if (beat.type === "bomb") {
      if (!contact) return frame;
      const at = point(beat.placement);
      return { ...frame, landmarks: frame.landmarks.map(landmark => landmark.name === "left_wrist" || landmark.name === "right_wrist" ? { ...landmark, ...at } : landmark) };
    }
    const blocked = beat.gridMask, safe = Array.from({ length: 12 }, (_, cell) => cell).filter(cell => !blocked.includes(cell));
    const at = point((contact ? blocked : safe)[Math.floor((contact ? blocked : safe).length / 2)]);
    return { ...frame, landmarks: frame.landmarks.map(landmark => landmark.name === "nose" ? { ...landmark, ...at } : landmark) };
  } } };
}
