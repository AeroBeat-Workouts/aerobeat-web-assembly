// @ts-check
import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { createGhostBestStore } from "../src/ghost-best-store.js";

const candidate = overrides => ({ key: "song/chart/flow/webcam/default", score: 10, blob: new Blob(["numeric capture"]), metadata: { completed: true, inputKind: "webcam", mode: "flow", songIdentity: "song" }, ...overrides });

test("validates limits without opening storage", () => {
  for (const option of [{ maxEntries: 0 }, { maxEntries: 1.5 }, { maxBytes: -1 }, { maxBytes: Infinity }]) {
    assert.throws(() => createGhostBestStore(option), RangeError);
  }
});

test("rejects invalid, unfinished and oversized candidates before opening storage", async () => {
  const store = createGhostBestStore({ indexedDB: { open() { throw Error("must not open"); } }, maxBytes: 32 });
  for (const override of [{ key: "" }, { key: 7 }, { score: NaN }, { score: Infinity }, { score: -1 }, { score: "10" }, { blob: "not a Blob" }, { metadata: null }, { metadata: { completed: true, callback() {} } }]) {
    assert.deepEqual(await store.consider(candidate(override)), { stored: false, reason: "invalid" });
  }
  for (const completed of [false, undefined, "true"]) {
    assert.deepEqual(await store.consider(candidate({ metadata: { completed } })), { stored: false, reason: "incomplete" });
  }
  assert.deepEqual(await store.consider(candidate({ blob: new Blob([new Uint8Array(33)]) })), { stored: false, reason: "oversized" });
  await assert.rejects(store.get(""), TypeError);
  store.close();
});

test("storage failures are explicit; unavailable reads are not reported as absent", async () => {
  for (const [name, code] of [["SecurityError", "unavailable"], ["QuotaExceededError", "quota"]]) {
    const store = createGhostBestStore({ indexedDB: { open() { throw new DOMException("injected open error", name); } } });
    assert.deepEqual(await store.consider(candidate()), { stored: false, reason: code });
    await assert.rejects(store.get("key"), error => error.code === code);
    await assert.rejects(store.clear(), error => error.code === code);
    store.close(); store.close();
  }
  const unavailable = createGhostBestStore({ indexedDB: null });
  assert.deepEqual(await unavailable.consider(candidate()), { stored: false, reason: "unavailable" });
  unavailable.close();
});

test("close fails future calls without opening storage", async () => {
  const store = createGhostBestStore({ indexedDB: { open() { throw Error("must not open"); } } });
  store.close(); store.close();
  assert.deepEqual(await store.consider(candidate()), { stored: false, reason: "unavailable" });
  await assert.rejects(store.get("key"), error => error.code === "unavailable");
  await assert.rejects(store.clear(), error => error.code === "unavailable");
});

test("conditional removal reads the inspected revision inside the write transaction", async () => {
  // Focused request/transaction seam; real IndexedDB proof remains opt-in below.
  let row = { key: "fixture", savedAt: 11 }, deleted = 0;
  const modes = [];
  const indexedDB = { open() {
    const request = {};
    queueMicrotask(() => {
      request.result = { close() {}, transaction(_name, mode) {
        modes.push(mode);
        const tx = { objectStore() { return {
          get(key) {
            const read = {};
            queueMicrotask(() => {
              read.result = row?.key === key ? row : undefined;
              read.onsuccess();
              queueMicrotask(() => tx.oncomplete());
            });
            return read;
          },
          delete(key) { assert.equal(mode, "readwrite"); assert.equal(row.key, key); deleted++; row = null; },
          clear() { throw Error("conditional migration must never clear the store"); }
        }; } };
        return tx;
      } };
      request.onsuccess();
    });
    return request;
  } };
  const store = createGhostBestStore({ indexedDB });
  await assert.rejects(store.removeIfSavedAt("", 11), TypeError);
  await assert.rejects(store.removeIfSavedAt("fixture", NaN), TypeError);
  assert.equal(await store.removeIfSavedAt("fixture", 10), false, "newer player revision survives");
  assert.equal(deleted, 0);
  assert.equal(await store.removeIfSavedAt("fixture", 11), true);
  assert.equal(await store.removeIfSavedAt("fixture", 11), false, "missing row is not reported removed");
  assert.equal(deleted, 1);
  assert.deepEqual(modes, ["readwrite", "readwrite", "readwrite"]);
  store.close();
});

// Browser primitive proof, not integrated Play acceptance. No packages installed.
// Run explicitly under the project's existing single-browser lock:
// flock -n ../.browser.lock env AEROBEAT_GHOST_STORE_BROWSER=1 \
//   AEROBEAT_QA_REPO=../aerobeat-web-assembly node --test test/ghost-best-store.test.js
// Without that opt-in, only the focused source admission/error checks run.
test("real IndexedDB selection, atomic failure, eviction and capture durability", { skip: process.env.AEROBEAT_GHOST_STORE_BROWSER !== "1" }, async t => {
  const require = createRequire(process.env.AEROBEAT_QA_REPO ? resolve(process.env.AEROBEAT_QA_REPO, "package.json") : new URL("../package.json", import.meta.url));
  const { chromium } = require("playwright");
  const sources = new Map(await Promise.all(["ghost-best-store.js", "movement-chunk-store.js", "play-movement-recording.js"].map(async name => [`/src/${name}`, await readFile(new URL(`../src/${name}`, import.meta.url), "utf8")])));
  const server = createServer((req, res) => {
    const source = sources.get(req.url);
    res.setHeader("content-type", source ? "text/javascript" : "text/html");
    res.end(source ?? "<!doctype html><title>Ghost storage primitive</title>");
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    const url = `http://127.0.0.1:${server.address().port}/`;
    await page.goto(url);
    await t.test("only higher completed scores replace; strict keys and metadata are preserved", async () => {
      const result = await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        const store = createGhostBestStore(); await store.clear();
        const metadata = { completed: true, inputKind: "webcam", mode: "flow", song: { hash: "abc" }, savedAt: 123, extra: [1] };
        const put = (key, score, extra = {}) => store.consider({ key, score, blob: new Blob([String(score)]), metadata, ...extra });
        const pending = put("song/chart/flow/webcam/default", 0); metadata.extra[0] = 9;
        const zero = await pending;
        const saved = await store.get("song/chart/flow/webcam/default");
        const equal = await put(saved.key, 0);
        const incomplete = await put(saved.key, 100, { metadata: { completed: false } });
        const higher = await put(saved.key, 2), lower = await put(saved.key, 1);
        const keys = ["other/chart/flow/webcam/default", "song/other/flow/webcam/default", "song/chart/boxing/webcam/default", "song/chart/flow/vr/default", "song/chart/flow/webcam/modifier"];
        for (const key of keys) await put(key, 1);
        const exact = await store.get(saved.key), missing = await store.get("unmatched");
        const identities = await Promise.all(keys.map(key => store.get(key)));
        store.close();
        return { zero, equal, lower, incomplete, higher, copy: saved.metadata.extra[0], savedAt: saved.metadata.savedAt, song: saved.metadata.song, bytes: exact.bytes, text: await exact.blob.text(), missing, scores: identities.map(record => record.score) };
      });
      assert.deepEqual(result, { zero: { stored: true }, equal: { stored: false, reason: "not_better" }, lower: { stored: false, reason: "not_better" }, incomplete: { stored: false, reason: "incomplete" }, higher: { stored: true }, copy: 1, savedAt: 123, song: { hash: "abc" }, bytes: 1, text: "2", missing: null, scores: [1, 1, 1, 1, 1] });
    });
    await t.test("count and byte bounds evict oldest saves, not oldest reads", async () => {
      const result = await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        const store = createGhostBestStore({ maxEntries: 3, maxBytes: 10 }); await store.clear();
        const put = (key, score, size) => store.consider({ key, score, blob: new Blob([new Uint8Array(size)]), metadata: { completed: true } });
        await put("a", 1, 2); await put("b", 1, 2); await put("c", 1, 2);
        const a = await store.get("a"), b = await store.get("b");
        await store.get("a"); await put("d", 1, 2); // count removes a despite read
        const countEvicted = await store.get("a") === null;
        await put("b", 2, 2); // replacement refreshes only b
        const replaced = await store.get("b");
        await put("e", 1, 7); // bytes remove c and d, leaving b + e = 9
        const keys = await Promise.all(["b", "c", "d", "e"].map(async key => (await store.get(key))?.key ?? null));
        const oversized = await put("b", 9, 11), after = await store.get("b");
        store.close();
        return { countEvicted, monotonic: a.savedAt < b.savedAt && b.savedAt < replaced.savedAt, filledSavedAt: b.metadata.savedAt === b.savedAt, keys, oversized, preserved: after.score === 2 };
      });
      assert.deepEqual(result, { countEvicted: true, monotonic: true, filledSavedAt: true, keys: ["b", null, null, "e"], oversized: { stored: false, reason: "oversized" }, preserved: true });
    });
    await t.test("concurrent instances compare inside one write transaction", async () => {
      const result = await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        const first = createGhostBestStore(), second = createGhostBestStore(); await first.clear();
        const put = (store, score) => store.consider({ key: "same", score, blob: new Blob([String(score)]), metadata: { completed: true } });
        await Promise.all([put(first, 100), put(second, 5), put(first, 101), put(second, 99)]);
        const best = await second.get("same"); first.close(); second.close(); return { score: best.score, text: await best.blob.text() };
      });
      assert.deepEqual(result, { score: 101, text: "101" });
    });
    await t.test("quota and aborted writes roll back same-key replacement and eviction", async () => {
      const result = await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        let fault;
        // Native IDB remains the store. Inject failures at the actual write seam,
        // after eviction requests were queued, to assert transaction rollback.
        const factory = { open(...args) {
          const request = indexedDB.open(...args);
          request.addEventListener("success", () => {
            const db = request.result, nativeTransaction = db.transaction.bind(db);
            db.transaction = (...args) => {
              const tx = nativeTransaction(...args), nativeObjectStore = tx.objectStore.bind(tx);
              tx.objectStore = name => {
                const store = nativeObjectStore(name), nativePut = store.put.bind(store);
                store.put = value => {
                  if (fault === "quota") throw new DOMException("Injected native commit quota", "QuotaExceededError");
                  const request = nativePut(value);
                  if (fault === "abort") request.addEventListener("success", () => tx.abort());
                  return request;
                };
                return store;
              };
              return tx;
            };
          });
          return request;
        } };
        const store = createGhostBestStore({ indexedDB: factory, maxEntries: 2, maxBytes: 5 }); await store.clear();
        const put = (key, score, size) => store.consider({ key, score, blob: new Blob([new Uint8Array(size)]), metadata: { completed: true } });
        await put("a", 1, 2); await put("b", 1, 2);
        fault = "quota"; const quota = await put("a", 2, 4);
        const afterQuota = [(await store.get("a")).score, (await store.get("b")).score];
        fault = "abort"; const abort = await put("a", 3, 4);
        const afterAbort = [(await store.get("a")).score, (await store.get("b")).score];
        fault = null; const recovered = await put("a", 4, 4);
        const afterRecovery = [(await store.get("a")).score, await store.get("b")];
        store.close(); return { quota, afterQuota, abort, afterAbort, recovered, afterRecovery };
      });
      assert.deepEqual(result, { quota: { stored: false, reason: "quota" }, afterQuota: [1, 1], abort: { stored: false, reason: "unavailable" }, afterAbort: [1, 1], recovered: { stored: true }, afterRecovery: [4, null] });
    });
    await t.test("actual temporary recorder export survives disposal and page reload", async () => {
      await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        const { createPlayMovementRecorder } = await import("/src/play-movement-recording.js");
        const store = createGhostBestStore(); await store.clear();
        const recorder = createPlayMovementRecorder({ metadata: { test: "ghost durability" } });
        recorder.record({ timestampMs: 17, clock: { contextTimeSeconds: 0.25, positionSeconds: 0.125, playing: true }, equipmentPoses: [], renderTimelineMs: 17, sessionState: "playing", resultState: "completed" });
        await recorder.flush();
        const exported = await recorder.exportFile({ numeric: [1, 2, 3] });
        const result = await store.consider({ key: "durable", score: 10, blob: exported.file, metadata: { completed: true, inputKind: "webcam", mode: "flow", songIdentity: "synthetic" } });
        if (!result.stored) throw Error(result.reason);
        const retained = await store.get("durable");
        // Diagnose invalid gzip separately from a deleted OPFS backing file.
        const before = await retained.blob.arrayBuffer();
        if (before.byteLength !== exported.file.size || !before.byteLength) throw Error("Stored bytes unreadable before cleanup");
        await exported.dispose(); await recorder.dispose();
        try { await retained.blob.arrayBuffer(); } catch (error) { throw Error(`Stored Blob became unreadable after temporary cleanup: ${error.message}`); }
        store.close();
      });
      await page.reload();
      const result = await page.evaluate(async () => {
        const { createGhostBestStore } = await import("/src/ghost-best-store.js");
        const { iterateMovementFile } = await import("/src/movement-chunk-store.js");
        const store = createGhostBestStore(), record = await store.get("durable");
        const events = []; for await (const event of iterateMovementFile(record.blob)) events.push(event);
        await store.clear(); const cleared = await store.get("durable"); store.close();
        return { blob: record.blob instanceof Blob, score: record.score, header: events[0].header.numeric, tick: events.find(event => event.type === "row" && event.table === "ticks").row, footer: events.at(-1).complete, cleared };
      });
      assert.deepEqual(result, { blob: true, score: 10, header: [1, 2, 3], tick: [17, 0.25, 0.125, 1, -1, -1, -1, -1, -1, 17, 0], footer: true, cleared: null });
    });
    await context.close();
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
