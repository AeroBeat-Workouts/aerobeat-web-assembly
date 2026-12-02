// @ts-check
// Browser-evaluate fixture for scripts/validate-theme-note-colors-browser.js.
// Runs inside the CONNECTED <aero-game> page (served by the Vite dev server as
// /scripts/fixtures/theme-note-colour-fixture.js). It only builds source bytes,
// drives public/connected element methods and reads the real canvas; product
// code is never replaced.
//
// - authorPaletteSong(): one small Beat Saber v2 song (Info.dat + Easy.dat +
//   silent WAV) whose difficulty carries a real aerobeat/source_note_palette v1
//   record (provenance: difficulty_custom_data, infoFormat v2, fieldSet
//   v2_custom, infoHash/difficultyHash = sha256 of the exact bytes), authored
//   and persisted through element.graph.authoring.convertAllStandardAndPersist.
// - startTestAt(): select a persisted song in the library, start Visual Test,
//   stop the frame loop and seek to a deterministic song time.
// - captureFrame(): render the real frame plus a note-free control frame and
//   keep both framebuffers in this realm (window.__themeShots) for analysis.

import { prefixedSha256, validateAuthoredPackage } from "@aerobeat/web-content-authoring";

/** Same Flow chart for every song: left (type 0) and right (type 1) notes. */
export const chartNotes = Object.freeze([
  { _time: 8, _lineIndex: 1, _lineLayer: 1, _type: 0, _cutDirection: 1 },
  { _time: 8, _lineIndex: 2, _lineLayer: 1, _type: 1, _cutDirection: 1 },
  { _time: 12, _lineIndex: 1, _lineLayer: 0, _type: 0, _cutDirection: 8 },
  { _time: 12, _lineIndex: 2, _lineLayer: 0, _type: 1, _cutDirection: 8 },
  { _time: 16, _lineIndex: 0, _lineLayer: 1, _type: 0, _cutDirection: 2 },
  { _time: 16, _lineIndex: 3, _lineLayer: 1, _type: 1, _cutDirection: 3 }
]);
export const BPM = 120;
const encoder = new TextEncoder();

/** @param {string} hex */
const rgb01 = hex => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });

/** @param {number} seconds */
function silentWav(seconds) {
  const rate = 8000, len = rate * seconds * 2, buffer = new ArrayBuffer(44 + len), view = new DataView(buffer);
  const text = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + len, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, len, true);
  return new Uint8Array(buffer);
}

/**
 * Author + persist one song through the real authoring Worker and persistence.
 * @param {import("../../src/index.js").AeroGame} element connected <aero-game>
 * @param {{songName:string, sourceId:string, sourceHash:string, palette:{left:string,right:string}}} spec
 */
export async function authorPaletteSong(element, spec) {
  const chart = encoder.encode(JSON.stringify({ _version: "2.0.0", _events: [], _notes: chartNotes, _obstacles: [] }));
  // Info.dat really carries the per-difficulty v2 custom colours the palette
  // record was read from (what BeatSaver songs with Chroma-style colours ship).
  const info = encoder.encode(JSON.stringify({
    _version: "2.0.0", _songName: spec.songName, _songSubName: "", _songAuthorName: "AeroBeat QA", _levelAuthorName: "AeroBeat QA",
    _beatsPerMinute: BPM, _songFilename: "song.wav", _coverImageFilename: "", _environmentName: "DefaultEnvironment",
    _difficultyBeatmapSets: [{ _beatmapCharacteristicName: "Standard", _difficultyBeatmaps: [{ _difficulty: "Easy", _difficultyRank: 1, _beatmapFilename: "Easy.dat", _noteJumpMovementSpeed: 10, _noteJumpStartBeatOffset: 1, _customData: { _colorLeft: rgb01(spec.palette.left), _colorRight: rgb01(spec.palette.right) } }] }]
  }));
  const audio = silentWav(20);
  const [infoHash, difficultyHash, audioHash] = await Promise.all([prefixedSha256(info), prefixedSha256(chart), prefixedSha256(audio)]);
  const notePalette = Object.freeze({ schema: "aerobeat/source_note_palette", version: 1, left: spec.palette.left, right: spec.palette.right, colorSpace: "srgb", alpha: 1, provenance: Object.freeze({ kind: "difficulty_custom_data", infoFormat: "v2", infoHash, difficultyHash, fieldSet: "v2_custom", schemeIndex: null }) });
  const entries = new Map([["Info.dat", info], ["Easy.dat", chart], ["song.wav", audio]]);
  const bytes = info.length + chart.length + audio.length;
  const source = Object.freeze({
    manifest: Object.freeze({ schemaId: "aerobeat.beatsaver-source-manifest.v2", infoFormatMajor: 2, infoFormat: "v2", infoVersion: "2.0.0", infoPath: "Info.dat", hashInputPaths: Object.freeze(["Easy.dat"]), songName: spec.songName, songSubName: "", songAuthorName: "AeroBeat QA", levelAuthorName: "AeroBeat QA", bpm: BPM, audioPath: "song.wav", coverPath: "", previewStartSeconds: 0, previewDurationSeconds: 0, difficulties: Object.freeze([Object.freeze({ characteristic: "Standard", difficulty: "Easy", difficultyRank: 1, path: "Easy.dat", beatMapFormatMajor: 2, beatMapFormat: "v2", beatMapVersion: "2.0.0", notePalette, noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1 })]), entries: Object.freeze([]), archiveBytes: bytes, expandedBytes: bytes }),
    listEntryPaths() { return Object.freeze(["Info.dat", "Easy.dat", "song.wav"]); },
    readEntry(path) { const data = entries.get(path); if (!data) throw Error(`fixture entry missing: ${path}`); return Uint8Array.from(data); }
  });
  const authored = await element.graph.authoring.convertAllStandardAndPersist({ providerId: "beatsaver", sourceHash: spec.sourceHash, source }, { sourceProvider: "beatsaver", sourceId: spec.sourceId, sourceVersionHash: spec.sourceHash, expectedAudioContentHash: audioHash, expectedDifficultyContentHashes: { "Easy.dat": difficultyHash }, includeAudio: true, cacheSourceEntries: true });
  // Read the package back from persistence (not the in-memory result).
  const loaded = await element.graph.authoring.loadPackage(authored.defaultPackage.handle);
  const pkg = loaded.package;
  const validation = await validateAuthoredPackage(pkg);
  const flow = pkg.charts.find(chart => chart.mode === "flow");
  return {
    collectionId: authored.collection.collectionId, packageId: authored.defaultPackage.packageId,
    persistedPackageId: pkg.packageId, valid: validation.valid, issues: validation.issues?.map(issue => issue.code) ?? [],
    notePalette: pkg.notePalette ? { left: pkg.notePalette.left, right: pkg.notePalette.right, paletteHash: pkg.notePalette.paletteHash, provenance: pkg.notePalette.provenance } : null,
    flowPaletteRef: flow?.notePalette ?? null, flowNotes: flow?.beats?.filter(beat => beat.type === "note").length ?? 0,
    sourcePalette: { infoHash, difficultyHash }
  };
}

const until = async (predicate, label, timeoutMs = 15000) => {
  const start = performance.now();
  while (!predicate()) { if (performance.now() - start > timeoutMs) throw Error(`timed out waiting for ${label}`); await new Promise(resolve => setTimeout(resolve, 50)); }
};

/**
 * Select a persisted song in the library and start Visual Test frozen at songMs.
 * @param {import("../../src/index.js").AeroGame} element @param {{collectionId:string, packageId:string}} song @param {number} songMs
 */
export async function startTestAt(element, song, songMs) {
  const graph = element.graph;
  if (element.sessionStartRequested) await element.stop();
  await element.refreshLibrary(element.connectedGeneration, { autoSelect: false });
  await element.requestLibrarySelection(song.collectionId, song.packageId);
  const content = graph.content.getSnapshot();
  if (content.packageId !== song.packageId) throw Error(`library selection did not load ${song.packageId}`);
  if (content.selectedVariant?.mode !== "flow") throw Error(`expected Flow selection, got ${content.selectedVariant?.mode}`);
  await element.startSession("visual_test", { requireDownloaded: false });
  await until(() => graph.gameplay.getSnapshot().session.state === "playing", "Visual Test playing");
  element.setMenuOpen(false, { freshSession: true }); await element.menuPauseTail;
  // Hide the Test saber and disable automatic hits: only notes + track differ.
  element.setTestEquipmentVisible(false); element.setTestAutomaticFeedbackEnabled(false);
  element.stopFrameLoop();
  element.enqueueVisualTestSeek(songMs); await element.transportIntentTail;
  element.stopFrameLoop(); element.audioSyncPending = false;
  const session = graph.gameplay.getSnapshot().session;
  return { purpose: session.purpose, state: session.state, timelinePositionMs: session.timelinePositionMs, packageId: graph.content.getSnapshot().packageId, resolvedEventsWithAppearance: graph.content.getSnapshot().resolvedEvents.filter(event => Object.hasOwn(event, "appearanceColor")).length, resolvedEvents: graph.content.getSnapshot().resolvedEvents.length };
}

const shots = () => (window.__themeShots ??= new Map());

/** Copy the renderer canvas synchronously after a render. @param {import("../../src/index.js").AeroGame} element */
function readCanvas(element) {
  const canvas = element.canvasElement(), copy = document.createElement("canvas");
  copy.width = canvas.width; copy.height = canvas.height;
  const ctx = copy.getContext("2d", { willReadFrequently: true }); ctx.drawImage(canvas, 0, 0);
  return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

/**
 * Render the real frame (renderGameplay) and a note-free control frame at the
 * same song time, keep both framebuffers, and return the screen boxes of the
 * left/right notes beating at beatMs.
 * @param {import("../../src/index.js").AeroGame} element @param {string} label @param {number} beatMs
 */
export function captureFrame(element, label, beatMs) {
  const renderer = element.graph.renderer;
  const frame = element.rendererFrame();
  renderer.renderGameplayFrame({ ...frame, targets: [], aftermath: [] });
  const empty = readCanvas(element);
  element.renderGameplay();
  const full = readCanvas(element);
  const liveFrame = element.rendererFrame();
  const model = renderer.lastModel;
  const camera = renderer.cameraEntity.camera, Vec3 = renderer.cameraEntity.getPosition().constructor;
  const project = (x, y, z) => { const point = camera.worldToScreen(new Vec3(x, y, z)); return { x: point.x, y: point.y }; };
  const boxes = {};
  for (const hand of ["left", "right"]) {
    const target = liveFrame.targets.find(entry => entry.kind === "flow" && entry.hand === hand && entry.beatCenterMs === beatMs);
    if (!target) throw Error(`${label}: no ${hand} Flow target at ${beatMs} ms`);
    const icon = model.objects.find(object => object.kind === "icon" && object.targetId === target.id);
    if (!icon) throw Error(`${label}: no rendered icon for ${hand} target ${target.id}`);
    const half = 0.48 * Math.max(Math.abs(icon.scale.x), Math.abs(icon.scale.y), 1);
    const corners = [[-half, -half], [half, -half], [-half, half], [half, half]].map(([dx, dy]) => project(icon.position.x + dx, icon.position.y + dy, icon.position.z));
    boxes[hand] = { targetId: target.id, x0: Math.max(0, Math.floor(Math.min(...corners.map(c => c.x)))), x1: Math.min(full.width, Math.ceil(Math.max(...corners.map(c => c.x)))), y0: Math.max(0, Math.floor(Math.min(...corners.map(c => c.y)))), y1: Math.min(full.height, Math.ceil(Math.max(...corners.map(c => c.y)))), world: { x: icon.position.x, y: icon.position.y, z: icon.position.z }, scale: icon.scale.x, assetId: icon.assetId, appearanceColor: icon.appearanceColor ?? null };
  }
  shots().set(label, { empty, full, boxes });
  const theme = renderer.describe().gameplayTheme ?? null;
  // The live track GLB entity's materials (the playfield colour tints its glass).
  const trackObject = model.objects.find(object => object.kind === "track");
  const trackEntity = trackObject ? renderer.worldRoot?.findByName?.(trackObject.id) : null;
  const round = value => Math.round(value * 1e4) / 1e4;
  const trackMaterials = trackEntity ? (renderer.assetMaterials?.get(trackEntity) ?? []).map(record => { const material = record.meshInstance.material; return { name: record.name, diffuse: [material.diffuse.r, material.diffuse.g, material.diffuse.b].map(round), emissive: [material.emissive.r, material.emissive.g, material.emissive.b].map(round), opacity: round(material.opacity) }; }) : null;
  return {
    label, boxes, gameplayTheme: theme, track: { id: trackObject?.id ?? null, assetId: trackObject?.assetId ?? null, enabled: trackEntity?.enabled ?? null, materials: trackMaterials },
    nowMs: liveFrame.nowMs,
    frameTargetsWithAppearance: liveFrame.targets.filter(target => Object.hasOwn(target, "appearanceColor")).map(target => ({ id: target.id, appearanceColor: target.appearanceColor })),
    modelAppearanceColors: [...new Set(model.objects.map(object => object.appearanceColor).filter(color => color !== null && color !== undefined))],
    noteIcons: model.objects.filter(object => object.kind === "icon").map(object => ({ targetId: object.targetId, appearanceColor: object.appearanceColor ?? null, role: object.role })),
    lastError: element.lastError?.message ?? null
  };
}

/** @param {number} r @param {number} g @param {number} b */
function hsv(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d > 0) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max / 255 };
}

/**
 * Note fill statistics: inside the note's screen box, pixels that differ from
 * the note-free control frame (the note itself), restricted to chromatic
 * pixels (the fill, not the white outline). Returns circular-mean hue.
 * @param {string} label
 */
export function noteFillStats(label) {
  const shot = shots().get(label); if (!shot) throw Error(`no shot ${label}`);
  const out = {};
  for (const hand of ["left", "right"]) {
    const box = shot.boxes[hand]; let notePixels = 0, fill = 0, sx = 0, sy = 0, sr = 0, sg = 0, sb = 0;
    for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) {
      const i = 4 * (y * shot.full.width + x), a = shot.full.data, e = shot.empty.data;
      if (Math.abs(a[i] - e[i]) + Math.abs(a[i + 1] - e[i + 1]) + Math.abs(a[i + 2] - e[i + 2]) < 40) continue;
      notePixels++;
      const c = hsv(a[i], a[i + 1], a[i + 2]);
      if (c.s < 0.35 || c.v < 0.25) continue;
      fill++; sx += Math.cos(c.h * Math.PI / 180); sy += Math.sin(c.h * Math.PI / 180); sr += a[i]; sg += a[i + 1]; sb += a[i + 2];
    }
    out[hand] = { box: [box.x0, box.y0, box.x1, box.y1], notePixels, fillPixels: fill, hue: fill ? +(((Math.atan2(sy, sx) * 180 / Math.PI) + 360) % 360).toFixed(1) : null, meanRgb: fill ? [Math.round(sr / fill), Math.round(sg / fill), Math.round(sb / fill)] : null };
  }
  return out;
}

/**
 * Pixel diff between two captured frames over a crop (default whole canvas).
 * A pixel counts as different when any channel differs by more than `tolerance`.
 * @param {string} a @param {string} b @param {"full"|"empty"} which @param {{x0:number,y0:number,x1:number,y1:number}|null} crop @param {number} tolerance
 */
export function diffShots(a, b, which = "full", crop = null, tolerance = 0) {
  const left = shots().get(a)?.[which], right = shots().get(b)?.[which];
  if (!left || !right || left.width !== right.width || left.height !== right.height) throw Error(`cannot diff ${a}/${b}`);
  const box = crop ?? { x0: 0, y0: 0, x1: left.width, y1: left.height };
  let differing = 0, total = 0, maxDelta = 0, minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) {
    const i = 4 * (y * left.width + x); total++;
    const delta = Math.max(Math.abs(left.data[i] - right.data[i]), Math.abs(left.data[i + 1] - right.data[i + 1]), Math.abs(left.data[i + 2] - right.data[i + 2]));
    maxDelta = Math.max(maxDelta, delta);
    if (delta > tolerance) { differing++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  }
  return { differing, total, percent: +(100 * differing / total).toFixed(4), maxDelta, bbox: differing ? [minX, minY, maxX + 1, maxY + 1] : null };
}

/**
 * Play-area crop: rows from the top of the highest note box to the canvas
 * bottom, columns spanning both note boxes padded by their width (notes,
 * receptors and track).
 * @param {string} label
 */
export function playAreaCrop(label) {
  const shot = shots().get(label), { left, right } = shot.boxes, pad = Math.max(left.x1 - left.x0, right.x1 - right.x0) * 1.5;
  return { x0: Math.max(0, Math.floor(Math.min(left.x0, right.x0) - pad)), y0: Math.max(0, Math.min(left.y0, right.y0) - 20), x1: Math.min(shot.full.width, Math.ceil(Math.max(left.x1, right.x1) + pad)), y1: shot.full.height };
}

/**
 * Mean colour of pixels in the note-free control frame that changed between
 * two captures (the playfield/track tint), plus the changed count.
 * @param {string} a @param {string} b
 */
export function trackTint(a, b) {
  const left = shots().get(a).empty, right = shots().get(b).empty;
  let count = 0; const sa = [0, 0, 0], sb = [0, 0, 0];
  for (let i = 0; i < left.data.length; i += 4) {
    // frutiger-aero #E8F6FF vs frutiger-aqua #DFF7FA differ by only (9,1,5)/255
    // behind 0.52-opacity glass, so any channel change counts.
    if (left.data[i] === right.data[i] && left.data[i + 1] === right.data[i + 1] && left.data[i + 2] === right.data[i + 2]) continue;
    count++; for (let c = 0; c < 3; c++) { sa[c] += left.data[i + c]; sb[c] += right.data[i + c]; }
  }
  return { changedPixels: count, percentOfCanvas: +(100 * count / (left.width * left.height)).toFixed(3), meanA: count ? sa.map(v => Math.round(v / count)) : null, meanB: count ? sb.map(v => Math.round(v / count)) : null };
}
