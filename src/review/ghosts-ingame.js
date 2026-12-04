// @ts-check
// Private review only. The normal entry never imports this module.
import { createGhostBestStore } from "../ghost-best-store.js";
import { ghostBestKey } from "../ghost-playback.js";
import { parseXrCapture } from "../xr-capture-replay.js";
import { parsePlayMovementFile } from "../play-movement-replay.js";
import { movementRows } from "../recorded-test-source.js";

export const reviewSong = Object.freeze({ mapId: "1dcf4", versionHash: "ebcf0c8780551bfe0feb96fbc255accad548798b", packageId: "ab-songpkg-bad-hatter-ebcf0c878055-easy" });

/** Subscribe before importing index.js: connectedCallback publishes ready after graph binding.
 * The initial library refresh follows ready and is asynchronous; bootstrap explicitly awaits its own refresh.
 */
export function waitForGhostReviewReady(game) {
  return new Promise(resolve => {
    const ready = event => {
      if (event.detail?.type !== "ready") return;
      game.removeEventListener("aero-game-event", ready);
      resolve(game);
    };
    game.addEventListener("aero-game-event", ready);
  });
}

/** Use the recorded identity and actual first-partition score, never a relabelled key. */
export function reviewCandidate(capture, blob, expectedMode) {
  const h = capture.header;
  const content = h.preamble?.content?.find(call => call.name === "configureContent")?.args?.[0];
  const score = h.final?.scorePartitions?.[0]?.score;
  if (h.inputKind !== "xr" || h.purpose !== "play" || h.complete !== true || h.finalState !== "completed" || h.final?.state !== "completed") throw new Error("Review needs a completed XR Play capture");
  if (h.map?.mode !== expectedMode || content?.selectedVariant?.mode !== expectedMode) throw new Error(`Review capture mode mismatch: ${expectedMode}`);
  if (h.map?.packageId !== reviewSong.packageId || content?.packageId !== reviewSong.packageId || h.map?.beatSaverVersionHash !== reviewSong.versionHash || h.map?.difficulty !== "Easy") throw new Error("Review capture song/chart mismatch");
  if (!Number.isFinite(score) || score < 0 || !h.settings?.setup) throw new Error("Review capture has no recorded score/setup");
  const key = ghostBestKey(content, "xr", h.settings.setup);
  if (!key) throw new Error("Review capture has no chart identity");
  return { key, score, blob, metadata: { completed: true, inputKind: "xr", mode: expectedMode, packageId: content.packageId, chartId: content.selectedVariant.chartId, capturedAt: h.capturedAt } };
}

/** Camera exports have no final score field: the private asset descriptor supplies
 * the actual score observed at Results. Never derive it from judgement counts.
 * Use the full original row.setup, not export.options (flattened collider fields).
 * The caller owns disposal of the parser's temporary OPFS import.
 */
export async function reviewCameraCandidate(capture, blob, expectedMode, score) {
  const m = capture.movement, content = m?.metadata?.configuration;
  if (capture.schema !== "aerobeat/ab_judgement_capture" || capture.run?.purpose !== "play" || capture.run?.state !== "completed" || m?.complete !== true || m.status !== "completed" || m.finalSessionState !== "completed" || m.coordinateSpaces?.raw !== "camera_preview_top_left") throw new Error("Review needs a completed camera Play capture");
  if (content?.selectedVariant?.mode !== expectedMode) throw new Error(`Review capture mode mismatch: ${expectedMode}`);
  const song = capture.song, variant = content.selectedVariant;
  if (song?.id !== reviewSong.packageId || content.packageId !== reviewSong.packageId || song.sourceVersionHash !== reviewSong.versionHash || song.difficulty !== "Easy" || song.chartId !== variant.chartId || song.variantId !== variant.variantId || song.rulesetId !== variant.rulesetId) throw new Error("Review capture song/chart mismatch");
  const rows = movementRows(capture), first = await rows.get("configurations", 0);
  if (!Number.isFinite(score) || score < 0 || !first?.setup) throw new Error("Review capture has no recorded score/setup");
  const key = ghostBestKey(content, "camera", first.setup);
  if (!key) throw new Error("Review capture has no chart identity");
  for (let i = 0; i < rows.counts.configurations; i++) {
    const binding = i === 0 ? first : await rows.get("configurations", i);
    if (ghostBestKey(binding.gameplay, "camera", binding.setup) !== key) throw new Error("Review capture chart/setup changed during Play");
  }
  return { key, score, blob, metadata: { completed: true, inputKind: "camera", mode: expectedMode, packageId: content.packageId, chartId: variant.chartId, capturedAt: capture.capturedAt } };
}

/** Private review migration only: a player PB is never a seed target, even if
 * its score is lower. Only exact bytes of the two previously bundled XR clips
 * may be removed, and only if the inspected savedAt revision still exists.
 */
export async function seedGhostReviewCandidate(store, candidate, loadOldXrBlob = null) {
  const previous = await store.get(candidate.key);
  if (previous) {
    if (candidate.metadata.inputKind !== "xr" || !loadOldXrBlob) return { stored: false, reason: "preserved" };
    const old = await loadOldXrBlob();
    if (previous.blob.size !== old.size) return { stored: false, reason: "preserved" };
    const a = new Uint8Array(await previous.blob.arrayBuffer()), b = new Uint8Array(await old.arrayBuffer());
    if (!a.every((byte, i) => byte === b[i])) return { stored: false, reason: "preserved" };
    if (!await store.removeIfSavedAt(candidate.key, previous.savedAt)) return { stored: false, reason: "preserved" };
  }
  return store.consider(candidate);
}

/** Seed four original PBs, select the real library chart, then leave Play to the athlete. */
export async function bootstrapGhostReview(game, captures, { fetch: fetchFile = globalThis.fetch, store = createGhostBestStore(), movementFileOptions } = {}) {
  try {
    const seeds = [["xr", "flow", captures.flow], ["xr", "boxing", captures.boxing]];
    // Explicit temporary recording build only; a normal review still requires all four.
    if (captures.recordingOnly !== true) seeds.push(["camera", "flow", captures.cameraFlow], ["camera", "boxing", captures.cameraBoxing]);
    for (const [inputKind, mode, asset] of seeds) {
      const url = inputKind === "xr" ? asset : asset?.url;
      if (!url) throw new Error(`Review needs ${inputKind} ${mode} capture`);
      const response = await fetchFile(url);
      if (!response.ok) throw new Error(`Review ${inputKind} ${mode} capture download failed: ${response.status}`);
      const blob = await response.blob();
      let parsed;
      try {
        parsed = inputKind === "xr" ? await parseXrCapture(await blob.arrayBuffer()) : await parsePlayMovementFile(blob, movementFileOptions);
        const candidate = inputKind === "xr" ? reviewCandidate(parsed, blob, mode) : await reviewCameraCandidate(parsed, blob, mode, asset.score);
        const oldUrl = inputKind === "xr" ? captures[mode === "flow" ? "oldFlow" : "oldBoxing"] : null;
        const loadOldXrBlob = oldUrl ? async () => {
          const response = await fetchFile(oldUrl);
          if (!response.ok) throw new Error(`Review old ${mode} capture download failed: ${response.status}`);
          return response.blob();
        } : null;
        const result = await seedGhostReviewCandidate(store, candidate, loadOldXrBlob);
        if (!result.stored && !["not_better", "preserved"].includes(result.reason)) throw new Error(`Review ghost storage: ${result.reason}`);
      } finally { await parsed?.dispose?.(); }
    }
  } finally { store.close(); }

  // The game's own import persists/validates all Standard difficulties and audio.
  // Reuse that verified library entry on later visits rather than downloading again.
  await game.refreshLibrary(game.connectedGeneration, { autoSelect: false });
  let collection = game.libraryView.collections.find(c => c.difficulties.some(d => d.packageId === reviewSong.packageId));
  if (!collection) {
    await game.importBeatSaverById(reviewSong.mapId, reviewSong.versionHash, { sourceId: reviewSong.mapId });
    collection = game.libraryView.collections.find(c => c.difficulties.some(d => d.packageId === reviewSong.packageId));
  }
  if (!collection) throw new Error("Review Easy chart was not imported");
  await game.requestLibrarySelection(collection.collectionId, reviewSong.packageId);
  // Existing review hook: no adaptive splice into a chart the capture did not play.
  // Does not grant paid fixed-difficulty entitlement or change the ordinary controls.
  game.forcedDifficultyPackageId = reviewSong.packageId;
  game.ghost.setMode("personal_best");
  game.renderPresenters();
}
