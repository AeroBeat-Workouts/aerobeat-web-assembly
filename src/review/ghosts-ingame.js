// @ts-check
// Private review only. The normal entry never imports this module.
import { createGhostBestStore } from "../ghost-best-store.js";
import { ghostBestKey } from "../ghost-playback.js";
import { parseXrCapture } from "../xr-capture-replay.js";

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

/** Seed normal local PB storage, select the real library chart, then leave Start/XR to the athlete. */
export async function bootstrapGhostReview(game, captures, { fetch: fetchFile = globalThis.fetch, store = createGhostBestStore() } = {}) {
  try {
    for (const mode of ["flow", "boxing"]) {
      const response = await fetchFile(captures[mode]);
      if (!response.ok) throw new Error(`Review ${mode} capture download failed: ${response.status}`);
      const blob = await response.blob();
      const candidate = reviewCandidate(await parseXrCapture(await blob.arrayBuffer()), blob, mode);
      const result = await store.consider(candidate);
      if (!result.stored && result.reason !== "not_better") throw new Error(`Review ghost storage: ${result.reason}`);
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
