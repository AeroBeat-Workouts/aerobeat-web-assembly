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

/** First guess of how long audio takes to start after the countdown; followStation then measures it. */
const START_LATENCY_MS = 250;

/** A station song's count waits until it can run straight through and end on the slot start,
 * the start latency early.
 * @param {{untilStartMs?():number}|null|undefined} slot */
export function stationCountdownEarly(slot, latencyMs = START_LATENCY_MS) {
  return Boolean(slot?.untilStartMs) && slot.untilStartMs() > LIVE_COUNTDOWN_MS + latencyMs;
}

/** @typedef {{seek?(positionSeconds:number):Promise<unknown>,getClockSnapshot():{positionSeconds:number,playing:boolean,durationSeconds?:number},getSource?():{durationSeconds?:number,playbackTransform?:{leadSeconds:number}}|undefined}} LiveAudio */
/** @typedef {{currentTime:number,duration:number,ended:boolean}} LiveMedia */
/** @typedef {{getSnapshot():{session:{state:string,timestampMs?:number},live?:{joinedAtMs?:number|null}},goLive(positionMs:number):unknown,setLiveEntry(enabled:boolean):unknown,stop(timestampMs:number):unknown,seekTo?(positionMs:number):unknown}} LiveGameplay */

/** Song position where the start delay is read. */
const MEASURE_AT_SEC = 5;

/** How long past the slot end (after the lead-in) audio may still run before it is cut. */
const CUT_MARGIN_MS = 3000;

/** Latest cut whatever the lead-in: the next slot starts 10 s after this one ends, and loading the next
 * song and its count need the other 6 s. */
const LATEST_CUT_MS = 4000;

/** A whole song may start this far off the station; later than that it joins live. */
const WHOLE_TOLERANCE_MS = 250;

/** After a whole song's go or a correcting re-seek, the audio clock runs this long before it is measured. */
const GO_SETTLE_SEC = .5;

/** Frames measured; their median is the offset. */
const GO_SAMPLES = 5;

/** A whole song further off the station than this after its go is re-seeked, at most this many times. */
const GO_OFFSET_MS = 150;
const GO_TRIES = 2;

/** How long a re-seek takes to restart the audio, until this device has measured it. */
const SEEK_DELAY_MS = 300;

/** A re-seek must land this long before the first judged note. */
const NOTE_MARGIN_MS = 500;

/** @typedef {{samples:number[],tries:number,fromSec:number,usedMs:number,done:boolean}} GoCheck */

/** Audio within this of the station is left alone. */
const STATION_ALIGNED_MS = 80;

/**
 * Keep a radio run on the station clock; call once per frame. A playing whole song enables live
 * re-entry (so a later pause or tracking loss rejoins the station), every live countdown re-seeks the
 * playing audio to the station (at most three times; later ones correct the allowance for the measured
 * seek latency, which a warmed-up second seek can overshoot)
 * and then schedules go afresh. A slot is as long as its audio, so once the slot has ended the song
 * ends (completed) as soon as its own audio has too, dropping any longer chart tail. Audio still
 * playing past the slot end, the silent lead-in and a small margin is cut.
 * After a whole song's first go, its offset to the station is checked and corrected (checkGoOffset).
 * @param {{episode:{tries:number,biasMs:number,done:boolean}|null,latencyMs?:number,measured?:boolean,endLogged?:boolean,whole?:boolean,go?:GoCheck,seekDelayMs?:number,rejoinedAtMs?:number}} state Kept by the caller, one per song.
 * @param {{slot:{positionMs?():number,untilStartMs?():number,untilEndMs?():number}|null|undefined,gameplay:LiveGameplay,audio:LiveAudio,media?:LiveMedia|null,beatsMs?:readonly number[],firstNoteMs?():number,busy:boolean,nowMs:number}} frame
 * @returns {Promise<unknown>|null} The started seek, if any.
 */
export function followStation(state, { slot, gameplay, audio, media, beatsMs, firstNoteMs, busy, nowMs }) {
  if (!slot?.positionMs || !slot.untilEndMs) return null;
  const { session, live } = gameplay.getSnapshot();
  if (session.state !== "countdown") state.episode = null;
  const liveCountdown = session.state === "countdown" && Boolean(live);
  if (session.state === "completed") { logSongAudio(state, "end", slot, media); return null; }
  if ((session.state === "playing" || liveCountdown) && slot.untilEndMs() <= 0) {
    const ended = songAudioEnded(audio, media);
    const marginMs = Math.min(LATEST_CUT_MS, CUT_MARGIN_MS + (audio.getSource?.()?.playbackTransform?.leadSeconds ?? 0) * 1000);
    // A live count that reaches a finished slot has nothing left to judge: no dead tail before the next one.
    if (ended || liveCountdown || slot.untilEndMs() <= -marginMs) {
      logSongAudio(state, ended ? "end" : "cut", slot, media);
      gameplay.stop(Math.max(nowMs, Number(session.timestampMs ?? 0)));
      return null;
    }
  }
  // Only the first go is checked; a pause or tracking loss rejoins through its live countdown.
  if (session.state !== "playing" && state.go) state.go.done = true;
  if (session.state === "playing") {
    const started = audio.getClockSnapshot();
    const correction = busy ? null : checkGoOffset(state, { slot, gameplay, audio, live, firstNoteMs });
    if (correction) return correction;
    // How late this whole song runs (or early), read once past the silent lead-in so the media start
    // is included: start the next one that much sooner (or later).
    if (!state.measured && started.playing && !live?.joinedAtMs && !live?.warmup && started.positionSeconds >= MEASURE_AT_SEC) {
      state.measured = true;
      // Unclamped station time: audio may start a little before the slot does.
      const behindMs = -Number(slot.untilStartMs?.()) - started.positionSeconds * 1000;
      if (Math.abs(behindMs) < 2000) state.latencyMs = Math.max(0, Math.min(800, (state.latencyMs ?? START_LATENCY_MS) + behindMs));
    }
    if (!live && started.playing) gameplay.setLiveEntry(true);
    return null;
  }
  if (!liveCountdown || busy || typeof audio.seek !== "function") return null;
  const episode = state.episode ??= { tries: 0, biasMs: 0, done: false };
  const clock = audio.getClockSnapshot();
  // A late join can count in before the slot starts: align once the station has started.
  if (episode.done || !clock.playing || slot.untilStartMs?.() > 0) return null;
  const behindMs = slot.positionMs() - clock.positionSeconds * 1000;
  if (Math.abs(behindMs) > STATION_ALIGNED_MS && episode.tries < 3) {
    if (episode.tries++) episode.biasMs = Math.max(-500, Math.min(1000, episode.biasMs + behindMs));
    return audio.seek(stationSeekSeconds(slot, clock, episode.biasMs));
  }
  episode.done = true;
  if (episode.tries) gameplay.goLive(liveGoPositionMs(beatsMs, clock.positionSeconds * 1000));
  return null;
}

/** A late frame can make a whole song's go late, leaving its audio behind for the whole song. Once the
 * audio has run past the silent lead-in, measure station minus audio clock and re-seek ahead by the time a
 * restart takes on this device; measure again and allow one more try. Nothing is seeked unless it lands
 * before the first judged note, and the song stays whole (no join). This is an accepted deviation from the
 * no-correction-during-play rule (plan §5.2).
 * @param {{go?:GoCheck,seekDelayMs?:number,latencyMs?:number,measured?:boolean,whole?:boolean,rejoinedAtMs?:number}} state
 * @param {{slot:{positionMs?():number,untilStartMs?():number},gameplay:LiveGameplay,audio:LiveAudio,live?:{joinedAtMs?:number|null},firstNoteMs?():number}} frame
 * @returns {Promise<unknown>|null} */
function checkGoOffset(state, { slot, gameplay, audio, live, firstNoteMs }) {
  const go = state.go ??= { samples: [], tries: 0, fromSec: 0, usedMs: 0, done: false };
  if (go.done) return null;
  if (!state.whole || live?.joinedAtMs || state.rejoinedAtMs !== undefined || typeof audio.seek !== "function") { go.done = true; return null; }
  const clock = audio.getClockSnapshot();
  const leadSeconds = audio.getSource?.()?.playbackTransform?.leadSeconds ?? 0;
  if (!clock.playing || clock.positionSeconds < Math.max(leadSeconds, go.fromSec) + GO_SETTLE_SEC) return null;
  go.samples.push(-Number(slot.untilStartMs?.()) - clock.positionSeconds * 1000);
  if (go.samples.length < GO_SAMPLES) return null;
  const behindMs = [...go.samples].sort((a, b) => a - b)[GO_SAMPLES >> 1];
  go.samples = [];
  if (!go.tries) {
    // Teach the next count how late this one ran; a later reading would only see the corrected audio.
    if (Math.abs(behindMs) < 2000) {
      state.measured = true;
      state.latencyMs = Math.max(0, Math.min(800, (state.latencyMs ?? START_LATENCY_MS) + behindMs));
    }
  } else state.seekDelayMs = Math.max(0, Math.min(1500, go.usedMs + behindMs));
  const delayMs = state.seekDelayMs ?? SEEK_DELAY_MS;
  const seconds = stationSeekSeconds(slot, clock, delayMs);
  const noteMs = Number(firstNoteMs?.());
  const inTime = Number.isFinite(noteMs) && Math.max(seconds, clock.positionSeconds) * 1000 < noteMs - NOTE_MARGIN_MS;
  if (!(Math.abs(behindMs) > GO_OFFSET_MS) || go.tries >= GO_TRIES || !inTime) {
    go.done = true;
    console.debug(`radio go settled offset ${Math.round(behindMs)} ms after ${go.tries} seek(s)${Math.abs(behindMs) > GO_OFFSET_MS && !inTime ? ", too close to the first note" : ""}`);
    return null;
  }
  go.tries++; go.usedMs = delayMs; go.fromSec = seconds;
  console.debug(`radio go offset ${Math.round(behindMs)} ms: seek to ${seconds.toFixed(3)} s (restart delay ${Math.round(delayMs)} ms)`);
  const back = seconds < clock.positionSeconds;
  return audio.seek(seconds).then(() => {
    // Gameplay reads a backward clock as a fault, so move its timeline too; nothing is judged yet.
    if (back && gameplay.getSnapshot().session.state === "playing") gameplay.seekTo?.(audio.getClockSnapshot().positionSeconds * 1000);
  });
}

/** Call before a whole song's count can begin. Its frozen count takes three seconds and then plays from
 * the top, so with less time than that left before the slot start it would run behind the station for the
 * whole song: join live instead (partial, on the station clock).
 * @param {{untilStartMs?():number}|null|undefined} slot
 * @param {{getSnapshot():{session:{state:string},live?:object},setLiveEntry(enabled:boolean):unknown}} gameplay
 * @returns {boolean} True when the run just became live. */
export function joinLateStation(slot, gameplay, latencyMs = START_LATENCY_MS) {
  if (!slot?.untilStartMs) return false;
  const { session, live } = gameplay.getSnapshot();
  if (live || (session.state !== "idle" && session.state !== "calibrating")) return false;
  if (slot.untilStartMs() + WHOLE_TOLERANCE_MS >= LIVE_COUNTDOWN_MS + latencyMs) return false;
  gameplay.setLiveEntry(true);
  return true;
}

/** The native media element says when the audio ends. Without one, the clock does: it counts the
 * package's silent lead-in first, and any scoring tail the chart adds comes after the audio.
 * @param {LiveAudio} audio @param {LiveMedia|null|undefined} media */
function songAudioEnded(audio, media) {
  if (media && media.duration > 0) return media.ended || media.currentTime >= media.duration - .05;
  const clock = audio.getClockSnapshot(), source = audio.getSource?.();
  const endSec = source?.durationSeconds > 0 ? source.durationSeconds + (source.playbackTransform?.leadSeconds ?? 0) : clock.durationSeconds;
  return endSec > 0 && clock.positionSeconds >= endSec - .05;
}

/** One debug line per song, for live captures: how far the audio got when the song ended or was cut.
 * @param {{endLogged?:boolean}} state @param {"end"|"cut"} event
 * @param {{untilEndMs?():number}} slot @param {LiveMedia|null|undefined} media */
function logSongAudio(state, event, slot, media) {
  if (state.endLogged) return;
  state.endLogged = true;
  console.debug(`radio audio ${event}: media.currentTime=${media?.currentTime} media.duration=${media?.duration} media.ended=${media?.ended} msPastSlotEnd=${Math.round(-Number(slot.untilEndMs?.()))}`);
}

/** The audio position matching the station now, stopping just short of the song end.
 * @param {{positionMs?():number}} slot @param {{durationSeconds?:number}} clock */
export function stationSeekSeconds(slot, clock, biasMs = 0) {
  const seconds = Math.max(0, (Number(slot.positionMs?.()) + biasMs) / 1000);
  return clock.durationSeconds > 0 ? Math.min(seconds, Math.max(0, clock.durationSeconds - .05)) : seconds;
}

/** Before a manual resume of a radio song, rejoin the station: a whole song whose slot has run on
 * becomes live (partial, as audio is skipped), and live audio moves to the station position.
 * @param {LiveAudio} audio @param {LiveGameplay} gameplay
 * @param {{positionMs?():number}|null|undefined} slot @returns {Promise<boolean>} False when not a radio slot. */
export async function resumeLiveStation(audio, gameplay, slot) {
  if (!slot?.positionMs || typeof audio.seek !== "function") return false;
  const { session, live } = gameplay.getSnapshot();
  if (session.state !== "paused_manual") return true;
  const clock = audio.getClockSnapshot();
  if (!live) {
    if (slot.positionMs() - clock.positionSeconds * 1000 <= WHOLE_TOLERANCE_MS) return true;
    gameplay.setLiveEntry(true);
  }
  await audio.seek(stationSeekSeconds(slot, clock));
  return true;
}

/** Song position a partial live run joined at; null for a full run. A live run that never went live is
 * partial from where it is now. Partial runs are unranked; only their played time counts.
 * A whole radio song that rejoined the station after a pause (`rejoinedAtMs`) skipped audio, so it is
 * partial even when it never went live again.
 * @param {{live?:{joinedAtMs:number|null},session:{timelinePositionMs:number},judgements?:readonly unknown[]}} snapshot @param {number} [rejoinedAtMs] */
export function livePartialJoinMs({ live, session, judgements }, rejoinedAtMs) {
  if (!live) return null;
  // A join warm-up has no hit yet: nothing was played, whatever was ignored on the way.
  if (live.warmup) return session.timelinePositionMs > 0 ? session.timelinePositionMs : null;
  const joinedAtMs = live.joinedAtMs ?? rejoinedAtMs ?? (judgements?.length ? 0 : session.timelinePositionMs);
  return joinedAtMs > 0 ? joinedAtMs : null;
}

/** Renderer frame fields; absent for runs that are neither live nor warmed up, so their frames are unchanged.
 * A join or resume warm-up draws like the preview: every note, bomb and wall translucent until the next hit.
 * @param {{live?:{preview:boolean,excludedThroughMs:number|null,hazardExcludedThroughMs?:number},warmup?:{armed:boolean,excludedThroughMs:number|null,hazardExcludedThroughMs:number|null}}} snapshot */
export function liveFrameFields({ live, warmup }) {
  if (!live && !warmup) return {};
  const excludedThroughMs = live?.excludedThroughMs ?? warmup?.excludedThroughMs ?? null;
  const hazardExcludedThroughMs = live?.hazardExcludedThroughMs ?? warmup?.hazardExcludedThroughMs ?? null;
  return { livePreview: live?.preview === true || warmup?.armed === true, ...(excludedThroughMs === null ? {} : { liveExcludedThroughMs: excludedThroughMs }), ...(hazardExcludedThroughMs === null ? {} : { liveHazardExcludedThroughMs: hazardExcludedThroughMs }) };
}

/** `element[RADIO_SLOT](slot)` names the radio slot the next Play start plays; `null` for none. */
export const RADIO_SLOT = Symbol.for("aerobeat.web-assembly.internal-radio-slot");

/** The times are read from the synced station clock.
 * @typedef {{stationId:string,slot:number,stationDate:string,song:string,untilStartMs?():number,untilEndMs?():number,positionMs?():number}} RadioSlot */

/** The radio form of a song_play (plan §6.2): one per slot, never ranked or part of a playlist. A song
 * stopped before its end is partial, like a live join; the server requires completed === !partial.
 * Null when the join point is at or past the slot end: nothing of the slot was played, and the server
 * refuses it ("Invalid radio slot").
 * @param {Readonly<Record<string, unknown>>} event @param {RadioSlot} radio @param {number|null} joinedAtMs Null for a whole song. */
export function radioSongPlay(event, radio, joinedAtMs) {
  const { completionId, leaderboard, playlist, ...rest } = event;
  const joined = joinedAtMs !== null && joinedAtMs > 0, partial = joined || rest.completed !== true;
  // Floored, so a join inside the slot stays under the server's slot length (which may be fractional).
  const joinedAtSec = joined ? Math.floor(joinedAtMs / 1000) : 0;
  if (joined && radio.untilEndMs && radio.untilStartMs && joinedAtMs >= Math.round(radio.untilEndMs() - radio.untilStartMs())) return null;
  return Object.freeze({ ...rest, song: radio.song, context: "radio", partial, joinedAtSec,
    stationId: radio.stationId, slot: radio.slot, stationDate: radio.stationDate, completed: !partial });
}
