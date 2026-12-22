// @ts-check
// Radio live entry (4cfzk.6.3): join a song that is already playing. No UI; the
// R1e station player (and tests) arm it through this internal key, and the next
// Play start begins at that song position with the audio left running.

/** `element[LIVE_ENTRY](songPositionMs)` arms the next Play start; `null` disarms it. */
export const LIVE_ENTRY = Symbol.for("aerobeat.web-assembly.internal-live-entry");

/** Countdown length in song time before the go beat is chosen (three gameplay steps). */
export const LIVE_COUNTDOWN_MS = 3000;

/** States in which a live-entry run keeps the audio playing without judging. */
const LIVE_AUDIO_STATES = Object.freeze(["calibrating", "countdown", "playing", "paused_tracking"]);

/** @param {string} state */
export function liveEntryAudioPlays(state) { return LIVE_AUDIO_STATES.includes(state); }

/** First mapped beat at least one full countdown ahead; the plain countdown length without beats.
 * @param {readonly number[]|undefined} beatsMs Ascending mapped beat timestamps. @param {number} positionMs */
export function liveGoPositionMs(beatsMs, positionMs) {
  const earliest = positionMs + LIVE_COUNTDOWN_MS;
  return (beatsMs ?? []).find((beat) => beat >= earliest) ?? earliest;
}

/** Schedule the go beat of a live countdown that has none yet.
 * @param {{getSnapshot():any,goLive(positionMs:number):unknown}} gameplay @param {{positionSeconds:number}} clock Raw audio clock snapshot. @param {readonly number[]|undefined} beatsMs */
export function scheduleLiveGo(gameplay, clock, beatsMs) {
  const { session, live } = gameplay.getSnapshot();
  if (session.state !== "countdown" || !live || live.goPositionMs !== null) return;
  gameplay.goLive(liveGoPositionMs(beatsMs, clock.positionSeconds * 1000));
}

/** Renderer frame fields; absent for ordinary runs so their frames are unchanged.
 * @param {{live?:{preview:boolean,excludedThroughMs:number|null}}} snapshot */
export function liveFrameFields(snapshot) {
  const live = snapshot.live;
  return live ? { livePreview: live.preview, ...(live.excludedThroughMs === null ? {} : { liveExcludedThroughMs: live.excludedThroughMs }) } : {};
}
