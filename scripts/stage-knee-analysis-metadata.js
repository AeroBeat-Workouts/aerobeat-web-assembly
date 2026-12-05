// @ts-check
// Metadata-only export of an existing analysis. No audio, chart, DSP or inference.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
// Usage: node scripts/stage-knee-analysis-metadata.js [source-directory] [map-id]
const mapId = process.argv[3] ?? "15e09";
if (mapId !== "15e09" && mapId !== "6b55") throw Error(`Unsupported metadata map: ${mapId}`);
const source = resolve(process.argv[2] ?? (mapId === "6b55"
  ? "../aerobeat-bsgen-service/.tmp/typed-knee-priority-6b55-Hard"
  : "../aerobeat-bsgen-service/.tmp/tc8x4-positive-15e09"));
const output = resolve(`src/knee-analysis/${mapId}.json`);
const summary = JSON.parse(readFileSync(`${source}/summary.json`, "utf8"));
const manifestBytes = readFileSync(`${source}/audio-manifest.json`);
const manifest = JSON.parse(manifestBytes.toString("utf8"));
const analysisBytes = readFileSync(`${source}/original-analysis.json`);
const analysis = JSON.parse(analysisBytes.toString("utf8"));
const identity = summary.input;
const analysisSha256 = createHash("sha256").update(analysisBytes).digest("hex");
const sourceBinding = {
  difficulty: "Hard",
  sourceInfoHash: "sha256:3a0bf0a007729fa0c593a553d552dd6e82ab9e146ed0db657ab2f5c7f473d8da",
  sourceDifficultyHash: "sha256:4d39c97f36da2064895870c19b88d51394ef15ebf3fb7298f5d6be6fc7a0ea90"
};
const matchesMap = mapId === "15e09"
  ? identity.source.sourceVersionHash === "83257b769e0a8e00f607a88438ed6e4f1ae83b18" && identity.originalAudioSha256 === "70b9cfecbae5d81c9348cc159179100b3eb1d95c3ad1095eea15c26c9e0d1b2c"
  : identity.originalAudioSha256 === "beb038528522b98dd48b8d8db456c5258093ac7047dec69590ed2010cf8835af"
    && identity.audioBytes === 10974157 && identity.leadSeconds === 0 && manifest.edits.gainDb === 0
    && manifest.source.mapId === mapId
    && Object.entries(sourceBinding).every(([key, value]) => identity.source[key] === value)
    && analysisSha256 === "8f1b7cf15ea232713ef5c49264bbac9d4d12d5662d236ec020fd689c4693efbf"
    && createHash("sha256").update(manifestBytes).digest("hex") === "85d1fc2d53506df1f648ad6bbd1c5bbaf07233bc987b409a210375034ee9951f";
if (identity.source.sourceId !== mapId || !matchesMap || manifest.verify.sha256 !== identity.originalAudioSha256 || manifest.edits.leadSeconds !== 0 || manifest.musicalAnalysis.timing.audioLeadInSeconds !== 0 || JSON.stringify(manifest.musicalAnalysis) !== JSON.stringify(analysis)) throw Error("Existing original-analysis provenance mismatch");
const metadata = {
  schema: "aerobeat.import-musical-analysis", version: 1,
  sourceId: identity.source.sourceId,
  // 6b55's summary version is an archive SHA prefix, not a published version.
  ...(mapId === "6b55" ? { sourceBinding } : { sourceVersionHash: identity.source.sourceVersionHash }),
  audioContentHash: `sha256:${identity.originalAudioSha256}`,
  provenance: { analyzerCommit: summary.pins.analyzer, serviceCommit: summary.pins.service, originalAnalysisSha256: analysisSha256 },
  analysis
};
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(metadata, null, 2) + "\n");
console.log(`Exported existing metadata only: ${output}; ${analysis.drops.length} actual drops; no audio/chart`);
