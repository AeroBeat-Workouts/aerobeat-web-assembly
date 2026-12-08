// @ts-check

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer as createViteServer } from "vite";
import {
  isExpectedReadPixelsWarning,
  isExpectedPlaycanvasMeshWarning,
  READ_PIXELS_WARNING_BODY,
  READ_PIXELS_WARNING_REPEAT_SUFFIX
} from "./readpixels-console-policy.js";

validateReadPixelsConsolePolicy();
await validateAssemblyConsoleCollectorSources();

// Only the authorized Spark runner may opt into browser execution. Keep direct
// invocations and ordinary npm checks source-only unless explicitly enabled.
if (process.env.AEROBEAT_BROWSER_CHECKS !== "1") {
  console.log("SKIP browser console validation: AEROBEAT_BROWSER_CHECKS=1 is required on the authorized Spark runner. ReadPixels and console-collector source checks passed; no browser validation ran.");
  process.exit(0);
}

// Private integration uses the approved supplier snapshots, but still exercises
// the standalone index.html public root, not the menu integration entry.
const configFile = process.env.AEROBEAT_TEST_PROFILE === "integration" ? "vite.integration.config.js" : "vite.config.js";
const vite = await createViteServer({ appType: "spa", configFile, logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
await vite.listen();
const childUrl = vite.resolvedUrls?.local?.[0]; if (!childUrl) throw new Error("Vite URL unavailable");
const parentServer = createHttpServer((_request, response) => {
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(`<!doctype html><iframe id="game" style="width:640px;height:480px" allow="camera; fullscreen; autoplay; xr-spatial-tracking" src="${childUrl}"></iframe><script>window.messages=[];addEventListener('message',event=>messages.push({origin:event.origin,data:event.data}));</script>`);
});
await new Promise((resolve) => parentServer.listen(0, "127.0.0.1", resolve));
const address = parentServer.address(); if (!address || typeof address === "string") throw new Error("Parent server unavailable");
const parentUrl = `http://127.0.0.1:${address.port}/`;
const browser = await chromium.launch(); const noise = [];
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } }); collectNoise(page, noise, childUrl);  await page.goto(childUrl, { waitUntil: "networkidle" }); await page.locator("aero-game").waitFor();
  const direct = await page.locator("aero-game").evaluate(async (game) => {
    const bodyStyleBefore=document.body.getAttribute("style")??"",hrefBefore=location.href,historyBefore=history.length;await game.configure({});const snapshot = game.getSnapshot(); const parent = game.parentElement.getBoundingClientRect();
    return { snapshot, bounds: game.getBoundingClientRect().toJSON(), parent: parent.toJSON(), aliasCount: document.querySelectorAll("aerobeat-app").length, bodyUnchanged:bodyStyleBefore===(document.body.getAttribute("style")??""),navigationUnchanged:hrefBefore===location.href&&historyBefore===history.length };
  });
  if (direct.aliasCount !== 0 || direct.snapshot.lifecycle !== "connected" || !direct.bodyUnchanged || !direct.navigationUnchanged) throw new Error("Public root ownership boundaries failed");
  const startCommands=await page.locator("aero-game").evaluate(async(game)=>{const calls=[];const originalStart=game.start;const originalStartSession=game.startSession;game.start=()=>{calls.push("legacy-play");return null};game.startSession=(purpose,options)=>{calls.push(`${purpose}:${options.requireDownloaded===true}`);return null};game.executeCommand({schema:"aerobeat/game_command",version:1,commandId:"legacy",type:"start",payload:null});game.executeCommand({schema:"aerobeat/game_command",version:1,commandId:"play",type:"start",payload:{schema:"aerobeat/gameplay_session_start",version:1,purpose:"play"}});game.executeCommand({schema:"aerobeat/game_command",version:1,commandId:"test",type:"start",payload:{schema:"aerobeat/gameplay_session_start",version:1,purpose:"visual_test"}});game.start=originalStart;game.startSession=originalStartSession;return calls});
  if(JSON.stringify(startCommands)!==JSON.stringify(["legacy-play","play:false","visual_test:false"])) throw new Error(`Legacy/exact start routing failed: ${JSON.stringify(startCommands)}`);
  if (direct.snapshot.cvProfile.model !== "Pose Landmarker Lite float16 /1/" || direct.snapshot.cvProfile.runtimeVersion !== "1.0.1" || direct.snapshot.cvProfile.submissionCadenceTargetFps !== 15) throw new Error("Locked CV proof mismatch");
  if (Math.abs(direct.bounds.width - direct.parent.width) > 1 || Math.abs(direct.bounds.height - direct.parent.height) > 1) throw new Error("aero-game did not fill its parent");

  const sizing = await page.locator("aero-game").evaluate(async (game) => {
    const host = document.createElement("div"); host.style.cssText = "width:640px;height:360px;padding:13px 17px;border:5px solid transparent;box-sizing:border-box";
    game.replaceWith(host); host.append(game); game.style.cssText = "padding:7px 11px;border:3px solid transparent"; await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const style = getComputedStyle(game); const expectedWidth = game.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight); const expectedHeight = game.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    return { container: game.getSnapshot().container, expectedWidth, expectedHeight };
  });
  if (Math.abs(sizing.container.widthCssPx - sizing.expectedWidth) > 0.5 || Math.abs(sizing.container.heightCssPx - sizing.expectedHeight) > 0.5) throw new Error("Container snapshot was not the exact content box");

  const authoring = await page.locator("aero-game").evaluate((game) => {
    const root=game.shadowRoot,panel=root.querySelector("[data-role='debug-camera-controls']"),collapse=root.querySelector("[data-action='debug-controls-collapse']"),body=root.querySelector("[data-role='visual-test-authoring-body']"),select=root.querySelector("[data-action='environment-asset-select']");game.menuOpen=false;root.querySelector("[data-role='drawer']").hidden=true;root.querySelector("[data-role='menu-backdrop']").hidden=true;panel.hidden=false;panel.setAttribute("aria-hidden","false");
    const labels=[...select.options].map((option)=>option.textContent);const ids=[...select.options].map((option)=>option.value);const fields=[...root.querySelectorAll("[data-environment-field]")].map((input)=>({name:input.dataset.environmentField,min:input.min,max:input.max,step:input.step}));const rect=collapse.getBoundingClientRect();return{labels,ids,selected:select.value,fields,width:rect.width,height:rect.height,controls:collapse.getAttribute("aria-controls"),expanded:collapse.getAttribute("aria-expanded"),bodyHidden:body.hidden,privateSnapshot:!/environment-config|photosphere|selectedEnvironment/u.test(JSON.stringify(game.getSnapshot()))};
  });
  if(authoring.ids.length!==8||new Set(authoring.ids).size!==8||authoring.selected!=="alpine-river-valley-photosphere"||authoring.labels.filter((label)=>label.includes("comparison with source artifacts")).length!==2||authoring.fields.length!==7||authoring.width<44||authoring.height<44||authoring.controls!=="visual-test-authoring-body"||authoring.expanded!=="true"||authoring.bodyHidden||!authoring.privateSnapshot)throw new Error(`Environment authoring UI contract failed: ${JSON.stringify(authoring)}`);
  await page.locator("aero-game").locator("[data-action='debug-controls-collapse']").click();
  const collapsed=await page.locator("aero-game").evaluate((game)=>({collapsed:game.environmentControlsCollapsed,expanded:game.shadowRoot.querySelector("[data-action='debug-controls-collapse']").getAttribute("aria-expanded"),label:game.shadowRoot.querySelector("[data-action='debug-controls-collapse']").getAttribute("aria-label"),bodyHidden:game.shadowRoot.querySelector("[data-role='visual-test-authoring-body']").hidden,pointers:game.debugCameraControlPointers.size}));
  if(!collapsed.collapsed||collapsed.expanded!=="false"||collapsed.label!=="Expand Visual Test controls"||!collapsed.bodyHidden||collapsed.pointers!==0)throw new Error(`Environment authoring collapse contract failed: ${JSON.stringify(collapsed)}`);
  await page.locator("aero-game").locator("[data-action='debug-controls-collapse']").click();
  await page.locator("aero-game").evaluate((game)=>{game.menuOpen=true;game.renderInteractionShell();});

  const constructorLifecycle = await page.evaluate(async () => {
    const storageKey = "aerobeat.uiScale";
    const previous = localStorage.getItem(storageKey);
    const errors = [];
    const onError = (event) => errors.push(event.message);
    window.addEventListener("error", onError);
    let test;
    try {
      localStorage.setItem(storageKey, "1.3");
      test = document.createElement("aero-game");
      assertBrowser(test instanceof customElements.get("aero-game") && typeof test.getSnapshot === "function", "synchronous custom-element upgrade");
      assertBrowser(test.attributes.length === 0 && !test.style.getPropertyValue("--aero-ui-scale"), "constructor must leave host attribute-free");
      test.setUiScale(1.45);
      assertBrowser(test.attributes.length === 0 && !test.style.getPropertyValue("--aero-ui-scale"), "detached scale update must not mutate host");
      const parent = document.querySelector("main");
      parent.append(test);
      assertBrowser(test.getSnapshot().lifecycle === "connected" && test.style.getPropertyValue("--aero-ui-scale") === "1.45", "first connection applies detached scale");
      const firstGeneration = test.getSnapshot().generation;
      test.remove();
      test.style.removeProperty("--aero-ui-scale");
      parent.append(test);
      assertBrowser(test.getSnapshot().lifecycle === "connected" && test.getSnapshot().generation > firstGeneration && test.style.getPropertyValue("--aero-ui-scale") === "1.45", "reconnection reapplies retained scale");
      test.remove();
      const persisted = document.createElement("aero-game");
      assertBrowser(persisted.attributes.length === 0 && persisted.uiScale === 1.45, "new instance loads persisted scale without attributes");
      parent.append(persisted);
      assertBrowser(persisted.getSnapshot().lifecycle === "connected" && persisted.style.getPropertyValue("--aero-ui-scale") === "1.45", "new instance applies persisted scale on connection");
      persisted.remove();
      assertBrowser(errors.length === 0, `window errors: ${errors.join("; ")}`);
      return true;
    } finally {
      test?.remove();
      if (previous === null) localStorage.removeItem(storageKey); else localStorage.setItem(storageKey, previous);
      window.removeEventListener("error", onError);
    }
    function assertBrowser(condition, message) { if (!condition) throw new Error(message); }
  });
  assert.equal(constructorLifecycle, true, "programmatic constructor and connection lifecycle");

  const noAtlasLifecycle = await page.locator("aero-game").evaluate(async (reference) => {
    const originalFetch=globalThis.fetch.bind(globalThis); const atlasFetches=[]; const uploads=[]; let graphSequence=0;
    globalThis.fetch=(input,init)=>{const url=String(input);if(/flow-direction|web-gameplay|branding/iu.test(url))atlasFetches.push(url);return originalFetch(input,init)};
    const test=document.createElement("aero-game"); test.setAttribute("instance-id","no-atlas-proof"); const originalFactory=reference.serviceGraphFactory;
    test.serviceGraphFactory=(options)=>{const graph=originalFactory(options);const id=++graphSequence;if(typeof graph.renderer.uploadIconAtlas==="function"){const upload=graph.renderer.uploadIconAtlas.bind(graph.renderer);graph.renderer.uploadIconAtlas=(atlas)=>{uploads.push({id,atlas});return upload(atlas)}}return graph};
    reference.parentElement.append(test);await new Promise((resolve)=>setTimeout(resolve,80));const oldGraph=test.graph;test.remove();reference.parentElement.append(test);await new Promise((resolve)=>setTimeout(resolve,80));
    const snapshotText=JSON.stringify(test.getSnapshot());const result={uploads:uploads.length,atlasFetches:atlasFetches.length,oldDestroyed:oldGraph.renderer.describe().destroyed,lifecycle:test.getSnapshot().lifecycle,privateEnvironmentLeaked:/alpine-river-valley-photosphere|2664010|7a529a6e|69a62f73|10be1ad8/iu.test(snapshotText)};test.remove();globalThis.fetch=originalFetch;return result;
  });
  if(noAtlasLifecycle.uploads!==0||noAtlasLifecycle.atlasFetches!==0||!noAtlasLifecycle.oldDestroyed||noAtlasLifecycle.lifecycle!=="connected"||noAtlasLifecycle.privateEnvironmentLeaked)throw new Error(`No-atlas lifecycle/privacy failed: ${JSON.stringify(noAtlasLifecycle)}`);

  const aeroPackage = await makePackage();
  // Public action regression: a settled Flow pause keeps its run identity
  // across a Boxing future swap; the next fresh Start binds Game Setup.
  const pausedBoxing = await page.locator("aero-game").evaluate(async (game, fixture) => {
    const setupModule = await import("/src/game-setup-coordinator.js");
    const original = setupModule.getGameSetupSnapshot();
    const outcomes = [];
    try {
      for (const custom of [false, true]) {
        await game.stop();
        await game.selectContent({ kind: "direct", package: { package: fixture.songPackage, assets: [{ path: "song.wav", bytes: new Uint8Array(fixture.audioBytes) }] } });
        const desired = custom ? { ...original, topRowReachWU: 0.5, bottomRowReachWU: 0.6, guardCountMode: "gesture", boxingColliderVolume: { ...original.boxingColliderVolume, colliderScale: 0.75, colliderDepthBackward: 2 } } : original;
        setupModule.setGameSetupSnapshot(desired);
        await game.lifecycleIntentTail;
        const boxing = game.graph.content.getSnapshot().variants.find((entry) => entry.rulesetId === "boxing_collider_v1");
        if (!boxing) throw new Error("Boxing variant missing from actual package");
        await game.startSession("visual_test", { requireDownloaded: false });
        const flow = game.graph.gameplay.getSnapshot().session;
        game.setMenuOpen(false);
        game.setMenuOpen(true);
        await game.menuPauseTail;
        const settled = game.menuPauseArmed && game.menuDisposition === "active-paused" && game.graph.gameplay.getSnapshot().session.state === "paused_manual";
        await game.selectVariant(boxing.variantId);
        const swapped = game.graph.gameplay.getSnapshot().session;
        const noRecovery = game.lastError === null && game.menuDisposition === "active-paused" && game.sessionStartRequested && game.activeSessionAction === "test";
        game.selectPrototypeProfile("aero.scoring.prototype-wide");
        const scored = game.graph.gameplay.getSnapshot().session;
        const noProfileError = game.lastError === null && game.menuDisposition === "active-paused";
        await game.startSession("visual_test", { requireDownloaded: false });
        const fresh = game.graph.gameplay.getSnapshot().session;
        const bound = game.activeSessionSetup;
        outcomes.push({ custom, settled, flow: flow.rulesetId, swapped: swapped.rulesetId, scored: scored.rulesetId, noRecovery, noProfileError, fresh: fresh.rulesetId, desired: [desired.topRowReachWU, desired.bottomRowReachWU, desired.guardCountMode, desired.boxingColliderVolume.colliderScale, desired.boxingColliderVolume.colliderDepthBackward], bound: [bound.topRowReachWU, bound.bottomRowReachWU, bound.guardCountMode, bound.boxingColliderVolume.colliderScale, bound.boxingColliderVolume.colliderDepthBackward] });
      }
      return outcomes;
    } finally { await game.stop(); setupModule.setGameSetupSnapshot(original); await game.lifecycleIntentTail; }
  }, aeroPackage);
  for (const result of pausedBoxing) {
    assert(result.settled && result.flow === "flow_colliders_v1" && result.swapped === "boxing_collider_v1" && result.scored === "boxing_collider_v1" && result.noRecovery && result.noProfileError && result.fresh === "boxing_collider_v1" && JSON.stringify(result.bound) === JSON.stringify(result.desired), `Public Flow pause→Boxing selection/profile/fresh Start failed: ${JSON.stringify(result)}`);
  }
  const actual = await page.locator("aero-game").evaluate(async (game, fixture) => {
    let staleV5=null;try{await game.selectContent({kind:"direct",package:{package:{schemaId:"aerobeat.song-package.v5",schemaVersion:5,packageVersion:"5.0.0",packageId:"stale-v5"},assets:[]}});}catch(error){staleV5={code:error&&typeof error==="object"?Object.getOwnPropertyDescriptor(error,"code")?.value:undefined,message:error instanceof Error?error.message:""};}
    await game.selectContent({ kind: "direct", package: { package: fixture.songPackage, assets: [{ path: "song.wav", bytes: new Uint8Array(fixture.audioBytes) }] } });
    await game.graph.audio.activateLease();const lease={schema:"aerobeat/media_lease_snapshot",version:1,ownerInstanceId:game.instanceId,generation:1,state:"owned",resources:["camera","audio"]};const readyInput={calibration:{calibrationId:"browser-cal",readiness:"countdown"},tracking:{gameplayPaused:false,freshCalibrationRequired:false},countdownFrozen:false,latestEvidence:null,straightQualifications:[]};const clock=()=>game.graph.audio.getClockSnapshot();game.graph.gameplay.setLeaseSnapshot(lease);const base=performance.now();game.graph.gameplay.requestStart(base);game.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,20));const audioFrozenDuringCalibration=game.graph.gameplay.getSnapshot().session.state==="calibrating"&&game.graph.audio.getStatus().state!=="playing";game.graph.gameplay.advance({timestampMs:base+1,clock:clock(),input:readyInput,lease});game.graph.gameplay.requestStart(base+1);game.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,20));const audioFrozenDuringCountdown=game.graph.audio.getStatus().state!=="playing";for(const offset of [1000,2000,3000,4000]){game.graph.gameplay.advance({timestampMs:base+offset,clock:clock(),input:readyInput,lease});if(game.graph.gameplay.getSnapshot().session.state==="playing"){game.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,30));break}}const audioAfterPlaying=game.graph.audio.getStatus();const gameplayAfterCountdown=game.graph.gameplay.getSnapshot().session.state;const audioStartedOnlyWhenPlaying=gameplayAfterCountdown==="playing"&&(audioAfterPlaying.state==="playing"||audioAfterPlaying.autoplayState==="blocked");Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));await new Promise((resolve)=>setTimeout(resolve,40));const hiddenGameplayState=game.graph.gameplay.getSnapshot().session.state,hiddenAudioStatus=game.graph.audio.getStatus();const actualHiddenPause=hiddenGameplayState==="paused_manual"&&hiddenAudioStatus.state!=="playing"&&hiddenAudioStatus.visibilityState==="hidden";Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));await new Promise((resolve)=>setTimeout(resolve,40));game.graph.gameplay.advance({timestampMs:base+5000,clock:clock(),input:readyInput,lease});const stateBeforeResume=game.graph.gameplay.getSnapshot().session.state;if(stateBeforeResume==="paused_manual"||stateBeforeResume==="paused_tracking")game.graph.gameplay.resume(base+5000);for(const offset of [6000,7000,8000,9000]){game.graph.gameplay.advance({timestampMs:base+offset,clock:clock(),input:readyInput,lease});if(game.graph.gameplay.getSnapshot().session.state==="playing"){game.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,30));break}}const unsafeInput={...readyInput,tracking:{gameplayPaused:true,freshCalibrationRequired:true},countdownFrozen:true};game.graph.gameplay.advance({timestampMs:base+9100,clock:clock(),input:unsafeInput,lease});game.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,30));const unsafeGameplayState=game.graph.gameplay.getSnapshot().session.state;const immediateSafetyPause=unsafeGameplayState==="paused_tracking"&&game.graph.audio.getStatus().state!=="playing";
    // 0.0.54 W1-A rebaseline: the successor fixture is the NEW shape (sole
    // boxing_collider_v1 variant + flow; the Lanes/Grid pair is retired for new
    // imports). Selection now exercises the no-recipe collider variant; a legacy
    // ruleset that is absent from this package raises the bounded generic
    // unavailable error instead of a variant-specific failure.
    const before = game.getSnapshot(); const target = before.services.content.variants.find((entry) => entry.rulesetId === "boxing_collider_v1");
    await game.selectVariant(target.variantId, []); const after = game.getSnapshot();
    let missingRuleset="";try{await game.selectGameplayAxes("boxing_spatial_grid_v1");}catch(error){missingRuleset=error instanceof Error?error.message:"";}
    let getterCalls=0;const hostile=[];Object.defineProperty(hostile,"0",{enumerable:true,get(){getterCalls+=1;return"crossed_guard"}});hostile.length=1;let hostileRejected=false;try{await game.selectVariant(target.variantId,hostile)}catch{hostileRejected=true}
    return { staleV5,variantCount: after.services.content.variants.length, initialRuleset:before.services.content.selectedVariant.rulesetId,colliderVariantCount:before.services.content.variants.filter((entry)=>entry.rulesetId==="flow_colliders_v1").length, boxingColliderCount:before.services.content.variants.filter((entry)=>entry.rulesetId==="boxing_collider_v1").length, selectedContent: after.services.content.selectedVariant.variantId, selectedGameplay: after.services.gameplay.selectedVariant.variantId, gameplayState: after.services.gameplay.session.state, unsafeGameplayState, missingRuleset, bytesLeaked: /Uint8Array|ArrayBuffer|audioBytes|zipBytes/u.test(JSON.stringify(after)), hostileRejected, getterCalls, audioFrozenDuringCalibration, audioFrozenDuringCountdown, audioStartedOnlyWhenPlaying, actualHiddenPause, immediateSafetyPause, audioAfterPlaying, gameplayAfterCountdown, hiddenGameplayState, hiddenAudioStatus };
  }, aeroPackage);
  if (JSON.stringify(actual.staleV5)!==JSON.stringify({code:"flow_colliders_reimport_required",message:"Package predates explicit flow_colliders_v1 authoring and must be reimported"}) || actual.variantCount !== 2 || actual.initialRuleset !== "flow_colliders_v1" || actual.colliderVariantCount !== 1 || actual.boxingColliderCount !== 1 || actual.selectedContent !== actual.selectedGameplay || actual.unsafeGameplayState !== "paused_tracking" || actual.gameplayState !== "calibrating" || actual.missingRuleset !== "Selected gameplay variant is unavailable" || actual.bytesLeaked || !actual.hostileRejected || actual.getterCalls !== 0 || !actual.audioFrozenDuringCalibration || !actual.audioFrozenDuringCountdown || !actual.audioStartedOnlyWhenPlaying || !actual.actualHiddenPause || !actual.immediateSafetyPause) throw new Error(`Actual content/gameplay integration failed: ${JSON.stringify(actual)}`);
  const profiles=await page.locator("aero-game").evaluate((game)=>{game.selectPrototypeProfile("aero.visual.compact");game.selectPrototypeProfile("aero.scoring.prototype-wide");game.selectPrototypeProfile("aero.converter.prototype-reach");const before=game.getSnapshot();const exported=game.exportPrototypeProfiles();let getterCalls=0;const hostile=structuredClone(exported);Object.defineProperty(hostile.profiles[0],"settings",{enumerable:true,get(){getterCalls+=1;return{}}});let hostileRejected=false;try{game.importPrototypeProfiles(hostile)}catch{hostileRejected=true}const after=game.getSnapshot();const presenter=null;game.importPrototypeProfiles(exported);const imported=game.getSnapshot().services.profiles;game.resetPrototypeProfiles();const reset=game.getSnapshot().services.profiles;return{before:before.services.profiles,after:after.services.profiles,renderer:after.services.renderer.visualProfileIdentity,exportedSchema:exported.schema,hostileRejected,getterCalls,presenter,imported,reset,leakedBundle:JSON.stringify(after).includes("prototype_profile_bundle")}});
  if(profiles.before.active.visual.profileId!=="aero.visual.compact"||profiles.renderer.profileId!=="aero.visual.compact"||profiles.before.active.scoring.profileId!=="aero.scoring.prototype-wide"||profiles.before.active.converter.profileId!=="aero.converter.prototype-reach"||profiles.before.regenerationRequired!==true||profiles.exportedSchema!=="aerobeat/prototype_profile_bundle"||!profiles.hostileRejected||profiles.getterCalls!==0||JSON.stringify(profiles.before)!==JSON.stringify(profiles.after)||profiles.imported.active.visual.profileId!=="aero.visual.compact"||profiles.imported.active.scoring.profileId!=="aero.scoring.prototype-wide"||profiles.reset.active.visual.profileId!=="aero.visual.default"||profiles.reset.active.scoring.profileId!=="aero.scoring.locked"||profiles.reset.active.converter.profileId!=="aero.converter.canonical"||profiles.leakedBundle)throw new Error(`Actual profile integration failed: ${JSON.stringify(profiles)}`);

  await page.locator("aero-game").evaluate(async (game) => {
    await game.startSession("visual_test", { requireDownloaded: false });
    await game.menuPauseTail;
    if (game.menuOpen) game.setMenuOpen(false);
    game.fullscreenAudit = { count: 0, active: false };
    game.requestFullscreen = async () => { game.fullscreenAudit.count += 1; game.fullscreenAudit.active = navigator.userActivation.isActive; };
  });
  const fullscreenButton = page.locator("aero-game").locator("aero-visual-test-transport").locator("button[data-role='fullscreen']");
  assert.equal(await fullscreenButton.isVisible(), true, "Current transport fullscreen button must be visible during public Test");
  await fullscreenButton.click();
  const fullscreen = await page.locator("aero-game").evaluate((game) => game.fullscreenAudit);
  if (fullscreen.count !== 1 || !fullscreen.active) throw new Error("Fullscreen was not requested from a child user gesture");

  const reconnect = await page.locator("aero-game").evaluate(async (game) => {
    const firstGeneration = game.getSnapshot().generation; const canvas = game.shadowRoot.querySelector("canvas[data-role='renderer']"); const video = game.shadowRoot.querySelector("video[data-role='media']"); const parent = game.parentElement;const oldGraph=game.graph;const events=[];game.addEventListener("aero-game-event",(event)=>events.push(event.detail.type));game.destroy();await new Promise((resolve)=>setTimeout(resolve,40));const eventsAfterDestroy=[...events];
    game.remove(); parent.append(game); await new Promise((resolve) => setTimeout(resolve, 40));
    return { firstGeneration, secondGeneration: game.getSnapshot().generation, stable: canvas === game.shadowRoot.querySelector("canvas[data-role='renderer']") && video === game.shadowRoot.querySelector("video[data-role='media']"), lifecycle: game.getSnapshot().lifecycle, freshGraph:game.graph!==oldGraph,eventsAfterDestroy,allEvents:[...events],freshProfiles:game.getSnapshot().services.profiles.active.visual.profileId==="aero.visual.default"&&game.getSnapshot().services.profiles.active.scoring.profileId==="aero.scoring.locked"&&game.getSnapshot().services.profiles.active.converter.profileId==="aero.converter.canonical" };
  });
  if (!reconnect.stable || reconnect.secondGeneration <= reconnect.firstGeneration || reconnect.lifecycle !== "connected" || !reconnect.freshGraph || !reconnect.freshProfiles || JSON.stringify(reconnect.eventsAfterDestroy)!==JSON.stringify(["destroyed"]) || reconnect.allEvents.filter((type)=>type==="destroyed").length!==1) throw new Error("Reconnect/stable surfaces failed");

  const integration = await page.evaluate(async () => {
    document.querySelector("aero-game")?.remove(); const log = []; let resolveLateBrowse; const lateBrowseGate=new Promise((resolve)=>{resolveLateBrowse=resolve}); let providerMap=null; const variants = ["flow", "flow-colliders", "semantic-row", "spatial-row", "semantic-cut", "spatial-cut"].map((variantId) => ({ variantId, chartId: `chart-${variantId}`, mode: variantId.startsWith("flow") ? "flow" : "boxing", rulesetId: variantId === "flow" ? "flow_grid_v2" : variantId==="flow-colliders"?"flow_colliders_v1":variantId.includes("semantic") ? "boxing_semantic_track_v1" : "boxing_spatial_grid_v1", recipeId: variantId.startsWith("flow") ? null : variantId.includes("row") ? "row_family_balanced_height_v1" : "cut_family_source_height_v1", modifierIds: [], ranked: variantId!=="flow-colliders", localOnly:variantId==="flow-colliders", mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: "a".repeat(64) }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: "b".repeat(64) } }));
    function fakeProfiles(){const definitions=[profile("aero.visual.default","live_visual","1",{motionIntensity:1,roleScale:1}),profile("aero.scoring.locked","between_run_ruleset","2",{comboBonusPerHit:0,hitPoints:1,missPenalty:0}),profile("aero.converter.canonical","converter_regeneration","3",{guardRelocationRadius:1,reachAllowanceSubcells:0})],active={visual:state(definitions[0]),scoring:state(definitions[1]),converter:state(definitions[2])};const snapshot={schema:"aerobeat/prototype_profile_registry_snapshot",version:1,generation:0,destroyed:false,bundleVersion:"1.0.0",profiles:definitions,active,appliedConverterHash:definitions[2].contentHash,pendingConverterHash:null,regenerationRequired:false,experimental:true};return{subscribe(fn){fn(snapshot);return()=>{}},getSnapshot:()=>snapshot,getActive(profileClass){return profileClass==="live_visual"?active.visual:profileClass==="between_run_ruleset"?active.scoring:active.converter},destroy(){}};function profile(profileId,profileClass,digit,settings){return{schema:"aerobeat/prototype_profile",version:1,profileId,profileVersion:"1.0.0",class:profileClass,label:profileId,experimental:true,settings,contentHash:digit.repeat(64)}}function state(value){return{profile:value,identity:{schema:"aerobeat/prototype_tuning_identity",version:1,profileId:value.profileId,profileVersion:value.profileVersion,contentHash:value.contentHash,class:value.class,regenerationRequired:false},settings:value.settings,regenerationRequired:false,appliedContentHash:value.contentHash}}}
    function factory({ instanceId }) {
      let selected = variants[0], state = instanceId==="autoplay-reject"?"playing":"calibrating", destroyed = false, lease = null, playback = "paused", mix = Object.freeze({ musicVolume:0.5, sfxVolume:0.5 });
      const resolvedEvents = Object.freeze([]);
      const contentSnapshot = () => ({ schema: "aerobeat/content_runtime_snapshot", version: 1, state: "ready", generation: 1, source: null, lineage: null, packageId: "fixture", packageHash: null, song: null, variants, selectedVariant: selected, resolvedEvents, playback: { state: playback, positionMs: 0, judgedEventIds: [], activeEventIds: [] }, assets: [], theme: null, background: { kind: "css-fallback" }, capabilities: {}, error: null });
      const gameSnapshot = () => ({ schema: "aerobeat/gameplay_coordinator_snapshot", version: 1, serviceId: "aero.gameplay.session", generation: 1, session: { schema: "aerobeat/gameplay_session_snapshot", version: 1, sessionId: instanceId, state, timestampMs: 0, timelinePositionMs: 0, packageId: "fixture", chartId: selected.chartId, calibrationId: null, rulesetId: selected.rulesetId, recipeId: selected.recipeId, ranked: true, pauseReason: null }, countdown: { state: "inactive", value: null }, safety: { ready: false, freshCalibrationRequired: true }, lease, selectedVariant: selected, profileIdentity: {}, activeEventIds: [], judgedEventIds: [], judgements: [], shadowJudgements: [], scorePartitions: [], error: null });
      return {
        instanceId, vendor: { snapshot: () => ({ phase: "idle" }), searchMaps: async () => { if(instanceId==="late-reconnect")await lateBrowseGate;return{maps:instanceId==="lease-second"&&providerMap?[providerMap]:[]} }, listLatestMaps: async (options) => { if(Object.prototype.hasOwnProperty.call(options,"latest"))throw new Error("synthetic latest leaked");return{maps:[]} } },
        authoring: { getSnapshot: () => ({ state: "idle" }), subscribe: (fn) => { fn({ state: "idle" }); return () => {}; }, listPackages: async () => [], estimateStorage: async () => ({ usageBytes: 0, quotaBytes: 1 }), cancel: () => true, destroy: () => { destroyed = true; } },
        content: { getSnapshot: contentSnapshot, getMusicalVariants() { return null; }, subscribe: (fn) => { fn(contentSnapshot()); return () => {}; }, setPlaybackState(value) { playback = value.state; }, async selectVariant(id) { selected = variants.find((entry) => entry.variantId === id); }, async swapFutureVariant(id) { selected = variants.find((entry) => entry.variantId === id); }, destroy() {} },
        video: { retained: null, getRetainedCameraStream() { return this.retained; }, async requestCamera() { this.retained = new MediaStream(); return { status: "granted", message: "ok" }; }, attachCameraStream() { return { sourceKind: "live-camera", sourceId: "fake", mirrored: true, currentTimeSeconds: 0, intrinsicWidth: 640, intrinsicHeight: 480, sourceAspectRatio: 4 / 3, sourceChangeId: 1 }; }, injectCameraStream(stream) { this.retained = stream; }, async play() { log.push(`${instanceId}:video-play`); }, activateLease() { log.push(`${instanceId}:activate`); }, pauseForLease() { log.push(`${instanceId}:pause`); }, releaseLease() { log.push(`${instanceId}:release`); }, describeStatus: () => ({ leaseState: "active", sourceChangeId: 1 }), describeSurface: () => ({ sourceId: "fake", mirrored: true, sourceChangeId: 1, sourceAspectRatio: 4 / 3 }), pause() {}, setDocumentHidden(value) { log.push(`${instanceId}:hidden:${value}`); }, destroy() { destroyed = true; } },
        cv: { async start() {}, async stop() {}, async dispose() { destroyed = true; }, getLatestPoseFrame: () => undefined, getStatus: () => ({ lifecycleState: "idle" }) },
        input: { resetCalibration() {}, getSnapshot: () => ({ calibration: {}, tracking: {}, anchors: [], entries: [], latestEvidence: null, straightQualifications: [] }), subscribe: (fn) => { fn({}); return () => {}; }, advanceTime() {}, destroy() {} },
        audio: { getMixSnapshot:()=>mix, setMix(value){mix=Object.freeze({musicVolume:value.musicVolume,sfxVolume:value.sfxVolume});return mix}, async activateLease() {}, async pauseForLease() {}, async releaseLease() {}, async play() { if(instanceId==="autoplay-reject")throw new Error("autoplay rejected") }, async pause() {}, async stop() {}, async setDocumentHidden(value) { log.push(`${instanceId}:audio-hidden:${value}`); }, async destroy() { destroyed = true; }, getStatus: () => ({ state: "ready" }), getClockSnapshot: () => ({ positionSeconds: 0, playing: false, durationSeconds: undefined }) },
        profiles: fakeProfiles(),
        gameplay: { requestStart() { state = "countdown"; }, pause() { state = "paused_manual"; }, resume() { state = "countdown"; }, stop() { state = "completed"; }, reset() {}, configureContent() {}, synchronizePausedClock() {}, applyFutureContent(value) { selected = value.selectedVariant; }, setLeaseSnapshot(value) { lease = value; }, advance() {}, getSnapshot: gameSnapshot, destroy() {} },
        renderer: { attach() {}, resize() {}, clear() {}, renderGameplayFrame() {}, setTheme() {}, setGameplayTheme() {}, setXrFloor() {}, setEnvironmentTransform() {}, setEnvironmentAsset() {}, setEnvironmentVisible() {}, setBackgroundProjection() {}, setDebugCameraEnabled() {}, resetDebugCamera() {}, importTuning() {}, getCapabilities: () => ({ playcanvas: true }), describe: () => ({ serviceId:"aero.renderer.playcanvas", state: destroyed ? "destroyed" : "ready" }), destroy() { destroyed = true; } }
      };
    }
    const first = document.createElement("aero-game"); first.setAttribute("instance-id", "lease-first"); first.serviceGraphFactory = factory;
    const second = document.createElement("aero-game"); second.setAttribute("instance-id", "lease-second"); second.serviceGraphFactory = factory;
    const duplicate = document.createElement("aero-game"); duplicate.setAttribute("instance-id", "lease-first"); duplicate.serviceGraphFactory = factory;
    const host = document.querySelector("main"); host.append(first, second); await first.start(); await second.start(); host.append(duplicate); await new Promise((resolve) => setTimeout(resolve, 20));
    await second.pause(); await second.selectVariant("spatial-cut");
    Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); await new Promise((resolve) => setTimeout(resolve, 20));
    Object.defineProperty(document, "hidden", { configurable: true, value: false }); document.dispatchEvent(new Event("visibilitychange")); await new Promise((resolve) => setTimeout(resolve, 20));
    const childMap={mapId:"abc",mapName:"Child Local",songName:"Child Local",songAuthorName:"Author",levelAuthorName:"Mapper",versions:[{hash:"c".repeat(40),key:"v1",difficulties:[{characteristic:"Standard",difficulty:"Expert"}]}]};providerMap=childMap;await second.browseBeatSaver({text:"child"});let importedMap=null;second.importBeatSaver=async(map)=>{importedMap=map;return{ok:true}};await second.executeCommand({schema:"aerobeat/game_command",version:1,commandId:"iframe-import",type:"import_beatsaver",payload:{mapId:"ABC",versionHash:"c".repeat(40),difficultyId:"Expert"}});await second.browseLatestBeatSaver({pageSize:1});
    const late=document.createElement("aero-game");late.setAttribute("instance-id","late-reconnect");late.serviceGraphFactory=factory;const lateEvents=[];late.addEventListener("aero-game-event",(event)=>lateEvents.push(event.detail.type));host.append(late);const oldLateGraph=late.graph;const pendingBrowse=late.browseBeatSaver({text:"late"});late.destroy();late.remove();host.append(late);resolveLateBrowse();await pendingBrowse;await new Promise((resolve)=>setTimeout(resolve,30));const staleReconnectSafe=late.graph!==oldLateGraph&&!lateEvents.includes("beatsaver_results")&&late.beatSaverView.state==="idle";late.remove();const autoplay=document.createElement("aero-game");autoplay.setAttribute("instance-id","autoplay-reject");autoplay.serviceGraphFactory=factory;host.append(autoplay);autoplay.syncAudioForGameplay();await new Promise((resolve)=>setTimeout(resolve,20));const autoplayRejectionVisible=autoplay.lastError?.message==="autoplay rejected";autoplay.remove();
    const result = { owner: second.getSnapshot().lease.ownerInstanceId, log: [...log], variantCount: second.getSnapshot().services.content.variants.length, selected: second.getSnapshot().services.content.selectedVariant.variantId, duplicateLifecycle: duplicate.getSnapshot().lifecycle, childLocalImport: importedMap===childMap,staleReconnectSafe,autoplayRejectionVisible };
    first.remove(); second.remove(); duplicate.remove(); await new Promise((resolve) => setTimeout(resolve, 20)); return result;
  });
  if (integration.owner !== "lease-second" || integration.log.filter((entry) => !entry.endsWith(":video-play")).slice(0, 3).join(",") !== "lease-first:activate,lease-first:pause,lease-second:activate" || !integration.log.includes("lease-first:video-play") || !integration.log.includes("lease-second:video-play") || !integration.log.includes("lease-second:hidden:true") || !integration.log.includes("lease-second:audio-hidden:true") || integration.variantCount !== 6 || integration.selected !== "spatial-cut" || integration.duplicateLifecycle !== "error" || !integration.childLocalImport || !integration.staleReconnectSafe || !integration.autoplayRejectionVisible) throw new Error(`Lease/hidden/six-variant integration failed: ${JSON.stringify(integration)}`);
  const ownership=await page.evaluate(async()=>{const host=document.createElement("section");document.body.replaceChildren(host);document.body.setAttribute("class","host-owned");document.body.setAttribute("data-owner","embedder");document.body.style.cssText="margin:7px;background:rgb(1,2,3)";const attributesBefore=[...document.body.attributes].map((entry)=>[entry.name,entry.value]),childrenBefore=[...document.body.childNodes],hrefBefore=location.href,historyBefore=history.length;let historyCalls=0;const push=history.pushState,replace=history.replaceState;history.pushState=function(...args){historyCalls+=1;return push.apply(this,args)};history.replaceState=function(...args){historyCalls+=1;return replace.apply(this,args)};const game=document.createElement("aero-game");host.append(game);await new Promise((resolve)=>setTimeout(resolve,30));game.remove();await new Promise((resolve)=>setTimeout(resolve,20));history.pushState=push;history.replaceState=replace;return{attributesUnchanged:JSON.stringify(attributesBefore)===JSON.stringify([...document.body.attributes].map((entry)=>[entry.name,entry.value])),childrenUnchanged:childrenBefore.length===document.body.childNodes.length&&childrenBefore.every((entry,index)=>entry===document.body.childNodes[index]),hrefUnchanged:hrefBefore===location.href,historyUnchanged:historyBefore===history.length&&historyCalls===0}});if(!Object.values(ownership).every(Boolean))throw new Error(`Connection-time host ownership failed: ${JSON.stringify(ownership)}`);
 // ---------------------------------------------------------------------------
 // kl80 console pass — classification of the pinned MediaPipe Tasks Vision 1.0.1
 // cpu-wasm build's console output (Derrick physical review, 0.0.50).
 //
 // These lines originate INSIDE the dedicated MediaPipe pose worker
 // (mediapipe-worker-adapter.js spawns a real `new Worker(...)`; TFLite/MediaPipe
 // log to the worker-global console there). The page-level collector below can
 // therefore never observe them: Playwright only routes same-document console
 // messages to `page.on("console")`, and worker logs surface in DevTools' worker
 // scope. Nothing is suppressible at the app layer without silencing genuine
 // errors inside a vendored binary we do not own, so every line is Pinned
 // Grammar, documented here AND enforced by scripts/profile-browser-noise-policy.mjs
 // for the hardware profile collectors that DO run inside the worker scope:
 //
 //   Line                                                                    Class  Rationale
 //   INFO: Created TensorFlow Lite XNNPACK delegate for CPU.                 Pinned TFLite runtime informational, logged at error level by the
 //                                                                           wasm bridge; confirms the cpu-wasm delegate loaded.
 //   W... gl_context.cc:<n>] OpenGL error checking is disabled              Pinned EGL/GL context init notice from MediaPipe's GL context code.
 //   W... inference_feedback_manager.cc:121] Feedback manager requires ...  Pinned feedback-tensor capability probe (x2 across warm runs).
 //   W... landmark_projection_calculator.cc:81] Using NORM_RECT without ... Pinned ROI projection fallback for the square-ROI pose landmark.
 //   Graph successfully started running                                      Pinned TF graph start notice.
 //   GL version: <driver string>                                             Pinned GL version banner.
 //
 // The page-level oracle below asserts the REAL-error classes stay clean and
 // that the favicon 404 Derrick reported is gone.
 // ---------------------------------------------------------------------------
{
  const faviconResponse = await page.evaluate(async () => {
    const response = await fetch("/favicon.ico", { cache: "no-store" });
    if (!response.ok) return { ok: false, status: response.status };
    const bytes = new Uint8Array(await response.arrayBuffer());
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return { ok: true, status: response.status, type: response.headers.get("content-type") ?? "", byteLength: bytes.byteLength, sha256: hex };
  });
  assert(faviconResponse.ok === true, `kl80: /favicon.ico must serve 200 over the dev server: ${JSON.stringify(faviconResponse)}`);
  assert.equal(faviconResponse.status, 200, "favicon status must be 200");
  assert.equal(faviconResponse.byteLength, 12114, `kl80: favicon byte length drifted from branding anchor: ${faviconResponse.byteLength} != 12114`);
  assert.equal(faviconResponse.sha256, "5e8ac126cbef7a8a82b00b86c91ea656b61ea34d2afb1bd445c3edfe594ddc65", `kl80: favicon SHA-256 drifted from branding anchor: ${faviconResponse.sha256}`);
  assert((faviconResponse.type ?? "").includes("image/x-icon") || (faviconResponse.type ?? "").includes("image/vnd.microsoft.icon"), `kl80: favicon content-type must be an ICO mime: ${faviconResponse.type}`);
}
const faviconFailureRequests = [];
page.on("response", (response) => { if (response.url().endsWith("/favicon.ico") && response.status() >= 400) faviconFailureRequests.push({ url: response.url(), status: response.status() }); });
await page.reload({ waitUntil: "networkidle" });
assert(faviconFailureRequests.length === 0, `kl80: zero favicon requests may 404: ${JSON.stringify(faviconFailureRequests)}`);
const faviconConsoleErrors = noise.filter((entry) => entry.toLowerCase().includes("favicon"));
assert(faviconConsoleErrors.length === 0, `kl80: zero console errors may mention favicon: ${JSON.stringify(faviconConsoleErrors)}`);
  await page.close();

  const parent = await browser.newPage(); collectNoise(parent, noise, childUrl); await parent.goto(parentUrl, { waitUntil: "networkidle" }); const childOrigin = new URL(childUrl).origin;
  await parent.evaluate(({ childOrigin }) => { const frame = document.querySelector("iframe"); frame.contentWindow.postMessage(message("handshake_request", "hello", { protocolVersion: 1 }), childOrigin); function message(kind,id,payload){return{schema:"aerobeat/iframe_message",version:1,kind,messageId:id,instanceId:"aero-game-1",payload}}; }, { childOrigin });
  await parent.waitForFunction(() => window.messages.some((entry) => entry.data?.kind === "handshake_ack") && window.messages.some((entry) => entry.data?.kind === "event" && entry.data?.payload?.event?.type === "ready"));
  await parent.evaluate(({ childOrigin }) => {
    const frame = document.querySelector("iframe"); const command = (id, type, payload) => ({ schema:"aerobeat/iframe_message",version:1,kind:"command",messageId:id,instanceId:"aero-game-1",payload:{command:{schema:"aerobeat/game_command",version:1,commandId:id,type,payload}}});
    frame.contentWindow.postMessage(command("configure", "configure", {}), childOrigin);frame.contentWindow.postMessage(command("configure", "configure", {}), childOrigin);
    const exact=command("exact-64k","configure",{padding:[...Array.from({length:7},()=>"x".repeat(8192)),""]});const exactBytes=new TextEncoder().encode(JSON.stringify(exact)).byteLength;exact.payload.command.payload.padding[7]="x".repeat(64*1024-exactBytes);if(new TextEncoder().encode(JSON.stringify(exact)).byteLength!==64*1024)throw new Error("Exact iframe boundary fixture failed");frame.contentWindow.postMessage(exact,childOrigin);const over=structuredClone(exact);over.payload.command.payload.padding[7]+="x";frame.contentWindow.postMessage(over,childOrigin);
    let tooDeep={};for(let index=0;index<14;index+=1)tooDeep={nested:tooDeep};
    for (const [id,payload] of [["raw-case",{ZiP_ByTeS:[1]}],["raw-media",{MEDIA_STREAM:{}}],["raw-screen",{screen_shot:"x"}],["oversize",{value:"x".repeat(70*1024)}],["long-string",{value:"x".repeat(8193)}],["too-many",{value:Array.from({length:257},()=>"x")}],["too-deep",tooDeep]]) frame.contentWindow.postMessage(command(id,"configure",payload),childOrigin);
    frame.contentWindow.postMessage({ ...command("wrong-instance","configure",{}), instanceId:"other" },childOrigin);
    frame.contentWindow.postMessage({ ...command("wrong-version","configure",{}), version:2 },childOrigin);
    const withExtra=command("extra","configure",{});withExtra.extra=true;frame.contentWindow.postMessage(withExtra,childOrigin);
    const attacker=document.createElement("iframe");const hostile=command("wrong-source","configure",{});attacker.srcdoc=`<script>parent.frames[0].postMessage(JSON.parse(${JSON.stringify(JSON.stringify(hostile))}),${JSON.stringify(childOrigin)})<\/script>`;document.body.append(attacker);
  }, { childOrigin });
  const childFrame=parent.frames().find((frame)=>frame.url().startsWith(childOrigin));if(!childFrame)throw new Error("Cross-origin child frame unavailable");await childFrame.evaluate(()=>{const data={schema:"aerobeat/iframe_message",version:1,kind:"command",messageId:"wrong-origin",instanceId:"aero-game-1",payload:{command:{schema:"aerobeat/game_command",version:1,commandId:"wrong-origin",type:"configure",payload:{}}}};dispatchEvent(new MessageEvent("message",{source:parent,origin:"https://wrong.invalid",data}))});
  await parent.waitForFunction(() => window.messages.some((entry) => entry.data?.kind === "event" && entry.data?.payload?.event?.type === "capabilities_changed")); await parent.waitForTimeout(150);
  const beforeDestroy = await parent.evaluate(() => window.messages.map((entry) => entry.data));
  const events = beforeDestroy.filter((entry) => entry?.kind === "event");
  if (events.filter((entry) => entry.payload?.event?.type === "capabilities_changed").length !== 2 || events.filter((entry) => entry.payload?.event?.type === "ready").length !== 1) throw new Error("Unsafe iframe messages were not rejected exactly");
  const readyProfiles=events.find((entry)=>entry.payload?.event?.type==="ready")?.payload?.event?.payload?.snapshot?.services?.profiles;if(readyProfiles?.active?.visual?.profileId!=="aero.visual.default"||readyProfiles?.active?.scoring?.profileId!=="aero.scoring.locked"||readyProfiles?.active?.converter?.profileId!=="aero.converter.canonical"||readyProfiles.profileCount!==6)throw new Error(`Iframe profile identity telemetry parity failed: ${JSON.stringify(readyProfiles)}`);
  if (JSON.stringify(beforeDestroy).match(/zip.?bytes|media.?stream|screen.?shot|audio.?bytes|video.?frame|pixels|prototype_profile_bundle|guardRelocationRadius|hitPoints|motionIntensity/iu)) throw new Error("Raw payload, profile bundle or profile settings crossed iframe bridge");
  await parent.evaluate(({ childOrigin }) => { const frame=document.querySelector("iframe");frame.contentWindow.postMessage({schema:"aerobeat/iframe_message",version:1,kind:"command",messageId:"destroy",instanceId:"aero-game-1",payload:{command:{schema:"aerobeat/game_command",version:1,commandId:"destroy",type:"destroy",payload:{}}}},childOrigin); }, { childOrigin });
  await parent.waitForFunction(() => window.messages.some((entry) => entry.data?.payload?.event?.type === "destroyed") && window.messages.some((entry) => entry.data?.kind === "disconnect"));
  const lifecycle = await parent.evaluate(() => window.messages.map((entry) => entry.data?.kind === "event" ? entry.data.payload.event.type : entry.data?.kind).filter(Boolean));
  if (lifecycle.indexOf("destroyed") < 0 || lifecycle.indexOf("disconnect") < lifecycle.indexOf("destroyed")) throw new Error("Iframe destroyed/disconnect lifecycle ordering failed");
  const messageCountAfterDisconnect=await parent.evaluate(()=>window.messages.length);await parent.evaluate(({childOrigin})=>{const frame=document.querySelector("iframe");const message=(kind,id,payload)=>({schema:"aerobeat/iframe_message",version:1,kind,messageId:id,instanceId:"aero-game-1",payload});frame.contentWindow.postMessage(message("handshake_request","late-handshake",{protocolVersion:1}),childOrigin);frame.contentWindow.postMessage(message("command","late-command",{command:{schema:"aerobeat/game_command",version:1,commandId:"late-command",type:"configure",payload:{}}}),childOrigin)}, {childOrigin});await parent.waitForTimeout(100);const messagesAfterLateTraffic=await parent.evaluate(()=>window.messages.length);if(messagesAfterLateTraffic!==messageCountAfterDisconnect)throw new Error("Destroyed iframe graph responded to late handshake or command");
  await parent.close();
} finally { await browser.close(); await vite.close(); await new Promise((resolve) => parentServer.close(resolve)); }

if (noise.length) throw new Error(noise.join("\n"));
console.log("Chromium actual graph, exact sizing, user fullscreen, reconnect, lease, six variants and adversarial cross-origin iframe validation passed.");

function validateReadPixelsConsolePolicy() {
  const expectedPageUrl = "http://127.0.0.1:4173/";
  const warning = `[.WebGL-0x12ab09]${READ_PIXELS_WARNING_BODY}`;
  const repeatedWarning = `${warning}${READ_PIXELS_WARNING_REPEAT_SUFFIX}`;
  const accepts = (type, text, sourceUrl, lineNumber, columnNumber, expectedUrl = expectedPageUrl) => (
    isExpectedReadPixelsWarning(type, text, sourceUrl, lineNumber, columnNumber, expectedUrl)
  );
  assert.equal(accepts("warning", warning, expectedPageUrl, 0, 0), true, "exact Chromium warning");
  assert.equal(accepts("warning", repeatedWarning, expectedPageUrl, 0, 0), true, "exact repeated-warning suffix");
  assert.equal(accepts("warning", warning, expectedPageUrl, 0, 0), true, "duplicate exact warning remains accepted");
  for (const [type, text, sourceUrl, lineNumber, columnNumber, expectedUrl, label] of [
    ["error", warning, expectedPageUrl, 0, 0, expectedPageUrl, "wrong type error"],
    ["log", warning, expectedPageUrl, 0, 0, expectedPageUrl, "wrong type log"],
    ["warning", warning, "http://127.0.0.1:4173/src/app.js", 0, 0, expectedPageUrl, "application URL"],
    ["warning", warning, "http://localhost:4173/", 0, 0, expectedPageUrl, "wrong URL origin"],
    ["warning", warning, "http://127.0.0.1:4174/", 0, 0, expectedPageUrl, "wrong URL port"],
    ["warning", warning, "http://127.0.0.1:4173/other", 0, 0, expectedPageUrl, "wrong URL path"],
    ["warning", warning, `${expectedPageUrl}?debug=1`, 0, 0, expectedPageUrl, "URL query"],
    ["warning", warning, `${expectedPageUrl}#debug`, 0, 0, expectedPageUrl, "URL fragment"],
    ["warning", warning, expectedPageUrl, 1, 0, expectedPageUrl, "nonzero line sentinel"],
    ["warning", warning, expectedPageUrl, 0, 1, expectedPageUrl, "nonzero column sentinel"],
    ["warning", `[.WebGL-0x]${READ_PIXELS_WARNING_BODY}`, expectedPageUrl, 0, 0, expectedPageUrl, "empty WebGL id"],
    ["warning", `[.WebGL-0xAB12]${READ_PIXELS_WARNING_BODY}`, expectedPageUrl, 0, 0, expectedPageUrl, "uppercase WebGL id"],
    ["warning", `[.WebGL-0x12xz]${READ_PIXELS_WARNING_BODY}`, expectedPageUrl, 0, 0, expectedPageUrl, "nonhex WebGL id"],
    ["warning", `prefix ${warning}`, expectedPageUrl, 0, 0, expectedPageUrl, "message prefix"],
    ["warning", `${warning} suffix`, expectedPageUrl, 0, 0, expectedPageUrl, "message suffix"],
    ["warning", `${warning}\napplication failure`, expectedPageUrl, 0, 0, expectedPageUrl, "message composition"],
    ["warning", `${warning}\n`, expectedPageUrl, 0, 0, expectedPageUrl, "trailing newline"],
    ["warning", `${warning} (this message may no longer repeat)`, expectedPageUrl, 0, 0, expectedPageUrl, "mutated repeat suffix"],
    ["warning", "unrelated warning", expectedPageUrl, 0, 0, expectedPageUrl, "unrelated warning"],
    ["error", "unrelated error", expectedPageUrl, 0, 0, expectedPageUrl, "unrelated error"]
  ]) assert.equal(accepts(type, text, sourceUrl, lineNumber, columnNumber, expectedUrl), false, label);
}

async function validateAssemblyConsoleCollectorSources() {
  const hostileBroadSource = `page.on("console", message => { if (!message.text().${"includes"}("GL Driver Message")) noise.push(message.text()); });`;
  assert.deepEqual(consoleCollectorSourceFailures("broad.js", hostileBroadSource), ["broad.js: broad browser-diagnostic substring admission"]);
  const hostileMediaPipeSource = `page.on("console", message => { if (!message.text().${"includes"}("Created TensorFlow Lite XNNPACK delegate for CPU")) noise.push(message.text()); });`;
  assert.deepEqual(consoleCollectorSourceFailures("broad-mediapipe.mjs", hostileMediaPipeSource), ["broad-mediapipe.mjs: broad browser-diagnostic substring admission"]);
  assert.deepEqual(consoleCollectorSourceFailures("unused.js", `import { isExpectedReadPixelsWarning } from "./readpixels-console-policy.js";\npage.on("console", message => noise.push(message.text()));`), ["unused.js: imports isExpectedReadPixelsWarning without calling it"]);
  const unusedMediaPipeHelperSource = `import { ${"isExpectedMediaPipeRuntimeDiagnostic"} } from "./profile-browser-noise-policy.mjs";\npage.on("console", message => noise.push(message.text()));`;
  assert.deepEqual(consoleCollectorSourceFailures("unused.mjs", unusedMediaPipeHelperSource), ["unused.mjs: imports isExpectedMediaPipeRuntimeDiagnostic without calling it"]);
  const errorOnlySource = `page.on("console", message => { if (message.type() === "${"error"}") noise.push(message.text()); });`;
  assert.deepEqual(consoleCollectorSourceFailures("error-only.mjs", errorOnlySource), ["error-only.mjs: error-only console collection"]);
  assert.deepEqual(mjsCollectorContractFailures("scripts/benchmark-mediapipe-worker.mjs", `page.on("console", message => noise.push(message.text()));`), ["scripts/benchmark-mediapipe-worker.mjs: missing exact profile collector call", "scripts/benchmark-mediapipe-worker.mjs: missing warning/error policy routing", "scripts/benchmark-mediapipe-worker.mjs: missing HTTP failure collection", "scripts/benchmark-mediapipe-worker.mjs: missing request failure collection", "scripts/benchmark-mediapipe-worker.mjs: missing page error collection", "scripts/benchmark-mediapipe-worker.mjs: missing exact ReadPixels routing"]);
  const trackedScripts = execFileSync("git", ["ls-files", "-z", "--", "scripts"], { encoding:"utf8" }).split("\0").filter((path) => /\.(?:c|m)?js$/u.test(path));
  const failures = [];
  for (const path of trackedScripts) {
    const source = await readFile(path, "utf8");
    failures.push(...consoleCollectorSourceFailures(path, source), ...mjsCollectorContractFailures(path, source));
  }
  assert.deepEqual(failures, [], `Assembly console collector source policy failed:\n${failures.join("\n")}`);
}

function consoleCollectorSourceFailures(path, source) {
  const broadAdmission = /\.includes\(\s*["'](?:GL Driver Message|GPU stall due to ReadPixels|Created TensorFlow Lite(?: XNNPACK delegate for CPU)?|OpenGL error checking is disabled|Feedback manager requires a model with a single signature inference)["']\s*\)/u;
  const helperPolicies = [
    { name:"isExpectedReadPixelsWarning", importPattern:/import\s*\{[^}]*\bisExpectedReadPixelsWarning\b[^}]*\}\s*from\s*["']\.\/readpixels-console-policy\.js["']/su, callPattern:/\bisExpectedReadPixelsWarning\s*\(/u },
    { name:"isExpectedMediaPipeRuntimeDiagnostic", importPattern:/import\s*\{[^}]*\bisExpectedMediaPipeRuntimeDiagnostic\b[^}]*\}\s*from\s*["']\.\/profile-browser-noise-policy\.mjs["']/su, callPattern:/\bisExpectedMediaPipeRuntimeDiagnostic\s*\(/u },
    { name:"createProfileBrowserNoiseCollector", importPattern:/import\s*\{[^}]*\bcreateProfileBrowserNoiseCollector\b[^}]*\}\s*from\s*["']\.\/profile-browser-noise-policy\.mjs["']/su, callPattern:/\bcreateProfileBrowserNoiseCollector\s*\(/u }
  ];
  const failures = [];
  if (broadAdmission.test(source)) failures.push(`${path}: broad browser-diagnostic substring admission`);
  if (/page\.on\(["']console["']/u.test(source) && /(?:message\.type\(\)|\btype)\s*===\s*["']error["']/u.test(source)) failures.push(`${path}: error-only console collection`);
  for (const policy of helperPolicies) if (policy.importPattern.test(source) && !policy.callPattern.test(source.replace(policy.importPattern, ""))) failures.push(`${path}: imports ${policy.name} without calling it`);
  return failures;
}

function mjsCollectorContractFailures(path, source) {
  const common = [
    [/\bcreateProfileBrowserNoiseCollector\s*\(/u, "missing exact profile collector call"],
    [/\.observeConsole\s*\(/u, "missing warning/error policy routing"],
    [/page\.on\(["']response["']/u, "missing HTTP failure collection"],
    [/page\.on\(["']requestfailed["']/u, "missing request failure collection"],
    [/page\.on\(["']pageerror["']/u, "missing page error collection"]
  ];
  const requirements = path === "scripts/benchmark-mediapipe-worker.mjs" ? [...common, [/\bisExpectedReadPixelsWarning\s*\(/u, "missing exact ReadPixels routing"]] : [];
  return requirements.filter(([pattern]) => !pattern.test(source)).map(([, label]) => `${path}: ${label}`);
}

function collectNoise(page, noise, expectedPageUrl) { page.on("console", (message) => { const type=message.type(),text=message.text(),location=message.location(); if (["warning", "error"].includes(type) && !isExpectedReadPixelsWarning(type,text,location.url,location.lineNumber,location.columnNumber,expectedPageUrl) && !isExpectedPlaycanvasMeshWarning(type,text)) noise.push(`${type}: ${text}:sourceUrl=${JSON.stringify(location.url)}:lineNumber=${location.lineNumber}:columnNumber=${location.columnNumber}`); }); page.on("pageerror", (error) => noise.push(`pageerror: ${error.stack ?? error.message}`)); }
function hashBytes(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function hashJson(value) { return hashBytes(new TextEncoder().encode(JSON.stringify(sort(value)))); }
function sort(value) { if (Array.isArray(value)) return value.map(sort); if (value && typeof value === "object") { const result = {}; for (const key of Object.keys(value).sort()) result[key] = sort(value[key]); return result; } return value; }
async function makePackage() {
  {const fixture=JSON.parse(await readFile(new URL("../../aerobeat-web-content/fixtures/flow-colliders-3c9d-successor-v1.json",import.meta.url),"utf8")),audioBytes=makeSilentWav(),audioHash=hashBytes(audioBytes),songPackage={...fixture.package,song:{...fixture.package.song,audio:{filePath:"song.wav",contentHash:`sha256:${audioHash}`}}};return {songPackage,audioBytes:[...audioBytes]};}
  const audioBytes = makeSilentWav(); const audioHash = hashBytes(audioBytes);
  const sourceHash = `sha256:${hashBytes(new TextEncoder().encode("assembly-public-source"))}`; const charts=[];
  for (const recipeId of ["row_family_balanced_height_v1","cut_family_source_height_v1"]) for (const rulesetId of ["boxing_semantic_track_v1","boxing_spatial_grid_v1"]) { const token=`${recipeId.startsWith("row")?"row":"cut"}-${rulesetId.includes("semantic")?"semantic":"spatial"}`; const beats=[{start:1,type:"hook_left",eventId:`${token}-hook`,sourceEventIds:[`${token}-source`],spatialTarget:{targetCell:5,acceptedSubcells:[20],sourceCell:9,entryDirection:"up"}}]; const contentHash=hashJson({beats,recipeId,rulesetId,sourceHash}); charts.push({schemaId:"aerobeat.chart.boxing.v1",schemaVersion:1,recordVersion:1,chartId:`chart-${token}`,chartName:token,mode:"boxing",difficulty:"Expert",prototype:{contractId:"aerobeat.boxing.prototype.v1",recipeId,recipeVersion:"1.0.0",rulesetId,rulesetVersion:"1.0.0",sourceHash,recipeHash:`sha256:${"1".repeat(64)}`,rulesetHash:`sha256:${"2".repeat(64)}`,contentHash:`sha256:${contentHash}`,modifiers:[],regenerationRequiredFor:[]},beats}); }
  const flowBeats=[{start:1,type:"note",hand:"left",placement:4,direction:1}],flowPalette=null,flowContentHash=`sha256:${hashJson({beats:flowBeats,rulesetId:"flow_grid_v2",notePalette:flowPalette})}`;
  charts.push({schemaId:"aerobeat.chart.flow.v4",schemaVersion:4,recordVersion:2,rulesetId:"flow_grid_v2",chartId:"chart-flow",chartName:"Flow",mode:"flow",difficulty:"Expert",notePalette:flowPalette,contentHash:flowContentHash,beats:flowBeats});
  const spawnTiming={schema:"aerobeat/beatsaber_spawn_timing",version:1,algorithm:"beatsaber_core_hjd_v1",bpm:120,noteJumpMovementSpeed:10,noteJumpStartBeatOffset:0,maxHalfJumpDistance:17.999,startHalfJumpDurationBeats:4,minimumHalfJumpDurationBeats:.25,halfJumpDurationBeats:2,reactionTimeMs:1000,jumpDistanceMeters:20};
  const songPackage = {schemaId:"aerobeat.song-package.v5",schemaVersion:5,packageVersion:"5.0.0",packageId:"assembly-public-package",songId:"assembly-public-song",songName:"Assembly Public Integration",notePalette:null,source:{provider:"local",sourceId:"assembly-public",sourceVersionHash:"public-version",difficulty:"Expert",sourceInfoFormat:"v2",sourceInfoVersion:"2.1.0",sourceInfoHash:sourceHash,sourceDifficultyPath:"Expert.dat",sourceBeatmapFormat:"v3",sourceBeatmapVersion:"3.3.0",sourceDifficultyHash:sourceHash,sourceHash,obstacleContract:"normalized_obstacle_v2",spawnTiming},song:{schemaId:"aerobeat.song.v1",schemaVersion:1,recordVersion:1,songId:"assembly-public-song",songName:"Assembly Public Integration",durationSec:1,audio:{filePath:"song.wav",contentHash:`sha256:${audioHash}`},timing:{anchorMs:0,tempoSegments:[{startBeat:0,bpm:120}],stopSegments:[],timeSignatureSegments:[{startBeat:0,numerator:4,denominator:4}]}},charts,sets:charts.map((chart,index)=>({schemaId:"aerobeat.set.v1",schemaVersion:1,recordVersion:1,setId:`set-${index}`,setName:chart.chartName,songId:"assembly-public-song",chartId:chart.chartId})),recipeDefinitions:[],rulesetDefinitions:[],conversionTrace:{notePalette:flowPalette,boxing:charts.filter(chart=>chart.mode==="boxing").map(()=>({spawnTiming})),flow:[{notePalette:flowPalette,contentHash:flowContentHash,spawnTiming}],spawnTiming},presentationSuggestion:null};
  return { songPackage, audioBytes: [...audioBytes] };
}
function makeSilentWav() { const sampleRate=8000,samples=8000,dataBytes=samples*2,buffer=Buffer.alloc(44+dataBytes);buffer.write("RIFF",0);buffer.writeUInt32LE(36+dataBytes,4);buffer.write("WAVEfmt ",8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(sampleRate,24);buffer.writeUInt32LE(sampleRate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write("data",36);buffer.writeUInt32LE(dataBytes,40);return new Uint8Array(buffer); }
