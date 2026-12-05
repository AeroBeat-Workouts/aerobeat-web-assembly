// @ts-check
import { createGhostBestStore } from "./ghost-best-store.js";
import { parsePlayMovementFile } from "./play-movement-replay.js";
import { parseXrCapture } from "./xr-capture-replay.js";
import { prepareWebcamGhostSource, createXrGhostSource } from "./ghost-playback.js";

/** Read the existing XR format within an explicit decoded-memory budget before its existing parser. */
async function parseGhostXr(blob) {
  const magic = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  const stream = magic[0] === 0x1f && magic[1] === 0x8b ? blob.stream().pipeThrough(new DecompressionStream("gzip")) : blob.stream();
  const reader = stream.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength;
      if (size > 64 * 1024 * 1024) throw new Error("recording_too_large"); chunks.push(value); }
    return await parseXrCapture(await new Blob(chunks).arrayBuffer());
  } finally { await reader.cancel(); reader.releaseLock(); }
}

/** One render-only source. The account owner supplies authorized friend downloads; local storage stays separate. */
export function createGhostSession({ store = createGhostBestStore(), onStatus = () => {}, loadFriend = null } = {}) {
  let mode = "off", epoch = 0, source = null, capture = null, pending = false, frame = null, sampledAt = -Infinity;
  let status = "Ghost off", saveTail = Promise.resolve();
  const setStatus = value => { status = value; onStatus(value); };
  function reset() {
    epoch += 1; source = null; frame = null; pending = false; sampledAt = -Infinity;
    if (capture?.dispose) void capture.dispose().catch(() => {});
    capture = null;
  }
  return Object.freeze({
    get mode() { return mode; },
    get status() { return status; },
    get saveTail() { return saveTail; },
    setMode(value) {
      if (!["off", "personal_best"].includes(value) && !(value === "friend" && typeof loadFriend === "function")) throw new TypeError("ghost_source_unavailable");
      mode = value; reset(); setStatus(mode === "off" ? "Ghost off" : mode === "friend" ? "Choose a matching friend ghost" : "Personal best: finish a matching song to save a ghost");
    },
    reset,
    async prepare(key, inputKind) {
      reset();
      if (mode === "off" || !key) return;
      const own = epoch, remote = mode === "friend";
      setStatus(remote ? "Loading friend ghost…" : "Loading personal best…");
      try {
        const record = remote ? await loadFriend(key, inputKind) : await store.get(key);
        if (own !== epoch) return;
        if (!record) { setStatus(remote ? "No matching friend ghost selected" : "No matching personal best yet"); return; }
        const parsed = inputKind === "xr" ? await parseGhostXr(record.blob) : await parsePlayMovementFile(record.blob);
        if (own !== epoch) { if (parsed.dispose) await parsed.dispose(); return; }
        capture = parsed;
        // A selected streamed camera source must finish loading its original raw
        // rows before ready; reset/off disposes this capture while loading too.
        const prepared = inputKind === "xr" ? createXrGhostSource(parsed) : await prepareWebcamGhostSource(parsed);
        if (own !== epoch) return;
        source = prepared;
        setStatus(remote ? "Friend ghost ready" : "Personal best ready");
      } catch { if (own === epoch) setStatus(remote ? "Friend ghost unavailable" : "Personal best unavailable on this device"); }
    },
    /** Never await disk reads in the render path; late reads are bounded and obsolete epochs are discarded. */
    render(songMs) {
      if (!source || mode === "off") return null;
      if (!pending) {
        const own = epoch, sampler = source;
        const failed = () => { if (own === epoch) { frame = null; source = null; setStatus(mode === "friend" ? "Friend ghost unavailable" : "Personal best unavailable on this device"); } };
        try {
          const sampled = sampler.sample(songMs);
          if (sampled instanceof Promise) {
            pending = true;
            void sampled.then(value => {
              if (own !== epoch) return;
              frame = value; sampledAt = songMs;
            }).catch(failed).finally(() => { if (own === epoch) pending = false; });
          } else {
            // Selected decoded data supplies this exact song time now, not
            // a previous render's cached pose. Truly async sources stay guarded.
            frame = sampled; sampledAt = songMs;
          }
        } catch { failed(); }
      }
      // A seek cannot briefly draw a pose from the old clock position.
      return Math.abs(songMs - sampledAt) <= 150 ? frame : null;
    },
    /** Export/copy before caller deletes the old recorder's temporary files. No diagnostic uploads or consent changes. */
    retain({ key, score, inputKind, metadata, exportBlob }) {
      if (mode !== "personal_best" || !key) return saveTail;
      const save = async () => {
        try {
          const previous = await store.get(key);
          if (previous && previous.score >= score) return;
          const blob = await exportBlob();
          const result = await store.consider({ key, score, blob, metadata: { ...metadata, inputKind, completed: true } });
          setStatus(result.stored ? "Personal best ghost saved on this device" : `Personal best not saved: ${result.reason}`);
        } catch { setStatus("Personal best not saved: storage unavailable"); }
      };
      saveTail = saveTail.then(save, save);
      return saveTail;
    },
    async clear() { reset(); await saveTail; await store.clear(); setStatus("Personal best ghosts cleared"); },
    dispose() { reset(); void saveTail.finally(() => store.close()); }
  });
}
