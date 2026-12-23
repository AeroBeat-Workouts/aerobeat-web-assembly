// @ts-check
// The tuning song: beats 72-144 of "Never Fade Away" (BeatSaver 123a1), converted by
// the real converter. The lead-in (beats 72-80) plays once, then beats 80-144 repeat.
// Four beats of the song before the lead-in give the first notes room to fly in.
// Audio comes straight from the BeatSaver zip each visit and is never stored.
// Every chart also has a "knees only" twin: the same song, no notes, and the
// fixture's knee strike repeated every 18 beats.
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { validateGeneratedAudioManifest } from "@aerobeat/web-content-authoring";
import { extractSourceAudio } from "../integration/beatsaver-source-worker.js";
import { chartPrepMs } from "../knee-strike-tuning.js";
import fixture from "./never-fade-away.json" with { type: "json" };

export const beatMs = 60_000 / fixture.bpm, loops = 8;
const [chartLeadBeat, loopBeat] = fixture.leadBeats, leadBeat = chartLeadBeat - 4, loopEndBeat = fixture.sectionBeats[1], loopBeats = loopEndBeat - loopBeat;
export const loopStartMs = (loopBeat - leadBeat) * beatMs, loopMs = loopBeats * beatMs, songMs = loopStartMs + loops * loopMs;
export const audioUrl = fixture.audioManifest.source.sourceDownloadUrl;
const first = fixture.kneePlans[0].cue.phases;
export const chartPhases = Object.freeze({ prep: first.contactMs - first.prepareStartMs, rings: first.contactMs - first.holdStartMs, slam: first.contactMs - first.descentStartMs, recovery: first.recoveryEndMs - first.contactMs });
const packageId = "knee-tuning-never-fade-away", audioPath = "never-fade-away-loop.wav", songName = "Never Fade Away (loop)";
const hash = (/** @type {string} */ value) => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: value.repeat(64) });
const kinds = /** @type {const} */ ([["flow", "flow", "flow_colliders_v1"], ["boxing", "boxing", "boxing_collider_v1"], ["boxingVr", "boxing", "boxing_collider_vr_v1"]]);
/** Song beat to tuning-timeline beat, for one pass: -1 is the lead-in. */
const placeBeat = (/** @type {number} */ beat, /** @type {number} */ loop) => beat - leadBeat + (loop < 0 ? 0 : loop * loopBeats);
/** Knees only: a strike every 18 beats (7.5 s) from beat 16, so the longest prep (6 s) plus recovery never overlaps the next one. */
const KNEE_FIRST_BEAT = 16, KNEE_EVERY_BEATS = 18, NO_NOTES = Object.freeze([]);

/** Fetch the zip, check it against the fixture's hashes, and lay out lead-in plus repeats as one WAV. */
export async function loadLoopAudio() {
  const manifest = validateGeneratedAudioManifest(fixture.audioManifest), vendor = new AeroBeatSaverVendorService();
  const archive = await vendor.transport.getBytes(new URL(audioUrl), { maxBytes: vendor.maxDownloadBytes });
  const encoded = await extractSourceAudio(archive, manifest, vendor);
  const decoded = await new OfflineAudioContext(2, 1, 44_100).decodeAudioData(encoded.slice().buffer);
  const rate = decoded.sampleRate, channels = Math.min(2, decoded.numberOfChannels), at = (/** @type {number} */ beat) => Math.round(beat * beatMs / 1000 * rate);
  const lead = at(loopBeat) - at(leadBeat), span = at(loopEndBeat) - at(loopBeat), fade = Math.round(rate * .008), count = lead + loops * span;
  const bytes = new ArrayBuffer(44 + count * channels * 2), view = new DataView(bytes);
  const text = (/** @type {number} */ offset, /** @type {string} */ value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + count * channels * 2, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, count * channels * 2, true);
  for (let c = 0; c < channels; c += 1) {
    const source = decoded.getChannelData(c), from = at(leadBeat), start = at(loopBeat), end = at(loopEndBeat);
    for (let i = 0; i < count; i += 1) {
      const loop = i < lead ? -1 : Math.floor((i - lead) / span), within = i < lead ? 0 : (i - lead) % span;
      let v = i < lead ? source[from + i] : source[start + within];
      // Each repeat fades in over the song's own continuation past the loop end, so the cut never clicks.
      if (loop > 0 && within < fade) { const w = within / fade; v = v * w + (source[end + within] ?? 0) * (1 - w); }
      view.setInt16(44 + (i * channels + c) * 2, Math.max(-1, Math.min(1, v ?? 0)) * 32_767, true);
    }
  }
  return new Uint8Array(bytes);
}

/** The game's own drawing, judging and scoring run unchanged on this content.
 * @param {{level:string,clearMs:number}} choices @param {Promise<Uint8Array>} audio */
export function createTuningSong(choices, audio) {
  /** @type {Uint8Array|null} */ let wav = null; const audioReady = audio.then((bytes) => { wav = bytes; return bytes; });
  const passes = [-1, ...Array.from({ length: loops }, (_, loop) => loop)];
  const cueShift = (/** @type {number} */ loop) => placeBeat(0, loop) * beatMs;
  const contacts = Array.from({ length: loops }, (_, loop) => first.contactMs + cueShift(loop));
  const annotations = { schemaVersion: 5, kneePlans: fixture.kneePlans.map(({ hands, cue }) => ({ hands, cues: Array.from({ length: loops }, (_, loop) => {
    const id = `${cue.sourceCandidateId}-loop-${loop + 1}`, phases = Object.fromEntries(Object.entries(cue.phases).map(([key, ms]) => [key, ms + cueShift(loop)]));
    return { ...cue, eventId: `knee:${hands.join("+")}:drop:${id}`, sourceCandidateId: id, phases };
  }) })) };
  const kneeContacts = [];
  for (let beat = KNEE_FIRST_BEAT; beat * beatMs + chartPhases.recovery < songMs; beat += KNEE_EVERY_BEATS) kneeContacts.push(beat * beatMs);
  const kneeAnnotations = { schemaVersion: 5, kneePlans: fixture.kneePlans.map(({ hands, cue }) => ({ hands, cues: kneeContacts.map((contactMs, i) => {
    const id = `knees-only-${i + 1}`, phases = Object.fromEntries(Object.entries(cue.phases).map(([key, ms]) => [key, ms + contactMs - cue.phases.contactMs]));
    return { ...cue, eventId: `knee:${hands.join("+")}:drop:${id}`, sourceCandidateId: id, phases };
  }) })) };
  /** @type {Map<string,{level:string,kind:string,knees:boolean}>} */ const facts = new Map();
  const variantFor = (/** @type {string} */ level, /** @type {string} */ kind, knees = false) => {
    const [, mode, rulesetId] = /** @type {typeof kinds[number]} */ (kinds.find(([name]) => name === kind)), variantId = `tuning-${knees ? "knees-" : ""}${kind}-${level}`;
    facts.set(variantId, { level, kind, knees });
    return Object.freeze({ variantId, chartId: `${variantId}-chart`, mode, rulesetId, recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: hash("a"), scoreIdentityHash: hash("b"), provenance: { baseVariantId: variantId } });
  };
  const variants = Object.keys(fixture.difficulties).flatMap((level) => [false, true].flatMap((knees) => kinds.map(([kind]) => variantFor(level, kind, knees))));
  let selected = variantFor(choices.level, "flow"), playback = { state: "idle", positionMs: 0 };
  /** One frozen chart per variant, so an unchanged selection keeps its identity. @type {Map<string,readonly object[]>} */ let charts = new Map();
  const chart = (/** @type {typeof selected} */ variant) => {
    const cached = charts.get(variant.variantId); if (cached) return cached;
    const { level, kind, knees } = /** @type {{level:string,kind:string,knees:boolean}} */ (facts.get(variant.variantId));
    if (knees) return NO_NOTES;
    const beats = /** @type {Record<string,any>[]} */ (/** @type {any} */ (fixture.difficulties)[level][kind]), events = [];
    for (const pass of passes) for (const [index, beat] of beats.entries()) {
      const inLead = beat.start < loopBeat;
      // The one arc points at note ids this layout renames; it is left out.
      if (inLead !== (pass < 0) || beat.type === "arc") continue;
      const start = placeBeat(beat.start, pass), at = start * beatMs, tag = `${level}:${pass < 0 ? "lead" : `loop-${pass + 1}`}`; // unique across levels, so a live swap never mistakes one level's note for another's
      if (contacts.some((contact) => at >= contact - choices.clearMs && at <= contact + chartPhases.recovery)) continue;
      const eventId = `${beat.eventId ?? `${variant.chartId}:event:${index}`}:${tag}`;
      const authoredBeat = Object.freeze({ ...beat, start, ...(beat.end === undefined ? {} : { end: placeBeat(beat.end, pass) }), ...(beat.eventId === undefined ? {} : { eventId }),
        ...(beat.sourceEventIds ? { sourceEventIds: beat.sourceEventIds.map((/** @type {string} */ id) => `${id}:${tag}`) } : {}) });
      events.push(Object.freeze({ schema: "aerobeat/resolved_content_event", version: 3, eventId, variantId: variant.variantId, chartId: variant.chartId, centerTimestampMs: at,
        ...(beat.end === undefined ? {} : { intervalStartTimestampMs: at, intervalEndTimestampMs: placeBeat(beat.end, pass) * beatMs }), authoredBeat }));
    }
    const frozen = Object.freeze(events.sort((a, b) => a.centerTimestampMs - b.centerTimestampMs || (a.eventId < b.eventId ? -1 : 1)));
    charts.set(variant.variantId, frozen); return frozen;
  };
  const fact = (/** @type {typeof selected} */ variant) => /** @type {{level:string,kind:string,knees:boolean}} */ (facts.get(variant.variantId));
  const level = () => fact(selected).level, kneesOnly = () => fact(selected).knees;
  // The chosen level and play option come first, so the game's own Boxing/VR pick stays on them.
  const rank = (/** @type {typeof selected} */ variant) => (fact(variant).level === level() ? 0 : 2) + (fact(variant).knees === kneesOnly() ? 0 : 1);
  const listed = () => [...variants].sort((a, b) => rank(a) - rank(b));
  const snapshot = () => ({ schema: "aerobeat/content_runtime_snapshot", version: 1, serviceId: "aerobeat.content_library", state: "ready", generation: 1, source: null, lineage: null, packageId, packageHash: hash("c"),
    song: { name: songName, durationSec: songMs / 1000, audio: { filePath: audioPath } }, variants: listed(), selectedVariant: selected, resolvedEvents: chart(selected),
    siblingCharts: { charts: [{ packageId, difficulty: level() }] }, assets: [], playback, theme: null, background: null, capabilities: {}, error: null });
  const choose = (/** @type {string} */ id) => { const next = variants.find((variant) => variant.variantId === id); if (!next) throw new Error("Unknown tuning chart"); selected = next; return snapshot(); };
  const spawn = () => Object.freeze({ .../** @type {any} */ (fixture.difficulties)[level()].spawnTiming });
  const content = {
    getSnapshot: snapshot, subscribe: () => () => {}, setPlaybackState: (/** @type {typeof playback} */ value) => { playback = value; }, getMusicalVariants: () => kneesOnly() ? kneeAnnotations : annotations,
    readAsset(/** @type {string} */ path) { if (path === audioPath && wav) return wav; throw Object.assign(new Error("asset not found"), { code: "asset_not_found" }); },
    async loadPersistenceHandle() { return snapshot(); }, async selectVariant(/** @type {string} */ id) { return choose(id); }, async swapFutureVariant(/** @type {string} */ id) { return choose(id); }, destroy() {},
    [Symbol.for("aerobeat.web-content.internal-spawn-timing")]: spawn,
    [Symbol.for("aerobeat.web-content.internal-timing-mapper")]: () => (/** @type {number} */ beat) => beat * beatMs
  };
  const summary = Object.freeze({ key: packageId, packageId, packageHash: `sha256:${"c".repeat(64)}`, songName, difficulty: choices.level, createdAtMs: 1, assetCount: 1, sourceCacheCount: 0 });
  const authoring = { getSnapshot: () => ({ state: "idle", progress: 0 }), subscribe: () => () => {}, listPackages: async () => [summary], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1024 }), loadPackage: async (/** @type {unknown} */ handle) => ({ handle, package: {} }), cancel() {}, destroy() {} };
  return { content, authoring, audioReady, contacts, annotations, kneeContacts, chartFor: () => chart(selected), mode: () => selected.mode, level, kneesOnly,
    /** Where this level's ordinary notes appear, as the game draws them (reaction time at 0.006 units per ms). */
    spawnDistanceWorldUnits: (/** @type {string} */ difficulty = level()) => /** @type {any} */ (fixture.difficulties)[difficulty].spawnTiming.reactionTimeMs * .006,
    /** The variant to play for this mode and level; Boxing in VR uses the VR chart. */
    variantId: (/** @type {string} */ mode, /** @type {string} */ difficulty, xr = false, knees = false) => variantFor(difficulty, mode === "flow" ? "flow" : xr ? "boxingVr" : "boxing", knees).variantId,
    select: (/** @type {string} */ id) => choose(id),
    update(/** @type {Partial<typeof choices>} */ change) { const recut = change.clearMs !== undefined && change.clearMs !== choices.clearMs; Object.assign(choices, change); if (recut) charts = new Map(); }, chartPrepMs };
}
