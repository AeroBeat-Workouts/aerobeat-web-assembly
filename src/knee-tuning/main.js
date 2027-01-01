// @ts-check
import "./isolate.js";
import "../index.js";
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import * as primitives from "@aerobeat/theme-frutiger-aqua/primitives";
import { bindMenuTheme, createKit, setTheme, palette, fillPanel, rowBackground, rr, T, fitText, strokeWidth, paintTransitionSign, createTransitionCueTimeline } from "@aerobeat/web-ui/menu-kit";
import { createMenu } from "../menu/index.js";
import { chartPrepMs, defaultKneeStrikeTuning, kneeDifficulties } from "../knee-strike-tuning.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { tapGameplayCoordinator } from "../xr-capture.js";
import { webcamFlowSaberGripSlide } from "../gameplay-equipment-records.js";
import { chartPhases, createTuningSong, loadLoopAudio } from "./song.js";
import { createSimulatedAthlete } from "./hands.js";
import { parseKneeSettingsFile, pickJsonFile } from "./settings-file.js";
import { createTuningCalibrationScreen, cameraFailure } from "../tuning-calibration-screen.js";

/* global __AEROBEAT_THEME_KITS__ */
const LEVEL_NAMES = /** @type {Record<string,string>} */ ({ Easy: "Easy", Normal: "Normal", Hard: "Hard", Expert: "Expert", ExpertPlus: "Expert+" });
const MODES = /** @type {const} */ (["flow", "boxing"]);
const state = { mode: /** @type {"flow"|"boxing"} */ ("flow"), level: "Easy", kneesOnly: false, input: /** @type {"vr"|"ar"|"webcam"|"mouse"} */ ("mouse"), status: "Loading the song from BeatSaver…" };

// ---------------------------------------------------------------------------
// Settings: every mode × difficulty pair keeps its own values.
// ---------------------------------------------------------------------------
const song = createTuningSong({ level: state.level, clearMs: chartPrepMs }, loadLoopAudio());
/** @param {string} level */
const defaultPair = (level) => ({ ringLeadMs: chartPhases.rings, prepMs: chartPhases.prep, slamMs: chartPhases.slam,
  spawnDistanceWorldUnits: Math.round(song.spawnDistanceWorldUnits(level) * 10) / 10, flyInHeightWorldUnits: 50, flyInMs: 1000, speedScale: 1, sizeScale: 1,
  guideStartMs: defaultKneeStrikeTuning.look.guideStartMs, guideCurve: defaultKneeStrikeTuning.look.guideCurve,
  holdDurationMs: defaultKneeStrikeTuning.judge.holdDurationMs, contactToleranceMs: defaultKneeStrikeTuning.judge.contactToleranceMs,
  closeness: defaultKneeStrikeTuning.judge.pathRadius, handSpreadAtKnee: defaultKneeStrikeTuning.judge.handSpreadAtKnee,
  rumbleStrength: defaultKneeStrikeTuning.rumble.strength, rumblePulseMs: defaultKneeStrikeTuning.rumble.pulseMs, rumbleGapMs: defaultKneeStrikeTuning.rumble.gapMs,
  rumbleRange: defaultKneeStrikeTuning.judge.pathRadius });
/** @typedef {ReturnType<typeof defaultPair>} Pair */
/** @type {Record<string, Record<string, Pair>>} */
const pairs = Object.fromEntries(MODES.map((mode) => [mode, Object.fromEntries(kneeDifficulties.map((level) => [level, defaultPair(level)]))]));
const pair = () => pairs[state.mode][state.level];
/** The game's knee tuning for the pair on screen. */
const tuning = () => {
  const p = pair();
  return { timing: Object.fromEntries(kneeDifficulties.map((level) => [level, level === state.level ? { prepMs: p.prepMs, ringLeadMs: p.ringLeadMs } : null])), slamMs: p.slamMs,
    look: { spawnDistanceWorldUnits: p.spawnDistanceWorldUnits, flyInHeightWorldUnits: p.flyInHeightWorldUnits, flyInMs: p.flyInMs, speedScale: p.speedScale, sizeScale: p.sizeScale, guideStartMs: p.guideStartMs, guideCurve: p.guideCurve },
    rumble: { strength: p.rumbleStrength, pulseMs: p.rumblePulseMs, gapMs: p.rumbleGapMs, range: p.rumbleRange },
    judge: { ...defaultKneeStrikeTuning.judge, holdDurationMs: p.holdDurationMs, contactToleranceMs: p.contactToleranceMs,
      pathRadius: p.closeness, acquisitionRadius: p.closeness, terminalRadius: p.closeness, handSpreadAtKnee: p.handSpreadAtKnee } };
};
const settingsJson = () => JSON.stringify({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs }, null, 2);

// ---------------------------------------------------------------------------
// The game, with the song; it plays inside the menu's own scene. Mouse (and VR) feed it simulated
// hands; Webcam feeds it the real camera and pose tracker. The game reads whichever is selected.
// ---------------------------------------------------------------------------
setGameSetupSnapshot({ ...getGameSetupSnapshot(), kneeStrikesEnabled: true });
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
game.serviceGraphFactory = (/** @type {any} */ options) => {
  const base = /** @type {any} */ (createAeroGameServiceGraph(options));
  // Every setting change pauses and resumes the run: on this page the resume's 3-2-1 takes a few milliseconds, not three seconds,
  // so the music never sits frozen in a countdown while changes keep coming.
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ instanceId: base.instanceId, countdownStepMs: 1,
    // The same webcam Flow grip slide as the game's own graph: the saber anchor sits slid along the blade from the wrist.
    flowSaberGripSlide: webcamFlowSaberGripSlide,
    ...(typeof options?.reprojectEquipmentPose === "function" ? { reprojectEquipmentPose: options.reprojectEquipmentPose } : {}) }));
  const graph = { ...base, gameplay };
  const athlete = createSimulatedAthlete({ mode: song.mode, auto: () => "perfect", nowMs: () => graph.audio.getClockSnapshot().positionSeconds * 1000,
    // Simulated hands hold a T-pose whenever the game asks for one (also after Webcam left a restored body behind).
    bounds: () => { const calibration = graph.input.getSnapshot().calibration; return calibration.calibrationId && !["calibrating", "paused_tracking"].includes(graph.gameplay.getSnapshot().session.state) ? calibration.bounds : null; },
    strikes: () => graph.gameplay.getSnapshot().kneeHandSequences ?? [], notes: song.chartFor });
  realMedia = { cv: graph.cv, video: graph.video };
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: live("cv", athlete), video: live("video", athlete) });
};
game.kneeStrikeTuning = tuning();
/** @type {HTMLElement} */ (document.querySelector("#game")).append(game);
await customElements.whenDefined("aero-game");
const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });
// Hosted play uses the menu canvas: keep only the game's HUD above that world.
const hide = document.createElement("style");
hide.textContent = ".menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter,.vr-button{display:none!important}" +
  ":host([data-integration-hosted]){background:transparent!important}:host([data-integration-hosted]) .renderer,:host([data-integration-hosted]) .environment{display:none!important}";
game.shadowRoot?.appendChild(hide);
const showHosted = (/** @type {boolean} */ on) => { document.body.classList.toggle("hosted", on); game.toggleAttribute("data-integration-hosted", on); };

game.setThemeKit(__AEROBEAT_THEME_KITS__[frutigerAqua.id]);
const canvas = document.createElement("canvas");
/** @type {HTMLElement} */ (document.querySelector("#menu")).append(canvas);
const placeholder = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name, songName: name, artist: "", mapper: "", cover: null }] });
const menu = /** @type {any} */ (await createMenu({ pc, canvas, theme: frutigerAqua, content: { playlistOfTheDay: placeholder("Knee tuning"), recommended: [placeholder("a"), placeholder("b"), placeholder("c")] },
  coverUrl: (/** @type {string} */ p) => p, stockUi: false, onXrEntry: () => game.holdContentForXrEntry(), deferProgramLinks: () => false }));
bindMenuTheme(primitives);
setTheme(frutigerAqua.id);
const kit = /** @type {any} */ (createKit(menu, pc));
/** The panel paints last, so the game's VR Score/Combo board (UI layer, depth test off) never covers it when the panel is moved over the lane. */
const panelOnTop = () => {
  const layers = menu.app.scene.layers;
  if (layers.layerList.at(-1) !== kit.uiLayer) { layers.remove(kit.uiLayer); layers.push(kit.uiLayer); }
};
panelOnTop();
const host = () => ({ app: menu.app, camera: menu.context.camera, parent: menu.rig, theme: menu.theme });

// ---------------------------------------------------------------------------
// Play: flat in the menu world, or VR inside the menu's own XR session.
// ---------------------------------------------------------------------------
let work = Promise.resolve();
const say = (/** @type {string} */ text) => { state.status = text; heading?.redraw(); };
let busy = 0;
const run = (/** @type {() => Promise<unknown>} */ task) => { busy += 1; work = work.then(task).then(() => {}, (error) => { console.error(error); say(error instanceof Error ? error.message : String(error)); }).finally(() => { busy -= 1; }); return work; };
const session = () => game.graph.gameplay.getSnapshot().session;
async function ready() { await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail; }
const loadBeat = async () => { await song.audioReady; if (game.graph.audio.getSource()?.id !== `${song.content.getSnapshot().packageId}:audio` || game.graph.audio.getStatus().state === "error") await game.loadSelectedAudio(); };
const xrOn = () => Boolean(menu.xr?.active);
const chosenChart = () => song.variantId(state.mode, state.level, xrOn(), state.kneesOnly);
const pairLabel = () => `${state.mode === "flow" ? "Flow" : "Boxing"} ${LEVEL_NAMES[state.level]}`;
const label = () => `${pairLabel()}${state.kneesOnly ? " (knees only)" : ""}`;
const hostedIdle = async () => { for (let i = 0; i < 100 && (game.hostedVr || game.hostedFlat || game.hostedPlayEnding); i += 1) await new Promise((done) => setTimeout(done, 50)); };
const sleep = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));
/** End the current run, flat or VR (leaving VR pauses it with "xr_exit", so stop that too). */
const leaveHosted = async () => {
  if ((game.hostedVr || game.hostedFlat) && !game.hostedPlayEnding) await game.endHostedPlay("host");
  await hostedIdle();
  if (["countdown", "playing", "paused_manual", "paused_tracking", "calibrating"].includes(session().state)) await game.stop();
  showHosted(false);
};
/** Simulated hands or the real camera; the real camera is let go when leaving Webcam. */
const useSource = (/** @type {"mouse"|"webcam"} */ next) => { if (next === source) return; if (source === "webcam") realMedia?.video.teardownCameraStream?.(); source = next; };

// VR, AR, Webcam and Mouse: the first three run the game's own calibration screen before the loop.
let inputGen = 0;
const ceremony = createTuningCalibrationScreen({ menu, pc, game });
/** The tuning panel steps aside while the calibration screen is up. @param {boolean} on */
let panelHidden = false;
const panelShown = (on) => { panelHidden = !on; for (const it of parts) if (it.target) it.target.disabled = !on; };
/** The game's native calibration on its own setup screen (camera picture or headset prompt, T-pose, progress ring).
 * Resolves true once measured; false when the athlete leaves it (Back, or another input). */
async function calibrate(/** @type {"xr"|"webcam"} */ kind, /** @type {number} */ gen) {
  say(kind === "xr" ? "Calibrate: T-pose and hold the grips on each controller." : "Webcam setup: hold a T-pose to calibrate.");
  let back = false, retry = false, requested = false;
  const actions = { back: () => { back = true; }, retry: () => { retry = true; } };
  ceremony.show(kind, actions); panelShown(false);
  try {
    for (;;) {
      if (gen !== inputGen || back) return false;
      if (retry) { retry = false; requested = false; ceremony.show(kind, actions); }
      // Always measure afresh: an earlier VR or Webcam measurement stays in the game after it stops.
      if (!requested || (!game.bodyCalibration?.running && game.getBodyCalibrationSnapshot().status !== "measured")) {
        requested = true;
        try {
          if (kind === "webcam") game.setWebcamCalibrationCaptureEnabled(true);
          await game.requestBodyCalibration({ source: kind, host: host() });
        } catch (error) {
          console.error(error);
          ceremony.fail(kind === "webcam" ? cameraFailure(error) : `Couldn't start ${menu.xr?.mode === "ar" ? "AR" : "VR"}`);
          while (gen === inputGen && !back && !retry) await sleep(100);
          continue;
        }
        await sleep(100); continue;
      }
      const snapshot = game.getBodyCalibrationSnapshot();
      if (snapshot.source === kind && snapshot.status === "measured" && snapshot.measuredProfile) break;
      await sleep(100);
    }
    // Let "Calibration complete." show for a moment, as the menu's setup does.
    await sleep(700);
  } finally {
    if (kind === "webcam") game.setWebcamCalibrationCaptureEnabled(false);
    ceremony.hide(); panelShown(true);
  }
  if (kind === "xr") await game.cancelBodyCalibration(); // VR keeps the measured body for the run, as the menu's setup does
  say(`${kind === "xr" ? (menu.xr?.mode === "ar" ? "AR" : "VR") : "Webcam"} calibration complete`);
  return true;
}
/** Flat play with the current source (simulated hands or the webcam's measured calibration). */
async function startFlat() {
  await ready(); await loadBeat();
  song.select(chosenChart()); game.kneeStrikeTuning = tuning();
  await game.playInHosted(host(), {}, { purpose: "play" });
  if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); }
  showHosted(true); say(`Playing ${label()} ${source === "webcam" ? "with your webcam" : "with simulated hands"}`);
}
const restartFlat = () => run(async () => { if (xrOn()) return; await leaveHosted(); await startFlat(); });
const playMouse = () => run(async () => { if (xrOn()) return; await leaveHosted(); useSource("mouse"); await startFlat(); });
// Each run remembers the input choice it was started for, so a later choice cancels its calibration.
const playWebcam = (gen = inputGen) => run(async () => {
  if (xrOn() || gen !== inputGen) return;
  await leaveHosted(); useSource("webcam");
  if (await calibrate("webcam", gen)) { await startFlat(); return; }
  // Back on the calibration screen: play on with simulated hands.
  if (gen === inputGen) { inputGen += 1; state.input = "mouse"; redrawAll(); useSource("mouse"); await startFlat(); }
});
async function startVr() {
  await loadBeat(); song.select(chosenChart()); game.kneeStrikeTuning = tuning();
  await game.playInHostedVr(host(), {}, {});
  panelOnTop(); showHosted(true); say(`Playing ${label()} in ${menu.xr?.mode === "ar" ? "AR" : "VR"}`);
}
const playVr = (/** @type {boolean} */ fresh, gen = inputGen) => run(async () => {
  if (!xrOn() || gen !== inputGen) return;
  await leaveHosted(); useSource("mouse"); await loadBeat();
  // A new calibration on the VR tile; the loop's next pass keeps that T-pose.
  if (fresh && !await calibrate("xr", gen)) {
    // Back on the headset calibration screen: leave VR/AR (onChange then plays on with simulated hands).
    if (gen === inputGen) { state.input = "mouse"; redrawAll(); menu.xr.exit().catch(() => {}); }
    return;
  }
  await startVr();
});
/** @type {string[]} */ const trace = [];
const mark = (/** @type {string} */ what) => { trace.push(`${Math.round(performance.now())} ${what} ${session().state}`); if (trace.length > 200) trace.shift(); };
/** A step that never settles must not hold the queue: every later control would wait behind it forever. */
const within = (/** @type {Promise<unknown>} */ step, /** @type {number} */ ms, /** @type {string} */ what) =>
  Promise.race([step, new Promise((_, fail) => setTimeout(() => fail(new Error(`${what} did not finish`)), ms))]);
/** A clean restart of the preview from the start of the loop: end whatever is left, then play again. */
async function restartPlay() {
  say("Restarting the preview…"); mark("restart");
  try { await within(leaveHosted(), 8000, "Stopping the preview"); } catch (error) { console.error(error); }
  try { if (["countdown", "playing", "paused_manual", "paused_tracking"].includes(session().state)) await within(game.stop(), 3000, "Stop"); } catch (error) { console.error(error); }
  await within(xrOn() ? startVr() : startFlat(), 20000, "Restarting the preview");
}
/** After any change the music and strikes must be running: wait out a resume countdown, and restart when they are not playing within 2 s. */
async function ensurePlaying() {
  if (game.bodyCalibration?.running) return;
  for (let i = 0; i < 20 && session().state !== "playing"; i += 1) await sleep(100);
  if (session().state === "playing" && (game.hostedFlat || game.hostedVr)) return;
  mark("not playing after 2 s");
  await restartPlay();
}
/** Apply a setting change; whatever it does, end up playing (falling back to a clean restart). */
const applyThen = (/** @type {() => Promise<unknown>} */ change) => run(async () => {
  try { await within(change(), 6000, "Applying the change"); } catch (error) { console.error(error); }
  await ensurePlaying();
});
/** VR's native request stays on the click's own call stack. */
function chooseInput(/** @type {"vr"|"ar"|"webcam"|"mouse"} */ input) {
  const before = state.input;
  inputGen += 1; state.input = input; redrawAll();
  if (game.bodyCalibration?.running) void game.cancelBodyCalibration().catch(() => {});
  if (input === "vr" || input === "ar") {
    if (xrOn() && menu.xr.mode === input) { void playVr(true); return; }
    // VR <-> AR: end this session first; the next press enters the other one (the browser wants a fresh click).
    if (xrOn()) { say(`Leaving ${menu.xr.mode.toUpperCase()}. Press ${input.toUpperCase()} again to enter it.`); state.input = before; redrawAll(); menu.xr.exit().catch(() => {}); return; }
    if (game.hostedFlat) void game.endHostedPlay("host").catch(() => {});
    menu.xr.enter(input).then(() => playVr(true), (/** @type {Error} */ error) => {
      say(`${input.toUpperCase()}: ${error.message}`); state.input = before; redrawAll(); void (before === "webcam" ? playWebcam() : playMouse());
    });
    return;
  }
  // Leaving VR comes back through onChange, which starts the chosen flat input.
  if (xrOn()) { menu.xr.exit().catch((/** @type {Error} */ error) => say(error.message)); return; }
  void (input === "webcam" ? playWebcam() : playMouse());
}
let wasXr = false;
menu.xr.onChange(() => {
  if (xrOn() === wasXr) return;
  wasXr = xrOn();
  if (!wasXr && (state.input === "vr" || state.input === "ar")) state.input = "mouse";
  build();
  // The head pose is still the flat eye on the first XR frame.
  if (wasXr) setTimeout(() => pose?.home(), 600);
  if (!wasXr) { showHosted(false); setTimeout(() => void (state.input === "webcam" ? playWebcam() : playMouse()), 100); }
});
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  if (event.detail?.reason !== "completed") return;
  // The song loop runs eight times, then starts over from the lead-in (Knees only included, so it never ends).
  // The next pass keeps the calibration: VR keeps its T-pose, Webcam restores its measured body.
  void (xrOn() ? playVr(false) : restartFlat());
});

/** A change made during the 3-2-1 resume countdown waits for it, so quick changes in a row all reach the game. */
const countedIn = async () => { for (let i = 0; i < 100 && session().state === "countdown"; i += 1) await new Promise((done) => setTimeout(done, 100)); };
/** Rebind only strikes that have not begun, through the game's own paused-change path. */
// Quick clicks in a row are one change: the last value is applied once, 250 ms after the burst.
let retimeTimer = 0;
const retime = () => { clearTimeout(retimeTimer); retimeTimer = window.setTimeout(() => void applyThen(async () => {
  await countedIn(); game.kneeStrikeTuning = tuning();
  if (!["playing", "paused_manual"].includes(session().state)) return;
  if (session().state === "playing") await game.pause("manual");
  await game.prepareFutureKneeContent(); game.configureGameplayFromContent(true);
  await game.resume(); game.setMenuOpen(false); say("New timing applies from the next knee strike");
}), 250); };
/** Mode, level or Song/Knees only changed: swap to that chart through the game's own paused variant change. */
const switchChart = () => applyThen(async () => {
  await countedIn();
  song.update({ level: state.level }); game.kneeStrikeTuning = tuning();
  // Not playing (stopped, ended or stuck): ensurePlaying restarts on the new chart.
  if (!["playing", "paused_manual"].includes(session().state)) { song.select(chosenChart()); return; }
  if (session().state === "playing") await game.pause("manual");
  await game.selectVariant(chosenChart()); await game.resume(); game.setMenuOpen(false); say(`Now playing ${label()}`);
});
const relook = () => { game.kneeStrikeTuning = tuning(); void applyThen(async () => {}); };
/** Reset: the pair on screen back to its defaults, then a clean restart. */
const resetPair = () => { pairs[state.mode][state.level] = defaultPair(state.level); for (const row of rows) row.redraw(); void run(async () => {
  try { await restartPlay(); } catch (error) { console.error(error); say(error instanceof Error ? error.message : String(error)); }
  say(`${pairLabel()} reset to defaults`);
}); };

function download() {
  const url = URL.createObjectURL(new Blob([settingsJson()], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "knee-strike-tuning.json" });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say("Downloaded knee-strike-tuning.json");
}
/** Load JSON: every mode and difficulty takes the file's values (still editable), then the preview restarts. A bad file changes nothing. */
async function loadSettingsText(/** @type {string} */ text) {
  const ranges = Object.fromEntries(steppers.map((s) => [s.key, { min: s.min, max: s.max }]));
  // Files saved before the rumble settings existed load with the default rumble.
  const base = defaultPair(state.level), optional = { rumbleStrength: base.rumbleStrength, rumblePulseMs: base.rumblePulseMs, rumbleGapMs: base.rumbleGapMs, rumbleRange: base.rumbleRange };
  const result = parseKneeSettingsFile(text, { modes: MODES, levels: kneeDifficulties, ranges, optional });
  if (!result.ok) { say(result.message); return false; }
  for (const mode of MODES) for (const level of kneeDifficulties) Object.assign(pairs[mode][level], result.pairs[mode][level]);
  for (const row of rows) row.redraw();
  await run(async () => { try { await restartPlay(); } catch (error) { console.error(error); } say("Loaded knee-strike-tuning settings for every mode and difficulty"); });
  return true;
}
const loadSettings = () => { void pickJsonFile().then((text) => { if (text !== null) void loadSettingsText(text); }); };

// ---------------------------------------------------------------------------
// The panel: one world-space menu-kit panel.
// ---------------------------------------------------------------------------
/** @typedef {{label:string,key:keyof Pair,help:string,step:number,min:number,max:number,unit:string,digits?:number,apply:()=>unknown,set?:(p:Pair,v:number)=>void}} Stepper */
/** @type {Stepper[]} */
const steppers = [
  { label: "Ring lead", key: "ringLeadMs", help: "How long before the strike your hands should be in the rings.", step: 100, min: 700, max: 5000, unit: "ms", apply: retime,
    set: (p, v) => { p.ringLeadMs = Math.max(v, p.slamMs + 100); p.prepMs = Math.max(p.prepMs, p.ringLeadMs + 100); } },
  { label: "Prep", key: "prepMs", help: "How long before the strike you start lifting your hands to the rings.", step: 100, min: 1200, max: 6000, unit: "ms", apply: retime,
    set: (p, v) => { p.prepMs = Math.max(v, p.slamMs + 200); p.ringLeadMs = Math.min(p.ringLeadMs, p.prepMs - 100); } },
  { label: "Spawn distance", key: "spawnDistanceWorldUnits", help: "How far away the knee target first appears.", step: 1, min: 3, max: 72, unit: "", digits: 1, apply: relook },
  { label: "Fly-in height", key: "flyInHeightWorldUnits", help: "How high up the target drops in from.", step: 1, min: 0, max: 50, unit: "", apply: relook },
  { label: "Fly-in time", key: "flyInMs", help: "How long the target takes to drop in.", step: 100, min: 100, max: 3000, unit: "ms", apply: relook },
  { label: "Speed", key: "speedScale", help: "How fast the target moves toward you.", step: .1, min: .3, max: 3, unit: "×", digits: 1, apply: relook },
  { label: "Size", key: "sizeScale", help: "How big the knee target looks.", step: .1, min: .4, max: 2.5, unit: "×", digits: 1, apply: relook },
  { label: "Guide start", key: "guideStartMs", help: "How long before the strike the guide dots leave the ring centres and slam down to the knee. They never leave before the slam starts.", step: 100, min: 200, max: 4000, unit: "ms", apply: relook },
  { label: "Guide curve", key: "guideCurve", help: "How the guide dots move during the slam: 1 is steady; higher keeps them by the rings, then drops them fast onto the knee at the last moment.", step: .1, min: .3, max: 4, unit: "", digits: 1, apply: relook },
  { label: "Ring hold", key: "holdDurationMs", help: "How long your hands must rest in the rings.", step: 10, min: 10, max: 400, unit: "ms", apply: retime },
  { label: "Slam time", key: "slamMs", help: "How long before the strike your hands start coming down.", step: 50, min: 200, max: 1200, unit: "ms", apply: retime,
    set: (p, v) => { p.slamMs = Math.min(v, p.ringLeadMs - 100); } },
  { label: "Hit window", key: "contactToleranceMs", help: "How far off the beat the strike can be and still count.", step: 10, min: 40, max: 300, unit: "ms", apply: retime },
  { label: "Closeness", key: "closeness", help: "How close your hands must stay to the rings and the path down.", step: .02, min: .1, max: .8, unit: "", digits: 2, apply: retime },
  { label: "Rumble strength", key: "rumbleStrength", help: "VR only: how strongly each controller buzzes while its ring stays near its guide dots. 0 turns it off.", step: .05, min: 0, max: 1, unit: "", digits: 2, apply: relook },
  { label: "Rumble pulse", key: "rumblePulseMs", help: "VR only: how long each buzz lasts.", step: 10, min: 10, max: 300, unit: "ms", apply: relook },
  { label: "Rumble gap", key: "rumbleGapMs", help: "VR only: how often the buzz repeats while your ring stays near the dots.", step: 10, min: 20, max: 500, unit: "ms", apply: relook },
  { label: "Rumble range", key: "rumbleRange", help: "VR only: how near your ring must stay to its guide dots to buzz.", step: .02, min: .04, max: .8, unit: "", digits: 2, apply: relook },
  { label: "Hand gap", key: "handSpreadAtKnee", help: "How far apart your hands end up at the knee.", step: .02, min: 0, max: .5, unit: "", digits: 2, apply: retime }
];
/** @param {Stepper} s */
const shown = (s) => `${pair()[s.key].toFixed(s.digits ?? 0)}${s.unit ? (s.unit === "×" ? "×" : ` ${s.unit}`) : ""}`;
/** @param {Stepper} s @param {number} sign */
function nudge(s, sign) {
  const p = pair(), v = Math.round((p[s.key] + sign * s.step) * 1000) / 1000, clamped = Math.max(s.min, Math.min(s.max, v));
  if (s.set) s.set(p, clamped); else p[s.key] = clamped;
  for (const row of rows) row.redraw();
  void s.apply();
}

const PLAYS = /** @type {const} */ ([[false, "Song", "Play the song with its notes and knee strikes."], [true, "Knees only", "Only knee strikes, over and over, to the same song."]]);
const INPUTS = /** @type {const} */ ([["vr", "VR", "Play in the headset. Hold a T-pose to calibrate first."], ["ar", "AR", "Play in the headset with your room around you. Hold a T-pose to calibrate first."],
  ["webcam", "Webcam", "Play with your camera. Hold a T-pose to calibrate first."], ["mouse", "Mouse", "Play on screen with simulated hands, no calibration."]]);
const IDLE_HELP = "Point at a setting to see what it does.";
/** @type {Map<any,string>} */ let helpFor = new Map();
let helpText = IDLE_HELP;

const modeDurations = createTransitionCueTimeline([]).durations;
/** Copied from the playlist preview (web-ui preview-mode-icons.js). */
function drawPreviewModeIcon(/** @type {CanvasRenderingContext2D} */ g, /** @type {string} */ kind, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ size, /** @type {number} */ phase, /** @type {number} */ strokeMin) {
  g.save();
  g.translate(cx, cy + size * .1);
  g.scale(size / 7, -size / 7);
  paintTransitionSign(g, kind, phase, "aqua", modeDurations.boxing, false, strokeMin * 7 / size, "#fff");
  g.restore();
}

// In VR the panel floats beside the lane, facing the eyes; its pose relative to the head is saved.
const POSE_KEY = "aerobeat.kneeTuningPanelPose", DEFAULT_POSE = { right: .45, up: -.15, ahead: .55 };
const REACH_MIN = .2, REACH_MAX = 1.4, AHEAD_MIN = .1, VR_DEPTH = .6, FLAT_SCALE = .72;
/** @type {any[]} */ let parts = [];
/** @type {any[]} */ let rows = [];
/** @type {any[]} */ let tiles = [];
/** @type {any} */ let heading = null;
/** @type {any} */ let helpLine = null;
/** @type {any} */ let pose = null;
/** @type {any} */ let grip = null;
/** @type {(() => void) | null} */ let offGrab = null;

function build() {
  for (const it of parts) kit.remove(it);
  pose?.release(); offGrab?.(); offGrab = null; pose = null;
  parts = []; rows = []; tiles = []; helpFor = new Map(); grip = null;
  const m = kit.metrics, vr = m.id === "vr", k = m.TARGET_MIN, g = Math.round(m.TARGET_GAP / 2), pad = m.TARGET_GAP;
  const colW = Math.round(k * 7.2), W = 2 * colW + g + 2 * pad, headH = Math.round(m.BODY * 1.4 + m.TEXT_MIN * 1.5);
  const helpH = Math.round(m.TEXT_MIN * 1.8), gripH = vr ? 0 : Math.round(k * .5), stepRows = Math.ceil(steppers.length / 2), H = (5 + stepRows) * k + (6 + stepRows) * g + headH + helpH + 2 * pad + (gripH ? gripH + g : 0);
  const layout = kit.layout, cx = vr ? 800 : 800 + layout.width / 2 - 24 - W * FLAT_SCALE / 2, cy = 500, f = vr ? 1 : FLAT_SCALE;
  const depth = vr ? VR_DEPTH : 1.8, left = -W / 2 + pad, top = -H / 2 + pad, inner = W - 2 * pad;
  /** @param {string} name @param {number} x @param {number} y @param {number} w @param {number} h @param {(g:CanvasRenderingContext2D,w:number,h:number,it:any)=>void} draw @param {((it:any)=>void)} [onSelect] */
  const add = (name, x, y, w, h, draw, onSelect) => {
    const it = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name, depth, order: onSelect ? 902 : 901, x: cx + (x + w / 2) * f, y: cy + (y + h / 2) * f, w, h, draw, onSelect });
    it.layoutScale = f; it.root?.tags?.add("ray-overlay"); if (panelHidden && it.target) it.target.disabled = true; parts.push(it); return it;
  };
  const centred = (/** @type {CanvasRenderingContext2D} */ c, /** @type {string} */ s, /** @type {number} */ w, /** @type {number} */ h, color = palette.text) => fitText(c, s, w / 2, h / 2 + m.BODY * .36, { size: m.BODY, align: "center", max: w - 16, color });
  const bg = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name: "knee-panel", depth, order: 900, x: cx, y: cy, w: W, h: H, draw: (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => fillPanel(c, w, h, 24) });
  bg.layoutScale = f; parts.unshift(bg);
  let y = top;
  // Flat: a grip bar along the top; press and drag it to move the whole panel.
  if (gripH) {
    grip = add("knee-grip", left, y, inner, gripH, (c, w, h) => {
      rowBackground(c, w, h); c.fillStyle = palette.mutedText;
      for (const dy of [-.18, .18]) rr(c, w / 2 - 60, h / 2 + dy * h - 2, 120, 4, 2), c.fill();
    }, () => {});
    helpFor.set(grip, "Drag this bar to move the panel.");
    y += gripH + g;
  }
  // How to play: VR, AR or Webcam (each calibrates first), or Mouse (simulated hands, no calibration).
  const inputW = (inner - (INPUTS.length - 1) * g) / INPUTS.length;
  INPUTS.forEach(([input, name, help], i) => {
    const tile = add(`knee-input-${input}`, left + i * (inputW + g), y, inputW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, name, w, h, state.input === input ? palette.highlight : palette.text);
      if (state.input === input) { c.fillStyle = palette.highlight; c.fillRect(12, h - m.STROKE_MIN, w - 24, m.STROKE_MIN); }
    }, () => chooseInput(input));
    tiles.push(tile); helpFor.set(tile, help);
  });
  y += k + g;
  // Song, or an endless loop of knee strikes only.
  const playW = (inner - g) / 2;
  PLAYS.forEach(([knees, name, help], i) => {
    const tile = add(`knee-play-${knees ? "knees" : "song"}`, left + i * (playW + g), y, playW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, name, w, h, state.kneesOnly === knees ? palette.highlight : palette.text);
      if (state.kneesOnly === knees) { c.fillStyle = palette.highlight; c.fillRect(12, h - m.STROKE_MIN, w - 24, m.STROKE_MIN); }
    }, () => { if (state.kneesOnly === knees) return; state.kneesOnly = knees; redrawAll(); void switchChart(); });
    tiles.push(tile); helpFor.set(tile, help);
  });
  y += k + g;
  // Mode tiles beside the difficulty choices, as on the playlist preview.
  const modeW = Math.round(k * 3.2), diffX = left + modeW + g, diffW = inner - modeW - g, cellW = (diffW - 2 * g) / 3;
  MODES.forEach((mode, i) => {
    const help = mode === "flow" ? "Play Flow: swing through the notes." : "Play Boxing: punch the targets.";
    tiles.push(add(`knee-mode-${mode}`, left, y + i * (k + g), modeW, k, (c, w, h) => {
      const r = Math.min(28, h / 2); rr(c, 0, 0, w, h, r); c.fillStyle = "#0B4566"; c.fill();
      if (state.mode === mode) { const line = strokeWidth(3, m); rr(c, line / 2, line / 2, w - line, h - line, r); c.strokeStyle = palette.highlight; c.lineWidth = line; c.stroke(); }
      const art = h * .62; drawPreviewModeIcon(c, mode, 12 + art / 2, h / 2, art, 1, m.STROKE_MIN);
      T(c, mode === "flow" ? "Flow" : "Boxing", 24 + art, h / 2 + m.BODY * .36, { size: m.BODY, color: "#FFFFFF", max: w - art - 32 });
    }, () => { if (state.mode === mode) return; state.mode = mode; redrawAll(); void switchChart(); }));
    helpFor.set(tiles.at(-1), help);
  });
  kneeDifficulties.forEach((level, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    tiles.push(add(`knee-level-${level}`, diffX + col * (cellW + g), y + row * (k + g), cellW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, LEVEL_NAMES[level], w, h, state.level === level ? palette.highlight : palette.text);
      if (state.level === level) { c.fillStyle = palette.highlight; c.fillRect(12, h - m.STROKE_MIN, w - 24, m.STROKE_MIN); }
    }, () => { if (state.level === level) return; state.level = level; redrawAll(); void switchChart(); }));
    helpFor.set(tiles.at(-1), "Pick a difficulty. Each one keeps its own settings.");
  });
  y += 2 * k + 2 * g;
  heading = add("knee-heading", left, y, inner, headH, (c, w) => {
    T(c, `${pairLabel()} knee settings`, 8, m.BODY * 1.05, { size: m.BODY, color: palette.text, max: w - 16 });
    T(c, state.status, 8, m.BODY * 1.4 + m.TEXT_MIN * 1.05, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 16 });
  });
  y += headH + g;
  steppers.forEach((s, i) => {
    const x = left + (i % 2) * (colW + g), ry = y + Math.floor(i / 2) * (k + g), mid = colW - 2 * k - 2 * g;
    const sign = (/** @type {string} */ glyph) => (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => { rowBackground(c, w, h); centred(c, glyph, w, h, palette.highlight); };
    const less = add(`knee-${s.key}-less`, x, ry, k, k, sign("−"), () => nudge(s, -1));
    // The value row is a hover target too, so pointing anywhere on a setting explains it.
    const row = add(`knee-${s.key}`, x + k + g, ry, mid, k, (c, w, h) => {
      fitText(c, s.label, 10, h / 2 + m.TEXT_MIN * .36, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w * .52 });
      fitText(c, shown(s), w - 10, h / 2 + m.BODY * .36, { size: m.BODY, align: "right", color: palette.text, max: w * .44 });
    }, () => {});
    const more = add(`knee-${s.key}-more`, x + k + g + mid + g, ry, k, k, sign("+"), () => nudge(s, 1));
    rows.push(row); for (const part of [less, row, more]) helpFor.set(part, s.help);
  });
  y += stepRows * k + stepRows * g;
  helpLine = add("knee-help", left, y, inner, helpH, (c, w, h) => fitText(c, helpText, w / 2, h / 2 + m.TEXT_MIN * .36,
    { size: m.TEXT_MIN, weight: helpText === IDLE_HELP ? 400 : 700, align: "center", color: helpText === IDLE_HELP ? palette.mutedText : palette.text, max: w - 16 }));
  y += helpH + g;
  const thirdW = (inner - 2 * g) / 3;
  helpFor.set(add("knee-download", left, y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Download JSON", w, h, palette.highlight); }, download), "Save every setting to a file.");
  helpFor.set(add("knee-load", left + thirdW + g, y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Load JSON", w, h, palette.highlight); }, loadSettings), "Load settings saved with Download JSON, to carry on where you left off.");
  helpFor.set(add("knee-reset", left + 2 * (thirdW + g), y, thirdW, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Reset", w, h, palette.highlight); }, resetPair),
    "Put this mode and difficulty back to its defaults and restart the preview.");
  if (vr) {
    pose = worldPose(parts, cx, cy, W, H, depth);
    offGrab = menu.xr.onGrab((/** @type {any} */ o, /** @type {any} */ d, /** @type {unknown} */ source) => pose.grab(o, d, source));
  }
}
function redrawAll() { for (const it of [...tiles, ...rows, heading]) it?.redraw(); }

/** Rotation that turns the panel face (+z) toward the eyes from centre c: heading, then tilt (quest-keyboard.js). */
function faceEyes(/** @type {any} */ c, /** @type {any} */ head) {
  const v = head.clone().sub(c);
  const yaw = Math.atan2(v.x, v.z) * 180 / Math.PI, tilt = Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180 / Math.PI;
  return new pc.Quat().mul2(new pc.Quat().setFromEulerAngles(0, yaw, 0), new pc.Quat().setFromEulerAngles(-tilt, 0, 0));
}
/** The saved head-relative offset {right, up, ahead} (metres), or null when absent or out of reach. */
function readPose() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(POSE_KEY) ?? "null"); } catch { return null; }
  if (!p || ![p.right, p.up, p.ahead].every(Number.isFinite)) return null;
  const reach = Math.hypot(p.right, p.up, p.ahead);
  return reach >= REACH_MIN && reach <= REACH_MAX && p.ahead >= AHEAD_MIN ? { right: p.right, up: p.up, ahead: p.ahead } : null;
}
/** Pose every part rigidly around one centre near the real head; a grip drag moves it (quest-keyboard.js worldPose). */
function worldPose(/** @type {any[]} */ list, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ slabW, /** @type {number} */ slabH, /** @type {number} */ depth) {
  const ctx = kit.ctx;
  const headNow = () => ctx.headPosition ?? ctx.cameraPosition ?? ctx.camera.getPosition();
  const headingNow = () => {
    const f = ctx.camera.forward ?? new pc.Vec3(0, 0, -1);
    const r = Math.hypot(f.x, f.z) > 1e-6 ? Math.atan2(-f.x, -f.z) : 0;
    return { ahead: new pc.Vec3(-Math.sin(r), 0, -Math.cos(r)), right: new pc.Vec3(Math.cos(r), 0, -Math.sin(r)) };
  };
  const s = ctx.pxAt(depth);
  // Controls sit 1 mm proud of the panel.
  const local = list.map((part, i) => new pc.Vec3((part.x - cx) * s, -(part.y - cy) * s, i ? .001 : 0));
  const half = { x: slabW * s / 2, y: slabH * s / 2 };
  let centre = new pc.Vec3(), rotation = new pc.Quat();
  function place(/** @type {any} */ c) {
    centre = c; rotation = faceEyes(c, headNow());
    const offset = new pc.Vec3();
    list.forEach((part, i) => {
      rotation.transformVector(local[i], offset);
      part.base = centre.clone().add(offset);
      part.root.setPosition(part.base); part.root.setRotation(rotation);
    });
  }
  const at = (/** @type {{right:number,up:number,ahead:number}} */ offset) => {
    const head = headNow(), h = headingNow();
    return head.clone().add(h.right.clone().mulScalar(offset.right)).add(h.ahead.clone().mulScalar(offset.ahead)).add(new pc.Vec3(0, offset.up, 0));
  };
  place(at(readPose() ?? DEFAULT_POSE));
  /** Where a ray meets the panel face: distance t along it and the point p in panel space, or null. */
  const meet = (/** @type {any} */ o, /** @type {any} */ d) => {
    const n = rotation.transformVector(new pc.Vec3(0, 0, 1), new pc.Vec3()), dn = d.dot(n);
    if (Math.abs(dn) < 1e-6) return null;
    const t = centre.clone().sub(o).dot(n) / dn;
    if (!(t > 0)) return null;
    const p = rotation.clone().invert().transformVector(d.clone().mulScalar(t).add(o).sub(centre), new pc.Vec3());
    return Math.abs(p.x) > half.x || Math.abs(p.y) > half.y ? null : { t, p };
  };
  /** @type {{source:unknown,distance:number,hold:any}|null} */ let drag = null;
  const api = {
    /** Back to the saved (or default) place beside the real head, once tracking has settled. */
    home() { if (!drag) place(at(readPose() ?? DEFAULT_POSE)); },
    get source() { return drag?.source; },
    get centre() { return centre; },
    get dragging() { return Boolean(drag); },
    /** A squeeze whose ray meets the panel grabs it at that point. */
    grab(/** @type {any} */ o, /** @type {any} */ d, /** @type {unknown} */ source) {
      if (drag || list.every((part) => part.alive === false)) return false;
      const hit = meet(o, d);
      if (!hit) return false;
      drag = { source, distance: hit.t, hold: new pc.Vec3(hit.p.x, hit.p.y, 0) };
      return true;
    },
    /** Whether a ray meets the panel face. */
    hits(/** @type {any} */ o, /** @type {any} */ d) { return meet(o, d) !== null; },
    /** While the grip is held the grabbed point stays on the ray; the panel keeps facing the eyes. */
    follow(/** @type {any} */ ray) {
      if (!drag) return;
      if (!ray?.squeezing) { api.release(); return; }
      const point = ray.d.clone().mulScalar(drag.distance).add(ray.o);
      const turn = faceEyes(point, headNow());
      place(point.sub(turn.transformVector(drag.hold, new pc.Vec3())));
    },
    /** Ends a grab and saves the pose relative to the head, when it is in reach. */
    release() {
      if (!drag) return;
      drag = null;
      const head = headNow(), h = headingNow(), v = centre.clone().sub(head);
      const offset = { right: v.dot(h.right), up: v.y, ahead: v.dot(h.ahead) };
      const reach = Math.hypot(offset.right, offset.up, offset.ahead);
      if (reach < REACH_MIN || reach > REACH_MAX || offset.ahead < AHEAD_MIN) return;
      try { localStorage.setItem(POSE_KEY, JSON.stringify(offset)); } catch { /* storage unavailable: keep the session pose only */ }
    }
  };
  return api;
}
menu.app.on("update", () => { if (pose) pose.follow(menu.xr.ray?.(pose.source)); });

// The panel rests see-through so the playfield shows; it turns opaque while the mouse or a VR ray is on it, or a grip holds it.
const REST_OPACITY = .65;
let panelOpacity = REST_OPACITY;
/** @type {{x:number,y:number}|null} */ let pointer = null;
canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true });
canvas.addEventListener("pointerleave", () => { pointer = null; });
function panelEngaged() {
  if (parts.some((it) => it.target?.hover)) return true;
  if (xrOn()) return Boolean(pose && (pose.dragging || menu.app.xr.input.inputSources.some((/** @type {any} */ source) => { const ray = menu.xr.ray(source); return ray && pose.hits(ray.o, ray.d); })));
  if (!pointer) return false;
  // Flat: the panel's screen box is the span of its controls' on-screen boxes.
  const screen = menu.hands.targetsOnScreen(), boxes = parts.map((it) => screen[it.id]).filter(Boolean);
  return boxes.length > 0 && pointer.x >= Math.min(...boxes.map((b) => b.left)) && pointer.x <= Math.max(...boxes.map((b) => b.right))
    && pointer.y >= Math.min(...boxes.map((b) => b.top)) && pointer.y <= Math.max(...boxes.map((b) => b.bottom));
}
menu.app.on("update", (/** @type {number} */ dt) => {
  const want = panelHidden ? 0 : panelEngaged() ? 1 : REST_OPACITY;
  panelOpacity += (want - panelOpacity) * Math.min(1, dt * 12);
  if (Math.abs(want - panelOpacity) < .005) panelOpacity = want;
  for (const it of parts) { it.fade = panelOpacity; if (it.root) it.root.enabled = panelOpacity > .01; }
  // One line on the panel explains the setting under the mouse or the VR ray.
  const hovered = parts.find((it) => it.target?.hover && helpFor.has(it)), next = hovered ? /** @type {string} */ (helpFor.get(hovered)) : IDLE_HELP;
  if (next !== helpText) { helpText = next; helpLine?.redraw(); }
});

/** Flat: keep the panel on screen while hosted play moves the camera (integration home-kit framing). */
const inverse = new pc.Quat(), localTmp = new pc.Vec3();
menu.app.on("prerender", () => {
  if (xrOn() || !parts.length) return;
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
// Flat: drag the grip bar (mouse, pen or touch) to move the panel; the press never reaches the menu's click or drag verbs.
const OFFSET_KEY = "aerobeat.kneeTuningPanelFlatOffset";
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
  if (xrOn() || !grip || (e.pointerType === "mouse" && e.button !== 0)) return false;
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
const keepOnScreen = () => { const box = panelBox(); if (!box || xrOn() || gripDrag) return; const next = clampOffset(box, flatOffset, flatOffset); if (next.x !== flatOffset.x || next.y !== flatOffset.y) { Object.assign(flatOffset, next); saveOffset(); } };
addEventListener("resize", () => setTimeout(keepOnScreen, 300));
setTimeout(keepOnScreen, 2000);
build();

Object.assign(window, { __knee: { state, pairs, pair, game, menu, kit, get pose() { return pose; }, get parts() { return parts; }, get opacity() { return panelOpacity; }, get help() { return helpText; }, flatOffset, panelBox, trace, audioContexts, get overlayShown() { return overlay.style.display !== "none"; }, get source() { return source; }, get ceremony() { return ceremony.shown; }, calibration: () => game.getBodyCalibrationSnapshot(), settingsJson, loadSettingsText,
  part: (/** @type {string} */ name) => parts.find((it) => it.key === name) ?? null } });
// Startup and any later stall heal themselves: a run that is not playing is restarted cleanly (a few tries, then the error stays on
// the status line until a click). A browser that blocks sound until the page is clicked (every reload) gets a prompt instead,
// and the first click or key press starts the song from the top of the loop.
const AUTOPLAY_PROMPT = "Click anywhere to start the music (the browser blocks sound until you click).";
let stalledSince = 0, tries = 0, needGesture = false;
const audioStatus = () => game.graph.audio.getStatus();
// Chrome's autoplay rule: before the first click the AudioContext stays suspended and the audio service only reports "paused"
// (autoplayState "unknown"), so a suspended context with no user activation yet is the same as blocked (Derrick Dec 29, 2jigl).
const noGestureYet = () => navigator.userActivation ? !navigator.userActivation.hasBeenActive : false;
const heldByBrowser = () => noGestureYet() && audioContexts.some((c) => c.state === "suspended");
const startProblem = () => { const a = audioStatus(); return a.autoplayState === "blocked" || a.error?.code === "audio_autoplay_blocked" || heldByBrowser() ? "autoplay" : a.state === "error" ? `Music could not start: ${a.error?.message ?? "audio error"}` : game.lastError?.message ? `Could not start: ${game.lastError.message}` : null; };
setInterval(() => {
  // Webcam: the game pauses when the athlete holds a T-pose (its Pause gesture), but this page has no Pause screen to resume
  // from, so the run sat frozen. Play on instead (the pose must be released before it can pause again).
  if (!busy && !xrOn() && game.hostedFlat && session().state === "paused_manual" && session().pauseReason === "tpose") {
    mark("tpose pause resumed"); void run(async () => { if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); } }); return;
  }
  if (busy || xrOn() || state.input !== "mouse" || game.bodyCalibration?.running) { stalledSince = 0; return; }
  const s = session().state, playing = s === "playing" && game.hostedFlat && audioStatus().state === "playing";
  if (playing || s === "countdown") { stalledSince = 0; tries = 0; return; }
  // Sound held back before the first click while the run itself is playing: no restart, the click just resumes the context.
  if (heldByBrowser() && s === "playing") { stalledSince = 0; if (state.status !== AUTOPLAY_PROMPT) say(AUTOPLAY_PROMPT); return; }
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
  const suspended = audioContexts.some((c) => c.state === "suspended");
  suspendedPlayTicks = suspended && session().state === "playing" ? suspendedPlayTicks + 1 : 0;
  return suspended && (heldByBrowser() || audioStatus().autoplayState === "blocked" || audioStatus().state === "error" || suspendedPlayTicks > 4);
};
setInterval(() => { overlay.style.display = held() && !xrOn() ? "block" : "none"; }, 250);
/** Inside the click itself: resume a suspended context the game expects to be running (blocked, failed or playing), never one it paused on purpose. */
const resumeAudio = () => { const a = audioStatus().state; if (a !== "error" && a !== "playing" && audioStatus().autoplayState !== "blocked" && !needGesture && session().state !== "playing") return; for (const c of audioContexts) if (c.state === "suspended") void c.resume().catch(() => {}); };
const onGesture = () => {
  resumeAudio();
  // The run is still going (only the sound was held back): resuming is enough; a restart would end it and hide the playfield.
  if (["playing", "countdown", "calibrating"].includes(session().state) && game.hostedFlat) { needGesture = false; tries = 0; mark("gesture resume"); if (state.status === AUTOPLAY_PROMPT) say(`Playing ${label()} ${source === "webcam" ? "with your webcam" : "with simulated hands"}`); return; }
  if (!needGesture || busy) return;
  needGesture = false; tries = 0; mark("gesture restart");
  void run(async () => { try { await restartPlay(); } catch (error) { console.error(error); say(startProblem() ?? (error instanceof Error ? error.message : String(error))); } });
};
addEventListener("pointerdown", onGesture, true); addEventListener("keydown", onGesture, true);
void playMouse();
