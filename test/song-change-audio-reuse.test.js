import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const cut = (from, to) => { const start = source.indexOf(from); assert.ok(start >= 0, from); return source.slice(start, source.indexOf(to, start) + to.length); };
const nextAudioSource = Symbol("next");
const { loadVerifiedNextAudio } = new Function("nextAudioSource", "validateGeneratedAudioManifest",
  `${cut("function songAudioDetails(", "\n}\n")} return {${cut("  async loadVerifiedNextAudio(", "\n  }\n")}};`)(nextAudioSource, (value) => value);
const hash = "a".repeat(64), content = { packageId: "p", song: { name: "Song", audio: { filePath: "song.ogg", contentHash: `sha256:${hash}` } } };
const manifest = (sha256 = hash) => ({ edits: { leadSeconds: 0, gainDb: 0 }, verify: { kind: "sha256", sha256 } });

function game(result = {}) {
  const calls = [], token = {}, graph = { audio: { [nextAudioSource]: { async consumeVerified(...args) { calls.push(args); return result; } } } };
  const memory = { audioToken: token, graph, generation: 1, entries: [{ packageId: "p" }] };
  return { calls, token, graph, memory, target: { pendingMemorySongFamily: memory, preparedAudioFamily: memory, connectedGeneration: 1, desiredGameSetup: {},
    activeAbort: new AbortController(), selectedScoringClockMinimum: () => 40, loadVerifiedNextAudio } };
}

test("the prepared next song loads by its verified hash, without its bytes", async () => {
  const f = game();
  assert.equal(await f.target.loadVerifiedNextAudio(f.graph, content, manifest()), true);
  const [[token, details, options]] = f.calls;
  assert.equal(token, f.token); assert.equal(details.expectedHash.value, hash); assert.equal(details.arrayBuffer, undefined); assert.equal(options.minimumDurationSeconds, 40);
  assert.equal(f.memory.audioToken, null); assert.equal(f.target.preparedAudioFamily, null);
});

test("any mismatch leaves the prepared song for the ordinary load", async () => {
  const other = game(); assert.equal(await other.target.loadVerifiedNextAudio(other.graph, content, manifest("b".repeat(64))), false);
  const noHash = game(); assert.equal(await noHash.target.loadVerifiedNextAudio(noHash.graph, { ...content, song: { audio: { filePath: "song.ogg" } } }, manifest()), false);
  const foreign = game(); assert.equal(await foreign.target.loadVerifiedNextAudio(foreign.graph, { ...content, packageId: "q" }, manifest()), false);
  for (const f of [other, noHash, foreign]) { assert.equal(f.calls.length, 0); assert.equal(f.memory.audioToken, f.token); }
  const refused = game(null); assert.equal(await refused.target.loadVerifiedNextAudio(refused.graph, content, manifest()), false);
  assert.equal(refused.memory.audioToken, refused.token);
});
