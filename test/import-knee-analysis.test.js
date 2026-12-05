// @ts-check
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { importKneeAnalysis } from "../src/import-knee-analysis.js";
const metadata = JSON.parse(await readFile(new URL("../src/knee-analysis/15e09.json", import.meta.url), "utf8"));
const acquired = { map: { mapId: "15E09" }, sourceHash: "83257b769e0a8e00f607a88438ed6e4f1ae83b18" };

test("only exact real song/version obtains existing metadata, without acquiring song bytes", async () => {
  let requests = 0;
  const signal = new AbortController().signal;
  const fetch = /** @type {typeof globalThis.fetch} */ (async (url, options) => {
    requests++;
    assert.ok(String(url).endsWith("/knee-analysis/15e09.json"));
    assert.equal(options?.signal, signal);
    return Response.json(metadata);
  });
  assert.equal(await importKneeAnalysis({ ...acquired, sourceHash: "f".repeat(40) }, { fetch, signal }), null);
  assert.equal(await importKneeAnalysis({ ...acquired, map: { mapId: "other" } }, { fetch, signal }), null);
  assert.equal(await importKneeAnalysis({}, { fetch, signal }), null);
  assert.equal(requests, 0);
  const result = await importKneeAnalysis(acquired, { fetch, signal });
  assert.ok(result);
  assert.equal(requests, 1);
  assert.equal(result.audioContentHash, "sha256:70b9cfecbae5d81c9348cc159179100b3eb1d95c3ad1095eea15c26c9e0d1b2c");
  assert.deepEqual(result.analysis, metadata.analysis);
  assert.deepEqual(result.analysis.drops.map((drop) => drop.chartSeconds), [44, 101.5, 184.5]);
  assert.deepEqual(result.durations, { prepareMs: 2000, holdMs: 600, descentMs: 600, recoveryMs: 800 });
  assert.equal(result.lateJudgementMs, 1000);
});

test("6b55 retains genuine metadata without asserting the archive prefix as a version", async () => {
  const positive = JSON.parse(await readFile(new URL("../src/knee-analysis/6b55.json", import.meta.url), "utf8"));
  assert.equal(Object.hasOwn(positive, "sourceVersionHash"), false);
  assert.equal(positive.sourceBinding.difficulty, "Hard");
  assert.equal(positive.provenance.originalAnalysisSha256, "8f1b7cf15ea232713ef5c49264bbac9d4d12d5662d236ec020fd689c4693efbf");
  assert.equal(positive.analysis.drops.length, 13);
  assert.ok(positive.analysis.drops.some((drop) => drop.chartSeconds === 68 && drop.sourceSeconds === 68));
});

test("6b55 missing/wrong actual source or inconsistent acquired version never loads metadata", async () => {
  let requests = 0;
  const fetch = /** @type {typeof globalThis.fetch} */ (async () => { requests++; throw Error("unexpected metadata read"); });
  const negative = { map: { mapId: "6b55" }, sourceHash: "a".repeat(40) }; // Negative fixture, not published identity.
  await assert.rejects(() => importKneeAnalysis(negative, { fetch }), /difficulty unavailable/);
  await assert.rejects(() => importKneeAnalysis({ ...negative, version: { hash: "f3bb30361fa03c4bd8ca5355b6c4522cb1e66fdd" } }, { fetch }), /version mismatch/);
  const source = { manifest: { infoPath: "Info.dat", difficulties: [{ difficulty: "Hard", path: "Hard.dat" }] }, readEntry: () => new Uint8Array([1]) };
  await assert.rejects(() => importKneeAnalysis({ ...negative, source }, { fetch }), /Info\/difficulty mismatch/);
  assert.equal(requests, 0);
});

test("wrong metadata identity or unavailable retained analysis fails without fallback", async () => {
  for (const field of ["sourceId", "sourceVersionHash", "audioContentHash"]) {
    const fetch = /** @type {typeof globalThis.fetch} */ (async () => Response.json({ ...metadata, [field]: "wrong" }));
    await assert.rejects(() => importKneeAnalysis(acquired, { fetch }), /identity mismatch/);
  }
  const fetch = /** @type {typeof globalThis.fetch} */ (async () => new Response("absent", { status: 404 }));
  await assert.rejects(() => importKneeAnalysis(acquired, { fetch }), /unavailable/);
});
