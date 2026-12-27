// @ts-check
import "../knee-tuning/isolate.js";
import { AeroGame } from "../index.js";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { createHazardSong, packageId } from "./song.js";
import { createHazardAthlete } from "./hands.js";

const $ = id => document.getElementById(id);
const say = (text, bad = false) => { $("status").textContent = text; $("status").className = bad ? "warn" : ""; };
const state = { mode: "flow", hand: null, contact: true, turns: true };
const song = await createHazardSong();
const game = new AeroGame();
game.serviceGraphFactory = options => {
  const graph = createAeroGameServiceGraph(options);
  const athlete = createHazardAthlete({ mode: song.mode, contact: () => state.contact, nowMs: () => graph.audio.getClockSnapshot().positionSeconds * 1000,
    bounds: () => { const { calibration, tracking } = graph.input.getSnapshot(); return calibration.calibrationId && !tracking.freshCalibrationRequired ? calibration.bounds : null; }, notes: song.chartFor });
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: athlete.cv, video: athlete.video });
};
document.querySelector("main").append(game);
let work = Promise.resolve(), busy = false;
const controls = () => { for (const id of ["start", "vr", "stop", "mode", "hand", "turns"]) $(id).disabled = busy; };
const run = task => {
  busy = true; controls();
  work = work.then(task).catch(error => { console.error(error); say(error instanceof Error ? error.message : String(error), true); }).finally(() => { busy = false; controls(); });
  return work;
};
const selection = xr => xr && state.mode === "boxing" && state.turns ? { packageId, mode: null, direction: "lane-turns" } : null;
const configure = async xr => {
  await game.stop();
  await game.setAuthoredTransitionSelection(null);
  await song.setMode(state.mode);
  await game.setWorkoutModifiers({ oneHanded: state.hand });
  await game.setAuthoredTransitionSelection(selection(xr));
  if (game.graph.audio.getSource()?.id !== `${packageId}:audio`) await game.loadSelectedAudio();
};
const restart = async (xr = Boolean(game.xrPresentation)) => {
  await configure(xr);
  await game.startSession("play", { requireDownloaded: true, input: xr ? "xr" : "camera" });
  game.setMenuOpen(false, { freshSession: true });
  say(`${state.mode === "boxing" ? "Boxing" : "Flow"} · ${state.hand?.toUpperCase() ?? "both hands"} · ${xr ? "tracked VR" : "simulated desktop"}`);
};
$("start").onclick = () => run(async () => { if (game.xrPresentation) await game.exitVr(); await restart(false); });
$("stop").onclick = () => run(async () => { await game.stop(); say("Stopped. Start / restart to replay from zero."); });
$("vr").onclick = () => {
  if (game.xrPresentation) { void run(() => restart(true)); return; }
  // Queue the already-selected options, but request XR immediately in this user gesture.
  const prepared = game.setAuthoredTransitionSelection(selection(true));
  const playing = game.playInVr();
  void run(async () => {
    await prepared; await playing;
    // Native playInVr reports handled errors through the game snapshot, not rejection.
    if (!game.xrPresentation) throw new Error(game.getSnapshot().error?.message ?? "VR did not start. Check headset availability and try again.");
    say("VR uses tracked head and hands. A restart · B mode · X hand · Y exit.");
  });
};
const changed = () => run(async () => {
  state.mode = $("mode").value; state.hand = $("hand").value || null; state.turns = $("turns").checked;
  if (game.sessionStartRequested) await restart();
  else { await configure(Boolean(game.xrPresentation)); say("Ready. Start desktop or Play in VR."); }
});
$("mode").onchange = changed; $("hand").onchange = changed; $("turns").onchange = changed;
$("contact").onchange = () => { state.contact = $("contact").value === "contact"; };

let held = false;
setInterval(() => {
  if (!game.xrPresentation) { held = false; return; }
  const buttons = game.graph.renderer.getXrButtons?.(), a = buttons?.right?.primary, b = buttons?.right?.secondary, x = buttons?.left?.primary, y = buttons?.left?.secondary;
  if (!held && !busy && (a || b || x || y)) {
    if (y) void run(async () => { await game.stop(); await game.exitVr(); say("Exited VR. Start desktop or Play in VR."); });
    else {
      if (b) { state.mode = state.mode === "flow" ? "boxing" : "flow"; $("mode").value = state.mode; }
      if (x) { state.hand = state.hand === null ? "left" : state.hand === "left" ? "right" : null; $("hand").value = state.hand ?? ""; }
      void run(() => restart(true));
    }
  }
  held = Boolean(a || b || x || y);
  game.graph.renderer.setXrDevPanel?.({ lines: ["HAZARD FEEDBACK · SILENT", `${state.mode.toUpperCase()} · ${state.hand?.toUpperCase() ?? "BOTH HANDS"}`, state.hand ? "Avoidance hazards removed" : "Move head to dodge; hands to hit", "A restart · B mode · X hand · Y exit", "Boxing: left 22.5s / right 32.5s"] });
}, 100);
void run(async () => {
  await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail;
  await configure(false); say("Ready. Start desktop or Play in VR."); game.syncVrButton?.();
});
