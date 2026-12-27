// @ts-check
import { createAeroContentRuntime } from "@aerobeat/web-content";
import { sha256Hex } from "@aerobeat/web-hash";
import { deriveObstacleGridMask } from "@aerobeat/web-contracts/obstacle-contracts";

export const songMs = 40_000, packageId = "hazard-feedback-song";
const audioPath = "silence.wav", title = "Hazard feedback · silent synthetic chart";
const canonical = (value) => value === null || typeof value !== "object" ? JSON.stringify(value) : Array.isArray(value) ? `[${value.map(canonical).join(",")}]` : `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
const hash = async (value) => `sha256:${await sha256Hex(canonical(value))}`;

/** Silent PCM provides the real audio clock without music or external assets. */
export function silentWav() {
  const rate = 8000, count = songMs * rate / 1000, bytes = new Uint8Array(44 + count * 2), view = new DataView(bytes.buffer);
  const text = (at, value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + count * 2, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, count * 2, true);
  return bytes;
}

/** The same normalized obstacle geometry used by the real content/judge boundary. */
function wall(type, at, rect) {
  const gameplayGeometry = { schema: "aerobeat/obstacle_gameplay_geometry", version: 1, coordinateSpace: "aerobeat_top_left_grid", ...rect };
  const gridMask = deriveObstacleGridMask(gameplayGeometry);
  return { eventId: `${type}-${at}`, start: at * 2, end: (at + 1.2) * 2, type,
    sourceGeometry: { schema: "aerobeat/obstacle_source_geometry", version: 1, coordinateSpace: "beatsaber_v3_obstacle_rect", kind: "v3_rect", ...rect }, gameplayGeometry, gridMask,
    ...(type === "obstacle" ? {} : { blockedCells: [...gridMask], checkpoint: { kind: "instantaneous", freshnessMs: 150, timingWindowMs: 180, noseSafeCells: Array.from({ length: 12 }, (_, cell) => cell).filter(cell => !gridMask.includes(cell)) } }) };
}
const punch = (at, hand, type = "straight") => ({ eventId: `${type}-${at}`, start: at * 2, type: `${type}_${hand}`, spatialTarget: { targetCell: hand === "left" ? 1 : 2, acceptedSubcells: [], sourceCell: -1, ...(type === "hook" ? { entryDirection: hand === "left" ? "right" : "left" } : {}) } });
export function chartBeats(mode) {
  const hits = [3, 4, 8, 9, 13, 14, 18, 19, 23, 24, 28, 29, 33, 34, 37];
  if (mode === "flow") return [...hits.map((at, i) => ({ start: at * 2, type: "note", hand: i % 2 ? "right" : "left", placement: i % 2 ? 6 : 5, direction: 1, angleOffset: 0, requiresDirection: true })),
    wall("obstacle", 5, { x: 0, y: 0, width: 2, height: 3 }), wall("obstacle", 10, { x: 2, y: 0, width: 2, height: 3 }),
    ...[7, 12, 17].map((at, i) => ({ start: at * 2, type: "bomb", placement: i % 2 ? 6 : 5 }))].map(({ eventId, ...beat }) => beat).sort((a, b) => a.start - b.start);
  return [...hits.map((at, i) => punch(at, i % 2 ? "right" : "left")),
    wall("squat", 5, { x: 0, y: 2, width: 4, height: 1 }), wall("weave_left", 10, { x: 3, y: 0, width: 1, height: 3 }), wall("weave_right", 15, { x: 0, y: 0, width: 1, height: 3 }),
    punch(20, "left", "hook"), punch(30, "right", "hook")].map(beat => ({ ...beat, sourceEventIds: [beat.eventId] })).sort((a, b) => a.start - b.start);
}
export const laneTurns = Object.freeze([{ turn: "left", startMs: 21000, endMs: 22500 }, { turn: "right", startMs: 31000, endMs: 32500 }]);
const annotations = { schema: "aerobeat.musical-variants", schemaVersion: 5, plannerVersion: "5.0.0", durationMs: songMs, plans: [{ variant: "lane-turns", initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: laneTurns.map((cue, i) => ({ id: `lane-turns:authored:turn-${cue.turn}`, sourceCandidateId: `turn-${cue.turn}`, sourceCandidateKind: "authored", authoredBeat: cue.endMs / 500, cueTimeMs: cue.startMs, cutTimeMs: cue.endMs, state: { clockPosition: i ? 12 : 11, headingDegrees: i ? 0 : 330 } })) }] };

/** Generate an original package, then use the native loader and native modifier composition. */
export async function createHazardSong() {
  const audio = silentWav(), sourceHash = await hash("hazard-feedback-original-synthetic-chart"), audioHash = `sha256:${await sha256Hex(audio)}`;
  const spawnTiming = { schema: "aerobeat/beatsaber_spawn_timing", version: 1, algorithm: "beatsaber_core_hjd_v1", bpm: 120, noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, maxHalfJumpDistance: 17.999, startHalfJumpDurationBeats: 4, minimumHalfJumpDurationBeats: .25, halfJumpDurationBeats: 3, reactionTimeMs: 1500, jumpDistanceMeters: 30 };
  const source = { provider: "community", sourceId: packageId, sourceVersionHash: "synthetic-v1", difficulty: "Expert", sourceInfoFormat: "v2", sourceInfoVersion: "2.1.0", sourceInfoHash: sourceHash, sourceDifficultyPath: "Expert.dat", sourceBeatmapFormat: "v3", sourceBeatmapVersion: "3.3.0", sourceDifficultyHash: sourceHash, sourceHash, spawnTiming, obstacleContract: "normalized_obstacle_v2" };
  const flowBeats = chartBeats("flow"), boxingBeats = chartBeats("boxing"), rulesetId = "flow_colliders_v1", rulesetVariants = [rulesetId];
  const flow = { schemaId: "aerobeat.chart.flow.v5", schemaVersion: 5, recordVersion: 2, rulesetId, rulesetVariants, chartId: "hazard-flow", chartName: "Flow", mode: "flow", difficulty: "Expert", notePalette: null, contentHash: await hash({ beats: flowBeats, rulesetId, rulesetVariants, notePalette: null }), beats: flowBeats };
  const boxing = { schemaId: "aerobeat.chart.boxing.v1", schemaVersion: 1, recordVersion: 1, chartId: "hazard-boxing", chartName: "Boxing", mode: "boxing", difficulty: "Expert", prototype: { contractId: "aerobeat.boxing.prototype.v1", recipeVersion: "1.0.0", rulesetId: "boxing_collider_v1", rulesetVersion: "1.0.0", sourceHash, recipeHash: sourceHash, rulesetHash: sourceHash, contentHash: await hash({ beats: boxingBeats, sourceHash, rulesetId: "boxing_collider_v1" }), modifiers: [], regenerationRequiredFor: [] }, beats: boxingBeats };
  const charts = [flow, boxing];
  const pkg = { schemaId: "aerobeat.song-package.v6", schemaVersion: 6, packageVersion: "6.0.0", packageId, songId: packageId, songName: title, notePalette: null, source,
    song: { schemaId: "aerobeat.song.v1", schemaVersion: 1, recordVersion: 1, songId: packageId, songName: title, durationSec: songMs / 1000, audio: { filePath: audioPath, contentHash: audioHash }, timing: { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] } }, charts,
    sets: charts.map(chart => ({ schemaId: "aerobeat.set.v1", schemaVersion: 1, recordVersion: 1, setId: `set-${chart.mode}`, setName: chart.chartName, songId: packageId, chartId: chart.chartId })), recipeDefinitions: [], rulesetDefinitions: [],
    conversionTrace: { notePalette: null, spawnTiming, boxing: [{ chartId: boxing.chartId, spawnTiming }], flow: [{ ...Object.fromEntries(Object.entries(source).filter(([key]) => !["provider", "sourceId", "sourceVersionHash"].includes(key))), events: [], rulesetId, rulesetVariants, notePalette: null, contentHash: flow.contentHash }] }, presentationSuggestion: null };
  const runtime = createAeroContentRuntime();
  await runtime.loadPackage({ package: pkg, assets: [{ path: audioPath, bytes: audio }] });
  // Only the local review library is stubbed. Charts, modifiers, timing and scoring remain native.
  const content = { ...runtime, loadPersistenceHandle: async () => runtime.getSnapshot(), getMusicalVariants: () => annotations };
  const snapshot = content.getSnapshot();
  const summary = { key: packageId, packageId, packageHash: `sha256:${snapshot.packageHash.value}`, songName: title, difficulty: "Expert", createdAtMs: 1, assetCount: 1, sourceCacheCount: 0 };
  const authoring = { getSnapshot: () => ({ state: "idle", progress: 0 }), subscribe: () => () => {}, listPackages: async () => [summary], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1024 * 1024 }), loadPackage: async handle => ({ handle, package: pkg }), cancel() {}, destroy() {} };
  return { content, authoring, mode: () => content.getSnapshot().selectedVariant.mode, chartFor: () => content.getSnapshot().resolvedEvents,
    setMode: async mode => content.selectVariant(`hazard-${mode}`) };
}
