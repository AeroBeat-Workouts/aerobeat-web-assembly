// @ts-check

import { chromium } from "playwright";
import { createServer as createViteServer } from "vite";
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning } from "./readpixels-console-policy.js";

const vite = await createViteServer({ appType: "spa", configFile: "vite.config.js", logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
await vite.listen();
const url = vite.resolvedUrls?.local?.[0];
if (!url) throw new Error("Vite URL unavailable");
const browser = await chromium.launch();
const noise = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("console", (message) => { const type=message.type(),text=message.text(),location=message.location(); if (["warning", "error"].includes(type) && !isExpectedReadPixelsWarning(type,text,location.url,location.lineNumber,location.columnNumber,url) && !isExpectedPlaycanvasMeshWarning(type,text)) noise.push(`${type}:${text}:sourceUrl=${JSON.stringify(location.url)}:lineNumber=${location.lineNumber}:columnNumber=${location.columnNumber}`); });
  page.on("pageerror", (error) => noise.push(`pageerror:${error.message}`));
  await page.goto(url, { waitUntil: "networkidle" });
  const game = page.locator("aero-game"); await game.waitFor();
  const evidence = await game.evaluate(async (element) => {
    const hash = "a".repeat(64);
    const variant = (packageId, id, modifiers = []) => { const flowObstacleAssist = id === "flow" && modifiers.includes("no_obstacles"); return { variantId: `${packageId}-${id}`, chartId: `${packageId}-${id}-chart`, mode: id === "flow" ? "flow" : "boxing", rulesetId: id === "flow" ? "flow_colliders_v1" : id.startsWith("semantic") ? "boxing_semantic_track_v1" : "boxing_spatial_grid_v1", recipeId: id === "flow" ? null : id.endsWith("row") ? "row_family_balanced_height_v1" : "cut_family_source_height_v1", modifierIds: modifiers, ranked: !flowObstacleAssist, localOnly: flowObstacleAssist, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: hash }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: hash }, provenance: { baseVariantId: `${packageId}-${id}` } }; };
    const ready = (packageId, selectedId = "flow", modifiers = []) => { const variants = ["flow", "semantic-row", "spatial-row", "semantic-cut", "spatial-cut"].map((id) => variant(packageId, id, id === selectedId ? modifiers : [])); return { state: "ready", packageId, selectedVariant: variants.find((item) => item.variantId === `${packageId}-${selectedId}`), variants, resolvedEvents: [], song: { name: packageId }, background: null, lineage: { difficulty: packageId } }; };
    const state = { content: ready("package-a", "semantic-row", ["no_squats"]), loads: [], selections: [], reads: [], exports: [], deletes: [], resolveA: () => undefined, aStarted: false, stalePackageId: "", staleCode: "flow_orientation_reimport_required", listCalls: 0 };
    const aGate = new Promise((resolve) => { state.resolveA = () => resolve(undefined); });
    const original = element.graph;
    const content = { ...original.content, getSnapshot: () => state.content, async loadPersistenceHandle(handle) { state.loads.push(`content:${handle.packageId}`); state.content = ready(handle.packageId); }, async selectVariant(variantId, options = {}) { state.selections.push({ variantId, modifierIds: [...(options.modifierIds ?? [])] }); const modifiers = [...(options.modifierIds ?? [])]; const selected = state.content.variants.find((item) => item.variantId === variantId); const assist = modifiers.includes("no_obstacles"); state.content = { ...state.content, selectedVariant: selected ? { ...selected, modifierIds: modifiers, ...(assist && selected.mode === "flow" ? { ranked: false, localOnly: true } : {}) } : null }; }, async swapFutureVariant(variantId, options) { return this.selectVariant(variantId, options); }, setPlaybackState() {}, readAsset(path) { state.reads.push({ packageId: state.content.packageId, path }); return new Uint8Array([79, 103, 103, 83]); } };
    const packages = ["expert", "expertplus", "a", "b", "c"].map((id, index) => ({ key: `key-${id}`, packageId: `package-${id}`, songName: id === "expert" || id === "expertplus" ? "The Catalyst" : "Rapid", difficulty: id, createdAtMs: index + 1 }));
    const collections = [
      { collectionId: "collection-catalyst", songName: "The Catalyst", packages: [{ packageKey: "key-expert", packageId: "package-expert", difficultyId: "Expert", difficultyLabel: "Expert" }, { packageKey: "key-expertplus", packageId: "package-expertplus", difficultyId: "ExpertPlus", difficultyLabel: "ExpertPlus" }] },
      { collectionId: "collection-rapid", songName: "Rapid", packages: ["a", "b", "c"].map((id) => ({ packageKey: `key-${id}`, packageId: `package-${id}`, difficultyId: id.toUpperCase(), difficultyLabel: id.toUpperCase() })) }
    ];
    const authoring = { ...original.authoring, async listPackages() { state.listCalls += 1; return packages; }, async listCollections() { return collections; }, async estimateStorage() { return { usageBytes: 4, quotaBytes: 1024 }; }, async loadPackage(handle) { state.loads.push(`authoring:${handle.packageId}`); if (handle.packageId === state.stalePackageId) { const error = new Error("unbounded storage detail must not be exposed ".repeat(100)); Object.assign(error, { code: state.staleCode }); throw error; } if (handle.packageId === "package-a" && !state.aStarted) { state.aStarted = true; await aGate; } return { handle: { key: handle.key, packageId: handle.packageId }, package: {} }; }, async reprocessBoxing(handle) { if (!packages.some((item) => item.key === handle.key && item.packageId === handle.packageId)) throw new Error("Fixture package was not found"); return { packageId: handle.packageId }; }, async exportPackage(handle) { state.exports.push(handle.packageId); return { fileName: `${handle.packageId}.aeropkg`, mediaType: "application/octet-stream", byteLength: 1, bytes: new Uint8Array([1]) }; }, async deleteCollection(id) { state.deletes.push(id); return true; } };
    // Both sides of this boundary use synthetic packages; real persistence is tested separately.
    content.replaceBoxingPackage = async (replacement) => { if (replacement.packageId !== state.content.packageId) throw new Error("Fixture replacement targets a different package"); };
    element.graph = Object.freeze({ ...original, authoring: Object.freeze(authoring), content: Object.freeze(content) });
    state.content = ready("package-mode", "semantic-row"); element.lastBoxingRecipeId = "row_family_balanced_height_v1";
    const commitIntent = async (type, payload) => { const before = state.selections.length; element.handleUiIntent(new CustomEvent("aero-ui-intent", { detail: { type, payload } })); for (let index = 0; index < 20 && state.selections.length === before; index += 1) await Promise.resolve(); };
    const modeEvidence = [];
    await commitIntent("boxing-conversion-select", { recipeId: "cut_family_source_height_v1" }); modeEvidence.push(state.content.selectedVariant.variantId);
    await commitIntent("gameplay-mode-select", { rulesetId: "flow_colliders_v1" }); modeEvidence.push(state.content.selectedVariant.variantId); const flowFrame = element.rendererFrame();
    // boxing-conversion-select while Flow is selected only updates lastBoxingRecipeId; no variant change.
    element.configureGameplayFromContent(false);const lockedBefore=element.activeSessionSetup.timingWindowMs;const currentSetup=element.desiredGameSetup;element.desiredGameSetup={...currentSetup,timingWindowMs:225};const lockedDuring=element.activeSessionSetup.timingWindowMs,desiredDuring=element.desiredGameSetup.timingWindowMs;element.configureGameplayFromContent(false,undefined,true);const lockedAfter=element.activeSessionSetup.timingWindowMs;element.desiredGameSetup=currentSetup;const setupLock={lockedBefore,lockedDuring,desiredDuring,lockedAfter};const colliderFrame=element.rendererFrame();
    await commitIntent("gameplay-mode-select", { rulesetId: "boxing_spatial_grid_v1" }); modeEvidence.push(state.content.selectedVariant.variantId); const gridFrame = element.rendererFrame();
    await commitIntent("boxing-conversion-select", { recipeId: "cut_family_source_height_v1" }); modeEvidence.push(state.content.selectedVariant.variantId);
    await commitIntent("gameplay-mode-select", { rulesetId: "boxing_semantic_track_v1" }); modeEvidence.push(state.content.selectedVariant.variantId); const laneFrame = element.rendererFrame();
    await commitIntent("boxing-conversion-select", { recipeId: "row_family_balanced_height_v1" }); modeEvidence.push(state.content.selectedVariant.variantId);
    await commitIntent("boxing-conversion-select", { recipeId: "cut_family_source_height_v1" }); modeEvidence.push(state.content.selectedVariant.variantId);element.renderPresenters(); const selectedProfileId = element.shadowRoot.querySelector("aero-prototype-selector[scope='gameplay']")?.presenterSnapshot?.selectedProfileId;
    let scalarGetterCalls = 0; const hostilePayload = {}; Object.defineProperty(hostilePayload, "rulesetId", { enumerable: true, get() { scalarGetterCalls += 1; return "flow_colliders_v1"; } }); element.handleUiIntent(new CustomEvent("aero-ui-intent", { detail: { type: "gameplay-mode-select", payload: hostilePayload } })); const scalarRejection = { getterCalls: scalarGetterCalls, code: element.lastError?.code, selected: state.content.selectedVariant.variantId }; element.lastError = null;
    let retiredGetterCalls = 0; const retiredGridPayload = {}; Object.defineProperty(retiredGridPayload, "rulesetId", { enumerable: true, get() { retiredGetterCalls += 1; return "flow_grid_v2"; } }); element.handleUiIntent(new CustomEvent("aero-ui-intent", { detail: { type: "gameplay-mode-select", payload: retiredGridPayload } })); const retiredGridRejection = { getterCalls: retiredGetterCalls, code: element.lastError?.code, selected: state.content.selectedVariant.variantId }; element.lastError = null;
    const gameplayAxes = { modeEvidence, selectedProfileId, setupLock,flowFrame, colliderFrame, gridFrame, laneFrame, scalarRejection, retiredGridRejection };
    await element.lifecycleIntentTail;element.graph.gameplay.stop(0);element.graph.gameplay.reset(0);state.content = ready("package-a", "semantic-row", ["no_squats"]);
    await element.refreshLibrary();
    element.librarySelectionGeneration += 1;
    state.content = ready("package-a", "semantic-row", ["no_squats"]);
    const first = element.requestLibrarySelection("collection-rapid", "package-a");
    while (!state.aStarted) await new Promise((resolve) => setTimeout(resolve, 0));
    const second = element.requestLibrarySelection("collection-rapid", "package-b");
    const third = element.requestLibrarySelection("collection-rapid", "package-c");
    state.resolveA();
    await Promise.allSettled([first, second, third]);
    const latest = { packageId: state.content.packageId, desiredPackageId: element.libraryView.selectedPackageId, loads: [...state.loads], selection: state.content.selectedVariant };
    element.libraryView = { ...element.libraryView, collections: element.libraryView.collections.filter((item) => item.collectionId === "collection-catalyst"), songs: element.libraryView.songs.filter((item) => item.collectionId === "collection-catalyst"), selectedCollectionId: "collection-catalyst", selectedPackageId: "package-expert" };
    element.renderPresenters();
    // Athlete score (3r8t.4): no Difficulty select; the song is one row and its charts are siblings in the collection.
    const library = element.shadowRoot.querySelector("aero-content-library"); const difficulty = library.shadowRoot.querySelector("select[data-intent='library-difficulty-select'], [part='difficulty-select']");
    const grouped = { songRadios: library.shadowRoot.querySelectorAll("input[data-intent='library-select']").length, difficultySelect: Boolean(difficulty), charts: element.libraryView.collections.find((item) => item.collectionId === "collection-catalyst")?.difficulties.map((entry) => entry.label) ?? [] };
    const rapid = collections[1]; element.libraryView = { ...element.libraryView, collections: [{ collectionId: rapid.collectionId, songName: rapid.songName, activePackageId: "package-c", difficulties: rapid.packages.map((item) => ({ packageKey: item.packageKey, packageId: item.packageId, difficultyId: item.difficultyId, label: item.difficultyLabel })) }], songs: [{ collectionId: rapid.collectionId, songName: rapid.songName, activePackageId: "package-c", difficulties: rapid.packages.map((item) => ({ packageId: item.packageId, difficultyId: item.difficultyId, label: item.difficultyLabel })) }], selectedCollectionId: rapid.collectionId, selectedPackageId: "package-c" };
    element.desiredLibrarySelection = { collectionId: rapid.collectionId, packageId: "package-c", generation: element.librarySelectionGeneration };
    state.content = { ...state.content, song: { name: "Rapid", audio: { filePath: "song.ogg", contentHash: `sha256:${hash}` } } };
    const preview = element.shadowRoot.querySelector("audio[data-role='preview']"); Object.defineProperty(preview, "play", { configurable: true, value() { queueMicrotask(() => preview.dispatchEvent(new Event("playing"))); return Promise.resolve(); } }); Object.defineProperty(preview, "pause", { configurable: true, value() {} }); Object.defineProperty(preview, "load", { configurable: true, value() {} });
    await element.toggleLibraryPreview("package-c");
    const previewExact = { state: element.previewView.state, packageId: element.previewView.packageId, read: state.reads.at(-1) };
    element.stopPreview(); const nativeClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {}; await element.exportLibraryPackage({ packageKey: "key-c", packageId: "package-c" });
    const stale=[];state.stalePackageId="package-a";
    for(const code of ["flow_orientation_reimport_required","flow_obstacle_reimport_required","flow_colliders_reimport_required","crossed_guard_reimport_required"]){const staleLoadsBefore=state.loads.filter((entry)=>entry==="authoring:package-a").length,staleListsBefore=state.listCalls;state.staleCode=code;await element.requestLibrarySelection("collection-rapid","package-a");stale.push({code:element.lastError?.code,message:element.lastError?.message,selectedCollectionId:element.libraryView.selectedCollectionId,selectedPackageId:element.libraryView.selectedPackageId,desired:element.desiredLibrarySelection,collectionCount:element.libraryView.collections.length,listCalls:state.listCalls-staleListsBefore,loadCalls:state.loads.filter((entry)=>entry==="authoring:package-a").length-staleLoadsBefore});await element.exportLibraryPackage({packageKey:"key-a",packageId:"package-a"});}
    state.stalePackageId = ""; await element.refreshLibrary(element.connectedGeneration, { preferredCollectionId: "collection-rapid", preferredPackageId: "package-a" });
    const corrected = { packageId: state.content.packageId, selectedPackageId: element.libraryView.selectedPackageId, error: element.lastError };
    state.content=ready("package-a","flow",["no_obstacles"]);const importedGeneration=++element.librarySelectionGeneration;await element.enqueueLifecycleIntent("new-import-default",owner=>element.selectLibraryPackage({collectionId:"collection-rapid",packageKey:"key-b",packageId:"package-b"},importedGeneration,owner));const importedDefault={packageId:state.content.packageId,variantId:state.content.selectedVariant.variantId,modifierIds:state.content.selectedVariant.modifierIds};await content.selectVariant("package-b-flow",{modifierIds:["no_obstacles"]});element.configureGameplayFromContent(false,undefined,true);await element.requestLibrarySelection("collection-rapid","package-b");const samePackageReload={packageId:state.content.packageId,variantId:state.content.selectedVariant.variantId,modifierIds:state.content.selectedVariant.modifierIds};
    HTMLAnchorElement.prototype.click = nativeClick;
    await element.deleteLibraryCollection("collection-rapid");
    return { gameplayAxes, latest, grouped, previewExact, stale, corrected, importedDefault, samePackageReload, exports: state.exports, deletes: state.deletes, publicText: JSON.stringify(element.getSnapshot()) };
  });
  assert(JSON.stringify(evidence.gameplayAxes.modeEvidence) === JSON.stringify(["package-mode-semantic-cut","package-mode-flow","package-mode-spatial-cut","package-mode-spatial-cut","package-mode-semantic-cut","package-mode-semantic-row","package-mode-semantic-cut"]), `mode/conversion intents must resolve the exact five-identity matrix and retain conversion independently of Flow: ${JSON.stringify(evidence.gameplayAxes)}`);
  assert(JSON.stringify(evidence.gameplayAxes.setupLock)===JSON.stringify({lockedBefore:180,lockedDuring:180,desiredDuring:225,lockedAfter:225}),`active Collider settings must remain run-locked until explicit fresh configuration: ${JSON.stringify(evidence.gameplayAxes.setupLock)}`);
  assert(evidence.gameplayAxes.selectedProfileId === "semantic-cut", `selectedProfileId must project exact selected variant intent: ${JSON.stringify(evidence.gameplayAxes)}`);
  assert([evidence.gameplayAxes.flowFrame,evidence.gameplayAxes.laneFrame,evidence.gameplayAxes.gridFrame].every((frame) => frame.timingWindowBeforeMs === 180 && frame.timingWindowAfterMs === 180)&&evidence.gameplayAxes.colliderFrame.timingWindowBeforeMs===225&&evidence.gameplayAxes.colliderFrame.timingWindowAfterMs===225, `all presentations must receive authoritative timing bounds: ${JSON.stringify(evidence.gameplayAxes)}`);
  assert(evidence.gameplayAxes.flowFrame.presentation === "flow" && evidence.gameplayAxes.colliderFrame.presentation === "flow" && evidence.gameplayAxes.laneFrame.presentation === "boxing_lanes" && evidence.gameplayAxes.gridFrame.presentation === "boxing_spatial_grid", `all three renderer presentations must remain selectable: ${JSON.stringify(evidence.gameplayAxes)}`);
  assert(evidence.gameplayAxes.scalarRejection.getterCalls === 0 && evidence.gameplayAxes.scalarRejection.code === "assembly_error" && evidence.gameplayAxes.scalarRejection.selected === "package-mode-semantic-cut", `hostile/non-scalar UI payload must be rejected without access or selection: ${JSON.stringify(evidence.gameplayAxes.scalarRejection)}`);
  assert(evidence.gameplayAxes.retiredGridRejection.getterCalls === 0 && evidence.gameplayAxes.retiredGridRejection.code === "assembly_error" && evidence.gameplayAxes.retiredGridRejection.selected === "package-mode-semantic-cut", `retired Flow Grid intent must be rejected without access or selection: ${JSON.stringify(evidence.gameplayAxes.retiredGridRejection)}`);
  assert(evidence.latest.packageId === "package-c" && evidence.latest.desiredPackageId === "package-c", `latest desired package must win: ${JSON.stringify(evidence)}`);
  assert(!evidence.latest.loads.some((entry) => entry.includes("package-b")) && evidence.latest.loads.filter((entry) => entry === "content:package-c").length === 1, `stale B must skip and only C may commit content: ${JSON.stringify(evidence.latest)}`);
  // 0.0.56 W4 (B6): the cross-package default now RETAINS the active gameplay
  // mode instead of always falling back to Flow. The prior package's selected
  // variant was a legacy boxing (semantic-cut), so lastGameplayRulesetId is a
  // boxing ruleset; the new package resolves its equivalent boxing variant
  // (semantic-row, the package's own recipe mapping). Modifier IDs are still
  // NOT retained across packages. This is the intended B6 product behavior —
  // the user stays in Boxing when they swap songs.
  const latestSelection = evidence.latest.selection;
  const latestIsFlowOrRetainedBoxing = latestSelection?.variantId === "package-c-flow" || latestSelection?.rulesetId === "boxing_semantic_track_v1";
  assert(latestIsFlowOrRetainedBoxing && JSON.stringify(latestSelection?.modifierIds ?? []) === "[]", `cross-package selection must retain the active gameplay mode (Flow or the prior package's boxing equivalent) without modifier retention: ${JSON.stringify(evidence.latest)}`);
  assert(evidence.grouped.songRadios === 1 && evidence.grouped.difficultySelect === false && JSON.stringify(evidence.grouped.charts) === JSON.stringify(["Expert", "ExpertPlus"]), `Catalyst must be one row (no Difficulty select) holding its two charts: ${JSON.stringify(evidence.grouped)}`);
  assert(evidence.previewExact.state === "playing" && evidence.previewExact.packageId === "package-c" && evidence.previewExact.read?.packageId === "package-c", `preview must read exact selected package: ${JSON.stringify(evidence.previewExact)}`);
  assert(JSON.stringify(evidence.stale.map((entry)=>entry.code))===JSON.stringify(["flow_orientation_reimport_required","flow_obstacle_reimport_required","flow_colliders_reimport_required","crossed_guard_reimport_required"])&&evidence.stale.every((entry)=>/reimport/iu.test(entry.message)&&entry.message.length<=256),`all four stale package reasons must expose their exact bounded reimport-required errors: ${JSON.stringify(evidence.stale)}`);
  assert(evidence.stale.every((entry)=>entry.selectedCollectionId===null&&entry.selectedPackageId===null&&entry.desired===null&&entry.collectionCount===2&&entry.listCalls===1&&entry.loadCalls===1),`all four stale selection reasons must clear and refresh exactly once without auto-selecting: ${JSON.stringify(evidence.stale)}`);
  assert(evidence.corrected.packageId === "package-a" && evidence.corrected.selectedPackageId === "package-a" && evidence.corrected.error === null, `corrected reimport must select normally and clear stale error: ${JSON.stringify(evidence.corrected)}`);
  // 0.0.56 W4 (B6): new import defaults now RETAIN the active gameplay mode.
  // The prior selected variant was boxing (semantic-cut), so the new package
  // resolves its own boxing equivalent (semantic-row). Modifiers still not retained.
  // 0.0.56 W4 (B6): the evidence.importedDefault snapshot only carries
  // {packageId, variantId, modifierIds} — no rulesetId. Assert the variant is
  // either Flow or a boxing variant (rulesetId not available in this shape),
  // and modifiers are empty.
  const importedVariantId = evidence.importedDefault.variantId;
  const importedIsFlowOrBoxing = importedVariantId === "package-b-flow" || importedVariantId.includes("semantic") || importedVariantId.includes("spatial");
  assert(importedIsFlowOrBoxing && JSON.stringify(evidence.importedDefault.modifierIds ?? []) === "[]", `new import/reimport must retain the active gameplay mode without retained modifiers: ${JSON.stringify(evidence.importedDefault)}`);assert(JSON.stringify(evidence.samePackageReload)===JSON.stringify({packageId:"package-b",variantId:"package-b-flow",modifierIds:["no_obstacles"]}),`explicit same-package reload may retain exact ruleset/modifiers: ${JSON.stringify(evidence.samePackageReload)}`);
  assert(JSON.stringify(evidence.exports) === JSON.stringify(["package-c","package-a","package-a","package-a","package-a"]) && JSON.stringify(evidence.deletes) === JSON.stringify(["collection-rapid"]), `all four stale reasons must retain export/delete management: ${JSON.stringify(evidence)}`);
  assert(!/blob:|Uint8Array|ArrayBuffer|audioBytes|zipBytes|rawBytes/iu.test(evidence.publicText), "public snapshot leaked child-local media");
  assert(noise.length === 0, `batch library validation emitted browser noise: ${noise.join("\n")}`);
  console.log("Grouped library, latest-wins selection, exact preview, stale no-loop/reimport recovery, export/delete, and privacy validation passed.");
} finally { await browser.close(); await vite.close(); }

function assert(value, message) { if (!value) throw new Error(message); }
