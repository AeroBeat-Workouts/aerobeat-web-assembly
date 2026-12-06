// @ts-check
// Private studio: no model geometry, pose synthesis, game state or scoring here.
import * as pc from "playcanvas";
import { GhostActor, normalizeGhostFrame } from "@ghost-model/production-actor";
import { exportGhostBodyGlb } from "@ghost-model/body-surface";
import { parseXrCapture } from "../xr-capture-replay.js";
import { parsePlayMovementFile } from "../play-movement-replay.js";
import { createWebcamGhostSource, createXrGhostSource } from "../ghost-playback.js";
import defaultMedia from "./ghosts-model-media.json";
const sources = __GHOST_MODEL_SOURCES__;
const media = __GHOST_MODEL_MEDIA__ ?? defaultMedia;
const $ = id => document.getElementById(id);
const canvas = $("model-canvas");
const bodyDownloadLabel = $("body-download").textContent;
const actor = new GhostActor();
// Exact downloadable geometry+skin exports from the same pinned body generator.
// These are not estimates of runtime JS/network cost or a portable GLSL effect.
let importedBody = false;
const bodyAssets = new Map(["particles", "shader"].map(style => {
  const bytes = exportGhostBodyGlb(style);
  return [style, { bytes: bytes.byteLength, url: URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" })) }];
}));
// Private recorded-motion QA only. Both styles consume this same supplied skin.
// Parse-before-mutation belongs to the production actor, never a studio fallback.
async function setBodyGlb(bytes) {
  if (typeof actor.setBodyGlb !== "function") throw new Error("Pinned actor does not support imported skins");
  actor.setBodyGlb(bytes);
  importedBody = bytes != null;
  for (const style of ["particles", "shader"]) {
    URL.revokeObjectURL(bodyAssets.get(style).url);
    const data = importedBody ? bytes : exportGhostBodyGlb(style);
    bodyAssets.set(style, { bytes: data.byteLength, url: URL.createObjectURL(new Blob([data], { type: "model/gltf-binary" })) });
  }
  framing = null;
  if (source) await renderAt({ songMs, orbitDegrees });
  updateMetrics();
  return describe();
}
let app, camera, source, capture, selected, playing = false, orbiting = false, busy = false;
const params = new URLSearchParams(location.search);
const renderWidth = Number(params.get("width") ?? 1440), renderHeight = Number(params.get("height") ?? 1200);
const preserveBuffer = params.get("preserve-buffer") !== "0"; // Capture default; benchmark explicitly disables preservation.
const initialTime = Number(params.get("songMs") ?? 10000);
let songMs = Number.isFinite(initialTime) && initialTime >= 0 ? initialTime : 10000, orbitDegrees = 0, lastTime = 0, framing = null;
let selectedStyle = params.get("style") ?? "particles", benchmarking = false, lastRender = null, graphicsInfo = null;
const api = window.__ghostModel = { ready: false, error: null, selectSource, setStyle, setBodyGlb, renderAt, describe, benchmark,
  // Read actual native transforms for before/after-import recording regression.
  getPoseState: () => ({ root: actor.root ? Array.from(actor.root.getWorldTransform().data) : null,
    parts: actor.parts.map(part => Array.from(part.getLocalTransform().data)),
    wrists: actor.wrists.map(part => Array.from(part.getLocalTransform().data)),
    palette: actor.body ? Array.from(actor.body.palette) : null })
};
function bodyMetrics() {
  const d = actor.describe();
  return Object.freeze({ triangles: d.bodyTriangleCount ?? null, points: d.bodyPointCount ?? null,
    vertices: d.bodyVertexCount ?? null, textures: d.bodyTextureCount ?? null,
    drawCalls: lastRender?.bodyDrawCalls ?? null, equipmentDrawCalls: lastRender?.equipmentDrawCalls ?? null,
    glbDownloadBytes: bodyAssets.get(d.style)?.bytes ?? null });
}
function updateMetrics() {
  const m = bodyMetrics(), value = v => v === null ? "unavailable" : v.toLocaleString();
  $("model-metrics").textContent = `${selectedStyle} · body triangles ${value(m.triangles)} · points ${value(m.points)} · body draws ${value(m.drawCalls)} · texture maps ${value(m.textures)} · GLB export download ${value(m.glbDownloadBytes)} bytes`;
  const asset = bodyAssets.get(selectedStyle); $("body-download").href = asset.url; $("body-download").download = importedBody ? "supplied-source-skin.glb" : `${selectedStyle}.glb`;
  $("body-download").textContent = importedBody ? "Download supplied source skin (shared by both styles)" : bodyDownloadLabel;
}
async function setStyle(style) {
  if (!["shader", "particles"].includes(style)) throw new Error("Choose shader or particles");
  if (typeof actor.setStyle !== "function") throw new Error("Pinned production actor has no shader/particle comparison API; rebuild with the approved renderer");
  actor.setStyle(style);
  if (actor.describe().style !== style) throw new Error("Production actor did not apply the selected comparison style");
  selectedStyle = style; $("style").value = style;
  if (source) await renderAt({ songMs, orbitDegrees });
  updateMetrics(); return describe();
}
function fail(error) {
  api.error = error instanceof Error ? error.message : String(error);
  $("error").textContent = api.error; playing = orbiting = false; actor.hide();
  $("status").textContent = "Not valid render evidence — fix the recording/render error before capture.";
}
function describe() { return { ...actor.describe(), style: selectedStyle, bodyMetrics: bodyMetrics(), bodySource: importedBody ? "imported-glb" : "generated",
  source: selected?.id ?? null, songMs, orbitDegrees, effectClockSupported: typeof actor.setEffectTime === "function", ready: api.ready, error: api.error,
  renderSettings: app ? { width: canvas.width, height: canvas.height, pixelRatio: 1, antialias: graphicsInfo?.contextAttributes?.antialias ?? null,
    preserveDrawingBuffer: graphicsInfo?.contextAttributes?.preserveDrawingBuffer ?? null, cameraFov: camera.camera.fov, cameraNear: camera.camera.nearClip,
    cameraFar: camera.camera.farClip, cameraPosition: camera.getPosition().toArray(),
    cameraRotation: camera.getRotation().toArray(), deviceType: app.graphicsDevice.deviceType, graphics: graphicsInfo } : null }; }
function summarize(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), quantile = p => {
    const n = (sorted.length - 1) * p, lo = Math.floor(n), hi = Math.ceil(n);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (n - lo);
  };
  return { samples: values.length, min: sorted[0], median: quantile(.5), p95: quantile(.95),
    max: sorted.at(-1), mean: values.reduce((sum, v) => sum + v, 0) / values.length };
}
async function benchmark(options = {}) {
  if (!api.ready || benchmarking) throw new Error("Studio must be ready and idle before benchmarking");
  const { startSongMs = 24000, frameCount = 240, warmupFrames = 30, stepMs = 1000 / 72,
    orbitDegrees: angle = 0, styles = ["particles", "shader"] } = options;
  if (!Number.isInteger(frameCount) || frameCount < 2 || frameCount > 1800 || !Number.isInteger(warmupFrames) || warmupFrames < 0 || warmupFrames > 240 ||
      !Number.isFinite(startSongMs) || startSongMs < 0 || !Number.isFinite(stepMs) || stepMs <= 0 || stepMs > 100 || !Number.isFinite(angle) ||
      !Array.isArray(styles) || !styles.length || styles.length > 2 || styles.some(s => !["shader", "particles"].includes(s))) throw new Error("Invalid bounded benchmark settings");
  benchmarking = true; playing = orbiting = false;
  const controls = [...document.querySelectorAll("button,input,select")], disabled = controls.map(c => c.disabled);
  controls.forEach(c => { c.disabled = true; });
  const profiler = app.graphicsDevice.gpuProfiler, supportsGpu = Boolean(profiler?.ext), gpuByVersion = new Map();
  const originalReport = profiler?.report, originallyEnabled = profiler?.enabled;
  if (supportsGpu) {
    // Reuse PlayCanvas's asynchronous disjoint timer queries; no readPixels,
    // gl.finish, query spin, synchronous GPU wait, or submission-as-GPU estimate.
    profiler.report = function(version, timings, ...rest) {
      const result = Reflect.apply(originalReport, this, [version, timings, ...rest]);
      if (timings) { const ms = this.passTimings.get("GpuFrame"); if (Number.isFinite(ms)) gpuByVersion.set(version, ms); }
      return result;
    };
    profiler.enabled = true;
  }
  const results = [];
  try {
    while (busy) await new Promise(resolve => requestAnimationFrame(resolve));
    for (const style of styles) {
      await setStyle(style);
      for (let i = 0; i < warmupFrames; i++) await renderAt({ songMs: Math.max(0, startSongMs - (warmupFrames - i) * stepMs), orbitDegrees: angle });
      const submissions = [], renderAtWall = [], versions = [], rafIntervals = [], frameDrawCalls = [], bodyDraws = [], equipmentDraws = [], otherDraws = [];
      let lastRaf = null, rafId, observing = true;
      const observeRaf = time => { if (!observing) return; if (lastRaf !== null) rafIntervals.push(time - lastRaf); lastRaf = time; rafId = requestAnimationFrame(observeRaf); };
      rafId = requestAnimationFrame(observeRaf);
      const started = performance.now();
      try {
        for (let i = 0; i < frameCount; i++) {
          const began = performance.now(); await renderAt({ songMs: startSongMs + i * stepMs, orbitDegrees: angle });
          renderAtWall.push(performance.now() - began); submissions.push(lastRender.cpuRenderSubmissionWallMs);
          versions.push(lastRender.renderVersion); frameDrawCalls.push(lastRender.totalStudioDrawCalls);
          bodyDraws.push(lastRender.bodyDrawCalls); equipmentDraws.push(lastRender.equipmentDrawCalls); otherDraws.push(lastRender.otherStudioDrawCalls);
        }
      } finally { observing = false; cancelAnimationFrame(rafId); }
      const measurementWallMs = performance.now() - started, drainDeadline = performance.now() + 1500;
      while (supportsGpu && versions.some(v => !gpuByVersion.has(v)) && performance.now() < drainDeadline) await new Promise(resolve => requestAnimationFrame(resolve));
      const gpu = versions.map(v => gpuByVersion.get(v)).filter(Number.isFinite);
      results.push({ style, source: selected.id, startSongMs, endSongMs: startSongMs + (frameCount - 1) * stepMs,
        frameCount, warmupFrames, stepMs, orbitDegrees: angle, measurementWallMs, bodyMetrics: bodyMetrics(), renderSettings: describe().renderSettings,
        cpuRenderSubmissionWallMs: summarize(submissions), renderAtWallMsIncludingFrameWait: summarize(renderAtWall),
        rafIntervalMs: summarize(rafIntervals), bodyDrawCalls: summarize(bodyDraws), equipmentDrawCalls: summarize(equipmentDraws),
        otherStudioDrawCalls: summarize(otherDraws), totalStudioDrawCalls: summarize(frameDrawCalls),
        gpuFrameTimerMs: summarize(gpu), gpuTimerUnavailableReason: !supportsGpu ? "EXT_disjoint_timer_query_webgl2 unavailable" : !gpu.length ? "No valid asynchronous GPU results (pending or disjoint)" : null,
        gpuTimerMissingSamples: frameCount - gpu.length });
      gpuByVersion.clear();
    }
    return { source: selected.id, results, limitations: ["Studio render includes body, held tools, floor and ruler; not an isolated in-game GPU budget.",
      "CPU submission wall time is prerender to postrender, not GPU completion. RAF includes scheduling, source sampling and browser overhead.",
      "Identical recorded-time sequence, framing and render resolution per style. A 72 Hz sampling step does not imply a 72 Hz display or physical Quest performance."] };
  } finally {
    if (supportsGpu) { profiler.enabled = originallyEnabled; profiler.report = originalReport; }
    controls.forEach((c, i) => { c.disabled = disabled[i]; }); benchmarking = false;
  }
}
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
  // Reuse renderer-owned current-pose custom bounds; never duplicate skin bounds,
  // use static bind bounds, upload vertices or reframe when switching styles.
  if (!actor.bodyEntity || !actor.bodyInstance) throw new Error("Production actor has no current skinned body bounds for studio framing");
  const bounds = actor.bodyInstance.aabb.clone(), floor = bounds.getMin().y;
  for (const tool of actor.parts.slice(16)) {
    if (tool.enabled) for (const instance of tool.render?.meshInstances ?? []) bounds.add(instance.aabb);
  }
  const centre = bounds.center.clone();
  centre.y = bounds.getMin().y + Math.max(5, bounds.halfExtents.y * 2) / 2;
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
  actor.setEffectTime?.(time); // Original recording clock; seeking/pausing never advances wall-time shimmer.
  songMs = time; orbitDegrees = angle;
  if (!framing) frameStudio();
  placeCamera();
  // Wait for the real PlayCanvas frame, not just a completed source sample.
  await new Promise((resolve, reject) => {
    const rendered = () => { clearTimeout(timer); resolve(); };
    const timer = setTimeout(() => { app.off("postrender", rendered); reject(new Error("Production actor frame did not render within15seconds")); }, 15000);
    app.once("postrender", rendered);
  });
  $("song-ms").value = String(Math.round(songMs));
  updateMetrics();
  $("status").textContent = `${selected.id} · ${selectedStyle} · original pose ${Math.round(songMs)} ms · orbit ${Math.round(orbitDegrees % 360)}° · production scale ${actor.describe().presentationScale} · ruler 1 WU per tick`;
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
  app = new pc.Application(canvas, { graphicsDeviceOptions: { alpha: false, antialias: true, preserveDrawingBuffer: preserveBuffer, deviceTypes: ["webgl2"] } });
  if (![renderWidth, renderHeight].every(v => Number.isInteger(v) && v >= 256 && v <= 4096)) throw new Error("Studio render width/height must be integers between 256 and 4096");
  $("studio").style.aspectRatio = `${renderWidth}/${renderHeight}`;
  app.setCanvasFillMode(pc.FILLMODE_NONE); app.setCanvasResolution(pc.RESOLUTION_FIXED, renderWidth, renderHeight); app.graphicsDevice.maxPixelRatio = 1;
  const device = app.graphicsDevice, originalDraw = device.draw;
  let renderStarted = 0, bodyPrimitive = null, equipmentPrimitives = new Set(), draws = { body: 0, equipment: 0, other: 0 };
  // Passive actual submissions, not actor-declared counts. Match the exact mesh
  // primitive objects passed by PlayCanvas; a failed shader increments nothing.
  device.draw = function(...args) {
    const before = this._drawCallsPerFrame, result = Reflect.apply(originalDraw, this, args);
    if (this === device) { const n = this._drawCallsPerFrame - before;
      if (n > 0) draws[args[0] === bodyPrimitive ? "body" : equipmentPrimitives.has(args[0]) ? "equipment" : "other"] += n; }
    return result;
  };
  app.once("destroy", () => { device.draw = originalDraw; });
  app.on("prerender", () => {
    renderStarted = performance.now(); draws = { body: 0, equipment: 0, other: 0 };
    const instance = actor.body?.instance; bodyPrimitive = instance?.mesh.primitive[instance.renderStyle] ?? null;
    equipmentPrimitives = new Set(actor.parts.slice(16).flatMap(e => e.enabled ? (e.render?.meshInstances ?? []).map(i => i.mesh.primitive[i.renderStyle]) : []));
  });
  app.on("postrender", () => { lastRender = { cpuRenderSubmissionWallMs: performance.now() - renderStarted,
    renderVersion: device.renderVersion, bodyDrawCalls: draws.body, equipmentDrawCalls: draws.equipment,
    otherStudioDrawCalls: draws.other, totalStudioDrawCalls: device._drawCallsPerFrame }; });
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
  const gl = app.graphicsDevice.gl, debugRenderer = gl?.getExtension("WEBGL_debug_renderer_info");
  graphicsInfo = gl ? { renderer: gl.getParameter(gl.RENDERER), vendor: gl.getParameter(gl.VENDOR),
    contextAttributes: gl.getContextAttributes(), defaultFramebufferSamples: gl.getParameter(gl.SAMPLES),
    unmaskedRenderer: debugRenderer ? gl.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL) : null,
    timerQuerySupported: Boolean(app.graphicsDevice.gpuProfiler?.ext) } : null;
  app.start(); addMedia(); await setStyle(selectedStyle);
  for (const descriptor of sources) { const option = document.createElement("option"); option.value = descriptor.id; option.textContent = descriptor.id; $("source").append(option); }
  $("source").onchange = () => { void selectSource($("source").value).catch(fail); };
  $("style").onchange = () => { playing = orbiting = false; void setStyle($("style").value).catch(fail); };
  $("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "Pause recording" : "Play recording"; };
  $("orbit").onclick = () => { orbiting = !orbiting; $("orbit").textContent = orbiting ? "Pause orbit" : "Orbit"; };
  $("seek").onclick = () => { playing = false; void renderAt({ songMs: Number($("song-ms").value) }).catch(fail); };
  for (const button of document.querySelectorAll("[data-angle]")) button.onclick = () => { orbiting = false; void renderAt({ orbitDegrees: Number(button.dataset.angle) }).catch(fail); };
  app.on("update", dt => {
    if (benchmarking || (!playing && !orbiting) || busy) return;
    const now = performance.now(), elapsed = lastTime ? Math.min(100, now - lastTime) : dt * 1000; lastTime = now; busy = true;
    void renderAt({ songMs: songMs + (playing ? elapsed : 0), orbitDegrees: orbitDegrees + (orbiting ? elapsed * .03 : 0) }).catch(fail).finally(() => { busy = false; });
  });
  window.addEventListener("resize", placeCamera);
  if (sources.length) await selectSource(new URLSearchParams(location.search).get("source") ?? sources[0].id);
  else { fail(new Error("No genuine recording configured. Supply AEROBEAT_MODEL_XR_FLOW_CAPTURE (or CAMERA/BOXING variants) and rebuild. No model or motion is fabricated.")); }
}
void start().catch(fail);
window.addEventListener("beforeunload", () => { for (const asset of bodyAssets.values()) URL.revokeObjectURL(asset.url); void capture?.dispose?.(); actor.destroy(); app?.destroy(); });
