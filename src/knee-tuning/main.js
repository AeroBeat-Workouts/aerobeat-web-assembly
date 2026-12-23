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
import { chartPhases, createTuningSong, loadLoopAudio } from "./song.js";
import { createSimulatedAthlete } from "./hands.js";

/* global __AEROBEAT_THEME_KITS__ */
const LEVEL_NAMES = /** @type {Record<string,string>} */ ({ Easy: "Easy", Normal: "Normal", Hard: "Hard", Expert: "Expert", ExpertPlus: "Expert+" });
const MODES = /** @type {const} */ (["flow", "boxing"]);
const state = { mode: /** @type {"flow"|"boxing"} */ ("flow"), level: "Easy", kneesOnly: false, status: "Loading the song from BeatSaver…" };

// ---------------------------------------------------------------------------
// Settings: every mode × difficulty pair keeps its own values.
// ---------------------------------------------------------------------------
const song = createTuningSong({ level: state.level, clearMs: chartPrepMs }, loadLoopAudio());
/** @param {string} level */
const defaultPair = (level) => ({ ringLeadMs: chartPhases.rings, prepMs: chartPhases.prep, slamMs: chartPhases.slam,
  spawnDistanceWorldUnits: Math.round(song.spawnDistanceWorldUnits(level) * 10) / 10, flyInHeightWorldUnits: 50, flyInMs: 1000, speedScale: 1, sizeScale: 1,
  holdDurationMs: defaultKneeStrikeTuning.judge.holdDurationMs, contactToleranceMs: defaultKneeStrikeTuning.judge.contactToleranceMs,
  closeness: defaultKneeStrikeTuning.judge.pathRadius, handSpreadAtKnee: defaultKneeStrikeTuning.judge.handSpreadAtKnee });
/** @typedef {ReturnType<typeof defaultPair>} Pair */
/** @type {Record<string, Record<string, Pair>>} */
const pairs = Object.fromEntries(MODES.map((mode) => [mode, Object.fromEntries(kneeDifficulties.map((level) => [level, defaultPair(level)]))]));
const pair = () => pairs[state.mode][state.level];
/** The game's knee tuning for the pair on screen. */
const tuning = () => {
  const p = pair();
  return { timing: Object.fromEntries(kneeDifficulties.map((level) => [level, level === state.level ? { prepMs: p.prepMs, ringLeadMs: p.ringLeadMs } : null])), slamMs: p.slamMs,
    look: { spawnDistanceWorldUnits: p.spawnDistanceWorldUnits, flyInHeightWorldUnits: p.flyInHeightWorldUnits, flyInMs: p.flyInMs, speedScale: p.speedScale, sizeScale: p.sizeScale },
    judge: { ...defaultKneeStrikeTuning.judge, holdDurationMs: p.holdDurationMs, contactToleranceMs: p.contactToleranceMs,
      pathRadius: p.closeness, acquisitionRadius: p.closeness, terminalRadius: p.closeness, handSpreadAtKnee: p.handSpreadAtKnee } };
};
const settingsJson = () => JSON.stringify({ schema: "aerobeat/knee_strike_tuning", version: 2, pairs }, null, 2);

// ---------------------------------------------------------------------------
// The game, with the song and simulated hands; it plays inside the menu's own scene.
// ---------------------------------------------------------------------------
setGameSetupSnapshot({ ...getGameSetupSnapshot(), kneeStrikesEnabled: true });
const game = /** @type {any} */ (document.createElement("aero-game"));
game.serviceGraphFactory = (/** @type {object} */ options) => {
  const graph = /** @type {any} */ (createAeroGameServiceGraph(options));
  const athlete = createSimulatedAthlete({ mode: song.mode, auto: () => "perfect", nowMs: () => graph.audio.getClockSnapshot().positionSeconds * 1000,
    bounds: () => { const calibration = graph.input.getSnapshot().calibration; return calibration.calibrationId ? calibration.bounds : null; },
    strikes: () => graph.gameplay.getSnapshot().kneeHandSequences ?? [], notes: song.chartFor });
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: athlete.cv, video: athlete.video });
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
const host = () => ({ app: menu.app, camera: menu.context.camera, parent: menu.rig, theme: menu.theme });

// ---------------------------------------------------------------------------
// Play: flat in the menu world, or VR inside the menu's own XR session.
// ---------------------------------------------------------------------------
let work = Promise.resolve();
const say = (/** @type {string} */ text) => { state.status = text; heading?.redraw(); };
const run = (/** @type {() => Promise<unknown>} */ task) => { work = work.then(task).then(() => {}, (error) => { console.error(error); say(error instanceof Error ? error.message : String(error)); }); return work; };
const session = () => game.graph.gameplay.getSnapshot().session;
async function ready() { await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail; }
const loadBeat = async () => { await song.audioReady; if (game.graph.audio.getSource()?.id !== `${song.content.getSnapshot().packageId}:audio`) await game.loadSelectedAudio(); };
const xrOn = () => Boolean(menu.xr?.active);
const chosenChart = () => song.variantId(state.mode, state.level, xrOn(), state.kneesOnly);
const pairLabel = () => `${state.mode === "flow" ? "Flow" : "Boxing"} ${LEVEL_NAMES[state.level]}`;
const label = () => `${pairLabel()}${state.kneesOnly ? " (knees only)" : ""}`;
const hostedIdle = async () => { for (let i = 0; i < 100 && (game.hostedVr || game.hostedFlat || game.hostedPlayEnding); i += 1) await new Promise((done) => setTimeout(done, 50)); };
const playFlat = () => run(async () => {
  if (xrOn()) return;
  await hostedIdle();
  // Leaving VR pauses the VR run ("xr_exit"); end it so that pause cannot land on the flat run.
  if (["countdown", "playing", "paused_manual", "paused_tracking", "calibrating"].includes(session().state)) await game.stop();
  await ready(); await loadBeat();
  song.select(chosenChart()); game.kneeStrikeTuning = tuning();
  await game.playInHosted(host(), {}, { purpose: "play" });
  if (session().state === "paused_manual") { await game.resume(); game.setMenuOpen(false); }
  showHosted(true); say(`Playing ${label()} with simulated hands`);
});
const playVr = () => run(async () => {
  if (!xrOn()) return;
  if (game.hostedFlat) await game.endHostedPlay("host");
  await hostedIdle(); await loadBeat();
  song.select(chosenChart()); game.kneeStrikeTuning = tuning();
  say("VR: hold a T-pose to begin");
  await game.playInHostedVr(host(), {}, {});
  showHosted(true); say(`Playing ${label()} in VR`);
});
/** The native request stays on the click's own call stack. */
function toggleVr() {
  if (xrOn()) { menu.xr.exit().catch((/** @type {Error} */ error) => say(error.message)); return; }
  if (game.hostedFlat) void game.endHostedPlay("host").catch(() => {});
  menu.xr.enter("vr").then(playVr, (/** @type {Error} */ error) => say(`VR: ${error.message}`));
}
let wasXr = false;
menu.xr.onChange(() => {
  if (xrOn() === wasXr) return;
  wasXr = xrOn(); build();
  // The head pose is still the flat eye on the first XR frame.
  if (wasXr) setTimeout(() => pose?.home(), 600);
  if (!wasXr) { showHosted(false); setTimeout(() => void playFlat(), 100); }
});
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  if (event.detail?.reason !== "completed") return;
  // The song loop runs eight times, then starts over from the lead-in (Knees only included, so it never ends).
  void (xrOn() ? playVr() : playFlat());
});

/** A change made during the 3-2-1 resume countdown waits for it, so quick changes in a row all reach the game. */
const countedIn = async () => { for (let i = 0; i < 100 && session().state === "countdown"; i += 1) await new Promise((done) => setTimeout(done, 100)); };
/** Rebind only strikes that have not begun, through the game's own paused-change path. */
const retime = () => run(async () => {
  await countedIn(); game.kneeStrikeTuning = tuning();
  if (!["playing", "paused_manual"].includes(session().state)) return;
  if (session().state === "playing") await game.pause("manual");
  await game.prepareFutureKneeContent(); game.configureGameplayFromContent(true);
  await game.resume(); game.setMenuOpen(false); say("New timing applies from the next knee strike");
});
/** Mode, level or Song/Knees only changed: swap to that chart through the game's own paused variant change. */
const switchChart = () => run(async () => {
  await countedIn();
  song.update({ level: state.level }); game.kneeStrikeTuning = tuning();
  if (!["playing", "paused_manual"].includes(session().state)) { song.select(chosenChart()); return; }
  if (session().state === "playing") await game.pause("manual");
  await game.selectVariant(chosenChart()); await game.resume(); game.setMenuOpen(false); say(`Now playing ${label()}`);
});
const relook = () => { game.kneeStrikeTuning = tuning(); };

function download() {
  const url = URL.createObjectURL(new Blob([settingsJson()], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "knee-strike-tuning.json" });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say("Downloaded knee-strike-tuning.json");
}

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
  { label: "Ring hold", key: "holdDurationMs", help: "How long your hands must rest in the rings.", step: 10, min: 10, max: 400, unit: "ms", apply: retime },
  { label: "Slam time", key: "slamMs", help: "How long before the strike your hands start coming down.", step: 50, min: 200, max: 1200, unit: "ms", apply: retime,
    set: (p, v) => { p.slamMs = Math.min(v, p.ringLeadMs - 100); } },
  { label: "Hit window", key: "contactToleranceMs", help: "How far off the beat the strike can be and still count.", step: 10, min: 40, max: 300, unit: "ms", apply: retime },
  { label: "Closeness", key: "closeness", help: "How close your hands must stay to the rings and the path down.", step: .02, min: .1, max: .8, unit: "", digits: 2, apply: retime },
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
/** @type {any} */ let vrButton = null;
/** @type {any} */ let helpLine = null;
/** @type {any} */ let pose = null;
/** @type {(() => void) | null} */ let offGrab = null;

function build() {
  for (const it of parts) kit.remove(it);
  pose?.release(); offGrab?.(); offGrab = null; pose = null;
  parts = []; rows = []; tiles = []; helpFor = new Map();
  const m = kit.metrics, vr = m.id === "vr", k = m.TARGET_MIN, g = Math.round(m.TARGET_GAP / 2), pad = m.TARGET_GAP;
  const colW = Math.round(k * 7.2), W = 2 * colW + g + 2 * pad, headH = Math.round(m.BODY * 1.4 + m.TEXT_MIN * 1.5);
  const helpH = Math.round(m.TEXT_MIN * 1.8), H = 11 * k + 12 * g + headH + helpH + 2 * pad;
  const layout = kit.layout, cx = vr ? 800 : 800 + layout.width / 2 - 24 - W * FLAT_SCALE / 2, cy = 500, f = vr ? 1 : FLAT_SCALE;
  const depth = vr ? VR_DEPTH : 1.8, left = -W / 2 + pad, top = -H / 2 + pad, inner = W - 2 * pad;
  /** @param {string} name @param {number} x @param {number} y @param {number} w @param {number} h @param {(g:CanvasRenderingContext2D,w:number,h:number,it:any)=>void} draw @param {((it:any)=>void)} [onSelect] */
  const add = (name, x, y, w, h, draw, onSelect) => {
    const it = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name, depth, order: onSelect ? 902 : 901, x: cx + (x + w / 2) * f, y: cy + (y + h / 2) * f, w, h, draw, onSelect });
    it.layoutScale = f; it.root?.tags?.add("ray-overlay"); parts.push(it); return it;
  };
  const centred = (/** @type {CanvasRenderingContext2D} */ c, /** @type {string} */ s, /** @type {number} */ w, /** @type {number} */ h, color = palette.text) => fitText(c, s, w / 2, h / 2 + m.BODY * .36, { size: m.BODY, align: "center", max: w - 16, color });
  const bg = kit.add({ kind: "plate", noMat: true, panel: false, overlay: true, name: "knee-panel", depth, order: 900, x: cx, y: cy, w: W, h: H, draw: (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ w, /** @type {number} */ h) => fillPanel(c, w, h, 24) });
  bg.layoutScale = f; parts.unshift(bg);
  let y = top;
  vrButton = add("knee-vr", left, y, inner, k, (c, w, h) => { rowBackground(c, w, h); centred(c, xrOn() ? "Exit VR" : "Enter VR", w, h, palette.highlight); }, () => toggleVr());
  helpFor.set(vrButton, "Switch between the headset and the screen.");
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
  y += 6 * k + 6 * g;
  helpLine = add("knee-help", left, y, inner, helpH, (c, w, h) => fitText(c, helpText, w / 2, h / 2 + m.TEXT_MIN * .36,
    { size: m.TEXT_MIN, weight: helpText === IDLE_HELP ? 400 : 700, align: "center", color: helpText === IDLE_HELP ? palette.mutedText : palette.text, max: w - 16 }));
  y += helpH + g;
  helpFor.set(add("knee-download", left, y, inner, k, (c, w, h) => { rowBackground(c, w, h); centred(c, "Download JSON", w, h, palette.highlight); }, download), "Save every setting to a file.");
  if (vr) {
    pose = worldPose(parts, cx, cy, W, H, depth);
    offGrab = menu.xr.onGrab((/** @type {any} */ o, /** @type {any} */ d, /** @type {unknown} */ source) => pose.grab(o, d, source));
  }
}
function redrawAll() { for (const it of [...tiles, ...rows, heading, vrButton]) it?.redraw(); }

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
  const want = panelEngaged() ? 1 : REST_OPACITY;
  panelOpacity += (want - panelOpacity) * Math.min(1, dt * 12);
  if (Math.abs(want - panelOpacity) < .005) panelOpacity = want;
  for (const it of parts) it.fade = panelOpacity;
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
    rotation.transformVector(localTmp, localTmp).add(eye);
    part.root.setPosition(localTmp); part.root.setRotation(rotation);
    const size = part.px * scale * (part.layoutScale ?? 1); part.root.setLocalScale(size, size, size);
  }
});
build();

Object.assign(window, { __knee: { state, pairs, pair, game, menu, kit, get pose() { return pose; }, get parts() { return parts; }, get opacity() { return panelOpacity; }, get help() { return helpText; }, settingsJson,
  part: (/** @type {string} */ name) => parts.find((it) => it.key === name) ?? null } });
void playFlat();
