// @ts-check
// Durable local numeric capture Blobs, independent of temporary recorder cleanup.
const DATABASE = "aerobeat-ghost-best-v1";
const STORE = "bests";

function storageError(cause) {
  const error = new Error("Local ghost storage is unavailable", { cause });
  error.name = "GhostBestStoreError";
  error.code = cause?.name === "QuotaExceededError" ? "quota" : "unavailable";
  return error;
}
const validKey = key => typeof key === "string" && key.length > 0;

/**
 * One completed, strictly highest-scored numeric capture per caller-owned key.
 * The caller builds a stable string containing song/chart/mode/input/modifiers
 * identity and passes the numeric recording Blob (not video/audio). This module
 * neither interprets identity nor validates the recording format. Await consider
 * before disposing its source File. Each admitted capture is materialized into
 * an ordinary Blob (at most maxBytes) so temporary OPFS deletion cannot break it.
 *
 * consider({key, score, blob, metadata}) requires metadata.completed === true.
 * All other metadata is opaque structured-cloneable data: the caller supplies
 * inputKind, mode and its own song identity fields; no particular identity schema
 * is imposed here. metadata.savedAt is preserved if supplied, otherwise filled
 * with the save time in epoch milliseconds. Metadata is cloned on admission.
 *
 * get(key) -> {key, score, blob, metadata, bytes, savedAt} | null. record.savedAt
 * is a store-owned, monotonically increasing save time for deterministic oldest-
 * saved eviction (key breaks ties). Reads and rejected scores do not refresh it.
 * bytes counts Blob bytes; maxBytes bounds total retained capture bytes, not
 * IndexedDB implementation overhead or caller metadata. Metadata should be small.
 *
 * consider -> {stored:true} or {stored:false, reason}, where reason is invalid,
 * incomplete, not_better, oversized, unavailable or quota. get/clear reject with
 * error.code unavailable/quota rather than conflating failure with a missing PB.
 * Callers must catch those errors and never await persistence on the Play path.
 *
 * clear() deletes only this store's retained bests. close() is synchronous and
 * idempotent; already-started transactions may finish, future calls fail closed.
 * Browser storage remains origin-local/best-effort; there is no upload or mirror.
 */
export function createGhostBestStore({ indexedDB: suppliedIndexedDB, maxEntries = 8, maxBytes = 32 * 1024 * 1024 } = {}) {
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("Ghost storage limits must be positive safe integers");
  }
  let closed = false, database, opening;
  function open() {
    if (closed) return Promise.reject(storageError(new Error("Ghost store is closed")));
    if (database) return Promise.resolve(database);
    if (!opening) {
      opening = new Promise((resolve, reject) => {
        let request, abandoned = false;
        const fail = error => { abandoned = true; reject(storageError(error)); };
        try {
          const factory = suppliedIndexedDB === undefined ? globalThis.indexedDB : suppliedIndexedDB;
          if (!factory) throw new Error("IndexedDB unavailable");
          request = factory.open(DATABASE, 1);
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "key" });
          };
          request.onerror = () => fail(request.error);
          request.onblocked = () => fail(new Error("IndexedDB open blocked"));
          request.onsuccess = () => {
            const db = request.result;
            if (abandoned || closed) { db.close(); fail(new Error("Ghost store is closed or blocked")); return; }
            database = db;
            db.onversionchange = () => { db.close(); if (database === db) database = undefined; opening = undefined; };
            resolve(db);
          };
        } catch (error) { fail(error); }
      });
      // A failed open is retryable (for example after storage becomes available).
      opening.catch(() => { opening = undefined; });
    }
    return opening;
  }
  async function transaction(mode, action) {
    const db = await open();
    if (closed) throw storageError(new Error("Ghost store is closed"));
    return new Promise((resolve, reject) => {
      let tx, result, failure;
      try {
        tx = db.transaction(STORE, mode);
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(storageError(failure ?? tx.error));
        // Save the original quota/clone error before the transaction abort event.
        tx.onerror = event => { failure ??= event.target.error ?? tx.error; };
        const fail = error => { failure = error; try { tx.abort(); } catch { reject(storageError(error)); } };
        action(tx.objectStore(STORE), value => { result = value; }, fail);
      } catch (error) {
        if (tx) { failure = error; try { tx.abort(); } catch { reject(storageError(error)); } }
        else reject(storageError(error));
      }
    });
  }
  return Object.freeze({
    async get(key) {
      if (!validKey(key)) throw new TypeError("Ghost key must be a nonempty stable string");
      return transaction("readonly", (store, done) => {
        const request = store.get(key);
        request.onsuccess = () => done(request.result ?? null);
      });
    },
    async consider(candidate = {}) {
      const { key, score, blob, metadata } = candidate ?? {};
      if (!validKey(key) || !Number.isFinite(score) || score < 0 || !(blob instanceof Blob) || !metadata || typeof metadata !== "object") {
        return { stored: false, reason: "invalid" };
      }
      if (metadata.completed !== true) return { stored: false, reason: "incomplete" };
      // Reject before opening/writing: never erase a best for an oversized run.
      if (blob.size > maxBytes) return { stored: false, reason: "oversized" };
      let copy;
      try { copy = structuredClone(metadata); } catch { return { stored: false, reason: "invalid" }; }
      try {
        // An OPFS-backed File cloned directly into Chromium IDB still references
        // its temporary file: deleting that file makes the saved clone unreadable.
        // Detach the admitted, <= maxBytes capture before IDB clones it durably.
        const durableBlob = new Blob([await blob.arrayBuffer()], { type: blob.type });
        return await transaction("readwrite", (store, done, fail) => {
          // Read and compare inside the write transaction: competing tabs cannot
          // overwrite a higher score after reading stale bests in separate reads.
          const request = store.getAll();
          request.onsuccess = () => {
            try {
              const records = request.result;
              const previous = records.find(record => record.key === key);
              if (previous && previous.score >= score) { done({ stored: false, reason: "not_better" }); return; }
              const savedAt = Math.max(Date.now(), ...records.map(record => record.savedAt + 1));
              const retained = records.filter(record => record.key !== key).sort((a, b) => a.savedAt - b.savedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
              let bytes = blob.size + retained.reduce((total, record) => total + record.bytes, 0);
              while (retained.length + 1 > maxEntries || bytes > maxBytes) {
                const oldest = retained.shift(); bytes -= oldest.bytes; store.delete(oldest.key);
              }
              store.put({ key, score, blob: durableBlob, metadata: { ...copy, savedAt: copy.savedAt ?? savedAt }, bytes: durableBlob.size, savedAt });
              done({ stored: true });
            } catch (error) { fail(error); }
          };
        });
      } catch (error) { return { stored: false, reason: error.code ?? "unavailable" }; }
    },
    // A caller may remove only the exact revision it inspected (for example a
    // known private-review fixture). Never delete a newer PB from another tab.
    async removeIfSavedAt(key, savedAt) {
      if (!validKey(key) || !Number.isSafeInteger(savedAt) || savedAt < 0) throw new TypeError("Ghost removal needs a key and savedAt revision");
      return transaction("readwrite", (store, done) => {
        const request = store.get(key);
        request.onsuccess = () => {
          if (!request.result || request.result.savedAt !== savedAt) { done(false); return; }
          store.delete(key);
          done(true);
        };
      });
    },
    async clear() { await transaction("readwrite", store => { store.clear(); }); },
    close() { closed = true; database?.close(); database = undefined; }
  });
}
