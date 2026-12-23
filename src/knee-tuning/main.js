// @ts-check
import "./isolate.js";
import "../index.js";
import { chartPrepMs, defaultKneeStrikeTuning, kneeDifficulties } from "../knee-strike-tuning.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { chartPhases, createTuningSong, loadLoopAudio } from "./song.js";
import { createSimulatedAthlete } from "./hands.js";

const panel = /** @type {HTMLElement} */ (document.querySelector("#panel")), stage = /** @type {HTMLElement} */ (document.querySelector("main"));
const state = { mode: "flow", level: "Easy", auto: "perfect", reconverted: false };
/** Easy starts from the converted chart. Other levels stay unset until Derrick picks them. @type {Record<string,{prepMs:number,ringLeadMs:number}|null>} */
const timing = { Easy: { prepMs: chartPrepMs, ringLeadMs: chartPhases.rings }, Normal: null, Hard: null, Expert: null, ExpertPlus: null };
const look = { ...defaultKneeStrikeTuning.look }, judge = { ...defaultKneeStrikeTuning.judge }; let slamMs = /** @type {number} */ (chartPhases.slam);
const levelTiming = () => timing[state.level] ?? { prepMs: chartPhases.prep, ringLeadMs: chartPhases.rings };
const tuning = () => ({ timing: structuredClone(timing), slamMs: slamMs === chartPhases.slam ? null : slamMs, look: { ...look }, judge: { ...judge } });
const clearMs = () => state.reconverted ? levelTiming().prepMs : chartPrepMs;

const song = createTuningSong({ level: state.level, clearMs: clearMs() }, loadLoopAudio());
setGameSetupSnapshot({ ...getGameSetupSnapshot(), kneeStrikesEnabled: true });
const game = /** @type {any} */ (document.createElement("aero-game"));
game.serviceGraphFactory = (/** @type {object} */ options) => {
  const graph = /** @type {any} */ (createAeroGameServiceGraph(options));
  const athlete = createSimulatedAthlete({ mode: song.mode, auto: () => state.auto, nowMs: () => graph.audio.getClockSnapshot().positionSeconds * 1000,
    bounds: () => { const calibration = graph.input.getSnapshot().calibration; return calibration.calibrationId ? calibration.bounds : null; },
    strikes: () => graph.gameplay.getSnapshot().kneeHandSequences ?? [], notes: song.chartFor });
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: athlete.cv, video: athlete.video });
};
game.kneeStrikeTuning = tuning();
stage.append(game);

const say = (/** @type {string} */ text, bad = false) => { const line = panel.querySelector("#status"); if (line) { line.textContent = text; line.className = bad ? "warn" : ""; } };
let work = Promise.resolve();
const run = (/** @type {() => Promise<unknown>} */ task) => { work = work.then(task).then(() => {}, (error) => { console.error(error); say(error instanceof Error ? error.message : String(error), true); }); return work; };
const session = () => game.graph.gameplay.getSnapshot().session;
async function ready() { await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail; }
// The stub library never runs the package-load path, so load the song loop here.
const loadBeat = async () => { await song.audioReady; if (game.graph.audio.getSource()?.id !== `${song.content.getSnapshot().packageId}:audio`) await game.loadSelectedAudio(); };
const chosenChart = () => song.variantId(state.mode, state.level, Boolean(game.xrPresentation));
const start = () => run(async () => {
  if (game.xrPresentation) await game.exitVr();
  song.select(chosenChart()); game.kneeStrikeTuning = tuning();
  await loadBeat();
  await game.startSession("play", { requireDownloaded: true }); game.setMenuOpen(false, { freshSession: true }); say("Playing with simulated hands");
});
const playVr = () => { song.select(song.variantId(state.mode, state.level, true)); game.kneeStrikeTuning = tuning(); void game.playInVr().catch((/** @type {Error} */ error) => say(error.message, true)); say("VR: hold a T-pose to begin. A / B change ring lead, X changes level."); };
/** A change made during the 3-2-1 resume countdown waits for it, so quick changes in a row all reach the game. */
const countedIn = async () => { for (let i = 0; i < 100 && session().state === "countdown"; i += 1) await new Promise((done) => setTimeout(done, 100)); };
/** Rebind only strikes that have not begun, through the game's own paused-change path. */
const retime = () => { draw(); return run(async () => {
  await countedIn();
  song.update({ level: state.level, clearMs: clearMs() }); game.kneeStrikeTuning = tuning();
  if (!["playing", "paused_manual"].includes(session().state)) return;
  if (session().state === "playing") await game.pause("manual");
  await game.prepareFutureKneeContent(); game.configureGameplayFromContent(true);
  await game.resume(); game.setMenuOpen(false); say("New timing applies from the next knee strike");
}); };
/** Mode or level changed: swap to that chart through the game's own paused variant change. */
const switchChart = () => { draw(); return run(async () => {
  await countedIn();
  song.update({ level: state.level, clearMs: clearMs() }); game.kneeStrikeTuning = tuning();
  if (!["playing", "paused_manual"].includes(session().state)) { song.select(chosenChart()); return; }
  if (session().state === "playing") await game.pause("manual");
  await game.selectVariant(chosenChart()); await game.resume(); game.setMenuOpen(false); say(`Now playing ${state.mode === "flow" ? "Flow" : "Boxing"} ${state.level}`);
}); };
const relook = () => { game.kneeStrikeTuning = tuning(); draw(); };

/** @typedef {{label:string,min:number,max:number,step:number,unit:string,get:()=>number,set:(value:number)=>void,apply:()=>unknown}} Control */
/** @type {Record<string,Control[]>} */
const groups = {
  "Timing for this level": [
    { label: "Prep before knee", min: 1200, max: 6000, step: 100, unit: "ms", get: () => levelTiming().prepMs, set: (v) => { timing[state.level] = { ringLeadMs: Math.min(levelTiming().ringLeadMs, v - 100), prepMs: v }; }, apply: retime },
    { label: "Rings before knee", min: 700, max: 5000, step: 100, unit: "ms", get: () => levelTiming().ringLeadMs, set: (v) => { timing[state.level] = { prepMs: Math.max(levelTiming().prepMs, v + 100), ringLeadMs: v }; }, apply: retime }
  ],
  "Look, all levels": [
    { label: "Spawn distance", min: 3, max: 72, step: 1, unit: "units", get: () => look.spawnDistanceWorldUnits ?? song.spawnDistanceWorldUnits(), set: (v) => { look.spawnDistanceWorldUnits = v; }, apply: relook },
    { label: "Fly-in height", min: 0, max: 50, step: 1, unit: "units", get: () => look.flyInHeightWorldUnits ?? 50, set: (v) => { look.flyInHeightWorldUnits = v; }, apply: relook },
    { label: "Fly-in time", min: 100, max: 3000, step: 100, unit: "ms", get: () => look.flyInMs ?? 1000, set: (v) => { look.flyInMs = v; }, apply: relook },
    { label: "Speed", min: .3, max: 3, step: .1, unit: "x", get: () => look.speedScale, set: (v) => { look.speedScale = v; }, apply: relook },
    { label: "Size", min: .4, max: 2.5, step: .1, unit: "x", get: () => look.sizeScale, set: (v) => { look.sizeScale = v; }, apply: relook }
  ],
  "Scoring, all levels": [
    { label: "Ring hold needed", min: 10, max: 400, step: 10, unit: "ms", get: () => judge.holdDurationMs, set: (v) => { judge.holdDurationMs = v; }, apply: retime },
    { label: "Slam time", min: 200, max: 1200, step: 50, unit: "ms", get: () => slamMs, set: (v) => { slamMs = v; }, apply: retime },
    { label: "Hit window, early or late", min: 40, max: 300, step: 10, unit: "ms", get: () => judge.contactToleranceMs, set: (v) => { judge.contactToleranceMs = v; }, apply: retime },
    { label: "Closeness allowed", min: .1, max: .8, step: .02, unit: "cells", get: () => judge.pathRadius, set: (v) => { judge.pathRadius = judge.acquisitionRadius = judge.terminalRadius = v; }, apply: retime },
    { label: "Hand gap at knee", min: 0, max: .5, step: .02, unit: "cells", get: () => judge.handSpreadAtKnee, set: (v) => { judge.handSpreadAtKnee = v; }, apply: retime }
  ]
};
const copyText = () => JSON.stringify({ schema: "aerobeat/knee_strike_tuning", version: 1, ...tuning() }, null, 2);

panel.innerHTML = `<h1>Knee strike tuning</h1><small>Uses the game's own drawing, movement, scoring and hit words. Nothing here is saved or sent.</small>
<div class="bar"><button class="main" id="start">Start / restart</button><button id="vr">Play in VR</button></div><div id="status" role="status">Loading game…</div>
<div class="bar"><select id="mode" aria-label="Mode"><option value="flow">Flow</option><option value="boxing">Boxing</option></select><select id="level" aria-label="Difficulty">${kneeDifficulties.map((level) => `<option>${level}</option>`).join("")}</select>
<select id="auto" aria-label="Simulated hands"><option value="perfect">Auto: Great</option><option value="good">Auto: Good (late)</option><option value="miss">Auto: Miss</option></select></div>
<h2>Timeline before the knee hit</h2><div id="strip"></div><div id="fit"></div><label><input type="checkbox" id="reconverted"> Preview as if songs were reconverted for this prep time</label><div id="groups"></div>
<h2>All levels</h2><table id="levels"></table><button id="unset">Clear this level</button>
<h2>Settings</h2><div class="bar"><button class="main" id="copy">Copy settings</button></div><textarea id="out" readonly aria-label="Settings to copy"></textarea>
<small>Every value is Derrick's to tune. The bonk reactions (one knee; rings follow the hands, gray, then fall) come from the December 11 notes and are not yet confirmed by Derrick.</small>`;
const $ = (/** @type {string} */ id) => /** @type {any} */ (panel.querySelector(`#${id}`));
/** @type {[Control,HTMLInputElement,HTMLInputElement][]} */ const inputs = [];
for (const [title, controls] of Object.entries(groups)) {
  const heading = document.createElement("h2"); heading.textContent = title; $("groups").append(heading);
  for (const control of controls) {
    const row = document.createElement("label"); row.className = "row"; row.textContent = `${control.label} (${control.unit})`;
    const slider = document.createElement("input"), box = document.createElement("input"); slider.type = "range"; box.type = "number"; slider.setAttribute("aria-label", `${control.label} slider`); slider.style.inlineSize = "100%"; box.style.inlineSize = "46px";
    for (const input of [slider, box]) { input.min = String(control.min); input.max = String(control.max); input.step = String(control.step);
      input.addEventListener("change", () => { const value = Number(input.value); if (input.value === "" || !Number.isFinite(value)) { draw(); return; } control.set(Math.max(control.min, Math.min(control.max, value))); control.apply(); }); }
    row.append(slider, box); $("groups").append(row); inputs.push([control, slider, box]);
  }
}
function draw() {
  for (const [control, slider, box] of inputs) slider.value = box.value = String(Number(control.get().toFixed(2)));
  const { prepMs, ringLeadMs } = levelTiming(), span = Math.max(chartPrepMs, prepMs) + 600, left = (/** @type {number} */ before) => `${(span - before) / span * 100}%`;
  const band = (/** @type {number} */ from, /** @type {number} */ to, /** @type {string} */ color, /** @type {string} */ text) => `<div style="inset-inline-start:${left(from)};inline-size:${(from - to) / span * 100}%;background:${color}">${text}</div>`;
  const gapFrom = clearMs(), empty = gapFrom - prepMs;
  $("strip").innerHTML = band(span, gapFrom, "#355", "notes") + (empty > 0 ? band(gapFrom, prepMs, "#7a5b16", `empty ${(empty / 1000).toFixed(1)}s`) : "") + band(prepMs, ringLeadMs, "#1f5870", "rings coming") + band(ringLeadMs, slamMs, "#27815a", "ready") + band(slamMs, 0, "#a34848", "slam");
  const needs = prepMs > chartPrepMs || ringLeadMs > chartPrepMs, order = ringLeadMs <= slamMs;
  $("fit").className = order || needs ? "warn" : "ok";
  $("fit").textContent = order ? "Rings must arrive before the slam starts." : needs ? "Longer than the 3.6 s kept clear in converted songs: rings would share the lane with normal notes unless songs are reconverted."
    : empty > 0 ? `Works with converted songs, but leaves ${(empty / 1000).toFixed(1)} s with no notes. Closing that gap needs reconverting.` : state.reconverted && prepMs < chartPrepMs ? "Preview only: converted songs still have the 3.6 s gap." : "Works with converted songs as they are.";
  $("levels").innerHTML = `<tr><th>Level</th><th>Prep</th><th>Rings</th></tr>${kneeDifficulties.map((level) => `<tr><td>${level}</td><td>${timing[level] ? `${timing[level].prepMs} ms` : "not chosen"}</td><td>${timing[level] ? `${timing[level].ringLeadMs} ms` : "chart: 1600 ms"}</td></tr>`).join("")}`;
  $("out").value = copyText();
}
$("start").onclick = start; $("vr").onclick = playVr;
const fitAuto = () => { const good = $("auto").querySelector('[value="good"]'), flow = state.mode === "flow"; good.disabled = flow; good.textContent = flow ? "Auto: Good (Boxing only: Flow scores every hit Great)" : "Auto: Good (late)"; if (flow && state.auto === "good") { $("auto").value = state.auto = "perfect"; } };
$("mode").onchange = () => { state.mode = $("mode").value; fitAuto(); void switchChart(); };
$("level").onchange = () => { state.level = $("level").value; void switchChart(); };
$("auto").onchange = () => { state.auto = $("auto").value; };
$("reconverted").onchange = () => { state.reconverted = $("reconverted").checked; void retime(); };
$("unset").onclick = () => { timing[state.level] = null; void retime(); };
$("copy").onclick = async () => { $("out").select(); try { await navigator.clipboard.writeText(copyText()); say("Settings copied"); } catch { say("Press Ctrl+C to copy the selected settings"); } };
fitAuto(); draw();

let held = false;
setInterval(() => {
  const graph = game.graph; if (!graph) return;
  // The song loop runs eight times, then starts over from the lead-in; VR stays in the same session.
  if (session().state === "completed" && game.sessionStartRequested && !game.xrPresentation) void start();
  if (!game.xrPresentation) { held = false; return; }
  const buttons = graph.renderer.getXrButtons?.(), more = buttons?.right?.primary, less = buttons?.right?.secondary, next = buttons?.left?.primary;
  if (!held && session().state === "playing" && (more || less || next)) {
    if (next) state.level = kneeDifficulties[(kneeDifficulties.indexOf(state.level) + 1) % kneeDifficulties.length];
    else { const { prepMs, ringLeadMs } = levelTiming(), lead = Math.max(slamMs + 100, Math.min(5000, ringLeadMs + (more ? 100 : -100))); timing[state.level] = { prepMs: Math.max(prepMs, lead + 100), ringLeadMs: lead }; }
    $("level").value = state.level; void (next ? switchChart() : retime());
  }
  held = Boolean(more || less || next);
  graph.renderer.setXrDevPanel?.({ lines: ["KNEE STRIKE TUNING", `Level  ${state.level}`, `Rings  ${levelTiming().ringLeadMs} ms before knee`, `Prep   ${levelTiming().prepMs} ms`, "", "A / B  rings earlier / later", "X      next level"] });
}, 100);
say("Loading the song from BeatSaver…");
void run(async () => { await ready(); await loadBeat(); say("Ready. Press Start, or Play in VR on a headset."); game.syncVrButton?.(); });
