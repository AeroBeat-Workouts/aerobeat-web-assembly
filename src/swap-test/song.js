// @ts-check
// The swap tester's song: a generated beat (kick every beat, tick on the half beat), made in the page.
// It has no download and no network, and it has a Flow chart and a Boxing chart over the same audio.
// The equipment only exists while a run is counting in or playing, so a light chart (one note every
// two beats) keeps a real run going in both modes. The page swaps between the two charts through the
// game's own paused chart change.
export const songMs = 60_000, beatMs = 500;
const packageId = "swap-test-beat", audioPath = "generated-beat.wav", songName = "Equipment swap test beat";
const hash = (/** @type {string} */ value) => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: value.repeat(64) });

/** 16 kHz mono PCM: a short kick on every beat and a tick on each half beat. */
function beatWav() {
  const rate = 16_000, count = songMs * rate / 1000, bytes = new ArrayBuffer(44 + count * 2), view = new DataView(bytes);
  const text = (/** @type {number} */ at, /** @type {string} */ value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + count * 2, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i += 1) {
    const t = i / rate, beat = Math.floor(t * 1000 / beatMs), since = t - beat * beatMs / 1000, half = since - beatMs / 2000;
    let v = Math.sin(2 * Math.PI * (48 * since + 6 * (1 - Math.exp(-since * 28)))) * Math.exp(-since * 11) * .6;
    if (half >= 0) v += Math.sin(2 * Math.PI * 5200 * half) * Math.exp(-half * 90) * .12;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32000, true);
  }
  return new Uint8Array(bytes);
}

/** A stand-in for a loaded song. Drawing, judging and scoring stay the game's own. */
export function createSwapSong() {
  const wav = beatWav();
  const variants = /** @type {const} */ ([["flow", "flow_colliders_v1"], ["boxing", "boxing_collider_v1"]]).map(([mode, rulesetId]) => Object.freeze({ variantId: `swap-${mode}`, chartId: `swap-${mode}-chart`, mode, rulesetId,
    recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: hash("a"), scoreIdentityHash: hash("b"), provenance: { baseVariantId: `swap-${mode}` } }));
  /** One note every two beats, alternating hands, in the two middle cells of the bottom row. */
  const charts = new Map(variants.map((variant) => {
    const events = [];
    for (let beat = 8; beat * beatMs < songMs - 4000; beat += 2) {
      const at = beat * beatMs, hand = beat % 4 === 0 ? "left" : "right", cell = hand === "left" ? 5 : 6;
      const authoredBeat = variant.mode === "flow" ? { start: beat, type: "note", hand, placement: cell, direction: "down", requiresDirection: true }
        : { start: beat, type: `straight_${hand}`, spatialTarget: { targetCell: cell - 4, acceptedSubcells: [0, 1, 2, 3].map((n) => (cell - 4) * 4 + n) } };
      events.push(Object.freeze({ schema: "aerobeat/resolved_content_event", version: 3, eventId: `note-${beat}`, sourceEventIds: [`note-${beat}`], variantId: variant.variantId, chartId: variant.chartId, centerTimestampMs: at, authoredBeat: Object.freeze(authoredBeat) }));
    }
    return [variant.variantId, Object.freeze(events)];
  }));
  let selected = variants[0], playback = { state: "idle", positionMs: 0 };
  const snapshot = () => ({ schema: "aerobeat/content_runtime_snapshot", version: 1, serviceId: "aerobeat.content_library", state: "ready", generation: 1, source: null, lineage: null, packageId, packageHash: hash("c"),
    song: { name: songName, durationSec: songMs / 1000, audio: { filePath: audioPath } }, variants, selectedVariant: selected, resolvedEvents: charts.get(selected.variantId) ?? [],
    siblingCharts: { charts: [{ packageId, difficulty: "Normal" }] }, assets: [], playback, theme: null, background: null, capabilities: {}, error: null });
  const choose = (/** @type {string} */ id) => { const next = variants.find((variant) => variant.variantId === id); if (!next) throw new Error(`Unknown swap chart ${id}`); selected = next; return snapshot(); };
  const reactionMs = 1000;
  const spawn = () => Object.freeze({ schema: "aerobeat/beatsaber_spawn_timing", version: 1, algorithm: "beatsaber_core_hjd_v1", bpm: 60_000 / beatMs, noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 0, maxHalfJumpDistance: 18,
    startHalfJumpDurationBeats: 4, minimumHalfJumpDurationBeats: 1, halfJumpDurationBeats: reactionMs / beatMs, reactionTimeMs: reactionMs, jumpDistanceMeters: reactionMs / 50 });
  const content = {
    getSnapshot: snapshot, subscribe: () => () => {}, setPlaybackState: (/** @type {typeof playback} */ value) => { playback = value; }, getMusicalVariants: () => null,
    readAsset(/** @type {string} */ path) { if (path === audioPath) return wav; throw Object.assign(new Error("asset not found"), { code: "asset_not_found" }); },
    async loadPersistenceHandle() { return snapshot(); }, async selectVariant(/** @type {string} */ id) { return choose(id); }, async swapFutureVariant(/** @type {string} */ id) { return choose(id); }, destroy() {},
    [Symbol.for("aerobeat.web-content.internal-spawn-timing")]: spawn,
    [Symbol.for("aerobeat.web-content.internal-timing-mapper")]: () => (/** @type {number} */ beat) => beat * beatMs
  };
  const summary = Object.freeze({ key: packageId, packageId, packageHash: `sha256:${"c".repeat(64)}`, songName, difficulty: "Normal", createdAtMs: 1, assetCount: 1, sourceCacheCount: 0 });
  const authoring = { getSnapshot: () => ({ state: "idle", progress: 0 }), subscribe: () => () => {}, listPackages: async () => [summary], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1024 }), loadPackage: async (/** @type {unknown} */ handle) => ({ handle, package: {} }), cancel() {}, destroy() {} };
  return { content, authoring, audioReady: Promise.resolve(wav),
    /** The chart id for a mode. @param {"flow"|"boxing"} mode */ variantId: (mode) => `swap-${mode}`,
    /** Pick the chart a fresh run starts on. @param {"flow"|"boxing"} mode */ select: (mode) => { choose(`swap-${mode}`); },
    mode: () => /** @type {"flow"|"boxing"} */ (selected.mode) };
}
