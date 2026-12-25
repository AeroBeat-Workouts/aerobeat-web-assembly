// @ts-check
// Saber grip tuning page (review/saber-tune, aerobeat-web-renderer-fpq). The real game plays a generated Flow
// song in VR; the held-controller saber rotation in grip space (pitch, yaw, roll, offset along the blade) is
// tuned live, on both hands (the right mirrors yaw and roll). Collider and visual share the values: they are
// applied in judgeGrip (src/xr-equipment-source.js). On a desktop without a headset, IWER emulates a Quest 3
// with Touch Plus controllers and the mouse orbits the view around the held saber.
import { loadSaved, save } from "./store.js";
import "../knee-tuning/isolate.js";
import "../index.js";
import { XRDevice, metaQuest3, metaQuestTouchPlus } from "iwer";
import { createAeroGameServiceGraph } from "../service-graph.js";
import { getXrSaberGripTuning, setXrSaberGripTuning, xrSaberGripTiltDeg, xrSaberGripTuningDefault } from "../xr-equipment-source.js";
import { createTuningSong } from "./song.js";
import { createSimulatedAthlete } from "../knee-tuning/hands.js";

/** @typedef {{pitchDeg:number,yawDeg:number,rollDeg:number,offsetCm:number}} Tuning */
const panel = /** @type {HTMLElement} */ (document.querySelector("#panel")), stage = /** @type {HTMLElement} */ (document.querySelector("main"));
const readout = /** @type {HTMLElement} */ (document.querySelector("#readout")), orbitPad = /** @type {HTMLElement} */ (document.querySelector("#orbit"));
/** @type {Record<string,{label:string,tuning:Tuning}>} */
const PRESETS = {
  straight: { label: "Straight 0°", tuning: { ...xrSaberGripTuningDefault } },
  tilted: { label: "Tilted 45°", tuning: { pitchDeg: xrSaberGripTiltDeg, yawDeg: 0, rollDeg: 0, offsetCm: 0 } }
};
const AXES = /** @type {const} */ ([
  { key: "pitchDeg", name: "pitch", unit: "°", min: -180, max: 180, fine: 1, coarse: 5 },
  { key: "yawDeg", name: "yaw", unit: "°", min: -180, max: 180, fine: 1, coarse: 5 },
  { key: "rollDeg", name: "roll", unit: "°", min: -180, max: 180, fine: 1, coarse: 5 },
  { key: "offsetCm", name: "offset", unit: " cm", min: -30, max: 30, fine: 0.5, coarse: 2 }
]);
const state = { axis: 0, preset: "straight" };
const round = (/** @type {number} */ v) => Math.round(v * 10) / 10;
const text = (/** @type {Tuning} */ t = getXrSaberGripTuning()) => `L/R pitch ${round(t.pitchDeg)}° yaw ${round(t.yawDeg)}° roll ${round(t.rollDeg)}° offset ${round(t.offsetCm)} cm`;

/** Apply, show, log and remember a tuning. @param {Partial<Tuning>} change @param {boolean} [remember] */
function apply(change, remember = true) {
  const next = { ...getXrSaberGripTuning(), ...change };
  for (const axis of AXES) { let v = Number(next[axis.key]); if (axis.unit === "°") v = ((v + 180) % 360 + 360) % 360 - 180; next[axis.key] = Math.max(axis.min, Math.min(axis.max, round(v))); }
  const before = text(); const tuning = setXrSaberGripTuning(next);
  if (remember) save({ ...tuning }); else save(null);
  if (text() !== before) console.info(`[saber-tune] ${text()}`);
  draw();
}
const saved = loadSaved();
if (saved) { try { apply(saved); } catch { save(null); } }
console.info(`[saber-tune] start ${text()}${saved ? " (saved values)" : " (default: Straight 0°)"}`);

// Desktop without a headset: emulate a Quest 3 (IWER) before the game asks for WebXR.
const forced = new URLSearchParams(location.search).get("iwer");
const nativeVr = forced === "1" ? false : forced === "0" ? true : await Promise.resolve(navigator.xr?.isSessionSupported?.("immersive-vr")).catch(() => false) === true;
/** @type {any} */ let device = null;
if (!nativeVr) { device = new XRDevice(metaQuest3, { stereoEnabled: false }); device.installRuntime({ forceInstall: true }); /** @type {any} */ (window).__xrDevice = device; }

const song = createTuningSong({ level: "Expert", reactionMs: 1000, everyMs: 9000, clearMs: 0 });
const game = /** @type {any} */ (document.createElement("aero-game"));
game.serviceGraphFactory = (/** @type {object} */ options) => {
  const graph = /** @type {any} */ (createAeroGameServiceGraph(options));
  const athlete = createSimulatedAthlete({ mode: song.mode, auto: () => "miss", nowMs: () => graph.audio.getClockSnapshot().positionSeconds * 1000, bounds: () => null, strikes: () => [], notes: song.chartFor });
  return Object.freeze({ ...graph, content: song.content, authoring: song.authoring, cv: athlete.cv, video: athlete.video });
};
stage.append(game);
/** @type {any} */ (window).__saberTune = { game, apply, text, preset: (/** @type {string} */ id) => preset(id), reset: () => reset(), state, get orbit() { return orbit; }, get device() { return device; } };

const help = [
  "Right stick up/down   change value by 1° (0.5 cm); hold to repeat",
  "Left stick up/down    change value by 5° (2 cm)",
  "A / B                 next / previous value",
  "X                     next preset (Straight 0°, Tilted 45°)",
  "Y                     reset to Straight 0° and forget saved values"
];
panel.innerHTML = `<h1>Saber grip tuning</h1><small>Real Flow play. Changes turn the saber in your hand on both hands (the right hand is mirrored). What you see is what hits. Values are saved in this browser.</small>
<div class="bar"><button class="main" id="vr">${nativeVr ? "Enter VR and play Flow" : "Play Flow (emulated Quest 3)"}</button></div><div id="status" role="status">Loading game…</div>
<h2>Presets</h2><div class="bar"><button id="p-straight">Straight 0°</button><button id="p-tilted">Tilted 45°</button><button id="p-reset">Reset</button></div>
<h2>Saber rotation in the hand</h2><div id="axes"></div>
<small>pitch: + leans the blade from the handle toward your arm (Latest: 0°). yaw: turns the blade left/right. roll: turns it around the controller handle. offset: + slides the saber toward its tip.</small>
<h2>In VR</h2><ul>${help.map((line) => `<li>${line.replace(/ {2,}/u, ": ").replace(/ {2,}/gu, " ")}</li>`).join("")}</ul><small>Start: hold a T-pose (arms straight out) for a second; the song starts after the countdown. Hold the thumbstick click for 1 s to pause.</small>
<div id="desk" ${nativeVr ? "hidden" : ""}><h2>Desktop view</h2><small>Drag the picture to orbit, scroll to zoom.</small><div class="bar"><button data-target="right">Orbit right hand</button><button data-target="left">Orbit left hand</button><button data-target="both">Orbit both</button><button id="headset">Headset view</button><button id="vrpanel">Look at VR panel</button></div></div>`;
const $ = (/** @type {string} */ id) => /** @type {any} */ (panel.querySelector(`#${id}`));
const say = (/** @type {string} */ line, bad = false) => { $("status").textContent = line; $("status").className = bad ? "warn" : ""; };
/** @type {[typeof AXES[number],HTMLInputElement,HTMLInputElement,HTMLLabelElement][]} */ const inputs = [];
for (const axis of AXES) {
  const row = document.createElement("label"); row.className = "row"; row.textContent = axis.name;
  const slider = document.createElement("input"), box = document.createElement("input"); slider.type = "range"; box.type = "number";
  for (const input of [slider, box]) { input.min = String(axis.min); input.max = String(axis.max); input.step = String(axis.unit === "°" ? 1 : 0.5); input.setAttribute("aria-label", `${axis.name} ${input.type}`);
    input.addEventListener("input", () => { const v = Number(input.value); if (input.value !== "" && Number.isFinite(v)) apply({ [axis.key]: v }); }); }
  row.append(slider, box); $("axes").append(row); inputs.push([axis, slider, box, row]);
}
function draw() {
  const t = getXrSaberGripTuning();
  for (const [axis, slider, box, row] of inputs) { if (document.activeElement !== box) box.value = String(t[axis.key]); slider.value = String(t[axis.key]); row.classList.toggle("sel", AXES[state.axis] === axis); }
  readout.textContent = `${text(t)}\nselected: ${AXES[state.axis].name}`;
}
const preset = (/** @type {string} */ id) => { state.preset = id; apply(PRESETS[id].tuning); };
$("p-straight").onclick = () => preset("straight"); $("p-tilted").onclick = () => preset("tilted");
const reset = () => { state.preset = "straight"; apply(xrSaberGripTuningDefault, false); console.info("[saber-tune] reset to Straight 0° (saved values cleared)"); };
$("p-reset").onclick = reset;
draw();

// ---- Play ---------------------------------------------------------------------------------------------
async function ready() { await game.lifecycleIntentTail; await game.refreshLibrary(); if (game.pendingLibrarySelection) await game.pendingLibrarySelection; await game.lifecycleIntentTail; }
const loadBeat = async () => { if (game.graph.audio.getSource()?.id !== `${song.content.getSnapshot().packageId}:audio`) await game.loadSelectedAudio(); };
let booted = false;
const play = () => { if (!booted || game.xrPresentation) return; song.setMode("flow"); say(nativeVr ? "In VR: hold a T-pose to start." : "Emulated VR: calibrating, then Flow plays.");
  void game.playInVr().catch((/** @type {Error} */ error) => say(error.message, true)); };
$("vr").onclick = play;

// ---- VR controls (thumbsticks and face buttons) -------------------------------------------------------
const held = { a: false, b: false, x: false, y: false }, stick = { right: { dir: 0, next: 0 }, left: { dir: 0, next: 0 } };
const presetIds = Object.keys(PRESETS);
function pollVr(/** @type {any} */ graph, /** @type {number} */ now) {
  /** @type {Record<string,any>} */ const pads = {};
  for (const source of graph.renderer.app?.xr?.input?.inputSources ?? []) { const pad = source.inputSource?.gamepad; if (pad && (source.handedness === "left" || source.handedness === "right")) pads[source.handedness] = pad; }
  const press = (/** @type {"a"|"b"|"x"|"y"} */ key, /** @type {any} */ pad, /** @type {number} */ index) => { const down = Boolean(pad?.buttons?.[index]?.pressed), edge = down && !held[key]; held[key] = down; return edge; };
  if (press("a", pads.right, 4)) { state.axis = (state.axis + 1) % AXES.length; draw(); }
  if (press("b", pads.right, 5)) { state.axis = (state.axis + AXES.length - 1) % AXES.length; draw(); }
  if (press("x", pads.left, 4)) preset(presetIds[(presetIds.indexOf(state.preset) + 1) % presetIds.length]);
  if (press("y", pads.left, 5)) reset();
  for (const hand of /** @type {const} */ (["right", "left"])) {
    const y = Number(pads[hand]?.axes?.[3] ?? 0), dir = y < -0.6 ? 1 : y > 0.6 ? -1 : 0, s = stick[hand];
    if (dir !== s.dir) { s.dir = dir; s.next = now; }
    if (dir && now >= s.next) {
      const axis = AXES[state.axis], step = hand === "right" ? axis.fine : axis.coarse;
      apply({ [axis.key]: getXrSaberGripTuning()[axis.key] + dir * step });
      s.next = now + (s.next === now ? 400 : 120);
    }
  }
}
const vrLines = () => ["SABER GRIP TUNING", text(), `selected: ${AXES[state.axis].name.toUpperCase()}`, "", ...help];

// ---- Desktop: emulated hands and the orbit camera -----------------------------------------------------
const orbit = { target: "right", yaw: 0, pitch: 18, distance: 0.55, headset: false, panel: false, drag: /** @type {{x:number,y:number}|null} */ (null) };
for (const button of panel.querySelectorAll("[data-target]")) /** @type {HTMLElement} */ (button).onclick = () => { orbit.target = /** @type {HTMLElement} */ (button).dataset.target ?? "right"; orbit.headset = orbit.panel = false; };
$("headset").onclick = () => { orbit.headset = true; orbit.panel = false; };
$("vrpanel").onclick = () => { orbit.panel = true; orbit.headset = false; };
orbitPad.addEventListener("pointerdown", (event) => { orbit.drag = { x: event.clientX, y: event.clientY }; orbit.headset = orbit.panel = false; orbitPad.setPointerCapture(event.pointerId); });
orbitPad.addEventListener("pointermove", (event) => { if (!orbit.drag) return; orbit.yaw -= (event.clientX - orbit.drag.x) * 0.4; orbit.pitch = Math.max(-80, Math.min(80, orbit.pitch + (event.clientY - orbit.drag.y) * 0.4)); orbit.drag = { x: event.clientX, y: event.clientY }; });
orbitPad.addEventListener("pointerup", () => { orbit.drag = null; });
orbitPad.addEventListener("wheel", (event) => { event.preventDefault(); orbit.distance = Math.max(0.15, Math.min(3, orbit.distance * (event.deltaY > 0 ? 1.1 : 1 / 1.1))); }, { passive: false });
/** @type {any} */ let markers = null;
function deskFrame(/** @type {any} */ graph) {
  const presentation = game.xrPresentation, R = graph.renderer, pc = R.playcanvas, c = presentation?.calibration;
  orbitPad.classList.toggle("on", Boolean(presentation));
  if (!presentation || !pc || !c) return;
  const V = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ d) => new pc.Vec3(a, b, d);
  const setRay = (/** @type {"left"|"right"} */ hand, /** @type {any} */ p, /** @type {any} */ q) => {
    const grip = new pc.Mat4().setTRS(p, q, V(1, 1, 1)), ray = new pc.Mat4().mul2(grip, new pc.Mat4().set(metaQuestTouchPlus.layout[hand].gripOffsetMatrix).invert());
    const rp = ray.getTranslation(), rq = new pc.Quat().setFromMat4(ray), ctl = device.controllers[hand]; ctl.position.set(rp.x, rp.y, rp.z); ctl.quaternion.set(rq.x, rq.y, rq.z, rq.w); };
  if (presentation.playCalibrationId === null) {
    // T-pose until the game calibrates (arms straight out at shoulder height).
    device.position.set(0, 1.6, 0); device.quaternion.set(0, 0, 0, 1);
    for (const hand of /** @type {const} */ (["left", "right"])) { device.controllers[hand].position.set(hand === "left" ? -0.8 : 0.8, 1.4, -0.05); device.controllers[hand].quaternion.set(0, 0, 0, 1); }
    return;
  }
  // Neutral fist at chest height in front: forearm from the shoulder, thumb up, handle leaning 30° toward the forearm.
  const yaw = c.facingYawRad, fw = V(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw)), base = V(c.bodyCentreM.x, 0, c.bodyCentreM.z);
  const at = (/** @type {number} */ r, /** @type {number} */ up, /** @type {number} */ f) => base.clone().add(rt.clone().mulScalar(r)).add(V(0, up, 0)).add(fw.clone().mulScalar(f));
  /** @type {Record<string,{p:any,F:any,q:any}>} */ const want = {};
  for (const hand of /** @type {const} */ (["left", "right"])) {
    const s = hand === "left" ? -1 : 1, shoulder = at(s * 0.18, c.shoulderHeightM, 0), p = at(s * 0.24, c.shoulderHeightM - 0.22, 0.42), F = p.clone().sub(shoulder).normalize();
    const up = V(0, 1, 0), thumb = up.clone().sub(F.clone().mulScalar(up.dot(F))).normalize(), th = 30 * Math.PI / 180;
    const Z = thumb.clone().mulScalar(Math.cos(th)).add(F.clone().mulScalar(Math.sin(th))).normalize().mulScalar(-1), X = new pc.Vec3().cross(up, Z).normalize(), Y = new pc.Vec3().cross(Z, X).normalize();
    const m = new pc.Mat4(), d = m.data; d[0] = X.x; d[1] = X.y; d[2] = X.z; d[4] = Y.x; d[5] = Y.y; d[6] = Y.z; d[8] = Z.x; d[9] = Z.y; d[10] = Z.z;
    want[hand] = { p, F, q: new pc.Quat().setFromMat4(m) }; setRay(hand, p, want[hand].q);
  }
  // Hand stand-ins (desktop only): grey controller handle along grip Z with a blue thumb end, yellow forearm.
  const rig = R.xr?.rig;
  if (rig && !markers) {
    const mat = (/** @type {string} */ hex) => { const m = new pc.StandardMaterial(); m.useLighting = false; m.diffuse = new pc.Color(0, 0, 0); m.emissive = new pc.Color().fromString(hex); m.update(); return m; };
    const part = (/** @type {any} */ parent, /** @type {string} */ type, /** @type {string} */ color, /** @type {number[]} */ pos, /** @type {number[]} */ scale) => { const e = new pc.Entity("saber-tune-hand", R.app); e.addComponent("render", { type, material: mat(color), castShadows: false }); e.setLocalPosition(pos[0], pos[1], pos[2]); e.setLocalScale(scale[0], scale[1], scale[2]); parent.addChild(e); return e; };
    markers = {};
    for (const hand of ["left", "right"]) { const root = new pc.Entity(`saber-tune-${hand}`, R.app), arm = new pc.Entity("arm", R.app); root.addChild(arm);
      part(root, "box", "#8a939c", [0, 0, 0], [0.032, 0.038, 0.11]); part(root, "box", "#3a7bff", [0, 0, -0.06], [0.034, 0.04, 0.012]); part(root, "sphere", "#ffffff", [0, 0, 0], [0.012, 0.012, 0.012]);
      part(arm, "box", "#ffd400", [0, 0, 0.13], [0.03, 0.03, 0.2]); rig.addChild(root); markers[hand] = { root, arm }; }
  }
  const grips = R.getXrGripPoses?.() ?? {};
  for (const hand of /** @type {const} */ (["left", "right"])) {
    const gp = grips[hand], m = markers?.[hand]; if (!gp || !m) continue;
    m.root.setLocalPosition(gp.position.x, gp.position.y, gp.position.z); m.root.setLocalRotation(gp.orientation.x, gp.orientation.y, gp.orientation.z, gp.orientation.w);
    const back = new pc.Quat(gp.orientation.x, gp.orientation.y, gp.orientation.z, gp.orientation.w).invert().transformVector(want[hand].F.clone().mulScalar(-1)).normalize(), z = V(0, 0, 1), axis = new pc.Vec3().cross(z, back);
    m.arm.setLocalRotation(axis.length() < 1e-6 ? new pc.Quat() : new pc.Quat().setFromAxisAngle(axis.normalize(), Math.acos(Math.max(-1, Math.min(1, z.dot(back)))) * 180 / Math.PI));
  }
  // Camera: the headset view, or an orbit around the chosen hand.
  const vrPanel = R.xrDevPanel?.entity;
  if (orbit.panel && vrPanel) { const eye = at(0, c.shoulderHeightM + 0.25, 0.08), p = vrPanel.getLocalPosition(), dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
    const q = new pc.Quat().setFromEulerAngles(Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI, Math.atan2(-dx, -dz) * 180 / Math.PI, 0); device.position.set(eye.x, eye.y, eye.z); device.quaternion.set(q.x, q.y, q.z, q.w); device.fovy = 60 * Math.PI / 180; return; }
  if (orbit.headset) { const eye = at(0, c.shoulderHeightM + 0.25, 0.08), q = new pc.Quat().setFromEulerAngles(-28, yaw * 180 / Math.PI, 0); device.position.set(eye.x, eye.y, eye.z); device.quaternion.set(q.x, q.y, q.z, q.w); device.fovy = 70 * Math.PI / 180; return; }
  const target = orbit.target === "both" ? want.left.p.clone().add(want.right.p).mulScalar(0.5) : want[orbit.target].p.clone().add(fw.clone().mulScalar(0.3));
  const distance = orbit.target === "both" ? orbit.distance * 2.2 : orbit.distance;
  const heading = yaw * 180 / Math.PI + orbit.yaw, h = heading * Math.PI / 180, e = orbit.pitch * Math.PI / 180;
  const eye = target.clone().add(V(Math.sin(h) * Math.cos(e) * distance, Math.sin(e) * distance, Math.cos(h) * Math.cos(e) * distance));
  const q = new pc.Quat().setFromEulerAngles(-orbit.pitch, heading, 0); device.position.set(eye.x, eye.y, eye.z); device.quaternion.set(q.x, q.y, q.z, q.w); device.fovy = 60 * Math.PI / 180;
}

setInterval(() => {
  const graph = game.graph; if (!graph) return;
  const now = performance.now();
  if (game.xrPresentation) { pollVr(graph, now); graph.renderer.setXrDevPanel?.({ lines: vrLines() }); }
  if (device) { try { deskFrame(graph); } catch (error) { console.error("[saber-tune] desktop view", error); } }
  const session = graph.gameplay.getSnapshot().session;
  if (game.xrPresentation && session?.state === "playing") say("Playing Flow. Adjust the saber while you swing.");
}, 16);
void (async () => { try { await ready(); await loadBeat(); booted = true; game.syncVrButton?.(); say(nativeVr ? "Ready. Press Enter VR." : "Ready. Starting emulated VR…"); if (!nativeVr) play(); } catch (error) { console.error(error); say(error instanceof Error ? error.message : String(error), true); } })();
