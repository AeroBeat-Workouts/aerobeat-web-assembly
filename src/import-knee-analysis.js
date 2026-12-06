// @ts-check
import { sha256Hex } from "@aerobeat/web-hash";
// Metadata only. The normal vendor acquisition computes the actual source
// version; authoring independently verifies acquired audio and converted root.
const records = [
  { sourceId: "15e09", sourceVersionHash: "83257b769e0a8e00f607a88438ed6e4f1ae83b18",
    audioContentHash: "sha256:70b9cfecbae5d81c9348cc159179100b3eb1d95c3ad1095eea15c26c9e0d1b2c",
    url: new URL("./knee-analysis/15e09.json", import.meta.url) },
  { sourceId: "6b55", audioContentHash: "sha256:beb038528522b98dd48b8d8db456c5258093ac7047dec69590ed2010cf8835af",
    sourceBinding: { difficulty: "Hard", sourceInfoHash: "sha256:3a0bf0a007729fa0c593a553d552dd6e82ab9e146ed0db657ab2f5c7f473d8da", sourceDifficultyHash: "sha256:4d39c97f36da2064895870c19b88d51394ef15ebf3fb7298f5d6be6fc7a0ea90" },
    // No version is asserted here: the old summary's archive SHA256 prefix is
    // NOT a published BeatSaver version. Learn it only from actual acquisition.
    url: new URL("./knee-analysis/6b55.json", import.meta.url) }
];

/** Optional retained-analysis lookup; no analysis generation or chart substitution.
 * @param {{sourceHash?:string,map?:{mapId?:string},version?:{hash?:string},source?:{manifest:{infoPath:string,difficulties:readonly {difficulty:string,path:string}[]},readEntry:(path:string)=>Uint8Array}}} acquired
 * @param {{signal?:AbortSignal,fetch?:typeof globalThis.fetch}} [options]
 */
export async function importKneeAnalysis(acquired, options = {}) {
  const record = records.find((entry) => entry.sourceId === acquired.map?.mapId?.toLowerCase());
  if (!record || record.sourceVersionHash && record.sourceVersionHash !== acquired.sourceHash?.toLowerCase()) return null;
  const versionHash = acquired.sourceHash?.toLowerCase();
  if (!versionHash || !/^[a-f0-9]{40}$/u.test(versionHash) || acquired.version && acquired.version.hash?.toLowerCase() !== versionHash) throw new Error("Acquired musical source version mismatch");
  if (record.sourceBinding) {
    const source = acquired.source;
    const difficulty = source?.manifest.difficulties.find((entry) => entry.difficulty === record.sourceBinding.difficulty);
    if (!source || !difficulty) throw new Error("Analyzed musical source difficulty unavailable");
    const infoHash = `sha256:${await sha256Hex(source.readEntry(source.manifest.infoPath))}`;
    const difficultyHash = `sha256:${await sha256Hex(source.readEntry(difficulty.path))}`;
    if (infoHash !== record.sourceBinding.sourceInfoHash || difficultyHash !== record.sourceBinding.sourceDifficultyHash) throw new Error("Acquired musical source Info/difficulty mismatch");
  }
  return readKneeAnalysisMetadata(record, versionHash, options);
}

/** Reload the same retained metadata for a validated persisted package before regeneration.
 * Authoring independently checks it against the actual regenerated source/audio.
 * @param {{source?:{provider?:string,sourceId?:string,sourceVersionHash?:string|null,difficulty?:string,sourceInfoHash?:string|null,sourceDifficultyHash?:string|null},song?:{audio?:{contentHash?:string}|null}}} songPackage
 * @param {{signal?:AbortSignal,fetch?:typeof globalThis.fetch}} [options]
 */
export async function storedKneeAnalysis(songPackage, options = {}) {
  const source = songPackage.source;
  if (source?.provider !== "beatsaver") return null;
  const record = records.find((entry) => entry.sourceId === source.sourceId?.toLowerCase());
  if (!record || record.sourceVersionHash && record.sourceVersionHash !== source.sourceVersionHash?.toLowerCase() || record.sourceBinding && record.sourceBinding.difficulty !== source.difficulty) return null;
  const versionHash = source.sourceVersionHash?.toLowerCase();
  if (!versionHash || !/^[a-f0-9]{40}$/u.test(versionHash)) throw new Error("Stored musical source version mismatch");
  if (record.sourceBinding && (source.sourceInfoHash !== record.sourceBinding.sourceInfoHash || source.sourceDifficultyHash !== record.sourceBinding.sourceDifficultyHash)) throw new Error("Stored musical source Info/difficulty mismatch");
  if (songPackage.song?.audio?.contentHash !== record.audioContentHash) throw new Error("Stored musical source audio mismatch");
  return readKneeAnalysisMetadata(record, versionHash, options);
}

/** @param {(typeof records)[number]} record
 * @param {string} versionHash
 * @param {{signal?:AbortSignal,fetch?:typeof globalThis.fetch}} options
 */
async function readKneeAnalysisMetadata(record, versionHash, options) {
  const response = await (options.fetch ?? globalThis.fetch)(record.url, { signal: options.signal });
  if (!response.ok) throw new Error(`Existing musical analysis metadata unavailable (${response.status})`);
  const metadata = await response.json();
  if (metadata.schema !== "aerobeat.import-musical-analysis" || metadata.version !== 1 || metadata.sourceId !== record.sourceId || metadata.audioContentHash !== record.audioContentHash ||
      (record.sourceVersionHash ? metadata.sourceVersionHash !== record.sourceVersionHash : metadata.sourceVersionHash !== undefined) ||
      (record.sourceBinding && (metadata.sourceBinding?.difficulty !== record.sourceBinding.difficulty || metadata.sourceBinding?.sourceInfoHash !== record.sourceBinding.sourceInfoHash || metadata.sourceBinding?.sourceDifficultyHash !== record.sourceBinding.sourceDifficultyHash))) throw new Error("Existing musical analysis metadata identity mismatch");
  return { audioContentHash: record.audioContentHash, sourceVersionHash: versionHash,
    ...(record.sourceBinding ? { sourceBinding: { ...record.sourceBinding } } : {}), analysis: metadata.analysis,
    durations: { prepareMs: 2000, holdMs: 600, descentMs: 600, recoveryMs: 800 },
    // Retain the existing producer's full reservation. Never shorten it to make
    // dense charts pass; current raw imports have no generated global actions.
    lateJudgementMs: 1000 };
}
