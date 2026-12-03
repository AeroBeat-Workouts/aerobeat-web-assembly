// @ts-check
// One real game instance, as in the accepted height review. No production selector.
import "../../../src/index.js";
import { choices, fixture } from "./fixture.js";
import { prepareComparisonChoice } from "./prepare.js";

const status = /** @type {HTMLOutputElement} */ (document.querySelector("#status"));
const details = /** @type {HTMLElement} */ (document.querySelector("#details"));
const play = /** @type {HTMLButtonElement} */ (document.querySelector("#play"));
const buttons = [...document.querySelectorAll("button[data-prepare]")];
const comparison = Symbol.for("aerobeat.web-assembly.internal-boxing-comparison");
const offsets = Object.freeze({ straight: 0, hook: 0, uppercut: 0, guard: 0, knee: 0 });
/** @type {import("../../../src/index.js").AeroGame|null} */
let game = null;
/** @type {{collectionId:string,packageId:string}|null} */
let selection = null;
/** @type {keyof typeof choices|null} */
let selectedChoice = null;

/** @type {import("../../../src/game-setup-coordinator.js").AeroGameSetupSnapshot|null} */
let reviewSetup = null;
/** Apply one shared setup to this instance only; never change persisted settings. */
function commonSetup() {
  if (!game?.graph) throw new Error("Player unavailable");
  reviewSetup ??= Object.freeze({ ...game.desiredGameSetup, obstaclesEnabled: false, kneeStrikesEnabled: false,
    spawnDistanceOverride: Object.freeze({ ...game.desiredGameSetup.spawnDistanceOverride, enabled: false }) });
  game.desiredGameSetup = reviewSetup;
  game.applyGameSetup(game.graph, reviewSetup);
}
/** @param {boolean} busy */
function preparing(busy) {
  for (const button of buttons) if (button instanceof HTMLButtonElement) button.disabled = busy;
  play.disabled = busy || !selection;
}
/** @param {unknown} error */
function failed(error) {
  selection = null; play.disabled = true;
  status.textContent = `Not ready: ${error instanceof Error ? error.message : String(error)}`;
}

async function connect() {
  try {
    await customElements.whenDefined("aero-game");
    game = /** @type {import("../../../src/index.js").AeroGame|null} */ (document.querySelector("aero-game"));
    if (!game) throw new Error("Game component unavailable");
    const deadline = performance.now() + 30000;
    while (!game.graph || game.lifecycle !== "connected") {
      if (performance.now() > deadline) throw new Error("Game did not connect");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const tuning = game.boxingHeightTuning.bind(game);
    game.boxingHeightTuning = (graph) => ({ ...tuning(graph), offsets });
    commonSetup(); preparing(false);
    status.textContent = "Choose one conversion to prepare. Nothing starts automatically.";
  } catch (error) { failed(error); }
}
void connect();

for (const button of buttons) button.addEventListener("click", async () => {
  if (!(button instanceof HTMLButtonElement)) return;
  const id = button.dataset.prepare;
  if (id !== "shadow" && id !== "current" && id !== "proposed") return;
  preparing(true); selection = null; selectedChoice = null;
  for (const card of document.querySelectorAll("[data-choice]")) if (card instanceof HTMLElement) card.dataset.selected = "false";
  try {
    if (!game) throw new Error("Player unavailable");
    await game.exitVr();
    game[comparison](null);
    commonSetup();
    status.textContent = `Preparing ${choices[id].title}…`;
    const prepared = await prepareComparisonChoice(game, choices[id]);
    await game.requestLibrarySelection(prepared.selection.collectionId, prepared.selection.packageId);
    await game.selectGameplayAxes("boxing_collider_v1");
    const content = game.graph.content.getSnapshot();
    if (content.lineage?.difficulty !== fixture.difficulty) throw new Error("Expert chart missing; refusing another difficulty");
    game.forcedDifficultyPackageId = prepared.selection.packageId;
    game[comparison]("infinite-expert");
    selection = prepared.selection; selectedChoice = id;
    for (const card of document.querySelectorAll("[data-choice]")) {
      if (card instanceof HTMLElement) card.dataset.selected = String(card.dataset.choice === id);
    }
    details.textContent = prepared.description;
    status.textContent = `${choices[id].title} ready · ${selection.packageId}. Play in VR, then hold a relaxed T-pose. Saved height offsets are ignored for this review.`;
  } catch (error) { failed(error); }
  finally { preparing(false); }
});

play.addEventListener("click", () => {
  if (!game || !selection || !selectedChoice) return;
  const target = selection, title = choices[selectedChoice].title;
  try { commonSetup(); game[comparison]("infinite-expert"); }
  catch (error) { failed(error); return; }
  // requestSession must remain inside the user's gesture, not after an awaited import.
  preparing(true);
  void game.playInVr(target).then(() => {
    const content = game?.graph?.content.getSnapshot();
    if (content?.selectedVariant?.rulesetId !== fixture.ruleset || content?.packageId !== target.packageId || game?.adaptiveRun || game?.activeGameplayConfiguration?.obstaclesEnabled !== false) {
      throw new Error("Run does not match the fixed, walls-off Expert comparison");
    }
    status.textContent = `${title} in VR. Calibrate and compare the punches; no exact ShadowBoxr parity is claimed.`;
  }).catch((error) => { failed(error); void game?.exitVr(); }).finally(() => preparing(false));
});

window.addEventListener("pagehide", () => { if (game?.graph) game[comparison](null); });
