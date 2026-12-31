// @ts-check
// Boxing glove rotation tuning page (aerobeat-web-assembly-yfmvi). The real game plays "I'm Here" (Expert Boxing)
// inside the real menu world. Mouse: one glove follows the mouse over the lane (simulated webcam landmarks, so the
// game's own calibration, judging and upcoming-beat glove states run unchanged). Webcam: the real camera with the
// game's T-pose calibration. Every glove rotation value is editable live; Download JSON / Load JSON keep them.
import "./isolate.js";
import "../index.js";
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import * as primitives from "@aerobeat/theme-frutiger-aqua/primitives";
import { bindMenuTheme, createKit, setTheme, palette, fillPanel, rowBackground, rr, T, fitText, wrapLines } from "@aerobeat/web-ui/menu-kit";
import { createMenu } from "../menu/index.js";
import { createTuningCalibrationScreen, cameraFailure } from "../tuning-calibration-screen.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { tapGameplayCoordinator } from "../xr-capture.js";
import { createTransport } from "./transport.js";
import { boxingUpcomingActions } from "../glove-rotation-states.js";
import { compilePoses, createTurnTracker, poseFor, turnEase } from './turn.js';
import { createRecovery } from './recovery.js';
import { createTuningSong, loadSongAudio } from "./song.js";
import { createMouseAthlete } from "./hands.js";
import { GLOVE_EASE_TYPES, GLOVE_RANGES, GLOVE_STATES, defaultGloveValues, gloveEquipmentConfig, gloveSettingsJson, parseGloveSettingsFile, pickJsonFile } from "./settings-file.js";

/* global __AEROBEAT_THEME_KITS__ */
const STATE_NAMES = /** @type {Record<string,string>} */ ({ idleL: 'Idle L', idleR: 'Idle R', straight: "Straight", uppercut: "Uppercut", hookL: "Hook L", hookR: "Hook R", guard: "Guard" });
const state = { input: /** @type {"mouse"|"webcam"} */ ("mouse"), hand: /** @type {"left"|"right"} */ ("right"), edit: "straight", status: "Loading the song from BeatSaver…" };

// ---------------------------------------------------------------------------
// Values: exactly the game's Boxing glove rotation settings; defaults are the current build's.
// ---------------------------------------------------------------------------
const values = defaultGloveValues();
const settingsJson = () => gloveSettingsJson(values);
/**
 * Live values reach the running game without touching judging: the game reads this.equipmentConfig every frame for
 * both the drawn glove and the hit-bearing pose (one record), while the run's locked config identity stays as it is.
 */
// The glove tracker re-targets by itself when a state angle, ease type or time changes, so no reset (that would flick the glove).
// Recordings and score records keep the identity of the config the run started with; judging only needs it constant.
let poses = compilePoses(values);
const turn = createTurnTracker();
let recover = createRecovery();
function applyValues() {
  poses = compilePoses(values);
  game.equipmentConfig = gloveEquipmentConfig(values);
}

// ---------------------------------------------------------------------------
// The game, with the song; it plays inside the menu's own scene. Mouse feeds it one simulated glove;
// Webcam feeds it the real camera and pose tracker. The game reads whichever is selected.
// ---------------------------------------------------------------------------
setGameSetupSnapshot({ ...getGameSetupSnapshot(), kneeStrikesEnabled: false });
const song = createTuningSong(loadSongAudio());
// Keep a handle on the game's AudioContext, so a click can resume it when the browser started it suspended (autoplay rule).
/** @type {AudioContext[]} */ const audioContexts = [];
if (typeof globalThis.AudioContext === "function") globalThis.AudioContext = new Proxy(globalThis.AudioContext, { construct(target, args, next) { const context = Reflect.construct(target, args, next); audioContexts.push(context); return context; } });
const game = /** @type {any} */ (document.createElement("aero-game"));
let source = /** @type {"mouse"|"webcam"} */ ("mouse");
/** @type {{cv:any,video:any}|null} */ let realMedia = null;
/** @param {"cv"|"video"} key @param {any} sim */
const live = (key, sim) => {
  const target = () => (source === "webcam" && realMedia ? realMedia[key] : sim[key]);
  return new Proxy({}, { get: (_, p) => { const t = target(), v = Reflect.get(t, p); return typeof v === "function" ? v.bind(t) : v; }, has: (_, p) => Reflect.has(target(), p) });
};
/** The mouse over the canvas (client and canvas pixels); read by the simulated glove. @type {{clientX:number,clientY:number,x:number,y:number}|null} */ let pointer = null;
/** @type {ReturnType<typeof createMouseAthlete>|null} */ let athlete = null;
/** @type {import('./transport.js').StaticNote | null} */
let staticNote = null;
let previewIndex = 0, previewUntil = 0;
/** @type {any} */ let seekClock = null;
game.serviceGraphFactory = (/** @type {any} */ options) => {
  const base = /** @type {any} */ (createAeroGameServiceGraph(options));
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ instanceId: base.instanceId, countdownStepMs: 1,
    ...(typeof options?.reprojectEquipmentPose === "function" ? { reprojectEquipmentPose: options.reprojectEquipmentPose } : {}) }));
  // In note mode the song stops, but glove input and easing keep ticking at
  // the held beat. A stopped gameplay clock would hide both gloves instead.
  const audio = { ...base.audio, getClockSnapshot() {
    if (seekClock) return seekClock;
    const clock = base.audio.getClockSnapshot();
    return staticNote && !clock.ended ? { ...clock, playing: true } : clock;
  } };
  const graph = { ...base, gameplay, audio };
  athlete = createMouseAthlete({ hand: () => state.hand,
    // The glove holds still while the mouse is over the panel or off the lane.
    point: () => (pointer && !panelEngaged() ? graph.renderer.projectDebugEquipmentAnchor?.(pointer.clientX, pointer.clientY) ?? null : null),
    // Simulated hands hold a T-pose whenever the game asks for one (also after Webcam left a restored body behind).
    bounds: () => { const calibration = graph.input.getSnapshot().calibration; return calibration.calibrationId && !["calibrating", "paused_tracking"].includes(graph.gameplay.getSnapshot().session.state) ? calibration.bounds : null; } });
  realMedia = { cv: graph.cv, video: graph.video };
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: live("cv", athlete), video: live("video", athlete) });
};
/** @type {HTMLElement} */ (document.querySelector("#game")).append(game);
await customElements.whenDefined("aero-game");
applyValues();

// The tuner uses the game’s note window but owns its poses and safe turn paths.
/** @typedef {{state:string,upcoming:{type:string,family:string,inMs:number}|null}} HandState */
const handStates = /** @type {{nowMs:number,left:HandState,right:HandState}} */ ({ nowMs: 0, left: { state: 'idleL', upcoming: null }, right: { state: 'idleR', upcoming: null } });
// Both the glove selector and renderer consume this same frame on the tuner only.
// Do not let normal per-frame synchronization restart a deliberate hold.
const syncSong = game.syncAudioForGameplay.bind(game);
game.syncAudioForGameplay = () => { if (!staticNote && !seekClock) syncSong(); };
const liveFrame = game.rendererFrame.bind(game);
game.rendererFrame = (/** @type {number|null} */ at) => {
  const frame = liveFrame(at);
  if (!staticNote) return frame;
  const { hand, family } = staticNote;
  const left = hand === 'left';
  const target = { id: `tune-${family}-${hand}`, kind: 'punch', hand, family, lane: hand,
    cell: left ? 5 : 6, cells: [], judgement: 'pending',
    direction: family === 'hook' ? (left ? 'right' : 'left') : family === 'uppercut' ? 'up' : null,
    beatCenterMs: frame.nowMs + Math.min(150, game.equipmentConfig.boxing.glove.upcomingBeatWindowMs) };
  const guard = { ...target, kind: 'guard', hand: 'both', lane: 'both', cells: [9, 10], cell: 9 };
  const targets = staticNote.sequence ? [] : [family === 'guard' ? guard : target];
  return { ...frame, targets, aftermath: [], hazardContacts: [] };
};
game.computeBoxingStateRotations = (/** @type {any} */ graph, /** @type {any} */ frame) => {
  const nowMs = Number(frame.nowMs), upcoming = boxingUpcomingActions(frame.targets, nowMs, values.upcomingBeatWindowMs);
  const snapshot = graph.gameplay.getSnapshot(), clock = Number(snapshot.session?.timestampMs ?? 0);
  handStates.nowMs = nowMs;
  const resolve = (/** @type {'left'|'right'} */ hand) => {
    const next = upcoming[hand], sample = snapshot.saberWristHistory?.[`${hand}_wrist`]?.at(-1);
    const duration = (/** @type {string} */ from, /** @type {string} */ to) => turnEase(values, hand, from, to).durationMs;
    if (staticNote?.sequence && staticNote.hand === hand) {
      const sequence = staticNote.sequence, at = performance.now();
      if (!previewUntil) previewUntil = at + 600;
      else if (at >= previewUntil && previewIndex < sequence.length - 1) {
        previewUntil = at + duration(sequence[previewIndex], sequence[previewIndex + 1]) + 550;
        previewIndex++;
      }
      const key = sequence[previewIndex];
      handStates[hand] = { state: key, upcoming: null };
      return turn(hand, poses, key, at, values, staticNote);
    }
    const { key, limit } = staticNote ? { key: poseFor(hand, next), limit: 1 }
      : recover(hand, next, nowMs, clock, sample, game.sessionGeneration, duration);
    handStates[hand] = { state: key, upcoming: next ? { type: next.kind === 'guard' ? 'guard' : `${next.family}_${next.hand}`, family: next.family, inMs: next.beatCenterMs - nowMs } : null };
    return turn(hand, poses, key, clock, values, game.sessionGeneration, limit);
  };
  return { left: resolve('left'), right: resolve('right') };
};

const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });
// Hosted play uses the menu canvas: keep only the game's HUD above that world.
const hide = document.createElement("style");
// Mouse supplies its own pose. Only Webcam needs instructions, in the menu world.
game.toggleAttribute("data-tuner-mouse", true);
hide.textContent = "[data-role='play-calibration-checklist'],:host([data-tuner-mouse]) [data-role='transient-cue']{display:none!important}" +
   ".menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter,.vr-button{display:none!important}" +
  ":host([data-integration-hosted]){background:transparent!important}:host([data-integration-hosted]) .renderer,:host([data-integration-hosted]) .environment{display:none!important}";
game.shadowRoot?.appendChild(hide);
const showHosted = (/** @type {boolean} */ on) => { document.body.classList.toggle("hosted", on); game.toggleAttribute("data-integration-hosted", on); };

game.setThemeKit(__AEROBEAT_THEME_KITS__[frutigerAqua.id]);
const canvas = document.createElement("canvas");
/** @type {HTMLElement} */ (document.querySelector("#menu")).append(canvas);
const placeholder = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name, songName: name, artist: "", mapper: "", cover: null }] });
const menu = /** @type {any} */ (await createMenu({ pc, canvas, theme: frutigerAqua, content: { playlistOfTheDay: placeholder("Glove tuning"), recommended: [placeholder("a"), placeholder("b"), placeholder("c")] },
  coverUrl: (/** @type {string} */ p) => p, stockUi: false, onXrEntry: () => game.holdContentForXrEntry(), deferProgramLinks: () => false }));
bindMenuTheme(primitives);
setTheme(frutigerAqua.id);
const kit = /** @type {any} */ (createKit(menu, pc));
// The panel paints last, so the game's HUD layers never cover it when it is moved over the lane.
{ const layers = menu.app.scene.layers; if (layers.layerList.at(-1) !== kit.uiLayer) { layers.remove(kit.uiLayer); layers.push(kit.uiLayer); } }
const host = () => ({ app: menu.app, camera: menu.context.camera, parent: menu.rig, theme: menu.theme });

// ---------------------------------------------------------------------------
// Play: flat in the menu world, with the mouse glove or the webcam.
// ---------------------------------------------------------------------------
let work = Promise.resolve();
const say = (/** @type {string} */ text) => { state.status = text; heading?.redraw(); };
let busy = 0;
const run = (/** @type {() => Promise<unknown>} */ task) => { busy += 1; work = work.then(task).then(() => {}, (error) => { console.error(error); say(error instanceof Error ? error.message : String(error)); }).finally(() => { busy -= 1; }); return work; };
const session = () => game.graph.gameplay.getSnapshot().session;
async function ready() { await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail; }
const loadBeat = async () => { await song.audioReady; if (game.graph.audio.getSource()?.id !== `${song.content.getSnapshot().packageId}:audio` || game.graph.audio.getStatus().state === "error") await game.loadSelectedAudio(); };
const hostedIdle = async () => { for (let i = 0; i < 100 && (game.hostedFlat || game.hostedPlayEnding); i += 1) await new Promise((done) => setTimeout(done, 50)); };
const sleep = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));
async function releaseNote() {
  if (!staticNote) return;
  await game.graph.audio.play();
  staticNote = null;
  say(source === 'webcam' ? 'Playing with your webcam' : `Playing: the ${state.hand} glove follows the mouse`);
}
async function resumeSong() {
  if (document.hidden || !game.hostedFlat) return;
  if (session().state === 'paused_manual') {
    await game.resume();
    // Manual resume enters a short countdown before playback advances.
    if (!['countdown', 'playing'].includes(session().state)) return;
    game.setMenuOpen(false);
    say(source === 'webcam' ? 'Playing with your webcam' : `Playing: the ${state.hand} glove follows the mouse`);
  }
  await releaseNote();
}
const { update: updateTransport, refresh: refreshPair } = createTransport({
  values,
  onStatic: note => run(async () => {
    if (session().state !== 'playing') return;
    recover = createRecovery();
    previewIndex = previewUntil = 0;
    staticNote = note;
    if (audioStatus().state === 'playing') await game.graph.audio.pause();
    chooseHand(note.hand);
    state.edit = note.sequence?.at(-1) ?? poseFor(note.hand, { family: note.family });
    say(note.sequence ? note.sequence.map(key => STATE_NAMES[key]).join(' → ')
      : note.family === 'guard' ? 'Static note: both hands guard' : `Static note: ${note.hand} ${note.family}`);
    redrawAll();
  }),
  onResume: () => run(resumeSong),
  onSeek: ms => run(async () => {
    if (session().state !== 'playing') return;
    const { audio, gameplay } = game.graph;
    // Do not advance gameplay through the transient paused/rollback clock
    // while Web Audio replaces the playback node.
    seekClock = audio.getClockSnapshot();
    try { await audio.seek(ms / 1000); } finally { seekClock = null; }
    if (audio.getStatus().state === 'error') throw new Error('Could not seek the song');
    recover = createRecovery();
    gameplay.seekTo(audio.getClockSnapshot().positionSeconds * 1000);
  })
});
const leaveHosted = async () => {
  await releaseNote();
  if (game.hostedFlat && !game.hostedPlayEnding) await game.endHostedPlay("host");
  await hostedIdle();
  if (["countdown", "playing", "paused_manual", "paused_tracking", "calibrating"].includes(session().state)) await game.stop();
  showHosted(false);
};
/** Simulated glove or the real camera; the real camera is let go when leaving Webcam. */
const useSource = (/** @type {"mouse"|"webcam"} */ next) => { if (next === source) return; if (source === "webcam") realMedia?.video.teardownCameraStream?.(); source = next; game.toggleAttribute("data-tuner-mouse", next === "mouse"); };

let inputGen = 0;
const WEBCAM_PROMPT = "Webcam calibration: hold a T-pose to calibrate.";
const screen = createTuningCalibrationScreen({ menu, pc, game });
/** The game's native webcam calibration (as the menu's setup screens use it): request, then wait for a measured T-pose. */
async function calibrate(/** @type {number} */ gen) {
  say(WEBCAM_PROMPT);
  try {
    settingUpCamera = true;
    build();
    screen.show("webcam", { back: () => chooseInput("mouse"), retry: () => chooseInput("webcam") });
    game.setWebcamCalibrationCaptureEnabled(true);
    // A previous measurement can survive a switch to Mouse. Always request a new one.
    try {
      await game.requestBodyCalibration({ source: "webcam", host: host() });
    } catch (error) {
      if (gen === inputGen) screen.fail(cameraFailure(error));
      while (gen === inputGen) await sleep(100);
      return false;
    }
    while (gen === inputGen) {
      const snapshot = game.getBodyCalibrationSnapshot();
      if (snapshot.source === "webcam" && snapshot.status === "measured" && snapshot.measuredProfile) {
        await sleep(700);
        if (gen !== inputGen) return false;
        say("Webcam calibration complete");
        return true;
      }
      if (!game.bodyCalibration?.running) {
        screen.fail("Webcam calibration stopped");
        while (gen === inputGen) await sleep(100);
        return false;
      }
      await sleep(100);
    }
    return false;
  } finally {
    game.setWebcamCalibrationCaptureEnabled(false);
    screen.hide();
    settingUpCamera = false;
    build();
  }
}
/** Flat play with the current source (the mouse glove or the webcam's measured calibration), using the current values. */
async function startFlat() {
  await ready(); await loadBeat(); applyValues();
  await game.playInHosted(host(), {}, { purpose: "play" });
  if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); }
  showHosted(true); say(source === "webcam" ? "Playing with your webcam" : `Playing: the ${state.hand} glove follows the mouse`);
}
const restartFlat = () => run(async () => { await leaveHosted(); await startFlat(); });
const playMouse = () => run(async () => { await leaveHosted(); useSource("mouse"); athlete?.rest(); await startFlat(); });
// Each run remembers the input choice it was started for, so a later choice cancels its calibration.
const playWebcam = (gen = inputGen) => run(async () => {
  if (gen !== inputGen) return;
  await leaveHosted();
  if (gen !== inputGen) return;
  useSource("webcam");
  if (await calibrate(gen)) await startFlat();
});
/** @type {string[]} */ const trace = [];
const mark = (/** @type {string} */ what) => { trace.push(`${Math.round(performance.now())} ${what} ${session().state}`); if (trace.length > 200) trace.shift(); };
/** A step that never settles must not hold the queue: every later control would wait behind it forever. */
const within = (/** @type {Promise<unknown>} */ step, /** @type {number} */ ms, /** @type {string} */ what) =>
  Promise.race([step, new Promise((_, fail) => setTimeout(() => fail(new Error(`${what} did not finish`)), ms))]);
/** A clean restart from the top of the song. */
async function restartPlay() {
  say("Restarting the song…"); mark("restart");
  try { await within(leaveHosted(), 8000, "Stopping the song"); } catch (error) { console.error(error); }
  try { if (["countdown", "playing", "paused_manual", "paused_tracking"].includes(session().state)) await within(game.stop(), 3000, "Stop"); } catch (error) { console.error(error); }
  await within(startFlat(), 20000, "Restarting the song");
}
function chooseInput(/** @type {"mouse"|"webcam"} */ input) {
  inputGen += 1; state.input = input; redrawAll();
  if (game.bodyCalibration?.running) void game.cancelBodyCalibration().catch(() => {});
  void (input === "webcam" ? playWebcam() : playMouse());
}
function chooseHand(/** @type {"left"|"right"} */ hand) {
  if (state.hand === hand) return;
  state.hand = hand; athlete?.rest(); redrawAll();
  if (state.input === "mouse" && session().state === "playing") say(`Playing: the ${hand} glove follows the mouse`);
}
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  // The song loops: the next pass keeps the calibration (Webcam restores its measured body).
  if (event.detail?.reason === "completed") void restartFlat();
});

// ---------------------------------------------------------------------------
// Settings: steppers, typing, Reset, Download JSON and Load JSON. Every change applies at once.
// ---------------------------------------------------------------------------
const AXES = /** @type {const} */ (["x", "y", "z"]), AXIS_HELP = { x: "tilts it forward or back (around left-right)", y: "turns it left or right (around up-down)", z: "rolls it (around the punch direction)" };
/** @typedef {{key:string,label:()=>string,help:string,step:number,min:number,max:number,unit:string,get:()=>number,set:(v:number)=>void,choice?:boolean}} Stepper */
/** @type {Stepper[]} */
const steppers = [
  ...AXES.map((axis) => ({ key: `state-${axis}`, label: () => `${STATE_NAMES[state.edit]} ${axis.toUpperCase()}`, help: `The chosen state's rotation: ${axis.toUpperCase()} ${AXIS_HELP[axis]}, in degrees.`,
    step: 5, ...GLOVE_RANGES.angle, unit: "°", get: () => values.states[state.edit][axis], set: (/** @type {number} */ v) => { values.states[state.edit][axis] = v; } })),
  { key: "ease-type", label: () => "Ease", help: "How the glove turns into a new state: linear, easeIn, easeOut or easeInOut.", step: 1, min: 0, max: GLOVE_EASE_TYPES.length - 1, unit: "", choice: true,
    get: () => GLOVE_EASE_TYPES.indexOf(values.ease.type), set: (v) => { values.ease.type = GLOVE_EASE_TYPES[v]; } },
  { key: "ease-ms", label: () => "Ease time", help: "How long the glove takes to turn into a new state.", step: 10, ...GLOVE_RANGES.durationMs, unit: "ms", get: () => values.ease.durationMs, set: (v) => { values.ease.durationMs = v; } },
  { key: "window-ms", label: () => "Beat window", help: "How early the glove prepares for a note. Pull your hand back after a punch to return to Idle.", step: 10, ...GLOVE_RANGES.upcomingBeatWindowMs, unit: "ms",
    get: () => values.upcomingBeatWindowMs, set: (v) => { values.upcomingBeatWindowMs = v; } },
  ...AXES.flatMap((axis) => /** @type {const} */ (["left", "right"]).map((hand) => ({ key: `base-${hand}-${axis}`, label: () => `${hand === "left" ? "Left" : "Right"} base ${axis.toUpperCase()}`,
    help: `The ${hand} glove's base rotation, under every state: ${axis.toUpperCase()} ${AXIS_HELP[axis]}, in degrees.`, step: 5, ...GLOVE_RANGES.angle, unit: "°",
    get: () => values.base[hand][axis], set: (/** @type {number} */ v) => { values.base[hand][axis] = v; } })))
];
/** @param {Stepper} s */
const shown = (s) => s.choice ? GLOVE_EASE_TYPES[s.get()] : `${Math.round(s.get() * 100) / 100}${s.unit === "°" ? "°" : s.unit ? ` ${s.unit}` : ""}`;
/** @param {Stepper} s @param {number} value */
function setValue(s, value) {
  if (!Number.isFinite(value)) return;
  const clamped = Math.max(s.min, Math.min(s.max, s.choice ? Math.round(value) : Math.round(value * 1000) / 1000));
  const previous = s.get();
  s.set(clamped);
  try { applyValues(); }
  catch (error) {
    s.set(previous);
    if (!(error instanceof RangeError)) throw error;
    say(`${error.message}. Kept previous value.`);
  }
  refreshPair(); for (const row of rows) row.redraw();
}
/** @param {Stepper} s @param {number} sign */
const nudge = (s, sign) => setValue(s, s.choice ? (s.get() + sign + GLOVE_EASE_TYPES.length) % GLOVE_EASE_TYPES.length : s.get() + sign * s.step);

// Typing an exact value: a small number box over the value row; Enter or leaving it applies, Escape cancels.
/** @type {HTMLInputElement|null} */ let typing = null;
function typeValue(/** @type {Stepper} */ s, /** @type {any} */ part) {
  if (s.choice) { nudge(s, 1); return; }
  typing?.blur();
  const box = menu.hands.targetsOnScreen()[part.id], r = canvas.getBoundingClientRect();
  if (!box) return;
  const input = Object.assign(document.createElement("input"), { type: "number", step: String(s.step), min: String(s.min), max: String(s.max), value: String(s.get()) });
  input.setAttribute("aria-label", s.label());
  input.style.cssText = `position:fixed;z-index:20;left:${r.left + box.left}px;top:${r.top + box.top}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;box-sizing:border-box;` +
    "font:600 20px system-ui,sans-serif;text-align:right;padding:0 12px;border:2px solid #1C9BE6;border-radius:12px;background:#fff;color:#04283F";
  let done = false;
  const finish = (/** @type {boolean} */ keep) => { if (done) return; done = true; if (keep && input.value.trim() !== "") setValue(s, Number(input.value)); input.remove(); if (typing === input) typing = null; };
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") finish(true); else if (e.key === "Escape") finish(false); });
  input.addEventListener("blur", () => finish(true));
  document.body.append(input); typing = input; input.focus(); input.select();
}

function resetValues() {
  Object.assign(values, defaultGloveValues());
  applyValues(); refreshPair(); for (const row of rows) row.redraw(); say("Back to the tuner defaults");
}
function download() {
  const url = URL.createObjectURL(new Blob([settingsJson()], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "glove-rotation-tuning.json" });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say("Downloaded glove-rotation-tuning.json");
}
/** Load JSON: every value takes the file's value (still editable) and applies at once. A bad file changes nothing. */
function loadSettingsText(/** @type {string} */ text) {
  const result = parseGloveSettingsFile(text);
  if (!result.ok) { say(result.message); return false; }
  try { compilePoses(result.values); }
  catch (error) {
    if (!(error instanceof RangeError)) throw error;
    say(`${error.message}. Nothing was changed.`);
    return false;
  }
  Object.assign(values, result.values);
  applyValues(); refreshPair(); for (const row of rows) row.redraw(); say("Loaded glove-rotation-tuning settings");
  return true;
}
const loadSettings = () => { void pickJsonFile().then((text) => { if (text !== null) loadSettingsText(text); }); };

// ---------------------------------------------------------------------------
// The panel: one flat menu-kit panel with a grip bar.
// ---------------------------------------------------------------------------
const INPUTS = /** @type {const} */ ([["mouse", "Mouse", "Move one glove with the mouse over the lane, no camera."], ["webcam", "Webcam", "Play with your camera. Hold a T-pose to calibrate first."]]);
const HANDS = /** @type {const} */ ([["left", "Left glove", "The mouse moves the left glove (Mouse only)."], ["right", "Right glove", "The mouse moves the right glove (Mouse only)."]]);
const IDLE_HELP = "Point at a setting to see what it does.";
/** @type {Map<any,string>} */ let helpFor = new Map();
let helpText = IDLE_HELP;
const FLAT_SCALE = .72;
/** @type {any[]} */ let parts = [];
/** @type {any[]} */ let rows = [];
/** @type {any[]} */ let tiles = [];
/** @type {any} */ let heading = null;
/** @type {any} */ let helpLine = null;
/** @type {any} */ let grip = null;
/** @type {any[]} */ let nowRows = [];

/** One line per hand: its state now and the note that picked it. @param {"left"|"right"} hand */
const handLine = (hand) => {
  const h = handStates[hand], next = h.upcoming;
  return `${hand === "left" ? "Left" : "Right"}: ${STATE_NAMES[h.state] ?? h.state} · ${next ? `next ${next.type} in ${Math.max(0, Math.round(next.inMs / 50) * 50)} ms` : "no note in window"}`;
};

let settingUpCamera = false;
function build() {
  for (const it of parts) kit.remove(it);
  parts = []; rows = []; tiles = []; nowRows = []; helpFor = new Map(); grip = null;
  heading = null; helpLine = null;
  if (settingUpCamera) return;
  const m = kit.metrics, k = m.TARGET_MIN, g = Math.round(m.TARGET_GAP / 2), pad = m.TARGET_GAP;
  const colW = Math.round(k * 7.2), W = 2 * colW + g + 2 * pad, headH = Math.round(m.BODY * 1.4 + m.TEXT_MIN * 1.5), lineH = Math.round(m.TEXT_MIN * 1.9);
  const helpH = Math.round(m.TEXT_MIN * 3), gripH = Math.round(k * .5), stepRows = Math.ceil(steppers.length / 2);
  const H = 3 * k + stepRows * k + lineH + headH + helpH + gripH + (5 + stepRows) * g + 2 * pad;
  const layout = kit.layout, cx = 800 + layout.width / 2 - 24 - W * FLAT_SCALE / 2, cy = 500 - layout.height / 2 + 24 + H * FLAT_SCALE / 2, f = FLAT_SCALE;
  const depth = 1.8, left = -W / 2 + pad, top = -H / 2 + pad, inner = W - 2 * pad;
  /** @param {string} name @param {number} x @param {number} y @param {number} w @param {number} h @param {(g:CanvasRenderingContext2D,w:number,h:number,it:any)=>void} draw @param {((it:any)=>void)} [onSelect] */
  const add = (name, x, y, w, h, draw, onSelect) => {
    const it = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name, depth, order: onSelect ? 902 : 901, x: cx + (x + w / 2) * f, y: cy + (y + h / 2) * f, w, h, draw, onSelect });
    it.layoutScale = f; it.root?.tags?.add("ray-overlay"); parts.push(it); return it;
  };
  const centred = (/** @type {CanvasRenderingContext2D} */ c, /** @type {string} */ s, /** @type {number} */ w, /** @type {number} */ h, color = palette.text) => fitText(c, s, w / 2, h / 2 + m.BODY * .36, { size: m.BODY, align: "center", max: w - 16, color });
  const picked = (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h, /** @type {boolean} */ on) => { if (on) { c.fillStyle = palette.highlight; c.fillRect(12, h - m.STROKE_MIN, w - 24, m.STROKE_MIN); } };
  const bg = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name: "glove-panel", depth, order: 900, x: cx, y: cy, w: W, h: H, draw: (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => fillPanel(c, w, h, 24) });
  bg.layoutScale = f; parts.unshift(bg);
  let y = top;
  // A grip bar along the top; press and drag it to move the whole panel.
  grip = add("glove-grip", left, y, inner, gripH, (c, w, h) => {
    rowBackground(c, w, h); c.fillStyle = palette.mutedText;
    for (const dy of [-.18, .18]) rr(c, w / 2 - 60, h / 2 + dy * h - 2, 120, 4, 2), c.fill();
  }, () => {});
  helpFor.set(grip, "Drag this bar to move the panel.");
  y += gripH + g;
  // Mouse or Webcam, then which glove the mouse moves.
  const quarterW = (inner - 3 * g) / 4;
  [...INPUTS.map(([key, name, help]) => ({ key, name, help, on: () => state.input === key, pick: () => { if (state.input !== key) chooseInput(key); } })),
    ...HANDS.map(([key, name, help]) => ({ key, name, help, on: () => state.hand === key, pick: () => chooseHand(key) }))].forEach((tile, i) => {
    const it = add(`glove-${i < 2 ? "input" : "hand"}-${tile.key}`, left + i * (quarterW + g), y, quarterW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, tile.name, w, h, tile.on() ? palette.highlight : palette.text); picked(c, w, h, tile.on());
    }, tile.pick);
    tiles.push(it); helpFor.set(it, tile.help);
  });
  y += k + g;
  heading = add("glove-heading", left, y, inner, headH, (c, w) => {
    T(c, "Boxing glove rotation · I'm Here (Expert)", 8, m.BODY * 1.05, { size: m.BODY, color: palette.text, max: w - 16 });
    T(c, state.status, 8, m.BODY * 1.4 + m.TEXT_MIN * 1.05, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 16 });
  });
  y += headH + g;
  // The state selector: pick a state to edit; L and R mark the state each hand is in right now.
  const stateW = (inner + g) / GLOVE_STATES.length - g;
  GLOVE_STATES.forEach((key, i) => {
    const it = add(`glove-state-${key}`, left + i * (stateW + g), y, stateW, k, (c, w, h) => {
      rowBackground(c, w, h);
      fitText(c, STATE_NAMES[key], w / 2, h * .79, { size: m.BODY, align: 'center', color: state.edit === key ? palette.highlight : palette.text, max: w - 8 });
      picked(c, w, h, state.edit === key);
      for (const [hand, x] of /** @type {const} */ ([["left", 6], ["right", w - 26]])) if (handStates[hand].state === key) {
        rr(c, x, 1, 20, 20, 5); c.fillStyle = palette.highlight; c.fill();
        fitText(c, hand === "left" ? "L" : "R", x + 10, 11 + m.TEXT_MIN * .34, { size: m.TEXT_MIN * .9, align: "center", color: "#FFFFFF", max: 18 });
      }
    }, () => { if (state.edit === key) return; state.edit = key; for (const row of [...tiles, ...rows]) row.redraw(); });
    tiles.push(it); helpFor.set(it, `Edit the ${STATE_NAMES[key]} rotation. L and R show the state each glove is in right now.`);
  });
  y += k + g;
  const halfW = (inner - g) / 2;
  for (const [i, hand] of /** @type {const} */ ([[0, "left"], [1, "right"]])) {
    const it = add(`glove-now-${hand}`, left + i * (halfW + g), y, halfW, lineH, (c, w, h) => fitText(c, handLine(hand), 10, h / 2 + m.TEXT_MIN * .36, { size: m.TEXT_MIN, weight: 600, color: palette.text, max: w - 20 }));
    nowRows.push(it); helpFor.set(it, "The state this glove is in now, and the upcoming note that picked it.");
  }
  y += lineH + g;
  steppers.forEach((s, i) => {
    const x = left + (i % 2) * (colW + g), ry = y + Math.floor(i / 2) * (k + g), mid = colW - 2 * k - 2 * g;
    const sign = (/** @type {string} */ glyph) => (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => { rowBackground(c, w, h); centred(c, glyph, w, h, palette.highlight); };
    const less = add(`glove-${s.key}-less`, x, ry, k, k, sign("−"), () => nudge(s, -1));
    // Clicking the value row types an exact value (Ease: picks the next curve).
    const row = add(`glove-${s.key}`, x + k + g, ry, mid, k, (c, w, h) => {
      fitText(c, s.label(), 10, h / 2 + m.TEXT_MIN * .36, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w * .52 });
      fitText(c, shown(s), w - 10, h / 2 + m.BODY * .36, { size: m.BODY, align: "right", color: palette.text, max: w * .44 });
    }, () => typeValue(s, row));
    const more = add(`glove-${s.key}-more`, x + k + g + mid + g, ry, k, k, sign("+"), () => nudge(s, 1));
    rows.push(row); for (const part of [less, row, more]) helpFor.set(part, `${s.help}${s.choice ? " Click to pick the next one." : " Click the value to type it."}`);
  });
  y += stepRows * (k + g);
  helpLine = add("glove-help", left, y, inner, helpH, (c, w, h) => {
    const idle = helpText === IDLE_HELP, size = m.TEXT_MIN, weight = idle ? 400 : 700;
    const lines = wrapLines(c, helpText, w - 16, { size, weight });
    lines.forEach((line, i) => fitText(c, line, w / 2, h / 2 + size * (.36 + (i - (lines.length - 1) / 2) * 1.25),
      { size, weight, align: "center", color: idle ? palette.mutedText : palette.text, max: w - 16 }));
  });
  y += helpH + g;
  const thirdW = (inner - 2 * g) / 3;
  helpFor.set(add("glove-download", left, y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Download JSON", w, h, palette.highlight); }, download), "Save every glove rotation value to glove-rotation-tuning.json.");
  helpFor.set(add("glove-load", left + thirdW + g, y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Load JSON", w, h, palette.highlight); }, loadSettings), "Load values saved with Download JSON, to carry on where you left off.");
  helpFor.set(add("glove-reset", left + 2 * (thirdW + g), y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Reset", w, h, palette.highlight); }, resetValues), "Put every value back to the tuner defaults.");
}
function redrawAll() { for (const it of [...tiles, ...rows, heading]) it?.redraw(); }

// The panel rests see-through so the playfield shows; it turns opaque while the mouse is on it.
const REST_OPACITY = .65;
let panelOpacity = REST_OPACITY;
canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); pointer = { clientX: e.clientX, clientY: e.clientY, x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true });
canvas.addEventListener("pointerleave", () => { pointer = null; });
/** Whether the mouse is on the panel: the span of its controls' on-screen boxes. */
function panelEngaged() {
  if (parts.some((it) => it.target?.hover)) return true;
  if (!pointer) return false;
  const box = panelBox();
  return Boolean(box && pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom);
}
let statesShown = "", linesShown = "", linesAt = 0;
menu.app.on("update", (/** @type {number} */ dt) => {
  const current = session();
  const paused = current.state === 'paused_manual';
  updateTransport({ visible: Boolean(game.hostedFlat && (current.state === 'playing' || paused) && !settingUpCamera), paused,
    positionMs: current.timelinePositionMs, durationMs: game.visualTestDurationMs(), staticNote });
  const want = panelEngaged() ? 1 : REST_OPACITY;
  panelOpacity += (want - panelOpacity) * Math.min(1, dt * 12);
  if (Math.abs(want - panelOpacity) < .005) panelOpacity = want;
  for (const it of parts) it.fade = panelOpacity;
  // One line on the panel explains the control under the mouse.
  const hovered = parts.find((it) => it.target?.hover && helpFor.has(it)), next = hovered ? /** @type {string} */ (helpFor.get(hovered)) : IDLE_HELP;
  if (next !== helpText) { helpText = next; helpLine?.redraw(); }
  // The L/R markers move at once; the "next note" lines refresh at most ten times a second.
  const states = `${handStates.left.state}|${handStates.right.state}`;
  if (states !== statesShown) { statesShown = states; for (const it of tiles) it.redraw(); }
  const now = performance.now(), lines = `${handLine("left")}|${handLine("right")}`;
  if (lines !== linesShown && now - linesAt >= 100) { linesShown = lines; linesAt = now; for (const it of nowRows) it.redraw(); }
});

/** Keep the panel on screen while hosted play moves the camera (integration home-kit framing). */
const inverse = new pc.Quat(), localTmp = new pc.Vec3();
menu.app.on("prerender", () => {
  if (!parts.length) return;
  const ctx = kit.ctx, camera = ctx.camera, layout = kit.layout, aspect = innerWidth / innerHeight;
  const tan = Math.tan(camera.camera.fov * Math.PI / 360) / (camera.camera.horizontalFov ? aspect : 1);
  const scale = 2 * tan / Math.max(layout.height, layout.width / aspect) / ctx.pxAt(1), rotation = camera.getRotation(), eye = camera.getPosition();
  inverse.copy(ctx.cameraRotation).invert();
  for (const part of parts) {
    if (part.alive === false) continue;
    inverse.transformVector(localTmp.sub2(part.base, ctx.cameraPosition), localTmp);
    localTmp.x *= scale; localTmp.y *= scale;
    // The dragged offset, in screen pixels, at this part's depth.
    const perPx = 2 * -localTmp.z * tan / (canvas.clientHeight || innerHeight);
    localTmp.x += flatOffset.x * perPx; localTmp.y -= flatOffset.y * perPx;
    rotation.transformVector(localTmp, localTmp).add(eye);
    part.root.setPosition(localTmp); part.root.setRotation(rotation);
    const size = part.px * scale * (part.layoutScale ?? 1); part.root.setLocalScale(size, size, size);
  }
});
// Drag the grip bar (mouse, pen or touch) to move the panel; the press never reaches the menu's click or drag verbs.
const OFFSET_KEY = "aerobeat.gloveTuningPanelFlatOffset";
const flatOffset = (() => { try { const o = JSON.parse(localStorage.getItem(OFFSET_KEY) ?? "null"); return o && Number.isFinite(o.x) && Number.isFinite(o.y) ? { x: o.x, y: o.y } : { x: 0, y: 0 }; } catch { return { x: 0, y: 0 }; } })();
/** The panel's on-screen box (canvas pixels), from its controls' boxes. */
function panelBox() {
  const screen = menu.hands.targetsOnScreen(), boxes = parts.map((it) => screen[it.id]).filter(Boolean);
  if (!boxes.length) return null;
  return { left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)), top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)) };
}
/** Keep the box (as drawn at offset `from`) inside the window when moved to `to`. */
const clampOffset = (/** @type {{left:number,right:number,top:number,bottom:number}} */ box, /** @type {{x:number,y:number}} */ from, /** @type {{x:number,y:number}} */ to) => {
  const w = canvas.clientWidth, h = canvas.clientHeight, base = { left: box.left - from.x, right: box.right - from.x, top: box.top - from.y, bottom: box.bottom - from.y };
  const fit = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  return { x: fit(to.x, -base.left, w - base.right), y: fit(to.y, -base.top, h - base.bottom) };
};
const saveOffset = () => { try { localStorage.setItem(OFFSET_KEY, JSON.stringify(flatOffset)); } catch { /* session only */ } };
/** @type {{id:number,x:number,y:number,from:{x:number,y:number},box:any}|null} */ let gripDrag = null;
let swallowClick = false;
canvas.style.touchAction = "none";
const onGrip = (/** @type {PointerEvent} */ e) => {
  if (e.target !== canvas) return false;
  if (!grip || (e.pointerType === "mouse" && e.button !== 0)) return false;
  const r = canvas.getBoundingClientRect(), b = menu.hands.targetsOnScreen()[grip.id], x = e.clientX - r.left, y = e.clientY - r.top;
  return Boolean(b && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
};
window.addEventListener("pointerdown", (e) => {
  swallowClick = false;
  if (!onGrip(e)) return;
  e.stopPropagation(); e.preventDefault();
  gripDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { ...flatOffset }, box: panelBox() }; swallowClick = true;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
}, true);
window.addEventListener("pointermove", (e) => {
  if (!gripDrag || e.pointerId !== gripDrag.id) return;
  e.stopPropagation();
  const to = { x: gripDrag.from.x + e.clientX - gripDrag.x, y: gripDrag.from.y + e.clientY - gripDrag.y };
  Object.assign(flatOffset, gripDrag.box ? clampOffset(gripDrag.box, gripDrag.from, to) : to);
}, true);
const endGrip = (/** @type {PointerEvent} */ e) => {
  if (!gripDrag || e.pointerId !== gripDrag.id) return;
  e.stopPropagation(); gripDrag = null; saveOffset();
  try { canvas.releasePointerCapture(e.pointerId); } catch { /* released */ }
};
window.addEventListener("pointerup", endGrip, true);
window.addEventListener("pointercancel", endGrip, true);
// The click that ends a grip drag selects nothing.
window.addEventListener("click", (e) => { if (swallowClick || onGrip(/** @type {PointerEvent} */ (e))) { e.stopPropagation(); e.preventDefault(); swallowClick = false; } }, true);
/** A saved offset from a bigger window is pulled back on screen. */
const keepOnScreen = () => { const box = panelBox(); if (!box || gripDrag) return; const next = clampOffset(box, flatOffset, flatOffset); if (next.x !== flatOffset.x || next.y !== flatOffset.y) { Object.assign(flatOffset, next); saveOffset(); } };
addEventListener("resize", () => { typing?.blur(); setTimeout(keepOnScreen, 300); });
setTimeout(keepOnScreen, 2000);
build();

Object.assign(window, { __glove: { state, values, game, menu, kit, settingsJson, loadSettingsText, applyValues, resetValues, steppers, handStates, flatOffset, panelBox, trace, audioContexts,
  get athlete() { return athlete; }, get source() { return source; }, get parts() { return parts; }, get opacity() { return panelOpacity; }, get help() { return helpText; }, get pointer() { return pointer; },
  get typing() { return typing; }, get overlayShown() { return overlay.style.display !== "none"; }, config: () => game.equipmentConfig, calibration: () => game.getBodyCalibrationSnapshot(),
  part: (/** @type {string} */ name) => parts.find((it) => it.key === name) ?? null } });
// Startup and any later stall heal themselves: a run that is not playing is restarted cleanly (a few tries, then the error stays on
// the status line until a click). A browser that blocks sound until the page is clicked (every reload) gets a prompt instead,
// and the first click or key press starts the song from the top.
const AUTOPLAY_PROMPT = "Click anywhere to start the music (the browser blocks sound until you click).";
let stalledSince = 0, tries = 0, needGesture = false;
const audioStatus = () => game.graph.audio.getStatus();
const startProblem = () => { const a = audioStatus(); return a.autoplayState === "blocked" || a.error?.code === "audio_autoplay_blocked" ? "autoplay" : a.state === "error" ? `Music could not start: ${a.error?.message ?? "audio error"}` : game.lastError?.message ? `Could not start: ${game.lastError.message}` : null; };
setInterval(() => {
  if (busy || document.hidden || game.bodyCalibration?.running) { stalledSince = 0; return; }
  if (game.hostedFlat && session().state === 'paused_manual') {
    stalledSince = 0;
    // Holding the calibration pose can trigger the game's pause gesture immediately after setup.
    if (!staticNote && source === 'webcam' && session().pauseReason === 'tpose' && session().timelinePositionMs < 3000) {
      void run(resumeSong);
    } else if (state.status.startsWith('Playing') || staticNote && state.status.startsWith('Static note')) {
      say('Paused. Select Resume song to continue.');
    }
    return;
  }
  if (staticNote || state.input !== "mouse") { stalledSince = 0; return; }
  const s = session().state, playing = s === "playing" && game.hostedFlat && audioStatus().state === "playing";
  // Chrome may leave resume() pending until a gesture. Tearing down this run
  // strands the pending audio start and blocks the next hosted session.
  if (s === "playing" && audioContexts.some(c => c.state === "suspended")) {
    stalledSince = 0;
    needGesture = false;
    return;
  }
  if (playing || s === "countdown") { stalledSince = 0; tries = 0; return; }
  const problem = startProblem();
  if (problem === "autoplay") { needGesture = true; if (state.status !== AUTOPLAY_PROMPT) say(AUTOPLAY_PROMPT); return; }
  stalledSince ||= performance.now();
  if (performance.now() - stalledSince < 4000) return;
  stalledSince = 0;
  if (tries >= 3) { const text = problem ?? "The song did not start. Click anywhere to try again."; if (state.status !== text) say(text); needGesture = true; return; }
  tries += 1; mark(`watchdog restart ${tries}`);
  void run(async () => { try { await restartPlay(); } catch (error) { console.error(error); say(startProblem() ?? (error instanceof Error ? error.message : String(error))); } });
}, 1000);
// "Click to start" sits over the playfield while the browser holds the sound back.
const overlay = Object.assign(document.createElement("div"), { textContent: "Click to start" });
overlay.style.cssText = "position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);padding:18px 34px;border-radius:18px;background:rgba(4,40,64,.82);color:#fff;font:600 28px system-ui,sans-serif;pointer-events:none;z-index:10;display:none";
document.body.append(overlay);
// Only when the sound is actually held back: blocked or failed, or the run playing for over a second on a still-suspended
// AudioContext. (The game suspends it itself during a count-in or pause; that is not shown.)
let suspendedPlayTicks = 0;
const held = () => {
  if (staticNote) return false;
  const suspended = audioContexts.some((c) => c.state === "suspended");
  suspendedPlayTicks = suspended && session().state === "playing" ? suspendedPlayTicks + 1 : 0;
  return suspended && (audioStatus().autoplayState === "blocked" || audioStatus().state === "error" || suspendedPlayTicks > 4);
};
setInterval(() => { overlay.style.display = held() ? "block" : "none"; }, 250);
/** Inside the click itself: resume a suspended context the game expects to be running (blocked, failed or playing), never one it paused on purpose. */
const resumeAudio = () => { const a = audioStatus().state; if (session().state !== "playing" && a !== "error" && a !== "playing" && audioStatus().autoplayState !== "blocked") return; for (const c of audioContexts) if (c.state === "suspended") void c.resume().catch(() => {}); };
const onGesture = () => {
  if (staticNote) return;
  resumeAudio();
  if (!needGesture || busy) return;
  needGesture = false; tries = 0; mark("gesture restart");
  void run(async () => { try { await restartPlay(); } catch (error) { console.error(error); say(startProblem() ?? (error instanceof Error ? error.message : String(error))); } });
};
addEventListener("pointerdown", onGesture, true); addEventListener("keydown", onGesture, true);
// After the panel exists: the status line says when the song is in, or why it is not.
song.audioReady.then(() => { if (state.status.startsWith("Loading")) say("Song loaded"); }, (error) => say(`The song could not load: ${error instanceof Error ? error.message : String(error)}`));
void playMouse();
