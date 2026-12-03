// @ts-check
// Review-only binding. No production difficulty selector or URL-controlled test hook.
const fixture = Object.freeze({ mapId: "304ea", version: "cdc4954fd328c760e246da7d43e26a6a22157978", difficulty: "Expert", ruleset: "boxing_collider_vr_v1" });
const prepare = /** @type {HTMLButtonElement} */ (document.querySelector("#prepare"));
const play = /** @type {HTMLButtonElement} */ (document.querySelector("#play"));
const status = /** @type {HTMLOutputElement} */ (document.querySelector("#status"));
/** @type {import("../../src/index.js").AeroGame|null} */
let game = null;
/** @type {{collectionId:string,packageId:string}|null} */
let selection = null;
/** @param {unknown} error */
function failed(error) { status.textContent = `Not ready: ${error instanceof Error ? error.message : String(error)}`; play.disabled = true; }

async function connect() {
  try {
    await customElements.whenDefined("aero-game");
    game = /** @type {import("../../src/index.js").AeroGame|null} */ (document.querySelector("aero-game"));
    if (!game) throw new Error("Game component unavailable");
    const deadline = performance.now() + 30000;
    while (!game.graph || game.lifecycle !== "connected") {
      if (performance.now() > deadline) throw new Error("Game did not connect");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    // Review only: pin the shared judge/render tuning, not the user's saved setup or production controls.
    const heightTuning = game.boxingHeightTuning.bind(game);
    const offsets = Object.freeze({ straight: 0, hook: 0, uppercut: 0, guard: 0, knee: 0 });
    game.boxingHeightTuning = (graph) => ({ ...heightTuning(graph), offsets });
    prepare.disabled = false;
    status.textContent = "Ready to prepare the exact song version. Nothing starts automatically.";
  } catch (error) { failed(error); }
}
void connect();

prepare.addEventListener("click", async () => {
  prepare.disabled = true; play.disabled = true; selection = null;
  try {
    if (!game) throw new Error("Game unavailable");
    status.textContent = "Downloading and converting pinned Infinite version…";
    const result = await game.importBeatSaverById(fixture.mapId, fixture.version);
    if (!result) throw new Error("Import did not complete");
    const collection = game.libraryView.collections.find((entry) => entry.collectionId === result.collection.collectionId);
    const expert = collection?.difficulties.find((entry) => entry.difficultyId.toLowerCase() === "expert" || entry.label === fixture.difficulty);
    if (!collection || !expert) throw new Error("Pinned Standard Expert package missing; refusing a different difficulty");
    await game.requestLibrarySelection(collection.collectionId, expert.packageId);
    await game.selectGameplayAxes("boxing_collider_v1");
    const pinned = game.graph.content.getSnapshot();
    if (pinned.lineage?.sourceVersionHash !== fixture.version || pinned.lineage?.sourceId?.toLowerCase() !== fixture.mapId || pinned.lineage?.difficulty !== fixture.difficulty) throw new Error("Loaded source/version/difficulty does not match the pinned fixture");
    game.forcedDifficultyPackageId = expert.packageId;
    selection = { collectionId: collection.collectionId, packageId: expert.packageId };
    status.textContent = `Prepared ${expert.label} · ${expert.packageId}. Play uses the VR Boxing variant; adaptation is disabled for this review.`;
    play.disabled = false;
  } catch (error) { failed(error); }
  finally { prepare.disabled = false; }
});

play.addEventListener("click", () => {
  if (!game || !selection) return;
  // Keep requestSession inside this genuine user gesture, not after asynchronous work.
  void game.playInVr(selection).then(() => {
    const content = game?.graph?.content.getSnapshot();
    if (content?.selectedVariant?.rulesetId !== fixture.ruleset || content?.packageId !== selection?.packageId || game?.adaptiveRun) {
      failed(new Error("Playing chart does not match the fixed VR Boxing test"));
      void game?.exitVr();
      return;
    }
    status.textContent = "Pinned Infinite Expert in VR. After calibration, judge whether the targets are comfortable; parity with ShadowBoxr is not yet claimed.";
  }).catch(failed);
});
