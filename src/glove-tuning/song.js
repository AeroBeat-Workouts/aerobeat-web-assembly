// @ts-check
// The glove tuning song: "I'm Here" (Sonic Frontiers, BeatSaver 29be2), the converted AeroBeat Expert
// Boxing chart (197 beats) from the live chart service. The whole song plays; the page restarts it when it ends.
// Audio comes straight from the BeatSaver zip each visit, is checked against the fixture's hashes and is never stored.
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { generatedAudioManifestEntry, validateGeneratedAudioManifest } from "@aerobeat/web-content-authoring";
import { extractSourceAudio } from "../integration/beatsaver-source-worker.js";
import fixture from "./im-here-expert-boxing.json" with { type: "json" };

export const beatMs = 60_000 / fixture.bpm;
export const audioUrl = fixture.audioManifest.source.sourceDownloadUrl;
const packageId = "glove-tuning-im-here", audioPath = "song.egg", songName = "I'm Here (Expert Boxing)";
const hash = (/** @type {string} */ value) => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: value.repeat(64) });

/** Fetch the zip and take out its checked song.egg (the encoded Ogg Vorbis bytes). @returns {Promise<Uint8Array>} */
export async function loadSongAudio() {
  const manifest = validateGeneratedAudioManifest(fixture.audioManifest), vendor = new AeroBeatSaverVendorService();
  const archive = await vendor.transport.getBytes(new URL(audioUrl), { maxBytes: vendor.maxDownloadBytes });
  return extractSourceAudio(archive, manifest, vendor);
}

/** The game's own drawing, judging and scoring run unchanged on this content. @param {Promise<Uint8Array>} audio */
export function createTuningSong(audio) {
  /** @type {Uint8Array|null} */ let encoded = null; const audioReady = audio.then((bytes) => { encoded = bytes; return bytes; });
  // The game reads this manifest beside the audio: it checks the bytes again and applies the chart's +2.2 dB gain.
  const manifestBytes = new TextEncoder().encode(JSON.stringify(fixture.audioManifest));
  const variant = Object.freeze({ variantId: "glove-tuning-boxing-expert", chartId: fixture.source.chartId, mode: "boxing", rulesetId: fixture.rulesetId, recipeId: null, modifierIds: [], ranked: false, localOnly: true,
    mapHash: hash("a"), scoreIdentityHash: hash("b"), provenance: { baseVariantId: "glove-tuning-boxing-expert" } });
  // Practice both hands in the long rests before the first chart guard (beat 84.011).
  const guard = fixture.beats.find((beat) => beat.type === "guard");
  if (!guard) throw new Error("Missing tuning chart guard template");
  const practiceGuards = [43.011, 59.011].map((start, index) => {
    const eventId = `tuning-guard-${index}`;
    return { ...guard, start, eventId, sourceEventIds: [eventId] };
  });
  const events = Object.freeze([...fixture.beats, ...practiceGuards].map((beat) => Object.freeze({ schema: "aerobeat/resolved_content_event", version: 3, eventId: beat.eventId, variantId: variant.variantId, chartId: variant.chartId,
    centerTimestampMs: beat.start * beatMs, ...(beat.end === undefined ? {} : { intervalStartTimestampMs: beat.start * beatMs, intervalEndTimestampMs: beat.end * beatMs }), authoredBeat: Object.freeze({ ...beat }) }))
    .sort((a, b) => a.centerTimestampMs - b.centerTimestampMs || (a.eventId < b.eventId ? -1 : 1)));
  let playback = { state: "idle", positionMs: 0 };
  const snapshot = () => ({ schema: "aerobeat/content_runtime_snapshot", version: 1, serviceId: "aerobeat.content_library", state: "ready", generation: 1, source: null, lineage: null, packageId, packageHash: hash("c"),
    song: { name: songName, durationSec: fixture.audioManifest.sourceDurationSeconds, audio: { filePath: audioPath } }, variants: [variant], selectedVariant: variant, resolvedEvents: events,
    siblingCharts: { charts: [{ packageId, difficulty: "Expert" }] }, assets: [], playback, theme: null, background: null, capabilities: {}, error: null });
  const content = {
    getSnapshot: snapshot, subscribe: () => () => {}, setPlaybackState: (/** @type {typeof playback} */ value) => { playback = value; }, getMusicalVariants: () => null,
    readAsset(/** @type {string} */ path) {
      if (path === audioPath && encoded) return encoded;
      if (path === generatedAudioManifestEntry) return manifestBytes;
      throw Object.assign(new Error("asset not found"), { code: "asset_not_found" });
    },
    async loadPersistenceHandle() { return snapshot(); }, async selectVariant() { return snapshot(); }, async swapFutureVariant() { return snapshot(); }, destroy() {},
    [Symbol.for("aerobeat.web-content.internal-spawn-timing")]: () => Object.freeze({ ...fixture.spawnTiming }),
    [Symbol.for("aerobeat.web-content.internal-timing-mapper")]: () => (/** @type {number} */ beat) => beat * beatMs
  };
  const summary = Object.freeze({ key: packageId, packageId, packageHash: `sha256:${"c".repeat(64)}`, songName, difficulty: "Expert", createdAtMs: 1, assetCount: 2, sourceCacheCount: 0 });
  const authoring = { getSnapshot: () => ({ state: "idle", progress: 0 }), subscribe: () => () => {}, listPackages: async () => [summary], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1024 }), loadPackage: async (/** @type {unknown} */ handle) => ({ handle, package: {} }), cancel() {}, destroy() {} };
  return { content, authoring, audioReady, events, mode: () => "boxing" };
}

