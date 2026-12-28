// @ts-check
// Equipment swap transition tester (aerobeat-web-assembly-tfu67). The real game plays a generated beat inside
// the real menu world with the real Flow sabers or Boxing gloves. Swap (or Auto swap) changes mode through the
// game's own paused chart change, at once; one of three transitions is drawn over the game's equipment while it
// happens (animator.js, presentation only). The game's own pause/resume makes its 3-2-1 countdown flash during
// each swap (shortened here to a few milliseconds); that is the game, not the transition. Mouse: one hand follows the mouse (simulated webcam landmarks).
// Webcam: the real camera with the game's T-pose calibration. VR: hosted VR play in the menu's XR session.
import "./isolate.js";
import "../index.js";
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import * as primitives from "@aerobeat/theme-frutiger-aqua/primitives";
import { bindMenuTheme, createKit, setTheme, palette, fillPanel, rowBackground, rr, T, fitText } from "@aerobeat/web-ui/menu-kit";
import { createMenu } from "../menu/index.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { tapGameplayCoordinator } from "../xr-capture.js";
import { createSwapSong, songMs } from "./song.js";
import { createMouseAthlete } from "./hands.js";
import { createSwapAnimator } from "./animator.js";
import { SWAP_ANIMATIONS, SWAP_ANIMATION_NAMES, SWAP_RANGES, defaultSwapSettings, parseSwapSettingsFile, pickJsonFile, swapSettingsJson } from "./settings-file.js";

/* global __AEROBEAT_THEME_KITS__ */
const MODE_NAMES = { flow: "Flow sabers", boxing: "Boxing gloves" };
const ANIMATION_HELP = /** @type {Record<string,string>} */ ({ retract: "The blade slides into the hilt and the hilt shrinks into the hand; the glove grows from the fist, and back.",
  glow: "The old equipment flashes bright and fades; the new one fades in from a flash.", spin: "The old equipment scales out with a slight spin; the new one scales in." });
const state = { input: /** @type {"vr"|"webcam"|"mouse"} */ ("mouse"), status: "Starting…", swaps: 0, lastSwapMs: 0 };
const settings = defaultSwapSettings();
const settingsJson = () => swapSettingsJson(settings);

// ---------------------------------------------------------------------------
// The game, with the generated beat; it plays inside the menu's own scene. Mouse (and VR) feed it a simulated
// body (VR then uses the controllers); Webcam feeds it the real camera and pose tracker.
// ---------------------------------------------------------------------------
setGameSetupSnapshot({ ...getGameSetupSnapshot(), kneeStrikesEnabled: false });
const song = createSwapSong();
/** @type {AudioContext[]} */ const audioContexts = [];
if (typeof globalThis.AudioContext === "function") globalThis.AudioContext = new Proxy(globalThis.AudioContext, { construct(target, args, next) { const context = Reflect.construct(target, args, next); audioContexts.push(context); return context; } });
// Quest Browser suspends the page's AudioContext when an immersive session starts (Meta, W3C Immersive Web minutes,
// 2024-03-25), and a system overlay can suspend it again. The game resumes it only inside its own play(), and while
// its audio already says "playing" it never calls play() again, so the beat would stay silent with a frozen clock.
const audioAsleep = () => audioContexts.some((c) => c.state === "suspended" || /** @type {string} */ (c.state) === "interrupted");
// The song's own media element can be paused under the game the same way; only one that had started is played again.
/** @type {HTMLAudioElement[]} */ const songElements = [];
if (typeof globalThis.Audio === "function") globalThis.Audio = new Proxy(globalThis.Audio, { construct(target, args, next) { const element = Reflect.construct(target, args, next); songElements.push(element); if (songElements.length > 8) songElements.shift(); return element; } });
/** Resume every sleeping context, whatever the game's audio says. A resume() the game itself left pending on a
 * suspended context (the headset suspended it, or a stop came first) holds every later start of the run behind it. */
const wakeContexts = () => { for (const c of audioContexts) if (c.state === "suspended" || /** @type {string} */ (c.state) === "interrupted") void c.resume().catch(() => {}); };
const wakeAudio = () => {
  const a = game.graph?.audio.getStatus(); if (!a || (a.state !== "playing" && a.state !== "error" && a.autoplayState !== "blocked")) return;
  wakeContexts();
};
/** The game says its song is playing, yet the song's element sits paused part-way in (the watchdog waits 4 s first). */
const songHeld = () => game.graph?.audio.getStatus().state === "playing" && songElements.some((e) => e.src && e.paused && !e.ended && !e.seeking && e.currentTime > .05);
const wakeSong = () => { if (game.graph?.audio.getStatus().state === "playing") for (const e of songElements) if (e.src && e.paused && !e.ended && !e.seeking && e.currentTime > .05) void e.play().catch(() => {}); };
const game = /** @type {any} */ (document.createElement("aero-game"));
let source = /** @type {"mouse"|"webcam"} */ ("mouse");
/** @type {{cv:any,video:any}|null} */ let realMedia = null;
/** @param {"cv"|"video"} key @param {any} sim */
const live = (key, sim) => {
  const target = () => (source === "webcam" && realMedia ? realMedia[key] : sim[key]);
  return new Proxy({}, { get: (_, p) => { const t = target(), v = Reflect.get(t, p); return typeof v === "function" ? v.bind(t) : v; }, has: (_, p) => Reflect.has(target(), p) });
};
/** @type {{clientX:number,clientY:number,x:number,y:number}|null} */ let pointer = null;
/** @type {ReturnType<typeof createMouseAthlete>|null} */ let athlete = null;
/** The controllers' buttons as they are; the game itself reads them without the right A (below). @type {() => any} */ let xrButtons = () => null;
game.serviceGraphFactory = (/** @type {any} */ options) => {
  const base = /** @type {any} */ (createAeroGameServiceGraph(options));
  // The right A button belongs to this page: it swaps. The game's own A handler resumes a paused run, and on a real
  // Quest it fired between the swap's pause and its chart change, so the change met a moving run and restarted the song.
  const read = base.renderer.getXrButtons?.bind(base.renderer);
  if (read) { xrButtons = read; base.renderer.getXrButtons = () => { const buttons = read(); if (buttons.right) buttons.right.primary = false; return buttons; }; }
  // A swap pauses and resumes the run: here the resume's 3-2-1 takes a few milliseconds, not three seconds.
  const gameplay = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ instanceId: base.instanceId, countdownStepMs: 1,
    ...(typeof options?.reprojectEquipmentPose === "function" ? { reprojectEquipmentPose: options.reprojectEquipmentPose } : {}) }));
  const graph = { ...base, gameplay };
  athlete = createMouseAthlete({ hand: () => "right",
    point: () => (pointer && !panelEngaged() ? graph.renderer.projectDebugEquipmentAnchor?.(pointer.clientX, pointer.clientY) ?? null : null),
    bounds: () => { const calibration = graph.input.getSnapshot().calibration; return calibration.calibrationId && !["calibrating", "paused_tracking"].includes(graph.gameplay.getSnapshot().session.state) ? calibration.bounds : null; } });
  realMedia = { cv: graph.cv, video: graph.video };
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: live("cv", athlete), video: live("video", athlete) });
};
/** @type {HTMLElement} */ (document.querySelector("#game")).append(game);
await customElements.whenDefined("aero-game");
const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });
const hide = document.createElement("style");
hide.textContent = ".menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter,.vr-button{display:none!important}" +
  ":host([data-integration-hosted]){background:transparent!important}:host([data-integration-hosted]) .renderer,:host([data-integration-hosted]) .environment{display:none!important}";
game.shadowRoot?.appendChild(hide);
const showHosted = (/** @type {boolean} */ on) => { document.body.classList.toggle("hosted", on); game.toggleAttribute("data-integration-hosted", on); };

game.setThemeKit(__AEROBEAT_THEME_KITS__[frutigerAqua.id]);
const canvas = document.createElement("canvas");
/** @type {HTMLElement} */ (document.querySelector("#menu")).append(canvas);
const placeholder = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name, songName: name, artist: "", mapper: "", cover: null }] });
const menu = /** @type {any} */ (await createMenu({ pc, canvas, theme: frutigerAqua, content: { playlistOfTheDay: placeholder("Swap test"), recommended: [placeholder("a"), placeholder("b"), placeholder("c")] },
  coverUrl: (/** @type {string} */ p) => p, stockUi: false, onXrEntry: () => game.holdContentForXrEntry(), deferProgramLinks: () => false }));
bindMenuTheme(primitives);
setTheme(frutigerAqua.id);
const kit = /** @type {any} */ (createKit(menu, pc));
const panelOnTop = () => { const layers = menu.app.scene.layers; if (layers.layerList.at(-1) !== kit.uiLayer) { layers.remove(kit.uiLayer); layers.push(kit.uiLayer); } };
panelOnTop();
const host = () => ({ app: menu.app, camera: menu.context.camera, parent: menu.rig, theme: menu.theme });
// Hosted play draws the game's equipment in this app, so the transitions hook its frame.
const animator = createSwapAnimator({ pc, app: menu.app, renderer: () => game.graph?.renderer ?? null });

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
const hostedIdle = async () => { for (let i = 0; i < 100 && (game.hostedVr || game.hostedFlat || game.hostedPlayEnding); i += 1) await new Promise((done) => setTimeout(done, 50)); };
const sleep = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));
const leaveHosted = async () => {
  if ((game.hostedVr || game.hostedFlat) && !game.hostedPlayEnding) await game.endHostedPlay("host");
  await hostedIdle();
  if (["countdown", "playing", "paused_manual", "paused_tracking", "calibrating"].includes(session().state)) await game.stop();
  showHosted(false);
};
const useSource = (/** @type {"mouse"|"webcam"} */ next) => { if (next === source) return; if (source === "webcam") realMedia?.video.teardownCameraStream?.(); source = next; };
const playingLine = () => `${MODE_NAMES[song.mode()]} · ${state.input === "vr" ? "in VR" : state.input === "webcam" ? "with your webcam" : "the right hand follows the mouse"}`;

let inputGen = 0;
const WEBCAM_PROMPT = "Webcam calibration: hold a T-pose to calibrate.";
async function calibrateWebcam(/** @type {number} */ gen) {
  say(WEBCAM_PROMPT);
  game.setWebcamCalibrationCaptureEnabled(true);
  for (;;) {
    if (gen !== inputGen) { game.setWebcamCalibrationCaptureEnabled(false); return false; }
    if (!game.bodyCalibration?.running) { await game.requestBodyCalibration({ source: "webcam", host: host() }); await sleep(100); continue; }
    const snapshot = game.getBodyCalibrationSnapshot();
    if (snapshot.status === "measured" && snapshot.measuredProfile) break;
    await sleep(100);
  }
  game.setWebcamCalibrationCaptureEnabled(false);
  say("Webcam calibration complete");
  return true;
}
async function startFlat() {
  await ready(); await loadBeat(); song.select(song.mode());
  await game.playInHosted(host(), {}, { purpose: "play" });
  if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); }
  showHosted(true); say(`Playing: ${playingLine()}`);
}
const restartFlat = () => run(async () => { if (xrOn()) return; await leaveHosted(); await startFlat(); });
const playMouse = () => run(async () => { if (xrOn()) return; await leaveHosted(); useSource("mouse"); athlete?.rest(); await startFlat(); });
const playWebcam = (gen = inputGen) => run(async () => {
  if (xrOn() || gen !== inputGen) return;
  await leaveHosted(); useSource("webcam");
  if (await calibrateWebcam(gen)) await startFlat();
});
// VR starts the beat straight away, placed from the headset and controllers (the game's hosted VR start, as a
// real playlist song without a saved T-pose). An earlier T-pose gate left the beat stopped and every swap dead
// until a 1 s two-trigger hold that was only named in small panel text.
// Entering VR (and a restart in VR) carries on where the song was: the hosted VR start always begins at 0 s.
/** Where the song is now, in seconds (0 when no run holds it). */
const songAt = () => (["playing", "paused_manual", "paused_tracking", "countdown"].includes(session().state) ? Number(game.graph.audio.getClockSnapshot().positionSeconds) || 0 : 0);
/** Move a fresh run to `at` seconds before its sound starts. The hosted start resolves while the run is still placing
 * the player or counting in, both with the sound held at the timeline: the game's own seek moves the timeline, and the
 * game's count-in lines the sound up with it before anything plays. A seek during the count-in pauses the run, so it is
 * resumed: one more short count-in, from the new position. */
async function continueAt(/** @type {number} */ at) {
  if (!(at > .05) || at > songMs / 1000 - 1) return;
  let ms = Math.round(at * 1000);
  while (ms > 0 && (ms / 1000) * 1000 !== ms) ms -= 1; // the count-in waits for the sound clock to equal the timeline exactly
  const before = session().state;
  if (before === "calibrating" || before === "countdown") {
    game.graph.gameplay.seekTo(ms); mark(`continue at ${ms} ms from ${before}`);
    if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); }
    return;
  }
  // Already playing (a slow start): the game's own Play seek.
  if (before === "playing") { game.enqueueVisualTestSeek(ms); mark(`continue at ${ms} ms (seek)`); }
}
async function startVr(at = 0) {
  await loadBeat(); song.select(song.mode());
  await game.playInHostedVr(host(), {}, {});
  await continueAt(at);
  panelOnTop(); showHosted(true); say(`Playing: ${playingLine()}`);
}
const playVr = (gen = inputGen, at = 0) => run(async () => {
  if (!xrOn() || gen !== inputGen) return;
  await leaveHosted(); useSource("mouse");
  await startVr(at);
});
/** @type {string[]} */ const trace = [];
const mark = (/** @type {string} */ what) => { trace.push(`${Math.round(performance.now())} ${what} ${session().state}`); if (trace.length > 200) trace.shift(); };
const within = (/** @type {Promise<unknown>} */ step, /** @type {number} */ ms, /** @type {string} */ what) =>
  Promise.race([step, new Promise((_, fail) => setTimeout(() => fail(new Error(`${what} did not finish`)), ms))]);
/** What a stuck restart was waiting on (window.__swap.trace). */
const settled = async (/** @type {Promise<unknown>|undefined} */ p) => (p ? Promise.race([p.then(() => "done", () => "done"), sleep(20).then(() => "waiting")]) : "none");
const stuck = async () => `audio ${game.graph?.audio.getStatus().state} contexts ${audioContexts.map((c) => c.state).join(",")} audioSync ${Boolean(game.audioSyncPending)}/${await settled(game.audioSyncTail)} intents ${await settled(game.lifecycleIntentTail)} transport ${await settled(game.transportIntentTail)} hostedEnd ${await settled(game.hostedPlayEndPromise ?? undefined)} pending ${game.pendingSessionAction || "-"} error ${game.lastError?.code ?? "-"}`;
async function restartPlay() {
  const at = xrOn() ? songAt() : 0;
  say("Restarting…"); mark("restart");
  // The start waits on the game's earlier audio calls; keep the sound clock awake so none of them can hang it.
  wakeContexts(); const waker = setInterval(wakeContexts, 500);
  try {
    try { await within(leaveHosted(), 8000, "Stopping the run"); } catch (error) { console.error(error); mark(`stop stuck: ${await stuck()}`); }
    try { if (["countdown", "playing", "paused_manual", "paused_tracking"].includes(session().state)) await within(game.stop(), 3000, "Stop"); } catch (error) { console.error(error); }
    try { await within(xrOn() ? startVr(at) : startFlat(), 20000, "Restarting"); } catch (error) { mark(`restart stuck: ${await stuck()}`); throw error; }
  } finally { clearInterval(waker); }
}
/** VR's native request stays on the click's own call stack. */
function chooseInput(/** @type {"vr"|"webcam"|"mouse"} */ input) {
  const before = state.input;
  inputGen += 1; state.input = input; redrawAll();
  if (game.bodyCalibration?.running) void game.cancelBodyCalibration().catch(() => {});
  if (input === "vr") {
    const at = songAt();
    if (xrOn()) { void playVr(inputGen, at); return; }
    if (game.hostedFlat) void game.endHostedPlay("host").catch(() => {});
    menu.xr.enter("vr").then(() => playVr(inputGen, at), (/** @type {Error} */ error) => {
      say(`VR: ${error.message}`); state.input = before; redrawAll(); void (before === "webcam" ? playWebcam() : playMouse());
    });
    return;
  }
  if (xrOn()) { menu.xr.exit().catch((/** @type {Error} */ error) => say(error.message)); return; }
  void (input === "webcam" ? playWebcam() : playMouse());
}
let wasXr = false;
menu.xr.onChange(() => {
  if (xrOn() === wasXr) return;
  wasXr = xrOn();
  if (!wasXr && state.input === "vr") state.input = "mouse";
  build();
  if (wasXr) {
    setTimeout(() => pose?.home(), 600);
    // A trigger or grip is a user activation on Quest: it may resume audio the browser held back.
    for (const type of ["select", "squeeze"]) menu.app.xr.session?.addEventListener(type, onGesture);
    wakeAudio();
  }
  if (!wasXr) { showHosted(false); setTimeout(() => void (state.input === "webcam" ? playWebcam() : playMouse()), 100); }
});
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  // The beat loops on the mode it ended on; calibration is kept.
  if (event.detail?.reason === "completed") void (xrOn() ? playVr() : restartFlat());
});

// ---------------------------------------------------------------------------
// The swap. The mode change goes to the game at once, through its own paused chart change (as the knee tuning
// page switches mode); the transition is drawn over it and never holds it back.
// ---------------------------------------------------------------------------
/** Flow ↔ Boxing now, with the chosen animation. */
let swapping = false;
function swap() {
  if (swapping) return false; // one swap at a time: the next press waits for this one to reach the game
  swapping = true; wakeContexts();
  const from = song.mode(), to = from === "flow" ? "boxing" : "flow", animation = settings.animation;
  animator.start(from, to, animation, settings.durationsMs[animation]);
  state.swaps += 1; state.lastSwapMs = performance.now(); mark(`swap ${from}->${to} ${animation}`);
  void run(async () => {
    try {
      await within((async () => {
        if (!["playing", "paused_manual", "countdown"].includes(session().state)) { song.select(to); return; }
        for (let i = 0; i < 50 && session().state === "countdown"; i += 1) await sleep(10);
        if (session().state === "playing") await game.pause("manual");
        await game.selectVariant(song.variantId(to));
        if (session().state !== "paused_manual") { mark("swap left the run unpaused"); return; }
        await game.resume(); game.setMenuOpen(false);
      })(), 6000, "Swapping");
    } catch (error) { console.error(error); }
    for (let i = 0; i < 20 && session().state !== "playing"; i += 1) await sleep(100);
    if (!(session().state === "playing" && (game.hostedFlat || game.hostedVr)) && !game.bodyCalibration?.running) { tries += 1; mark(`not playing after swap, restart ${tries}`); await restartPlay(); } else tries = 0; // webcam has no watchdog to reset it
    say(`Playing: ${playingLine()}`); redrawAll();
  }).finally(() => { swapping = false; });
  redrawAll();
  return true;
}
// Auto swap: every few seconds, never sooner than the transition plus the swap itself. A stalled run is not a
// reason to stop: the swap itself restarts it on the new equipment (see swap()). Those restarts count with the
// watchdog's: after three in a row Auto swap holds off until the run plays again or a gesture restarts it.
const SWAP_DELAY_MS = 1000;
setInterval(() => {
  if (!settings.autoSwap.enabled || busy || swapping || needGesture || tries >= 3 || game.bodyCalibration?.running || (xrOn() && menu.app.xr.session?.visibilityState !== "visible")) return;
  const every = Math.max(settings.autoSwap.everyMs, settings.durationsMs[settings.animation] + SWAP_DELAY_MS);
  if (performance.now() - state.lastSwapMs >= every) swap();
}, 100);
// VR: the right controller's A button swaps too, in any state: swap() resumes or restarts a stalled run. Only this
// page sees it (serviceGraphFactory), so a paused run is resumed once, by the swap, after its chart change.
let aHeld = false;
setInterval(() => {
  const a = Boolean(xrOn() && xrButtons()?.right?.primary);
  if (a && !aHeld) swap();
  aHeld = a;
}, 50);

// ---------------------------------------------------------------------------
// Settings: animation tiles, steppers, Auto swap, Download JSON, Load JSON and Reset.
// ---------------------------------------------------------------------------
/** @typedef {{key:string,label:()=>string,help:()=>string,step:number,min:number,max:number,get:()=>number,set:(v:number)=>void}} Stepper */
/** @type {Stepper[]} */
const steppers = [
  { key: "duration", label: () => `${SWAP_ANIMATION_NAMES[settings.animation]} time`, help: () => `How long the ${SWAP_ANIMATION_NAMES[settings.animation]} transition takes, in milliseconds.`, step: 50, ...SWAP_RANGES.durationMs,
    get: () => settings.durationsMs[settings.animation], set: (v) => { settings.durationsMs[settings.animation] = v; } },
  { key: "every", label: () => "Auto swap every", help: () => "How often Auto swap changes the equipment, in milliseconds.", step: 500, ...SWAP_RANGES.autoSwapEveryMs,
    get: () => settings.autoSwap.everyMs, set: (v) => { settings.autoSwap.everyMs = v; } }
];
const shown = (/** @type {Stepper} */ s) => `${s.get()} ms`;
function nudge(/** @type {Stepper} */ s, /** @type {number} */ sign) { s.set(Math.max(s.min, Math.min(s.max, s.get() + sign * s.step))); redrawAll(); }
function pickAnimation(/** @type {"retract"|"glow"|"spin"} */ key) { if (settings.animation === key) return; settings.animation = key; redrawAll(); }
function toggleAuto() { settings.autoSwap.enabled = !settings.autoSwap.enabled; state.lastSwapMs = performance.now(); redrawAll(); }
function resetSettings() { Object.assign(settings, defaultSwapSettings()); redrawAll(); say("Back to the default settings"); }
function download() {
  const url = URL.createObjectURL(new Blob([settingsJson()], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "equipment-swap-tuning.json" });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say("Downloaded equipment-swap-tuning.json");
}
/** Load JSON: every value takes the file's value. A bad file changes nothing. */
function loadSettingsText(/** @type {string} */ text) {
  const result = parseSwapSettingsFile(text);
  if (!result.ok) { say(result.message); return false; }
  Object.assign(settings, result.settings); redrawAll(); say("Loaded equipment swap settings");
  return true;
}
const loadSettings = () => { void pickJsonFile().then((text) => { if (text !== null) loadSettingsText(text); }); };

// ---------------------------------------------------------------------------
// The panel: one menu-kit panel. Flat: pinned to the screen with a grip bar. VR: in the world, grab to move.
// ---------------------------------------------------------------------------
const INPUTS = /** @type {const} */ ([["vr", "VR", "Play in the headset: the beat starts at once. The A button swaps too."],
  ["webcam", "Webcam", "Play with your camera. Hold a T-pose to calibrate first."], ["mouse", "Mouse", "Move the right hand with the mouse over the lane, no camera."]]);
const IDLE_HELP = "Point at a setting to see what it does.";
/** @type {Map<any,()=>string>} */ let helpFor = new Map();
let helpText = IDLE_HELP;
const POSE_KEY = "aerobeat.swapTestPanelPose", DEFAULT_POSE = { right: .45, up: -.15, ahead: .55 };
const REACH_MIN = .2, REACH_MAX = 1.4, AHEAD_MIN = .1, VR_DEPTH = .6, FLAT_SCALE = .72;
/** @type {any[]} */ let parts = [];
/** @type {any[]} */ let tiles = [];
/** @type {any} */ let heading = null;
/** @type {any} */ let helpLine = null;
/** @type {any} */ let pose = null;
/** @type {any} */ let grip = null;
/** @type {(() => void) | null} */ let offGrab = null;

function build() {
  for (const it of parts) kit.remove(it);
  pose?.release(); offGrab?.(); offGrab = null; pose = null;
  parts = []; tiles = []; helpFor = new Map(); grip = null;
  const m = kit.metrics, vr = m.id === "vr", k = m.TARGET_MIN, g = Math.round(m.TARGET_GAP / 2), pad = m.TARGET_GAP;
  const colW = Math.round(k * 6.4), W = 2 * colW + g + 2 * pad, headH = Math.round(m.BODY * 1.4 + m.TEXT_MIN * 1.5);
  const helpH = Math.round(m.TEXT_MIN * 1.8), gripH = vr ? 0 : Math.round(k * .5), H = 6 * k + 7 * g + headH + helpH + 2 * pad + (gripH ? gripH + g : 0);
  const layout = kit.layout, cx = vr ? 800 : 800 + layout.width / 2 - 24 - W * FLAT_SCALE / 2, cy = 500, f = vr ? 1 : FLAT_SCALE;
  const depth = vr ? VR_DEPTH : 1.8, left = -W / 2 + pad, top = -H / 2 + pad, inner = W - 2 * pad;
  /** @param {string} name @param {number} x @param {number} y @param {number} w @param {number} h @param {(g:CanvasRenderingContext2D,w:number,h:number,it:any)=>void} draw @param {((it:any)=>void)} [onSelect] */
  const add = (name, x, y, w, h, draw, onSelect) => {
    const it = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name, depth, order: onSelect ? 902 : 901, x: cx + (x + w / 2) * f, y: cy + (y + h / 2) * f, w, h, draw, onSelect });
    it.layoutScale = f; it.root?.tags?.add("ray-overlay"); parts.push(it); return it;
  };
  const centred = (/** @type {CanvasRenderingContext2D} */ c, /** @type {string} */ s, /** @type {number} */ w, /** @type {number} */ h, color = palette.text) => fitText(c, s, w / 2, h / 2 + m.BODY * .36, { size: m.BODY, align: "center", max: w - 16, color });
  const picked = (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h, /** @type {boolean} */ on) => { if (on) { c.fillStyle = palette.highlight; c.fillRect(12, h - m.STROKE_MIN, w - 24, m.STROKE_MIN); } };
  const button = (/** @type {string} */ label) => (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => { rowBackground(c, w, h); centred(c, label, w, h, palette.highlight); };
  const bg = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name: "swap-panel", depth, order: 900, x: cx, y: cy, w: W, h: H, draw: (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => fillPanel(c, w, h, 24) });
  bg.layoutScale = f; parts.unshift(bg);
  let y = top;
  if (gripH) {
    grip = add("swap-grip", left, y, inner, gripH, (c, w, h) => {
      rowBackground(c, w, h); c.fillStyle = palette.mutedText;
      for (const dy of [-.18, .18]) rr(c, w / 2 - 60, h / 2 + dy * h - 2, 120, 4, 2), c.fill();
    }, () => {});
    helpFor.set(grip, () => "Drag this bar to move the panel.");
    y += gripH + g;
  }
  const thirdW = (inner - 2 * g) / 3, halfW = (inner - g) / 2;
  INPUTS.forEach(([input, name, help], i) => {
    const tile = add(`swap-input-${input}`, left + i * (thirdW + g), y, thirdW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, name, w, h, state.input === input ? palette.highlight : palette.text); picked(c, w, h, state.input === input);
    }, () => chooseInput(input));
    tiles.push(tile); helpFor.set(tile, () => help);
  });
  y += k + g;
  heading = add("swap-heading", left, y, inner, headH, (c, w) => {
    T(c, "Equipment swap transitions", 8, m.BODY * 1.05, { size: m.BODY, color: palette.text, max: w - 16 });
    T(c, state.status, 8, m.BODY * 1.4 + m.TEXT_MIN * 1.05, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 16 });
  });
  y += headH + g;
  // Now holding, and the Swap button.
  tiles.push(add("swap-now", left, y, halfW, k, (c, w, h) => {
    fitText(c, "Holding", 10, h / 2 + m.TEXT_MIN * .36, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w * .4 });
    fitText(c, MODE_NAMES[song.mode()], w - 10, h / 2 + m.BODY * .36, { size: m.BODY, align: "right", color: palette.text, max: w * .58 });
  }));
  helpFor.set(tiles.at(-1), () => "The equipment the game is using now.");
  const swapButton = add("swap-swap", left + halfW + g, y, halfW, k, button("Swap"), () => swap());
  helpFor.set(swapButton, () => `Change to ${MODE_NAMES[song.mode() === "flow" ? "boxing" : "flow"]} now, with the ${SWAP_ANIMATION_NAMES[settings.animation]} transition.`);
  y += k + g;
  // The three transitions.
  SWAP_ANIMATIONS.forEach((key, i) => {
    const tile = add(`swap-animation-${key}`, left + i * (thirdW + g), y, thirdW, k, (c, w, h) => {
      rowBackground(c, w, h); centred(c, SWAP_ANIMATION_NAMES[key], w, h, settings.animation === key ? palette.highlight : palette.text); picked(c, w, h, settings.animation === key);
    }, () => pickAnimation(key));
    tiles.push(tile); helpFor.set(tile, () => ANIMATION_HELP[key]);
  });
  y += k + g;
  // Steppers: the chosen transition's time, and the Auto swap interval.
  steppers.forEach((s, i) => {
    const x = left + i * (colW + g), mid = colW - 2 * k - 2 * g;
    const less = add(`swap-${s.key}-less`, x, y, k, k, button("−"), () => nudge(s, -1));
    const row = add(`swap-${s.key}`, x + k + g, y, mid, k, (c, w, h) => {
      fitText(c, s.label(), 10, h / 2 + m.TEXT_MIN * .36, { size: m.TEXT_MIN, weight: 400, color: palette.mutedText, max: w * .55 });
      fitText(c, shown(s), w - 10, h / 2 + m.BODY * .36, { size: m.BODY, align: "right", color: palette.text, max: w * .42 });
    }, () => {});
    const more = add(`swap-${s.key}-more`, x + k + g + mid + g, y, k, k, button("+"), () => nudge(s, 1));
    tiles.push(row); for (const part of [less, row, more]) helpFor.set(part, s.help);
  });
  y += k + g;
  const auto = add("swap-auto", left, y, inner, k, (c, w, h) => {
    rowBackground(c, w, h); centred(c, settings.autoSwap.enabled ? `Auto swap: on, every ${settings.autoSwap.everyMs / 1000} s` : "Auto swap: off", w, h, settings.autoSwap.enabled ? palette.highlight : palette.text);
    picked(c, w, h, settings.autoSwap.enabled);
  }, toggleAuto);
  tiles.push(auto); helpFor.set(auto, () => "Turn Auto swap on or off: it swaps by itself every few seconds while the beat plays.");
  y += k + g;
  helpLine = add("swap-help", left, y, inner, helpH, (c, w, h) => fitText(c, helpText, w / 2, h / 2 + m.TEXT_MIN * .36,
    { size: m.TEXT_MIN, weight: helpText === IDLE_HELP ? 400 : 700, align: "center", color: helpText === IDLE_HELP ? palette.mutedText : palette.text, max: w - 16 }));
  y += helpH + g;
  // Files need the desktop browser: in VR only Reset is shown.
  if (!vr) {
    helpFor.set(add("swap-download", left, y, thirdW, k, button("Download JSON"), download), () => "Save these settings to equipment-swap-tuning.json.");
    helpFor.set(add("swap-load", left + thirdW + g, y, thirdW, k, button("Load JSON"), loadSettings), () => "Load settings saved with Download JSON.");
  }
  helpFor.set(add("swap-reset", vr ? left : left + 2 * (thirdW + g), y, vr ? inner : thirdW, k, button("Reset"), resetSettings), () => "Put every setting back to its default.");
  if (vr) {
    pose = worldPose(parts, cx, cy, W, H, depth);
    offGrab = menu.xr.onGrab((/** @type {any} */ o, /** @type {any} */ d, /** @type {unknown} */ src) => pose.grab(o, d, src));
  }
}
function redrawAll() { for (const it of [...tiles, heading]) it?.redraw(); }

/** Rotation that turns the panel face (+z) toward the eyes from centre c: heading, then tilt (quest-keyboard.js). */
function faceEyes(/** @type {any} */ c, /** @type {any} */ head) {
  const v = head.clone().sub(c);
  const yaw = Math.atan2(v.x, v.z) * 180 / Math.PI, tilt = Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180 / Math.PI;
  return new pc.Quat().mul2(new pc.Quat().setFromEulerAngles(0, yaw, 0), new pc.Quat().setFromEulerAngles(-tilt, 0, 0));
}
function readPose() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(POSE_KEY) ?? "null"); } catch { return null; }
  if (!p || ![p.right, p.up, p.ahead].every(Number.isFinite)) return null;
  const reach = Math.hypot(p.right, p.up, p.ahead);
  return reach >= REACH_MIN && reach <= REACH_MAX && p.ahead >= AHEAD_MIN ? { right: p.right, up: p.up, ahead: p.ahead } : null;
}
/** Pose every part rigidly around one centre near the real head; a grip squeeze on the panel moves it (copied from the knee page). */
function worldPose(/** @type {any[]} */ list, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ slabW, /** @type {number} */ slabH, /** @type {number} */ depth) {
  const ctx = kit.ctx;
  const headNow = () => ctx.headPosition ?? ctx.cameraPosition ?? ctx.camera.getPosition();
  const headingNow = () => {
    const f = ctx.camera.forward ?? new pc.Vec3(0, 0, -1);
    const r = Math.hypot(f.x, f.z) > 1e-6 ? Math.atan2(-f.x, -f.z) : 0;
    return { ahead: new pc.Vec3(-Math.sin(r), 0, -Math.cos(r)), right: new pc.Vec3(Math.cos(r), 0, -Math.sin(r)) };
  };
  const s = ctx.pxAt(depth);
  const local = list.map((part, i) => new pc.Vec3((part.x - cx) * s, -(part.y - cy) * s, i ? .001 : 0));
  const half = { x: slabW * s / 2, y: slabH * s / 2 };
  let centre = new pc.Vec3(), rotation = new pc.Quat();
  function place(/** @type {any} */ c) {
    centre = c; rotation = faceEyes(c, headNow());
    const offset = new pc.Vec3();
    list.forEach((part, i) => { rotation.transformVector(local[i], offset); part.base = centre.clone().add(offset); part.root.setPosition(part.base); part.root.setRotation(rotation); });
  }
  const at = (/** @type {{right:number,up:number,ahead:number}} */ offset) => {
    const head = headNow(), h = headingNow();
    return head.clone().add(h.right.clone().mulScalar(offset.right)).add(h.ahead.clone().mulScalar(offset.ahead)).add(new pc.Vec3(0, offset.up, 0));
  };
  place(at(readPose() ?? DEFAULT_POSE));
  // Ray against the panel, per frame for each controller: scratch only. The returned point is copied by grab().
  const FACE = new pc.Vec3(0, 0, 1), n = new pc.Vec3(), toCentre = new pc.Vec3(), hitP = new pc.Vec3(), unturn = new pc.Quat(), hit = { t: 0, p: hitP };
  const meet = (/** @type {any} */ o, /** @type {any} */ d) => {
    rotation.transformVector(FACE, n); const dn = d.dot(n);
    if (Math.abs(dn) < 1e-6) return null;
    const t = toCentre.sub2(centre, o).dot(n) / dn;
    if (!(t > 0)) return null;
    hitP.copy(d).mulScalar(t).add(o).sub(centre); unturn.copy(rotation).invert().transformVector(hitP, hitP);
    if (Math.abs(hitP.x) > half.x || Math.abs(hitP.y) > half.y) return null;
    hit.t = t; return hit;
  };
  /** @type {{source:unknown,distance:number,hold:any}|null} */ let drag = null;
  const api = {
    home() { if (!drag) place(at(readPose() ?? DEFAULT_POSE)); },
    get source() { return drag?.source; },
    get centre() { return centre; },
    get dragging() { return Boolean(drag); },
    grab(/** @type {any} */ o, /** @type {any} */ d, /** @type {unknown} */ src) {
      if (drag || list.every((part) => part.alive === false)) return false;
      const hit = meet(o, d);
      if (!hit) return false;
      drag = { source: src, distance: hit.t, hold: new pc.Vec3(hit.p.x, hit.p.y, 0) };
      return true;
    },
    hits(/** @type {any} */ o, /** @type {any} */ d) { return meet(o, d) !== null; },
    follow(/** @type {any} */ ray) {
      if (!drag) return;
      if (!ray?.squeezing) { api.release(); return; }
      const point = ray.d.clone().mulScalar(drag.distance).add(ray.o);
      const turn = faceEyes(point, headNow());
      place(point.sub(turn.transformVector(drag.hold, new pc.Vec3())));
    },
    release() {
      if (!drag) return;
      drag = null;
      const head = headNow(), h = headingNow(), v = centre.clone().sub(head);
      const offset = { right: v.dot(h.right), up: v.y, ahead: v.dot(h.ahead) };
      const reach = Math.hypot(offset.right, offset.up, offset.ahead);
      if (reach < REACH_MIN || reach > REACH_MAX || offset.ahead < AHEAD_MIN) return;
      try { localStorage.setItem(POSE_KEY, JSON.stringify(offset)); } catch { /* session only */ }
    }
  };
  return api;
}
menu.app.on("update", () => { if (pose) pose.follow(menu.xr.ray?.(pose.source)); });

// The panel rests see-through so the playfield shows; it turns opaque while the mouse or a VR ray is on it.
const REST_OPACITY = .65;
let panelOpacity = REST_OPACITY;
canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); pointer = { clientX: e.clientX, clientY: e.clientY, x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true });
canvas.addEventListener("pointerleave", () => { pointer = null; });
function panelEngaged() {
  if (parts.some((it) => it.target?.hover)) return true;
  if (xrOn()) return Boolean(pose && (pose.dragging || menu.app.xr.input.inputSources.some((/** @type {any} */ src) => { const ray = menu.xr.ray(src); return ray && pose.hits(ray.o, ray.d); })));
  if (!pointer) return false;
  const box = panelBoxThisFrame();
  return Boolean(box && pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom);
}
let modeShown = "";
menu.app.on("update", (/** @type {number} */ dt) => {
  const want = panelEngaged() ? 1 : REST_OPACITY;
  panelOpacity += (want - panelOpacity) * Math.min(1, dt * 12);
  if (Math.abs(want - panelOpacity) < .005) panelOpacity = want;
  for (const it of parts) it.fade = panelOpacity;
  const hovered = parts.find((it) => it.target?.hover && helpFor.has(it)), next = hovered ? /** @type {() => string} */ (helpFor.get(hovered))() : IDLE_HELP;
  if (next !== helpText) { helpText = next; helpLine?.redraw(); }
  if (song.mode() !== modeShown) { modeShown = song.mode(); redrawAll(); }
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
    const perPx = 2 * -localTmp.z * tan / (canvas.clientHeight || innerHeight);
    localTmp.x += flatOffset.x * perPx; localTmp.y -= flatOffset.y * perPx;
    rotation.transformVector(localTmp, localTmp).add(eye);
    part.root.setPosition(localTmp); part.root.setRotation(rotation);
    const size = part.px * scale * (part.layoutScale ?? 1); part.root.setLocalScale(size, size, size);
  }
});
// Flat: drag the grip bar to move the panel; the press never reaches the menu's click or drag verbs.
const OFFSET_KEY = "aerobeat.swapTestPanelFlatOffset";
const flatOffset = (() => { try { const o = JSON.parse(localStorage.getItem(OFFSET_KEY) ?? "null"); return o && Number.isFinite(o.x) && Number.isFinite(o.y) ? { x: o.x, y: o.y } : { x: 0, y: 0 }; } catch { return { x: 0, y: 0 }; } })();
/** The panel's screen box (a fresh object; for drags and resizes). */
function panelBox() { const b = measurePanel(); return b ? { ...b } : null; }
/** The same box, measured at most once per frame into one reused object (the per-frame hover checks). */
const frameBox = { left: 0, right: 0, top: 0, bottom: 0 };
let frameBoxAt = -1, frameBoxOk = false;
function panelBoxThisFrame() {
  if (frameBoxAt !== menu.app.frame) { frameBoxAt = menu.app.frame; frameBoxOk = measurePanel() !== null; }
  return frameBoxOk ? frameBox : null;
}
function measurePanel() {
  const screen = menu.hands.targetsOnScreen();
  let any = false;
  for (let i = 0; i < parts.length; i += 1) {
    const b = screen[parts[i].id]; if (!b) continue;
    if (!any) { frameBox.left = b.left; frameBox.right = b.right; frameBox.top = b.top; frameBox.bottom = b.bottom; any = true; continue; }
    if (b.left < frameBox.left) frameBox.left = b.left; if (b.right > frameBox.right) frameBox.right = b.right;
    if (b.top < frameBox.top) frameBox.top = b.top; if (b.bottom > frameBox.bottom) frameBox.bottom = b.bottom;
  }
  return any ? frameBox : null;
}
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
window.addEventListener("click", (e) => { if (swallowClick || onGrip(/** @type {PointerEvent} */ (e))) { e.stopPropagation(); e.preventDefault(); swallowClick = false; } }, true);
const keepOnScreen = () => { const box = panelBox(); if (!box || xrOn() || gripDrag) return; const next = clampOffset(box, flatOffset, flatOffset); if (next.x !== flatOffset.x || next.y !== flatOffset.y) { Object.assign(flatOffset, next); saveOffset(); } };
addEventListener("resize", () => setTimeout(keepOnScreen, 300));
setTimeout(keepOnScreen, 2000);
build();

Object.assign(window, { __swap: { state, settings, get animation() { return settings.animation; }, get mode() { return song.mode(); }, swap, settingsJson, loadSettingsText, game, menu, kit, animator,
  get transition() { return animator.transition; }, get pose() { return pose; }, get parts() { return parts; }, get help() { return helpText; }, flatOffset, panelBox, trace, audioContexts, songElements,
  get overlayShown() { return overlay.style.display !== "none"; }, get source() { return source; }, calibration: () => game.getBodyCalibrationSnapshot(),
  part: (/** @type {string} */ name) => parts.find((it) => it.key === name) ?? null } });
// Startup and any later stall heal themselves (as the knee and glove pages): a run that is not playing is restarted
// cleanly; a browser that holds sound back until a click gets a prompt, and the first click starts the beat.
const AUTOPLAY_PROMPT = "Click anywhere to start the music (the browser blocks sound until you click).";
let stalledSince = 0, tries = 0, needGesture = false;
const audioStatus = () => game.graph.audio.getStatus();
const startProblem = () => { const a = audioStatus(); return a.autoplayState === "blocked" || a.error?.code === "audio_autoplay_blocked" ? "autoplay" : a.state === "error" ? `Music could not start: ${a.error?.message ?? "audio error"}` : game.lastError?.message ? `Could not start: ${game.lastError.message}` : null; };
// The audio service reports a held-back beat as "autoplay": never show that marker, show the prompt for this view.
const soundPrompt = () => (xrOn() ? VR_SOUND_PROMPT : AUTOPLAY_PROMPT);
const problemText = () => { const p = startProblem(); return p === "autoplay" ? soundPrompt() : p; };
const restartFailed = (/** @type {unknown} */ error) => {
  console.error(error);
  if (startProblem() === "autoplay") needGesture = true;
  say(problemText() ?? (error instanceof Error ? error.message : String(error)));
};
setInterval(() => {
  if (xrOn()) { watchVr(); return; }
  if (busy || state.input !== "mouse" || game.bodyCalibration?.running) { stalledSince = 0; return; }
  const s = session().state, playing = s === "playing" && game.hostedFlat && audioStatus().state === "playing";
  if (playing || s === "countdown") { stalledSince = 0; tries = 0; needGesture = false; if (state.status === AUTOPLAY_PROMPT) say(`Playing: ${playingLine()}`); return; }
  const problem = startProblem();
  if (problem === "autoplay") { needGesture = true; if (state.status !== AUTOPLAY_PROMPT) say(AUTOPLAY_PROMPT); return; }
  stalledSince ||= performance.now();
  if (performance.now() - stalledSince < 4000) return;
  stalledSince = 0;
  if (tries >= 3) { const text = problem ?? "The beat did not start. Click anywhere to try again."; if (state.status !== text) say(text); needGesture = true; return; }
  tries += 1; mark(`watchdog restart ${tries}`);
  void run(async () => { try { await restartPlay(); } catch (error) { restartFailed(error); } });
}, 1000);
// VR: the same healing inside the headset. A suspended sound clock is woken at once; a run that is not playing
// is restarted in the same XR session; a beat the browser still holds back waits for the next trigger or grip.
const VR_SOUND_PROMPT = "Pull a trigger to start the music (the headset paused the sound).";
function watchVr() {
  // A game play() still waiting on a context the headset suspended blocks every later start: wake it even mid-restart.
  if (game.audioSyncPending && audioAsleep()) wakeContexts();
  if (busy || swapping || game.bodyCalibration?.running || menu.app.xr.session?.visibilityState !== "visible") { stalledSince = 0; return; }
  wakeAudio();
  const s = session().state, sound = audioStatus().state === "playing" && !audioAsleep() && !songHeld();
  if ((s === "playing" && game.hostedVr && sound) || s === "countdown") { stalledSince = 0; tries = 0; needGesture = false; if (state.status === VR_SOUND_PROMPT) say(`Playing: ${playingLine()}`); return; }
  // The headset holds the beat back until a gesture: prompt now; the next trigger or grip starts it.
  if (startProblem() === "autoplay") { stalledSince = 0; needGesture = true; if (state.status !== VR_SOUND_PROMPT) say(VR_SOUND_PROMPT); return; }
  stalledSince ||= performance.now();
  if (performance.now() - stalledSince < 4000) return;
  stalledSince = 0;
  // Playing without sound: a restart would meet the same held-back sound; the next trigger or grip resumes it.
  if (s === "playing" && game.hostedVr) { wakeSong(); needGesture = true; if (state.status !== VR_SOUND_PROMPT) say(VR_SOUND_PROMPT); return; }
  // Paused by the headset (the game pauses when a system overlay blurs the session, and does not resume): carry on.
  if (s === "paused_manual" && game.hostedVr && tries === 0) { tries += 1; mark("vr watchdog resume"); wakeContexts(); void run(async () => { await game.resume(); game.setMenuOpen(false); }); return; }
  if (tries >= 3) { needGesture = true; const text = problemText() ?? "The beat did not start. Pull a trigger to try again."; if (state.status !== text) say(text); return; }
  tries += 1; mark(`vr watchdog restart ${tries}`);
  void run(async () => { try { await restartPlay(); } catch (error) { restartFailed(error); } });
}
const overlay = Object.assign(document.createElement("div"), { textContent: "Click to start" });
overlay.style.cssText = "position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);padding:18px 34px;border-radius:18px;background:rgba(4,40,64,.82);color:#fff;font:600 28px system-ui,sans-serif;pointer-events:none;z-index:10;display:none";
document.body.append(overlay);
let suspendedPlayTicks = 0;
const held = () => {
  const suspended = audioContexts.some((c) => c.state === "suspended");
  suspendedPlayTicks = suspended && session().state === "playing" ? suspendedPlayTicks + 1 : 0;
  return suspended && (audioStatus().autoplayState === "blocked" || audioStatus().state === "error" || suspendedPlayTicks > 4);
};
setInterval(() => { overlay.style.display = held() && !xrOn() ? "block" : "none"; }, 250);
const resumeAudio = () => { const a = audioStatus().state; if (a !== "error" && a !== "playing" && audioStatus().autoplayState !== "blocked") return; for (const c of audioContexts) if (c.state === "suspended") void c.resume().catch(() => {}); };
const onGesture = () => {
  resumeAudio(); wakeAudio(); if (needGesture) wakeSong();
  if (!needGesture || busy) return;
  needGesture = false; tries = 0;
  // VR, playing without sound: the gesture's resume is the whole fix; the run itself is fine.
  if (xrOn() && session().state === "playing" && game.hostedVr) { mark("gesture woke audio"); return; }
  mark("gesture restart");
  void run(async () => { try { await restartPlay(); } catch (error) { restartFailed(error); } });
};
addEventListener("pointerdown", onGesture, true); addEventListener("keydown", onGesture, true);
void playMouse();
