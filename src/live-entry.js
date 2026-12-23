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

/** @typedef {{positionSeconds:number,atMs:number}} LiveStationAnchor Last station position and its performance.now() time. */

/** Remember where the station is while live audio advances; a pause or hidden tab keeps the last value.
 * @param {LiveStationAnchor|null} anchor @param {{live?:object,session:{state:string}}} snapshot @param {{positionSeconds:number,playing:boolean}} clock @param {number} nowMs @returns {LiveStationAnchor|null} */
export function trackLiveStation(anchor, { live, session }, clock, nowMs) {
  if (!live) return null;
  return clock.playing && session.state !== "paused_manual" ? { positionSeconds: clock.positionSeconds, atMs: nowMs } : anchor;
}

/** Before a manual live resume, move the paused audio to where the station is now. A station past the
 * song end stops just short of it, so the song ends naturally (playing from the end would rewind).
 * @param {{seek?(positionSeconds:number):unknown,getClockSnapshot():{durationSeconds?:number}}} audio @param {{live?:object,session:{state:string}}} snapshot @param {LiveStationAnchor|null} anchor @param {number} nowMs */
export async function seekLiveStation(audio, { live, session }, anchor, nowMs) {
  if (!live || !anchor || session.state !== "paused_manual" || typeof audio.seek !== "function") return;
  const positionSeconds = anchor.positionSeconds + Math.max(0, nowMs - anchor.atMs) / 1000;
  const { durationSeconds } = audio.getClockSnapshot();
  await audio.seek(durationSeconds > 0 ? Math.min(positionSeconds, Math.max(0, durationSeconds - .05)) : positionSeconds);
}

/** Song position a partial live run joined at; null for a full run. A live run that never went live is
 * partial from where it is now. Partial runs are unranked; only their played time counts.
 * @param {{live?:{joinedAtMs:number|null},session:{timelinePositionMs:number},judgements?:readonly unknown[]}} snapshot */
export function livePartialJoinMs({ live, session, judgements }) {
  if (!live) return null;
  const joinedAtMs = live.joinedAtMs ?? (judgements?.length ? 0 : session.timelinePositionMs);
  return joinedAtMs > 0 ? joinedAtMs : null;
}

/** Renderer frame fields; absent for ordinary runs so their frames are unchanged.
 * @param {{live?:{preview:boolean,excludedThroughMs:number|null}}} snapshot */
export function liveFrameFields(snapshot) {
  const live = snapshot.live;
  return live ? { livePreview: live.preview, ...(live.excludedThroughMs === null ? {} : { liveExcludedThroughMs: live.excludedThroughMs }) } : {};
}

/** `element[RADIO_SLOT](slot)` names the radio slot the next Play start plays; `null` for none. */
export const RADIO_SLOT = Symbol.for("aerobeat.web-assembly.internal-radio-slot");

/** @typedef {{stationId:string,slot:number,stationDate:string,song:string}} RadioSlot */

/** The radio form of a song_play (plan §6.2): one per slot, never ranked or part of a playlist.
 * @param {Readonly<Record<string, unknown>>} event @param {RadioSlot} radio @param {number|null} joinedAtMs Null for a whole song. */
export function radioSongPlay(event, radio, joinedAtMs) {
  const { completionId, leaderboard, playlist, ...rest } = event;
  const partial = joinedAtMs !== null && joinedAtMs > 0;
  return Object.freeze({ ...rest, song: radio.song, context: "radio", partial, joinedAtSec: partial ? Math.ceil(joinedAtMs / 1000) : 0,
    stationId: radio.stationId, slot: radio.slot, stationDate: radio.stationDate, ...(partial ? { completed: false } : {}) });
}
