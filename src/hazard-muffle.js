// @ts-check

import { pulseXrWallInside } from "./xr-hit-haptics.js";

/**
 * os91s/gkgix: the shared "muffled" hazard audio for webcam and VR. Head inside a wall muffles
 * music and SFX until the head leaves; a bomb touch muffles briefly. Both recover quickly.
 *
 * The web-audio service connects its Music and SFX gain buses to `audioContext.destination`.
 * `createMuffledAudioContext` hands it a context whose `destination` is this muffle's input, so
 * both buses meet here without a package change: buses -> dip gain -> [lowpass] -> speakers.
 * Nodes are built once with the context; per frame only AudioParam automation is scheduled, and
 * only on a transition (enter / exit / bomb), never every frame.
 *
 * Swap to a plain volume dip by passing `{ ...HAZARD_MUFFLE, kind: "volume" }` (no filter node).
 */

/** @typedef {"lowpass"|"volume"} HazardMuffleKind */
/** @typedef {Readonly<{kind:HazardMuffleKind,cutoffHz:number,qDb:number,dipDb:number,attackMs:number,releaseMs:number,bombHoldMs:number}>} HazardMuffleOptions */

/**
 * Approved design: lowpass sweep from open (Nyquist, an exact pass-through) down to 750 Hz plus a
 * -12 dB dip; in by ~70 ms, back by ~300 ms. A bomb holds the muffle 150 ms, then recovers.
 * attack/release are the times to reach 95% of the way (three setTargetAtTime time constants).
 */
export const HAZARD_MUFFLE = Object.freeze(/** @type {HazardMuffleOptions} */ ({ kind: "lowpass", cutoffHz: 750, qDb: -3, dipDb: -12, attackMs: 70, releaseMs: 300, bombHoldMs: 150 }));

/** setTargetAtTime covers 95% of the distance after three time constants. */
const TIME_CONSTANTS_TO_95_PERCENT = 3;
/**
 * After this many time constants the remaining step is under 0.25%; a setValueAtTime there ends
 * the open-ended setTarget event so the browser stops sample-accurate automation once settled.
 */
const SETTLE_TIME_CONSTANTS = 6;

/**
 * @typedef {{value:number,automationRate?:string,setTargetAtTime:(target:number,startTime:number,timeConstant:number)=>unknown,setValueAtTime:(value:number,startTime:number)=>unknown,cancelScheduledValues:(startTime:number)=>unknown,cancelAndHoldAtTime?:(startTime:number)=>unknown}} MuffleAudioParam
 * @typedef {{connect:(destination:unknown)=>unknown}} MuffleAudioNode
 * @typedef {{currentTime:number,sampleRate:number,createGain:()=>MuffleAudioNode&{gain:MuffleAudioParam},createBiquadFilter?:()=>MuffleAudioNode&{type:string,frequency:MuffleAudioParam,detune:MuffleAudioParam,Q:MuffleAudioParam}}} MuffleAudioContext
 */

/**
 * Build the muffle chain once, feeding `output`. Returns null when the context lacks gain nodes.
 * A lowpass request without BiquadFilter support degrades to the volume dip.
 * All timing runs on the audio clock (`context.currentTime`): a bomb schedules its own recovery,
 * so it never depends on later frames, and a suspended (paused) context simply holds.
 * @param {MuffleAudioContext} context @param {unknown} output @param {HazardMuffleOptions} [options]
 */
export function createHazardMuffle(context, output, options = HAZARD_MUFFLE) {
  if (typeof context?.createGain !== "function" || output === undefined || output === null) return null;
  const dip = context.createGain();
  dip.gain.value = 1;
  const nyquistHz = Math.max(1, Number(context.sampleRate) / 2 || 24000);
  const filter = options.kind === "lowpass" && typeof context.createBiquadFilter === "function" ? context.createBiquadFilter() : null;
  if (filter) {
    filter.type = "lowpass";
    // Idle at Nyquist: browsers treat a lowpass at Nyquist as an exact pass-through. The sweep is
    // driven through `detune` (cents), so setTargetAtTime glides evenly in pitch, not in Hz.
    filter.frequency.value = nyquistHz;
    filter.detune.value = 0;
    filter.Q.value = options.qDb;
    // Recompute coefficients once per 128-sample block during a glide, not per sample (Quest CPU).
    for (const param of [filter.frequency, filter.detune]) try { param.automationRate = "k-rate"; } catch { /* older browsers: a-rate only */ }
    dip.connect(filter);
    filter.connect(output);
  } else dip.connect(output);
  const dipGain = 10 ** (options.dipDb / 20);
  const muffledDetuneCents = 1200 * Math.log2(Math.min(nyquistHz, Math.max(20, options.cutoffHz)) / nyquistHz);
  const attackTau = options.attackMs / 1000 / TIME_CONSTANTS_TO_95_PERCENT;
  const releaseTau = options.releaseMs / 1000 / TIME_CONSTANTS_TO_95_PERCENT;
  const bombHoldSeconds = options.bombHoldMs / 1000;
  let inside = false, bombUntil = -Infinity;
  const audioNow = () => Math.max(0, Number(context.currentTime) || 0);

  /** Drop events from `at` on; an in-flight glide keeps its current value. @param {MuffleAudioParam} param @param {number} at */
  const cancelFrom = (param, at) => {
    if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(at); else param.cancelScheduledValues(at);
  };
  /** @param {MuffleAudioParam} param @param {number} target @param {number} at @param {number} tau */
  const glide = (param, target, at, tau) => {
    param.setTargetAtTime(target, at, tau);
    // Ends the open-ended setTarget event once settled (remaining step under 0.25%).
    param.setValueAtTime(target, at + tau * SETTLE_TIME_CONSTANTS);
  };
  /** @param {MuffleAudioParam} param @param {number} muffledValue @param {number} openValue @param {number} now */
  const scheduleParam = (param, muffledValue, openValue, now) => {
    cancelFrom(param, now);
    if (inside) glide(param, muffledValue, now, attackTau); // hold until the head leaves
    else if (now < bombUntil) {
      // Bomb only: muffle, then recover after the hold, both on the audio clock.
      param.setTargetAtTime(muffledValue, now, attackTau);
      glide(param, openValue, bombUntil, releaseTau);
    } else glide(param, openValue, now, releaseTau);
  };
  const schedule = () => {
    const now = audioNow();
    scheduleParam(dip.gain, dipGain, 1, now);
    if (filter) scheduleParam(filter.detune, muffledDetuneCents, 0, now);
  };

  return Object.freeze({
    /** The node both buses connect to (the wrapped context's `destination`). */
    input: dip,
    kind: filter ? "lowpass" : "volume",
    /** Muffled (or muffling) now. */
    get muffled() { return inside || audioNow() < bombUntil; },
    /**
     * Once per display frame: whether the head is inside a wall now. Schedules automation only
     * when that changes; otherwise a boolean compare. No allocation.
     * @param {boolean} headInside
     */
    update(headInside) {
      const next = headInside === true;
      if (next === inside) return;
      inside = next;
      schedule();
    },
    /** A bomb touch: muffle now, recover `bombHoldMs` later. A bomb inside a wall changes nothing. */
    bomb() {
      bombUntil = Math.max(bombUntil, audioNow() + bombHoldSeconds);
      // Inside a wall it is already muffled; the exit then waits out the bomb hold.
      if (!inside) schedule();
    }
  });
}

/**
 * The context the web-audio service sees: the real context with `destination` replaced by the
 * muffle input. Everything else forwards to the real context (methods bound once, cached).
 * Returns `{context, muffle}`; without Web Audio, `{context: undefined, muffle: null}` keeps the
 * service's existing unsupported path. Without gain nodes the raw context is used unmuffled.
 * @param {HazardMuffleOptions} [options] @param {() => (MuffleAudioContext & {destination?:unknown}) | undefined} [createContext]
 */
export function createMuffledAudioContext(options = HAZARD_MUFFLE, createContext = createBrowserAudioContext) {
  const raw = createContext();
  if (!raw) return { context: undefined, muffle: null };
  let muffle = null;
  try { muffle = createHazardMuffle(raw, raw.destination, options); } catch { muffle = null; }
  if (!muffle) return { context: raw, muffle: null };
  const input = muffle.input, bound = new Map();
  const context = new Proxy(raw, {
    get(target, property) {
      if (property === "destination") return input;
      const value = Reflect.get(target, property, target);
      if (typeof value !== "function") return value;
      let method = bound.get(property);
      if (!method) { method = value.bind(target); bound.set(property, method); }
      return method;
    },
    // Native setters (e.g. onstatechange) need the real context as `this`.
    set(target, property, value) { return Reflect.set(target, property, value, target); }
  });
  return { context, muffle };
}

/** Same constructor choice as the web-audio service's own browser context. */
function createBrowserAudioContext() {
  const browserGlobal = /** @type {typeof globalThis & {webkitAudioContext?: typeof AudioContext}} */ (globalThis);
  const AudioContextConstructor = browserGlobal.AudioContext ?? browserGlobal.webkitAudioContext;
  return AudioContextConstructor ? /** @type {MuffleAudioContext & {destination:unknown}} */ (/** @type {unknown} */ (new AudioContextConstructor())) : undefined;
}

/**
 * gkgix: a bomb contact appended by this advance (outcomes from index `before` on; the caller
 * captures the length before advancing, like the r9y3j bomb rumble). No allocation.
 * @param {readonly unknown[]|null|undefined} hazardOutcomes @param {number} before
 */
export function hasNewBombContact(hazardOutcomes, before) {
  if (!Array.isArray(hazardOutcomes)) return false;
  for (let index = Math.max(0, before); index < hazardOutcomes.length; index += 1) {
    const outcome = /** @type {Record<string,unknown>|null} */ (hazardOutcomes[index]);
    if (outcome?.kind === "bomb" && outcome?.result === "contact") return true;
  }
  return false;
}

/**
 * gkgix: after each gameplay advance (webcam and VR): a new bomb touch muffles briefly.
 * @param {{bomb:()=>void}|null|undefined} muffle @param {unknown} gameplaySnapshot @param {number} before
 */
export function muffleNewBombContacts(muffle, gameplaySnapshot, before) {
  if (muffle && hasNewBombContact(/** @type {{hazardOutcomes?:unknown[]}|null} */ (gameplaySnapshot)?.hazardOutcomes, before)) muffle.bomb();
}

/**
 * os91s: the head (webcam nose or VR headset) is inside a wall right now. Gameplay owns the
 * collision: `hazardContact.active` is true while any obstacle is occupied. Only a live Play run
 * with walls enabled counts, so pause, menus and Visual Test never muffle.
 * @param {unknown} gameplaySnapshot @param {boolean} obstaclesEnabled
 */
export function headInsideObstacle(gameplaySnapshot, obstaclesEnabled) {
  const snapshot = /** @type {{session?:{purpose?:unknown,state?:unknown},hazardContact?:{active?:unknown}}|null} */ (gameplaySnapshot);
  return obstaclesEnabled === true && snapshot?.hazardContact?.active === true && snapshot.session?.purpose === "play" && snapshot.session?.state === "playing";
}

/**
 * os91s: once per rendered gameplay frame (webcam and VR). The muffle follows the head; only an
 * XR session (controllers) gets the light rate-limited wall rumble. The red vignette needs nothing
 * here: the renderer already draws it from the frame's `hazardContactActive` (pulsing while inside,
 * quick fade after exit) for both the flat and the XR camera. Positional arguments: no per-frame
 * allocation. Returns the last wall-pulse time.
 * @param {{update:(inside:boolean)=>void}|null|undefined} muffle
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {unknown} gameplaySnapshot @param {boolean} obstaclesEnabled @param {boolean} xr
 * @param {boolean} menuVisible @param {number} nowMs @param {number} lastWallPulseMs @returns {number}
 */
export function syncHazardHeadFeedback(muffle, renderer, gameplaySnapshot, obstaclesEnabled, xr, menuVisible, nowMs, lastWallPulseMs) {
  const inside = !menuVisible && headInsideObstacle(gameplaySnapshot, obstaclesEnabled);
  muffle?.update(inside);
  return xr ? pulseXrWallInside(renderer, inside, nowMs, lastWallPulseMs) : lastWallPulseMs;
}
