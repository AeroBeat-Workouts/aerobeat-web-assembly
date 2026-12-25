// @ts-check
// Saber tuning song: the knee-tuning generated beat (src/knee-tuning/song.js), 10 minutes, Flow notes swinging down and up.
import { chartPrepMs } from "../knee-strike-tuning.js";

export const songMs = 600_000, beatMs = 500, chartPhases = Object.freeze({ prep: 3600, rings: 1600, slam: 600, recovery: 800 });
const packageId = "saber-tune-song", audioPath = "generated-beat.wav";
const hash = (/** @type {string} */ value) => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: value.repeat(64) });

/** Kick on every beat, tick on the half beat, an accent on each knee hit. @param {readonly number[]} contacts */
function beatWav(contacts) {
  const rate = 16_000, count = songMs * rate / 1000, bytes = new ArrayBuffer(44 + count * 2), view = new DataView(bytes);
  const text = (/** @type {number} */ at, /** @type {string} */ value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + count * 2, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, count * 2, true);
  const accents = new Set(contacts.map((ms) => Math.round(ms / beatMs)));
  for (let i = 0; i < count; i += 1) {
    const t = i / rate, beat = Math.floor(t * 1000 / beatMs), since = t - beat * beatMs / 1000, half = since - beatMs / 2000;
    let v = Math.sin(2 * Math.PI * (48 * since + 6 * (1 - Math.exp(-since * 28)))) * Math.exp(-since * 11) * .6;
    if (half >= 0) v += Math.sin(2 * Math.PI * 5200 * half) * Math.exp(-half * 90) * .12;
    if (accents.has(beat)) v += Math.sin(2 * Math.PI * 660 * since) * Math.exp(-since * 6) * .3;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32000, true);
  }
  return new Uint8Array(bytes);
}

/** A stand-in for the loaded song. Everything that draws, judges or scores stays the game's own.
 * @param {{level:string,reactionMs:number,everyMs:number,clearMs:number}} choices */
export function createTuningSong(choices) {
  /** @type {number[]} */ const contacts = []; // no knee strikes in the saber tuning song
  const wav = beatWav(contacts);
  const cues = (/** @type {("left"|"right")[]} */ hands) => contacts.map((contactMs, index) => {
    const side = index % 2 === 0 ? "left" : "right", id = `strike-${index + 1}`; // charts start left and alternate
    return { eventId: `knee:${hands.join("+")}:drop:${id}`, sourceCandidateId: id, hands, endpointSide: side, actionType: `knee_drop_${side}`, placement: { kind: "calibrated_upper_reach", side },
      phases: { prepareStartMs: contactMs - chartPhases.prep, holdStartMs: contactMs - chartPhases.rings, descentStartMs: contactMs - chartPhases.slam, contactMs, recoveryEndMs: contactMs + chartPhases.recovery } };
  });
  const annotations = { schemaVersion: 5, kneePlans: [["left"], ["left", "right"], ["right"]].map((hands) => ({ hands, cues: cues(/** @type {("left"|"right")[]} */ (hands)) })) };
  const variants = [["flow", "flow_colliders_v1"], ["boxing", "boxing_collider_v1"]].map(([mode, rulesetId]) => Object.freeze({ variantId: `tuning-${mode}`, chartId: `tuning-${mode}-chart`, mode, rulesetId, recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: hash("a"), scoreIdentityHash: hash("b"), provenance: { baseVariantId: `tuning-${mode}` } }));
  let selected = variants[0], generation = 1, playback = { state: "idle", positionMs: 0 };
  /** @type {Map<string,readonly object[]>} */ let charts = new Map();
  const rebuild = () => {
    charts = new Map(variants.map((variant) => {
      const events = [];
      for (let beat = 8; beat * beatMs < songMs - 4000; beat += 1) {
        const at = beat * beatMs, hand = beat % 2 === 0 ? "left" : "right";
        if (contacts.some((contact) => at >= contact - choices.clearMs && at <= contact + chartPhases.recovery)) continue;
        const cell = hand === "left" ? 5 : 6;
        // Saber tuning: every beat, hands alternate, each hand alternates down / up swings.
        const authoredBeat = variant.mode === "flow" ? { start: beat, type: "note", hand, placement: cell, direction: Math.floor(beat / 2) % 2 === 0 ? "down" : "up", requiresDirection: true }
          : { start: beat, type: `straight_${hand}`, spatialTarget: { targetCell: cell - 4, acceptedSubcells: [0, 1, 2, 3].map((n) => (cell - 4) * 4 + n) } };
        events.push(Object.freeze({ schema: "aerobeat/resolved_content_event", version: 3, eventId: `note-${beat}`, sourceEventIds: [`note-${beat}`], variantId: variant.variantId, chartId: variant.chartId, centerTimestampMs: at, authoredBeat: Object.freeze(authoredBeat) }));
      }
      return [variant.variantId, Object.freeze(events)];
    }));
  };
  rebuild();
  const snapshot = () => ({ schema: "aerobeat/content_runtime_snapshot", version: 1, serviceId: "aerobeat.content_library", state: "ready", generation, source: null, lineage: null, packageId, packageHash: hash("c"),
    song: { name: "Saber tuning beat", durationSec: songMs / 1000, audio: { filePath: audioPath } }, variants, selectedVariant: selected, resolvedEvents: charts.get(selected.variantId) ?? [],
    siblingCharts: { charts: [{ packageId, difficulty: choices.level }] }, assets: [], playback, theme: null, background: null, capabilities: {}, error: null });
  const choose = (/** @type {string} */ id) => { const next = variants.find((variant) => variant.variantId === id); if (!next) throw new Error("Unknown tuning mode"); selected = next; return snapshot(); };
  const spawn = () => Object.freeze({ schema: "aerobeat/beatsaber_spawn_timing", version: 1, algorithm: "beatsaber_core_hjd_v1", bpm: 60_000 / beatMs, noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 0, maxHalfJumpDistance: 18, startHalfJumpDurationBeats: 4, minimumHalfJumpDurationBeats: 1, halfJumpDurationBeats: choices.reactionMs / beatMs, reactionTimeMs: choices.reactionMs, jumpDistanceMeters: choices.reactionMs / 50 });
  const content = {
    getSnapshot: snapshot, subscribe: () => () => {}, setPlaybackState: (/** @type {typeof playback} */ value) => { playback = value; }, getMusicalVariants: () => annotations,
    readAsset(/** @type {string} */ path) { if (path === audioPath) return wav; throw Object.assign(new Error("asset not found"), { code: "asset_not_found" }); },
    async loadPersistenceHandle() { return snapshot(); }, async selectVariant(/** @type {string} */ id) { return choose(id); }, async swapFutureVariant(/** @type {string} */ id) { return choose(id); }, destroy() {},
    [Symbol.for("aerobeat.web-content.internal-spawn-timing")]: spawn,
    [Symbol.for("aerobeat.web-content.internal-timing-mapper")]: () => (/** @type {number} */ beat) => beat * beatMs
  };
  const summary = Object.freeze({ key: packageId, packageId, packageHash: `sha256:${"c".repeat(64)}`, songName: "Saber tuning beat", difficulty: "Expert", createdAtMs: 1, assetCount: 1, sourceCacheCount: 0 });
  const authoring = { getSnapshot: () => ({ state: "idle", progress: 0 }), subscribe: () => () => {}, listPackages: async () => [summary], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1024 }), loadPackage: async (/** @type {unknown} */ handle) => ({ handle, package: {} }), cancel() {}, destroy() {} };
  return { content, authoring, contacts, annotations, chartFor: () => charts.get(selected.variantId) ?? [], setMode: (/** @type {string} */ mode) => choose(`tuning-${mode}`), mode: () => selected.mode,
    update(/** @type {Partial<typeof choices>} */ change) { const recut = change.clearMs !== undefined && change.clearMs !== choices.clearMs; Object.assign(choices, change); if (recut) rebuild(); }, chartPrepMs };
}
