// @ts-check
// Private studio: no model geometry, pose synthesis, game state or scoring here.
import * as pc from "playcanvas";
import { GhostActor, normalizeGhostFrame } from "@ghost-model/production-actor";
import { parseXrCapture } from "../xr-capture-replay.js";
import { parsePlayMovementFile } from "../play-movement-replay.js";
import { createWebcamGhostSource, createXrGhostSource } from "../ghost-playback.js";
import defaultMedia from "./ghosts-model-media.json";
const sources = __GHOST_MODEL_SOURCES__;
const media = __GHOST_MODEL_MEDIA__ ?? defaultMedia;
const $ = id => document.getElementById(id);
const canvas = $("model-canvas");
const actor = new GhostActor();
let app, camera, source, capture, selected, playing = false, orbiting = false, busy = false;
const initialTime = Number(new URLSearchParams(location.search).get("songMs") ?? 10000);
let songMs = Number.isFinite(initialTime) && initialTime >= 0 ? initialTime : 10000, orbitDegrees = 0, lastTime = 0, framing = null;
const api = window.__ghostModel = { ready: false, error: null, selectSource, renderAt, describe };
function fail(error) {
  api.error = error instanceof Error ? error.message : String(error);
  $("error").textContent = api.error; playing = orbiting = false; actor.hide();
  $("status").textContent = "Not valid render evidence — fix the recording/render error before capture.";
}
function describe() { return { ...actor.describe(), source: selected?.id ?? null, songMs, orbitDegrees, ready: api.ready, error: api.error }; }
const tickLabels = [];
let ruler, floorEntity;
function box(name, position, scale, material) {
  const e = new pc.Entity(name); e.addComponent("render", { type: "box", castShadows: false, receiveShadows: false });
  e.render.material = material; e.setLocalPosition(...position); e.setLocalScale(...scale); app.root.addChild(e); return e;
}
function placeCamera() {
  if (!framing) return;
  const { centre, radius, floor } = framing, angle = orbitDegrees * Math.PI / 180;
  // Production forward is -Z: front camera is on -Z, never rotate the actor/poses.
  camera.setPosition(centre.x + Math.sin(angle) * radius, centre.y + .25, centre.z - Math.cos(angle) * radius);
  camera.lookAt(centre);
  // Keep the comparison ruler alongside the body at every orbit angle, not in front of it.
  const right = camera.right.clone();
  const rulerPoint = centre.clone().add(right.clone().mulScalar(3.6));
  ruler.setPosition(rulerPoint.x, floor, rulerPoint.z);
  ruler.setEulerAngles(0, 180 - orbitDegrees, 0);
  for (let i = 0; i < tickLabels.length; i++) {
    const labelPoint = centre.clone().add(right.clone().mulScalar(3.85)); labelPoint.y = floor + i;
    const p = camera.camera.worldToScreen(labelPoint);
    tickLabels[i].style.left = `${p.x * canvas.clientWidth / canvas.width}px`;
    tickLabels[i].style.top = `${p.y * canvas.clientHeight / canvas.height}px`;
  }
}
function frameStudio() {
  // Frame actual production body bounds without changing actor root placement or scale.
  const instances = actor.parts.filter(e => !/hilt|blade|glove/.test(e.name)).flatMap(e => e.render?.meshInstances ?? []);
  if (!instances.length) throw new Error("Production actor has no visible body meshes");
  const bounds = instances[0].aabb.clone();
  for (const instance of instances.slice(1)) bounds.add(instance.aabb);
  const floor = bounds.getMin().y, centre = bounds.center.clone();
  centre.y = floor + Math.max(5, bounds.halfExtents.y * 2) / 2;
  framing = { centre, floor, radius: Math.max(9, bounds.halfExtents.y * 4.8) };
  floorEntity.setPosition(0, framing.floor - .025, 0);
}
async function selectSource(id) {
  playing = orbiting = false;
  const descriptor = sources.find(s => s.id === id);
  if (!descriptor) throw new Error(`No configured original recording: ${id}`);
  api.ready = false; api.error = null; $("error").textContent = ""; actor.hide();
  await capture?.dispose?.(); capture = null; source = null;
  const response = await fetch(new URL(descriptor.url, document.baseURI));
  if (!response.ok) throw new Error(`Recording download failed: ${response.status}`);
  const blob = await response.blob();
  if (blob.size > 10 * 1024 * 1024) throw new Error("Numeric recording exceeds 10 MiB compressed limit");
  if (descriptor.inputKind === "xr") {
    // Match the production session's decoded-size bound before using the genuine parser.
    const stream = blob.stream().pipeThrough(new DecompressionStream("gzip"));
    const reader = stream.getReader(), chunks = []; let size = 0;
    try { for (;;) { const { value, done } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > 64 * 1024 * 1024) throw new Error("XR recording exceeds 64 MiB decoded limit"); chunks.push(value);
    } } finally { await reader.cancel(); reader.releaseLock(); }
    capture = await parseXrCapture(await new Blob(chunks).arrayBuffer());
    if (capture.header.inputKind !== "xr" || capture.header.purpose !== "play" || capture.header.complete !== true || capture.header.map?.mode !== descriptor.mode) throw new Error("Original XR Play identity/mode mismatch");
    source = createXrGhostSource(capture);
  } else {
    capture = await parsePlayMovementFile(blob);
    const mode = capture.movement?.metadata?.configuration?.selectedVariant?.mode;
    if (capture.run?.purpose !== "play" || mode !== descriptor.mode) throw new Error("Original camera Play identity/mode mismatch");
    source = createWebcamGhostSource(capture);
  }
  selected = descriptor; framing = null; $("source").value = id;
  await renderAt({ songMs, orbitDegrees });
  api.ready = true; for (const id of ["play", "orbit", "seek"]) $(id).disabled = false;
  return describe();
}
async function renderAt(options = {}) {
  if (!source) throw new Error("Supply a genuine numeric recording before rendering");
  const time = options.songMs ?? songMs, angle = options.orbitDegrees ?? orbitDegrees;
  if (!Number.isFinite(time) || time < 0 || !Number.isFinite(angle)) throw new Error("Invalid song time/orbit angle");
  const frame = await source.sample(time);
  if (!frame || frame.mode !== selected.mode) { actor.hide(); throw new Error(`No valid recorded pose at ${time}ms (${selected.id}); choose an original pose time`); }
  actor.setFrame(app, app.root, normalizeGhostFrame(frame));
  songMs = time; orbitDegrees = angle;
  if (!framing) frameStudio();
  placeCamera();
  // Wait for the real PlayCanvas frame, not just a completed source sample.
  await new Promise(resolve => app.once("postrender", resolve));
  $("song-ms").value = String(Math.round(songMs));
  $("status").textContent = `${selected.id} · original pose ${Math.round(songMs)} ms · orbit ${Math.round(orbitDegrees % 360)}° · production scale ${actor.describe().presentationScale} · ruler 1 WU per tick`;
  return describe();
}
function addMedia() {
  if (media.turntable) { $("turntable").src = media.turntable; $("turntable").hidden = false; $("media-gap").hidden = true; }
  const add = (parent, url, label) => { if (!url) return; const figure = document.createElement("figure"), image = document.createElement("img"), caption = document.createElement("figcaption"); image.src = url; image.alt = label; caption.textContent = label; figure.append(image, caption); $(parent).append(figure); };
  for (const view of ["front", "side", "back"]) add("stills", media[view], `Studio ${view} — production actor, not Play`);
  add("scenes", media.inSceneVr, "Actual VR Play — real-scale parent QA");
  add("scenes", media.inSceneWebcam, "Actual webcam Play — real-scale parent QA");
  if (media.inSceneVr && media.inSceneWebcam) $("scene-gap").hidden = true;
}
async function start() {
  await document.fonts.ready;
  app = new pc.Application(canvas, { graphicsDeviceOptions: { alpha: false, antialias: true, preserveDrawingBuffer: true, deviceTypes: ["webgl2"] } });
  app.setCanvasFillMode(pc.FILLMODE_NONE); app.setCanvasResolution(pc.RESOLUTION_FIXED, 1440, 1200); app.graphicsDevice.maxPixelRatio = 1;
  camera = new pc.Entity("studio-orbit-camera"); camera.addComponent("camera", { clearColor: new pc.Color(.035, .075, .11), fov: 42, nearClip: .05, farClip: 100 }); app.root.addChild(camera);
  const material = new pc.StandardMaterial(); material.diffuse = new pc.Color(.18, .24, .28); material.emissive = new pc.Color(.12, .16, .19); material.update();
  floorEntity = box("studio-floor", [0, -4, 0], [100, .025, 100], material);
  ruler = new pc.Entity("studio-world-unit-ruler"); app.root.addChild(ruler);
  const rulerMat = new pc.StandardMaterial(); rulerMat.emissive = new pc.Color(.85, .69, .35); rulerMat.update();
  const stem = box("ruler-stem", [0, 2.5, 0], [.025, 5, .025], rulerMat); ruler.addChild(stem);
  for (let i = 0; i <= 5; i++) {
    const tick = box(`ruler-${i}`, [.13, i, 0], [.28, .025, .025], rulerMat); ruler.addChild(tick);
    const label = document.createElement("span"); label.textContent = `${i} WU`; $("ruler-labels").append(label); tickLabels.push(label);
  }
  app.start(); addMedia();
  for (const descriptor of sources) { const option = document.createElement("option"); option.value = descriptor.id; option.textContent = descriptor.id; $("source").append(option); }
  $("source").onchange = () => { void selectSource($("source").value).catch(fail); };
  $("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "Pause recording" : "Play recording"; };
  $("orbit").onclick = () => { orbiting = !orbiting; $("orbit").textContent = orbiting ? "Pause orbit" : "Orbit"; };
  $("seek").onclick = () => { playing = false; void renderAt({ songMs: Number($("song-ms").value) }).catch(fail); };
  for (const button of document.querySelectorAll("[data-angle]")) button.onclick = () => { orbiting = false; void renderAt({ orbitDegrees: Number(button.dataset.angle) }).catch(fail); };
  app.on("update", dt => {
    if ((!playing && !orbiting) || busy) return;
    const now = performance.now(), elapsed = lastTime ? Math.min(100, now - lastTime) : dt * 1000; lastTime = now; busy = true;
    void renderAt({ songMs: songMs + (playing ? elapsed : 0), orbitDegrees: orbitDegrees + (orbiting ? elapsed * .03 : 0) }).catch(fail).finally(() => { busy = false; });
  });
  window.addEventListener("resize", placeCamera);
  if (sources.length) await selectSource(new URLSearchParams(location.search).get("source") ?? sources[0].id);
  else { fail(new Error("No genuine recording configured. Supply AEROBEAT_MODEL_XR_FLOW_CAPTURE (or CAMERA/BOXING variants) and rebuild. No model or motion is fabricated.")); }
}
void start().catch(fail);
window.addEventListener("beforeunload", () => { void capture?.dispose?.(); actor.destroy(); app?.destroy(); });
