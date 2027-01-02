// @ts-check

import { applyLaneChangeFinals, laneChangeFinalMarks } from "./lane-change-final-notes.js";
/** @type {WeakMap<object, ReadonlyMap<string,string>>} */
const laneChangeMarksCache = new WeakMap();
/** Lane-change finals for one prepared authored package, over every mode segment's own render events. @param {any} authored */
function laneChangeMarksFor(authored) {
  let marks = laneChangeMarksCache.get(authored);
  if (!marks) { marks = laneChangeFinalMarks(authored.segments.flatMap((segment) => laneChangeNoteCandidates(segment.renderEvents)), authored.timeline); laneChangeMarksCache.set(authored, marks); }
  return marks;
}
import "@aerobeat/web-style/aero-theme.css";
import { playCountdown } from './play-countdown.js';
import { LIVE_ENTRY, RADIO_SLOT, liveEntryAudioPlays, liveFrameFields, livePartialJoinMs, radioSongPlay, scheduleLiveGo, seekLiveStation, trackLiveStation, followStation, resumeLiveStation, stationCountdownEarly, joinLateStation } from './live-entry.js';
import {
  conversionRecipeIds,
  createEquipmentConfigIdentity,
  equipmentEulerDegreesToQuaternion,
  elementNames,
  isGameCommand,
  isSafeIframePayload,
  flowCollidersPublicCountMaximum,
  judgementDiagnosticCodes,
  maximumObstaclesPerChart,
  prototypeJudgementDefaults,
  rulesetIds
} from "@aerobeat/web-contracts";
import { boxingTargetHeightWorldY, canonicalPrototypeProfileJson, xrFlowRowY } from "@aerobeat/web-gameplay";
import { isBodyMetricsProfile } from "@aerobeat/web-input";
import { captureXrBodyMetrics, isXrBodyMetrics, placeXrBody, restoreXrBodyMetrics } from "./xr-body-metrics.js";
import { createXrContentWorkGate } from "./xr-content-work-gate.js";
import { hostedFrameBreak } from "./hosted-frame-break.js";
import { importConvertedSong, prepareConvertedSong as prepareRenderedSourceFamily } from "./integration/package-import-client.js";
import { songPrepMeasure } from "./integration/next-song.js";
import { canonicalJson, prefixedSha256, validateGeneratedAudioManifest, verifyGeneratedAudio, generatedAudioManifestEntry } from "@aerobeat/web-content-authoring";
import { kneeGuideHandsInRange, pulseXrBombContacts, pulseXrJudgement, pulseXrKneeGuide, pulseXrSaberClash } from "./xr-hit-haptics.js";
import { muffleNewBombContacts, syncHazardHeadFeedback } from "./hazard-muffle.js";
import { composeKneeTimedActions, transformMusicalKneeCues } from "@aerobeat/web-content";
import { createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig } from "./knee-hand-sequence-runtime.js";
import { defaultKneeStrikeTuning, kneePhasesFor, kneeSpawnTiming } from "./knee-strike-tuning.js";
import { appliedScoreModifiers, hostedSongScore } from "./integration/hosted-song-score.js";
import { hostedSongStats, songAwards } from "./integration/workout-result.js";
import { workoutGrade } from "@aerobeat/web-ui/screens";
import { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutEquipmentPosesMatch, workoutModifierIds, workoutRuntimeModifierIds } from "./workout-modifiers.js";
import { importKneeAnalysis, storedKneeAnalysis } from "./import-knee-analysis.js";
import { normalizeAuthoredTransitionSelection, prepareAuthoredTransitionContent, bindAuthoredTransitionContent, authoredContentAt, authoredRenderEventsAt, authoredFrameSongMs, assertAuthoredTransitionInput, authoredTransitionCapabilities } from "./authored-transition-runtime.js";
import { nextRenderCutMs, authoredTransitionStateAt, authoredXrLaneState, authoredXrLaneFrames, authoredHudYawAt, laneSwitchYawOffset } from "./authored-transition-timeline.js";
import { arThemeWindowForLane } from "./ar-theme-window.js";
import { sha256Hex } from "@aerobeat/web-hash";
import { createTestPresentationConfig, kneeGuideProgress, xrGloveMetresPerModelUnit, defaultGameplayCameraPose, defaultTestPresentationConfig, gameplayCameraPoseBounds, gameplayWorldGrid, maximumTestPresentationConfigBytes, normalizeGameplayCameraPose, normalizeTestPresentationConfig, parseTestPresentationConfig, serializeTestPresentationConfig, testPresentationConfigArtifactFilename, testPresentationConfigArtifactMimeType } from "@aerobeat/web-renderer";
import { aeroUiIntentEventName, defineAeroUiElements, snapVisualTestVolume } from "@aerobeat/web-ui";
import { createLiveCameraSourceDescriptor } from "@aerobeat/web-video";
import { appMetadata } from "./release-metadata.js";
import { songActivity } from "./activity-calories.js";
import { createSongFever } from "./song-fever.js";
import { abCaptureFilename, abCaptureReadiness, buildAbJudgementCapture } from "./ab-judgement-capture.js";
import { createPlayMovementRecorder } from "./play-movement-recording.js";
import { parsePlayMovementFile } from "./play-movement-replay.js";
import { assertRecordedContentMatches, prepareRecordedTest, createRecordedTestPlayback, recordedTestContentOptions } from "./recorded-test-source.js";
import {
  defaultEnvironmentAssetId,
  environmentAssetCatalog,
  environmentArtifactComparisonIds,
  maximumEnvironmentConfigBytes,
  normalizeEnvironmentConfig,
  normalizeEnvironmentTransform,
  serializeEnvironmentConfig
} from "./environment-asset-catalog.js";
import {
  boxingGameplayRulesetIds,
  exactGameplayVariant,
  firstUseBoxingRecipeId,
  flowGameplayRulesetIds,
  preferredBoxingColliderVariant,
  isBoxingColliderRulesetId,
  gameplayRulesetIds,
  readBoxingRecipeIntent,
  readGameplayRulesetIntent,
  rendererPresentationForVariant,
  selectedGameplayProfileId
} from "./gameplay-mode-selection.js";
import { createAeroGameIframeBridge } from "./iframe-bridge.js";
import { getAudioMixSnapshot, setAudioMixSnapshot, subscribeAudioMix } from "./audio-mix-coordinator.js";
import { getGameSetupSnapshot, setGameSetupSnapshot, subscribeGameSetup } from "./game-setup-coordinator.js";
import { aeroGameMediaLeaseCoordinator, AeroGameMediaLeaseCoordinator } from "./media-lease-coordinator.js";
import { createLockedVideoFrameSource } from "./production-cv-service.js";
import { createPrivateGameplayCameraPresentation } from "./private-gameplay-camera-presentation.js";
import { requirePrivateBeatSaverUrl } from "./private-beatsaver-access.js";
import { createAeroDisplayLoop } from "./runtime-cadence.js";
import { createPrivatePerformanceRecorder } from "./private-performance-recorder.js";
import { createAeroGameServiceGraph, lockedProductionCvProfile } from "./service-graph.js";
import { createSessionTargetIndex, guidanceBeatPhase, guidanceBeatTimestamps, laneChangeNoteCandidates, projectSessionTargets } from "./session-render-projection.js";
import { scoringClockMinimumDurationSeconds } from "./scoring-clock-minimum.js";
import { canonicalWorldUnitsPerMs, earlySpawnDistance, gameplayBoxingColliderSettings, gameplayFlowColliderSettings, rendererGameplayVisualConfig, rendererVisualScales, rendererVisualScalesId, sanitizedNoseCameraDeflection, selectedNormalSpawnDistanceWorldUnits } from "./gameplay-visual-runtime.js";
import { attachPortraitCamera } from "./portrait-camera.js";
import { attachPortraitFloorJoin } from "./portrait-floor-join.js";
import { effectivePortraitTrackExtensionWorldUnits } from "./portrait-track-coverage.js";
import { isRecord, projectAftermathEntries, projectBombExplosions, projectHazardContactEvents, projectHostedGameplayFeedback } from "./gameplay-frame-effects.js";
import { gameplayEquipmentRecords } from "./gameplay-equipment-records.js";
import { equipmentColliderAnchors } from "./equipment-collider-anchors.js";
import { createGloveRotationTracker } from "./glove-rotation-states.js";
import { squareRadialSaberTarget } from "./saber-zone-direction.js";
import { createFrameSplineEquipmentProjector, reprojectSplineEquipmentPose } from "./spline-equipment-projection.js";
import { createTestWebcamSampler, normalizeTestWebcamFps } from "./test-webcam-sampler.js";
import { createWebcamPauseHold } from "./webcam-pause-hold.js";
import { createStickPauseHold } from "./stick-pause-hold.js";
import { canonicalEquipmentConfigIdentityInput, canonicalEquipmentConfigJson, serializeEquipmentConfigYaml, validateEquipmentConfig } from "./equipment-config.js";
import { equipmentConfigDefaults } from "./equipment-config-defaults.js";
import { bindPointerWorkout } from "./pointer-workout.js";
import { testEquipmentInput, testEquipmentMouseHands, visualTestProductionInput } from "./test-equipment-authoring.js";
import { createXrCaptureRecorder } from "./xr-capture.js";
import { createCaptureSink } from "./capture-upload.js";
import { blendedAthleteScore, createAdaptiveSongRun, createGuestAthleteRatingStore, difficultyLevels, effectiveAthleteDifficulty, initialPreparedDifficulty, planAdaptiveSong, recordAdaptiveSong, songPlayEvent, xrInput as activityXrInput } from "./athlete-adaptive.js";
import { applyThemeKitGameplay, themeKitGameplay } from "./theme-kit-gameplay.js";
import { athleteDevOverlayLines, devModeFromUrl } from "./athlete-dev-overlay.js";
import { createXrCalibration, xrGloveScale, xrBoxingTargetWorldY, xrCalibrationFromHead, xrEquipmentFrame, xrIdentityEquipmentProjector, xrRenderEquipmentPoses, xrMergeHandInput, xrModeCalibration, xrRendererRig, xrTposeCalibration } from "./xr-equipment-source.js";
/** Desktop has no calibrated arm span, so it uses VR's default body for each mode's lane size. */
const flatLaneCalibrations = Object.freeze({ flow: xrModeCalibration(createXrCalibration(), "flow"), boxing: xrModeCalibration(createXrCalibration(), "boxing") });

export { createAeroGameIframeBridge } from "./iframe-bridge.js";
export { aeroGameMediaLeaseCoordinator, AeroGameMediaLeaseCoordinator } from "./media-lease-coordinator.js";
export { createAeroGameServiceGraph, lockedProductionCvProfile } from "./service-graph.js";

// Pinned Lite model bytes; progress metadata must not eagerly import the webcam runtime.
const mediaPipeDefaultModelSizeBytes = 5777746;
const GAME_EVENT_NAME = "aero-game-event";
const GAME_EVENT_ARRAY_LIMIT = 96;
const INTERNAL_CONTENT_RENDER_PROJECTION = Symbol.for("aerobeat.web-content.internal-render-projection");
const INTERNAL_CONTENT_TIMING_MAPPER = Symbol.for("aerobeat.web-content.internal-timing-mapper");
const AERO_BACKGROUND_PROJECTION = Object.freeze({ kind: "linear-gradient", colors: Object.freeze(["#071426", "#153b5d"]), angleDeg: 180 });
const CAMERA_BACKGROUND_PROJECTION = Object.freeze({ kind: "solid", colors: Object.freeze(["#00000000"]), angleDeg: 180 });
import { webcamPlayInput } from './webcam-play-input.js';
const PLAY_START_REQUEST = Object.freeze({ schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play" });
const POINTER_PLAY_START_REQUEST = Object.freeze({ ...PLAY_START_REQUEST, input: "pointer" });
const VISUAL_TEST_START_REQUEST = Object.freeze({ schema: "aerobeat/gameplay_session_start", version: 1, purpose: "visual_test" });
const XR_PLAY_START_REQUEST = Object.freeze({ schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
/** Hold the controller T-pose this long to calibrate camera-free VR Play. */
const XR_TPOSE_HOLD_MS = 1000;
/** Controllers missing this long pause VR Play until they are back (standalone: a fresh T-pose). */
const XR_LOSS_PAUSE_MS = 300;
// T16 (0.0.75): per-mode camera defaults from Derrick's 0.0.74 playtest.
// Flow: height 1, depth(Z) 5, pitch 0, yaw 0 (same as the shared default).
// Boxing: height 2, depth(Z) 5, pitch -5, yaw 0.
const defaultBoxingCameraPose = normalizeGameplayCameraPose({
  ...defaultGameplayCameraPose,
  position: { ...defaultGameplayCameraPose.position, y: 2 },
  rotationEulerDegrees: { ...defaultGameplayCameraPose.rotationEulerDegrees, xPitch: -5 }
});
const VISUAL_TEST_CONTENT_OPTIONS = Object.freeze({ purpose: "visual_test" });
const FLOW_REIMPORT_MESSAGES = Object.freeze({
  flow_orientation_reimport_required: "This downloaded song uses the legacy Flow orientation. Reimport it to play.",
  flow_obstacle_reimport_required: "This downloaded song lacks source-faithful Flow obstacle geometry. Reimport it to play.",
  flow_colliders_reimport_required: "Package predates explicit flow_colliders_v1 authoring and must be reimported"
});
// 0.0.54 W2-E: pre-Boxing-collider downloaded packages (the four-chart Lanes/Grid
// pair predates collider authoring) cannot bind the sole boxing_collider_v1
// variant; selecting Boxing on them surfaces this bounded reimport reason.
const BOXING_REIMPORT_MESSAGES = Object.freeze({
  boxing_collider_reimport_required: "This downloaded song predates Boxing collider authoring. Reimport it to play.",
  crossed_guard_reimport_required: "This downloaded song contains an old opposite-hand Boxing guard. Reimport it to play with same-side guards."
});
const MAXIMUM_VISUAL_TEST_DURATION_MS = 86_400_000;
const GAMEPLAY_CURSOR_GRID = Object.freeze({ x:0, y:0, width:1, height:1 });
const DEBUG_CAMERA_MOVEMENT_INTENTS = Object.freeze(["forward", "back", "left", "right", "up", "down"]);
const DEBUG_CAMERA_SPEED_MODES = Object.freeze(["normal", "boost"]);
const DEBUG_CAMERA_CAPTURE_MODES = Object.freeze(["none", "pointer", "fallback", "touch"]);
const MAXIMUM_CAMERA_POSE_FILE_BYTES = 16 * 1024;
const EQUIPMENT_EASE_OPTIONS = Object.freeze(["linear", "easeIn", "easeOut", "easeInOut"]);
const xyzControls = (prefix, label) => ["x", "y", "z"].map((axis) => Object.freeze({ path:`${prefix}.${axis}`, label:`${label} ${axis.toUpperCase()} (deg)` }));
const EQUIPMENT_CONTROL_GROUPS = Object.freeze([
  Object.freeze({ label:"Flow · hand transforms", controls:Object.freeze([
    Object.freeze({path:"flow.perHand.left.scale",label:"Left scale"}), ...xyzControls("flow.perHand.left.rotationEulerDeg", "Left rotation"),
    Object.freeze({path:"flow.perHand.right.scale",label:"Right scale"}), ...xyzControls("flow.perHand.right.rotationEulerDeg", "Right rotation")
  ])}),
  Object.freeze({ label:"Flow · saber zones", controls:Object.freeze([
    ...["edgeTop", "edgeBottom", "edgeLeft", "edgeRight"].flatMap((zone) => [
      Object.freeze({path:`flow.saber.zones.${zone}.headingDeg`,label:`${zone} heading (deg)`}),
      ...xyzControls(`flow.saber.zones.${zone}.localRotationEulerDeg`, `${zone} local rotation`)
    ]),
    Object.freeze({path:"flow.saber.ease.type",label:"Easing",kind:"select"}), Object.freeze({path:"flow.saber.ease.durationMs",label:"Ease duration (ms)"}), Object.freeze({path:"flow.saber.blendRadius",label:"Blend radius"})
  ])}),
  Object.freeze({ label:"Boxing · hand transforms", controls:Object.freeze([
    Object.freeze({path:"boxing.perHand.left.scale",label:"Left scale"}), ...xyzControls("boxing.perHand.left.rotationEulerDeg", "Left rotation"),
    Object.freeze({path:"boxing.perHand.right.scale",label:"Right scale"}), ...xyzControls("boxing.perHand.right.rotationEulerDeg", "Right rotation")
  ])}),
  Object.freeze({ label:"Boxing · glove states", controls:Object.freeze([
    ...["straight", "uppercut", "hookL", "hookR", "guard"].flatMap((state) => xyzControls(`boxing.glove.states.${state}.rotationEulerDeg`, `${state} rotation`)),
    Object.freeze({path:"boxing.glove.ease.type",label:"Easing",kind:"select"}), Object.freeze({path:"boxing.glove.ease.durationMs",label:"Ease duration (ms)"}), Object.freeze({path:"boxing.glove.upcomingBeatWindowMs",label:"Upcoming window (ms)"})
  ])})
]);
const EQUIPMENT_CONTROL_PATHS = new Set(EQUIPMENT_CONTROL_GROUPS.flatMap((group) => group.controls.map((control) => control.path)));
const DEFAULT_KNEE_PAD_ROTATIONS = Object.freeze({lowered:Object.freeze({x:0,y:0,z:0}),raised:Object.freeze({x:0,y:0,z:0})});
let instanceSequence = 0;

defineAeroUiElements();

function equipmentControlMarkup() {
  return EQUIPMENT_CONTROL_GROUPS.map((group) => `<fieldset class="equipment-control-group"><legend>${group.label}</legend><div class="equipment-fields">${group.controls.map((control) => {
    const id = `equipment-${control.path.replaceAll(".", "-")}`;
    if (control.kind === "select") return `<label for="${id}">${control.label}</label><select id="${id}" data-equipment-config-field="${control.path}">${EQUIPMENT_EASE_OPTIONS.map((value) => `<option value="${value}">${value}</option>`).join("")}</select>`;
    return `<label for="${id}">${control.label}</label><input id="${id}" data-equipment-config-field="${control.path}" type="number" step="any" inputmode="decimal"${control.nullable ? " placeholder=\"Neutral\"" : ""}>`;
  }).join("")}</div></fieldset>`).join("") + `<fieldset class="equipment-control-group" data-role="knee-pad-rotation-group"><legend>Boxing · knee pads</legend><div class="equipment-fields">${["lowered","raised"].flatMap((state)=>["x","y","z"].map((axis)=>`<label for="knee-pad-${state}-${axis}">${state === "lowered" ? "Lowered" : "Raised"} rotation ${axis.toUpperCase()} (deg)</label><input id="knee-pad-${state}-${axis}" data-knee-pad-rotation="${state}.${axis}" type="number" step="any" inputmode="decimal">`)).join("")}</div></fieldset>`;
}

function equipmentConfigValue(config, path) {
  return path.split(".").reduce((value, key) => value?.[key], config);
}

function equipmentConfigCandidate(config, path, value) {
  const candidate = structuredClone(config); const keys = path.split("."); let target = candidate;
  for (const key of keys.slice(0, -1)) target = target[key];
  target[keys.at(-1)] = value;
  return validateEquipmentConfig(candidate);
}

/** Cancel an owned wait promptly; the producer also receives the signal where supported.
 * @template T @param {PromiseLike<T>|T} operation @param {AbortSignal|undefined} signal @returns {Promise<T>}
 */
function abortablePreparation(operation, signal) {
  if (!signal) return Promise.resolve(operation);
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason ?? new DOMException("Preparation aborted", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
    Promise.resolve(operation).then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
    if (signal.aborted) abort();
  });
}

// One private, run-local next family. No prepared packages leak into the public game snapshot.
const preparedNextFamilies = new WeakMap();
const nextContentFamily = Symbol.for("aerobeat.web-content.internal-next-package-family");
const nextAudioSource = Symbol.for("aerobeat.web-audio.internal-next-source");
const nextPersistenceFreshness = Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness");

// The same final encoded asset descriptor is used for private preparation and normal loading.
async function songAudioSource(packageId, song, bytes, audioManifest) {
  const manifest = audioManifest ? validateGeneratedAudioManifest(audioManifest) : null;
  if (manifest) await verifyGeneratedAudio(manifest, bytes);
  return { ...songAudioDetails(packageId, song, manifest), arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

/** Everything about a song's audio source except its bytes. */
function songAudioDetails(packageId, song, manifest) {
  const hash = typeof song.audio.contentHash === "string" ? song.audio.contentHash.replace(/^sha256:/u, "") : "";
  return { id: `${packageId}:audio`, kind: "array-buffer", label: song.name ?? "AeroBeat song", contentType: "application/octet-stream", ...(hash ? { expectedHash: { algorithm: "SHA-256", value: hash } } : {}),
    ...(manifest ? { playbackTransform: Object.freeze({ leadSeconds: manifest.edits.leadSeconds, gainDb: manifest.edits.gainDb }) } : {}) };
}

function selectedAudioManifest(content) {
  let bytes;
  try { bytes = content.readAsset(generatedAudioManifestEntry); }
  catch (error) { if (error?.code === "asset_not_found") return undefined; throw error; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function matchingNextFamily(game, handle) {
  const prepared = preparedNextFamilies.get(game);
  if (!prepared || prepared.graph !== game.graph || prepared.generation !== game.connectedGeneration || prepared.settings !== JSON.stringify(game.boxingReprocessSettings()) || prepared.signal.aborted || prepared.authoringSnapshot !== game.graph.authoring.getSnapshot?.()) return null;
  return !handle || prepared.entries.some((entry) => entry.handle.namespace === handle.namespace && entry.handle.key === handle.key && entry.handle.packageId === handle.packageId && entry.handle.packageHash.value === handle.packageHash.value) ? prepared : null;
}

// Only official persisted writes participate in this private identity. Raw IndexedDB edits are
// outside approved song-to-song caching; generic strict load/tamper validation is unchanged.
async function freshNextFamily(game, handle = null) {
  const prepared = matchingNextFamily(game, handle);
  if (!prepared?.persistenceToken) return null;
  try {
    if (prepared.persistenceFreshness === prepared.graph.authoring[nextPersistenceFreshness] && await prepared.persistenceFreshness.isCurrent(prepared.persistenceToken) && matchingNextFamily(game, handle) === prepared) return prepared;
  } catch { /* Unsupported/failed currentness uses ordinary strict loading. */ }
  if (preparedNextFamilies.get(game) === prepared) {
    preparedNextFamilies.delete(game);
    prepared.graph.content[nextContentFamily].clear(); game.clearPreparedAudio(prepared);
  }
  return null;
}

// Pure validated reads: never publish/select/render while the current song plays.
async function readLibrarySnapshot(game, generation, graph) {
  const collectionsRequest = typeof graph.authoring.listCollections === "function" ? graph.authoring.listCollections({ includeSource: true }) : Promise.resolve(null);
  const [listedPackages, listedCollectionsValue, storage] = await Promise.all([graph.authoring.listPackages(), collectionsRequest, graph.authoring.estimateStorage()]);
  if (!game.isCurrent(generation, graph)) return null;
  const reusableCollectionIds = [];
  // Keep private source identity out of the presenter. Reimport still checks the selected record.
  const listedCollections = listedCollectionsValue?.map(({ sourceId, sourceVersionHash, ...collection }) => {
    const exactSource = boundedString(sourceId, "") !== "" && /^[a-f0-9]{40}$/iu.test(sourceVersionHash ?? "");
    if (exactSource && (collection.sourceProvider === "beatsaver" || collection.sourceProvider === "local" || sourceId === "local")) reusableCollectionIds.push(collection.collectionId);
    return Object.freeze(collection);
  });
  const packages = productLibraryPackages(listedPackages);
  return Object.freeze({ packages, listedCollections: listedCollections ?? legacyLibraryCollections(packages), reusableCollectionIds: Object.freeze(reusableCollectionIds), storage: Object.freeze(storage) });
}

// A known import needs only its real collection membership, not every stored song's charts.
// getCollection is the SDK's targeted, validated producer read; Play still strictly loads its handle.
async function readIncomingLibrarySnapshot(game, generation, graph, selection, signal) {
  const collectionId = boundedString(dataValue(selection, "collectionId"), "");
  const packageId = boundedString(dataValue(selection, "packageId"), "");
  if (!collectionId || !packageId) throw new Error("Downloaded difficulty is unavailable");
  const libraryView = game.libraryView, selectionGeneration = game.librarySelectionGeneration, authoringSnapshot = graph.authoring.getSnapshot?.();
  const check = () => {
    signal?.throwIfAborted();
    if (!game.isCurrent(generation, graph) || game.libraryView !== libraryView || game.librarySelectionGeneration !== selectionGeneration || graph.authoring.getSnapshot?.() !== authoringSnapshot) throw new DOMException("Library selection changed", "AbortError");
  };
  check();
  const collection = await graph.authoring.getCollection(collectionId); check();
  if (collection?.collectionId !== collectionId || !librarySelectionTarget(productLibraryCollections([collection], collectionId, packageId), collectionId, packageId)) throw new Error("Downloaded difficulty is unavailable");
  const source = typeof graph.authoring.getCollectionReimportSource === "function" ? await graph.authoring.getCollectionReimportSource(collectionId) : null; check();
  const decorated = Object.freeze({ ...collection, sourceProvider: source?.sourceProvider ?? "" });
  const exactSource = boundedString(source?.sourceId, "") !== "" && /^[a-f0-9]{40}$/iu.test(source?.sourceVersionHash ?? "");
  const reusable = exactSource && (source.sourceProvider === "beatsaver" || source.sourceProvider === "local" || source.sourceId === "local");
  return Object.freeze({ incoming: true, collection: decorated, reusable });
}

// Apply only at the existing foreground refresh boundary, after outgoing finalization.
function applyLibrarySnapshot(game, snapshot, generation, graph, preferences, autoSelect) {
  if (snapshot.incoming) {
    if (!game.isCurrent(generation, graph)) return;
    const incoming = productLibraryCollections([snapshot.collection], "", "")[0];
    const collections = Object.freeze([...game.libraryView.collections.filter((entry) => entry.collectionId !== incoming.collectionId), incoming].sort((a, b) => a.collectionId.localeCompare(b.collectionId)));
    const incomingIds = new Set(incoming.difficulties.map((entry) => entry.packageId));
    // Only real lightweight import metadata is added. Unrelated existing summaries retain identity;
    // explicit Library refresh still supplies complete storage/hash/asset-count summaries.
    const packages = productLibraryPackages([...(game.libraryView.packages ?? []).filter((entry) => !incomingIds.has(entry.packageId)), ...incoming.difficulties.map((entry) => Object.freeze({ key: entry.packageKey, packageId: entry.packageId, songName: incoming.songName, difficulty: entry.difficultyId, createdAtMs: snapshot.collection.createdAtMs }))]);
    const reusableCollectionIds = Object.freeze([...(game.libraryView.reusableCollectionIds ?? []).filter((id) => id !== incoming.collectionId), ...(snapshot.reusable ? [incoming.collectionId] : [])]);
    game.libraryView = Object.freeze({ ...game.libraryView, packages, collections, songs: publicLibrarySongs(collections), reusableCollectionIds, selectedCollectionId: null, selectedPackageId: null });
    game.renderPresenters();
    return;
  }
  if (!game.isCurrent(generation, graph)) return;
  const { packages, listedCollections, reusableCollectionIds, storage } = snapshot;
  const requestedPackageId = autoSelect ? boundedString(preferences.preferredPackageId, game.desiredLibrarySelection?.packageId ?? game.libraryView.selectedPackageId ?? "") : preferences.preserveSelection ? game.libraryView.selectedPackageId : "";
  const requestedCollectionId = autoSelect ? boundedString(preferences.preferredCollectionId, game.desiredLibrarySelection?.collectionId ?? game.libraryView.selectedCollectionId ?? "") : preferences.preserveSelection ? game.libraryView.selectedCollectionId : "";
  const persistedCollections = productLibraryCollections(listedCollections, requestedCollectionId, requestedPackageId);
  const memoryCollections = [...(game.memorySongFamilies?.values() ?? [])]
    .filter((family) => family.published && family.graph === graph && family.generation === generation)
    .map((family) => ({ ...family.collection, activePackageId: family.collectionId === requestedCollectionId && family.entries.some((entry) => entry.packageId === requestedPackageId) ? requestedPackageId : family.packageId }));
  const memoryIds = new Set(memoryCollections.map((entry) => entry.collectionId));
  const collections = Object.freeze([...persistedCollections.filter((entry) => !memoryIds.has(entry.collectionId)), ...memoryCollections]);
  const selectedCollection = autoSelect ? collections.find((entry) => entry.collectionId === requestedCollectionId) ?? collections.find((entry) => entry.difficulties.some((difficulty) => difficulty.packageId === requestedPackageId)) ?? collections[0] ?? null
    : collections.find((entry) => entry.collectionId === requestedCollectionId && entry.difficulties.some((difficulty) => difficulty.packageId === requestedPackageId));
  const selectedPackageId = selectedCollection?.difficulties.some((entry) => entry.packageId === requestedPackageId) ? requestedPackageId : selectedCollection?.activePackageId ?? null;
  game.libraryView = Object.freeze({ packages, collections, songs: publicLibrarySongs(collections), reusableCollectionIds, selectedCollectionId: selectedCollection?.collectionId ?? null, selectedPackageId, usedBytes: storage.usageBytes, quotaBytes: storage.quotaBytes, storage }); game.renderPresenters();
  if (!autoSelect || !selectedCollection || !selectedPackageId) return;
  if (graph.content.getSnapshot().packageId === selectedPackageId) return;
  return game.requestLibrarySelection(selectedCollection.collectionId, selectedPackageId);
}

/** Full-container, reconnectable AeroBeat game root. */
export class AeroGame extends HTMLElement {
  /** Match the actual selected base stream, not a new snapshot object from playback publication. */
  preparedKneeForContent(content = this.graph?.content.getSnapshot()) {
    const prepared = this.preparedKneeContent;
    if (!prepared) return null;
    if (prepared.graph !== this.graph || content?.state !== "ready" || content.generation !== prepared.base.generation || content.packageId !== prepared.base.packageId) {
      this.preparedKneeContent = null;
      return null;
    }
    // Keep the outgoing owned stream for a pending swap, never as the new source.
    if (content.selectedVariant?.variantId !== prepared.base.selectedVariant.variantId || content.resolvedEvents !== prepared.base.resolvedEvents) return null;
    return prepared;
  }

  /** Bind once from genuine committed input geometry, while no scored timeline exists. */
  bindPreparedKneeContent(graph, timestampMs) {
    const authored = this.authoredTransitionsForContent();
    if (authored?.kneeContent) {
      if (authored.kneesBound) return true;
      if (graph !== this.graph || !this.sessionStartRequested || graph.gameplay.getSnapshot().session.state !== "calibrating") return false;
      const inputKind = this.sessionInputKind;
      if (inputKind === "xr" && (!this.xrPresentation?.playCalibrationId || !this.xrPresentation?.body)) return false;
      const bound = bindAuthoredTransitionContent(authored, (content) => this.bindKneeRuntimeContent(content, inputKind, [],
        inputKind === "xr" ? xrModeCalibration(this.xrPresentation.body, content.selectedVariant.mode) : undefined));
      if (bound === null) return false;
      this.preparedAuthoredTransitions = bound;
      this.configureGameplayFromContent(false, "play");
      if (!(this.radioSlot && this.holdStationStart())) graph.gameplay.requestStart(timestampMs, inputKind === "xr" ? XR_PLAY_START_REQUEST : this.hostedFlat?.pointerMode ? POINTER_PLAY_START_REQUEST : PLAY_START_REQUEST);
      return true;
    }
    const prepared = this.preparedKneeForContent();
    if (!prepared || prepared.bound) return true;
    if (graph !== this.graph || !this.sessionStartRequested || graph.gameplay.getSnapshot().session.state !== "calibrating") return false;
    prepared.bound = this.bindKneeRuntimeContent(prepared.canonical, prepared.inputKind);
    if (prepared.bound === null) return false;
    this.configureGameplayFromContent(false, "play");
    if (!(this.radioSlot && this.holdStationStart())) graph.gameplay.requestStart(timestampMs, prepared.inputKind === "xr" ? XR_PLAY_START_REQUEST : this.hostedFlat?.pointerMode ? POINTER_PLAY_START_REQUEST : PLAY_START_REQUEST);
    return true;
  }

  /** The same canonical compositor is used for fresh Start and future selections. */
  async composeSelectedKneeContent(base, setup = this.desiredGameSetup) {
    const variant = base.selectedVariant, annotations = this.graph.content.getMusicalVariants();
    const supportsKnee = (variant?.mode === "boxing" && ["boxing_collider_v1", "boxing_collider_vr_v1"].includes(variant.rulesetId))
      || (variant?.mode === "flow" && variant.rulesetId === "flow_colliders_v1");
    if (!setup.kneeStrikesEnabled || !supportsKnee) return base;
    if (![2, 3, 4, 5].includes(annotations?.schemaVersion) || !Array.isArray(annotations.kneePlans)) throw new Error("Requested knee strikes require a prepared musical knee plan");
    const hand = activeWorkoutHand(variant.modifierIds), hands = hand === null ? ["left", "right"] : [hand];
    const plan = annotations.kneePlans.find((entry) => entry.hands.length === hands.length && entry.hands.every((side, index) => side === hands[index]));
    if (!plan) throw new Error("Requested knee strikes have no prepared plan for the selected hands");
    const own = base.resolvedEvents.filter((event) => event.variantId === variant.variantId && event.chartId === variant.chartId);
    const ordinary = own.length === base.resolvedEvents.length ? base : { ...base, resolvedEvents: own };
    const composed = await composeKneeTimedActions(ordinary, transformMusicalKneeCues(plan.cues, variant.modifierIds));
    return composed === ordinary ? base : composed;
  }

  /** Never bind an already owned event again, even if calibration has changed. */
  bindKneeRuntimeContent(content, inputKind, retained = [], calibration = this.xrPresentation?.calibration) {
    const model = inputKind === "camera" ? this.hostedFlat?.webcamModel ?? this.graph.input.getCalibrationModel() : null;
    const committed = inputKind === "xr" ? { calibrationId: this.xrPresentation?.playCalibrationId, calibration, activeHand: activeWorkoutHand(content.selectedVariant.modifierIds) } : null;
    const owned = new Set(retained.map((event) => event.eventId)), events = [...retained];
    const tuning = this.kneeStrikeTuning ?? defaultKneeStrikeTuning;
    const difficulty = content.siblingCharts?.charts.find((chart) => chart.packageId === content.packageId)?.difficulty ?? this.libraryView?.packages?.find((entry) => entry.packageId === content.packageId)?.difficulty ?? null;
    for (const source of content.resolvedEvents) {
      if (owned.has(source.eventId)) continue;
      if (source.type !== "knee_drop_left" && source.type !== "knee_drop_right") { events.push(source); continue; }
      const phases = kneePhasesFor(source.phases, difficulty, tuning), event = phases === source.phases ? source : { ...source, phases };
      const kneeHandSequence = inputKind === "xr" ? createXrKneeHandSequenceRuntimeConfig(event, committed, tuning.judge) : createKneeHandSequenceRuntimeConfig(event, model, tuning.judge);
      if (kneeHandSequence === null) return null;
      events.push(Object.freeze({ ...event, kneeHandSequence }));
    }
    return Object.freeze({ ...content, resolvedEvents: Object.freeze(events.sort((a, b) => a.centerTimestampMs - b.centerTimestampMs || (String(a.eventId) < String(b.eventId) ? -1 : String(a.eventId) > String(b.eventId) ? 1 : 0))) });
  }

  /** Compose only incoming truth; the SDK remains the owner of old reducers/scores. */
  async prepareFutureKneeContent(switchAtMs = null) {
    const graph = this.graph, base = graph.content.getSnapshot(), session = graph.gameplay.getSnapshot(), runGeneration = this.sessionGeneration;
    const prior = this.preparedKneeContent?.bound ?? this.activeGameplayConfiguration;
    const canonical = await this.composeSelectedKneeContent(base, this.activeSessionSetup ?? this.desiredGameSetup);
    const current = graph.content.getSnapshot();
    if (graph !== this.graph || this.sessionGeneration !== runGeneration || current.generation !== base.generation || current.packageId !== base.packageId || current.selectedVariant?.variantId !== base.selectedVariant.variantId || current.resolvedEvents !== base.resolvedEvents) throw new Error("Content changed during knee composition");
    const now = Number(session.session.timelinePositionMs), judged = new Set(session.judgedEventIds ?? (session.judgements ?? []).map((entry) => entry.eventId));
    // Native lists every upcoming knee; only one whose preparation has started is in flight.
    const active = new Set(session.activeEventIds ?? []), knees = new Set((session.kneeHandSequences ?? []).filter((entry) => entry.phases.prepareStartMs <= now).map((entry) => entry.eventId));
    const retained = (prior?.resolvedEvents ?? []).filter((event) => {
      if (switchAtMs !== null) return event.centerTimestampMs < switchAtMs;
      const begun = knees.has(event.eventId) || event.phases && event.phases.prepareStartMs <= now && now < event.phases.recoveryEndMs;
      const sameMode = prior.selectedVariant?.mode === canonical.selectedVariant.mode && prior.selectedVariant?.rulesetId === canonical.selectedVariant.rulesetId;
      return begun || sameMode && (event.centerTimestampMs <= now || judged.has(event.eventId) || active.has(event.eventId));
    });
    if (canonical === base && !retained.some((event) => event.type === "knee_drop_left" || event.type === "knee_drop_right")) { this.preparedKneeContent = null; return base; }
    const incoming = canonical.resolvedEvents.filter((event) => event.variantId === canonical.selectedVariant.variantId && event.chartId === canonical.selectedVariant.chartId && (switchAtMs === null || event.centerTimestampMs >= switchAtMs));
    const fresh = this.bindKneeRuntimeContent({ ...canonical, resolvedEvents: incoming }, this.sessionInputKind, retained);
    if (fresh === null) throw new Error("Genuine committed calibration is required to bind future knee actions");
    // Live retiming (tuning page): a strike whose new ring arrival is already past keeps its old timing; later strikes take the new values.
    const earlier = new Map(switchAtMs !== null ? [] : (prior?.resolvedEvents ?? []).filter((event) => event.kneeHandSequence && event.variantId === canonical.selectedVariant.variantId && event.phases.holdStartMs > now).map((event) => [event.eventId, event]));
    const keep = (event) => event.kneeHandSequence && event.phases.holdStartMs <= now && earlier.get(event.eventId) || event;
    const bound = fresh.resolvedEvents.some((event) => keep(event) !== event) ? Object.freeze({ ...fresh, resolvedEvents: Object.freeze(fresh.resolvedEvents.map(keep)) }) : fresh;
    this.preparedKneeContent = { graph, base, canonical, bound, inputKind: this.sessionInputKind };
    return bound;
  }

  constructor() {
    super();
    this.instanceId = this.getAttribute("instance-id") || `aero-game-${++instanceSequence}`;
    /** Injectable before connection for deterministic integration tests. */
    this.serviceGraphFactory = createAeroGameServiceGraph;
    this.rootXrGate = createXrContentWorkGate();
    this.graph = null;
    this.webcamCalibrationCaptureEnabled = true;
    this.bridge = null;
    this.connectedGeneration = 0;
    this.lifecycle = "disconnected";
    this.eventSequence = 0;
    this.configuration = Object.freeze({});
    /** Active theme kit gameplay colours + VR floor; kept across reconnects, applied to every new renderer. */
    this.themeKitSettings = themeKitGameplay(null);
    this.activeAbort = new AbortController();
    this.resizeObserver = null;
    this.unsubscribe = [];
    this.frameTimer = 0;
    this.frameLoop = null;
    /** Gameplay input for the current run: the webcam, or VR controllers (camera-free Play). @type {"camera"|"xr"} */
    this.sessionInputKind = "camera";
    /** @type {""|null|{lines:string[],emphasis?:string}} */
    this.xrHudKey = "";
    this.hostedXrHudVisible = true;
    /** @type {string|null} */
    this.xrLoadingLabel = null;
    /** VR presentation (slice 1): the XR session drives display frames instead of window rAF. @type {{generation:number,body:ReturnType<typeof createXrCalibration>,mode:"flow"|"boxing"|null,calibration:ReturnType<typeof createXrCalibration>,recentred:boolean,automaticFeedback:boolean,playCalibrationId:string|null,playCalibrationSeq:number,hostedStart?:boolean,estimatedBody?:boolean,tposeSinceMs:number|null,lostSinceMs:number|null,pausePressed:boolean,resumePressed:boolean,stickPressed:boolean,recalibrate:boolean,menuSinceMs:number|null,exiting:boolean,fadeInFromMs:number|null}|null} */
    this.xrPresentation = null;
    /** @type {{app:any,camera:any,parent?:any,removeVisibility?:()=>void}|null} Host scene while playing inside a VR menu's session (playInHostedVr). */
    this.hostedVr = null;
    this.hostedPlayEnding = false; /** @type {Promise<void>|null} */ this.hostedPlayEndPromise = null; /** @type {object|null} */ this.hostedPlayEndOwner = null;
    /** @type {string|null} */ this.hostedPlayEndReason = null; /** @type {number|null} */ this.hostedCompletedAtMs = null;
    this.hostedCompletion = null; this.hostedContinuationFeedback = null;
    /** Flat hosted run (playInHosted without XR): the host scene and the purpose. @type {{app:any,camera:any,parent?:any,purpose:"play"|"visual_test"}|null} */
    this.hostedFlat = null;
    /** The last hosted VR calibration (T-pose body, mode) kept for the next song in the same host XR session (m5ix.20). @type {{session:unknown,body:any,mode:any,seq:number}|null} */
    this.hostedVrCalibration = null;
    /** sessionGeneration when the current hosted run attached; its song ends only once a newer session started. */
    this.hostedAttachSessionGeneration = -1;
    /** Latest controller frame while presenting (slice 2). @type {{frame:NonNullable<ReturnType<typeof xrEquipmentFrame>>,renderPoses:ReadonlyArray<unknown>,scored?:boolean}|null} */
    this.xrEquipment = null;
    /** @type {HTMLButtonElement|null} */
    this.vrButton = null;
    /** @type {HTMLButtonElement|null} */
    this.vrPlayButton = null;
    this.visibilityGeneration = 0;
    this.audioSyncPending = false;
    this.latestPoseTimestampMs = -1;
    this.lastFreshPoseAtMs = -Infinity;
    this.lastInputAdvanceAtMs = -Infinity;
    this.lastContentSyncAtMs = -Infinity;
    this.cadenceStartedAtMs = 0;
    this.cadenceLatestFrameAtMs = 0;
    this.displayFrameCount = 0;
    this.freshPoseConsumptionCount = 0;
    this.inputAdvanceCount = 0;
    // Child-local opt-in Play diagnostics; never included in public cadence or snapshots.
    this.privatePlayEquipmentCounters = null;
    this.presenterCommitCount = 0;
    this.presentersHeld = false;
    this.runtimeUiCommitCount = 0;
    this.runtimeUiSignature = "";
    this.contentPresenterSignature = "";
    this.renderEventSource = null;
    this.renderEventIndex = null;
    this.renderPresentationConfig = null;
    this.renderSpawnDistanceWorldUnits = null;
    this.desiredGameSetup = getGameSetupSnapshot();
    this.activeSessionSetup = null;
    this.activeGameplayConfiguration = null; this.preparedKneeContent = null;
    this.authoredTransitionSelection = null;
    this.preparedAuthoredTransitions = null;
    this.authoredEquipmentFrameKey = null;
    this.presentedAuthoredTransitions = null;
    this.presentedTransitionTheme = null;
    /** @type {ReturnType<typeof createPlayMovementRecorder> | null} */
    this.playMovementRecorder = null;
    this.playMovementRecordingSessionGeneration = -1;
    /** Capture Data (m5ix.17): the VR run being recorded, and where finished captures go. @type {ReturnType<typeof createXrCaptureRecorder> | null} */
    this.xrCapture = null;
    /** Signed-in athletes' captures upload in idle time unless they opted out (src/capture-upload.js). */
    this.captureSink = createCaptureSink({ isBusy: () => this.captureBusy() });
    /** @type {ReturnType<typeof createXrCaptureRecorder> | null} */
    this.lastXrCapture = null;
    this.xrCaptureSessionGeneration = -1;
    /** @type {number|null} */
    this.playMovementStartedAtMs = null;
    /** @type {{grips:unknown,hands:unknown}|null} */
    this.xrRawInput = null;
    /** Athlete score (plan 2026-12-01-athlete-score, slice 3a): where ratings live (guest: sessionStorage; slice 4 swaps in the account), the adaptive run of the current Play song, and the last finished song. */
    this.athleteRatingStore = createGuestAthleteRatingStore();
    /** Live radio runs: last station position, and whether a partial run's minutes were posted. */
    this.liveStation = null;
    this.livePartialPosted = false;
    this.athleteDifficulty = effectiveAthleteDifficulty(null);
    /** @type {ReturnType<typeof createAdaptiveSongRun> | null} */
    this.adaptiveRun = null;
    /** @type {ReturnType<typeof createAdaptiveSongRun> | null} */
    this.adaptiveLastRun = null;
    /** @type {ReturnType<typeof recordAdaptiveSong> | null} */
    this.lastAthleteResult = null;
    /** True after a live chart swap: the loaded content is spliced and must be reloaded before another run. */
    this.adaptiveContentDirty = false;
    /** @type {ReturnType<typeof planAdaptiveSong> | null} */
    this.adaptivePrepared = null;
    /** Test hook for review runners (never in the UI): a library packageId that Play uses as-is, without adaptive difficulty. @type {string|null} */
    this.forcedDifficultyPackageId = null;
    /** Athlete score dev mode (slice 4b): admin/dev accounts only. The host sets it from /v1/me devMode with setDevMode; `?dev=1` works only on a dev build or a local host. */
    this.devModeEnabled = devModeFromUrl(globalThis.location, import.meta.env?.DEV === true);
    /** @type {HTMLElement | null} */
    this.athleteDevOverlay = null;
    this.athleteDevOverlayAtMs = 0; this.athleteDevOverlayKey = ""; this.xrDevPanelKey = "";
    /** @type {string | null} */
    this.adaptiveNote = null;
    /** @type {{postPlay:(event: Readonly<Record<string, unknown>>)=>Promise<unknown>} | null} */
    this.athleteApi = null;
    /** @type {string | (() => string | undefined) | undefined} */
    this.athleteRegion = undefined;
    this.athleteWeightKg = undefined;
    /** @type {ReturnType<typeof songPlayEvent>} */
    this.lastAthletePlayEvent = null;
    /** @type {(() => void) | null} */
    this.playMovementUnsubscribe = null;
    this.playMovementCameraSurface = null;
    /** @type {ReturnType<typeof createFrameSplineEquipmentProjector> | null} */
    this.scoringFrameEquipmentProjector = null;
    this.gameSetupDrafts = new Map();
    this.privatePerformance = createPrivatePerformanceRecorder();
    this.privatePerformance.reset("rolling", performance.now());
    this.activeCvSource = null;
    this.privateCameraPresentation = null;
    /** @type {HTMLVideoElement | null} */
    this.mediaElement = null;
    this.lastCameraIdentity = "";
    this.browsedMaps = new Map();
    this.beatSaverView = emptyBeatSaverView();
    this.libraryView = Object.freeze({ collections: Object.freeze([]), selectedCollectionId: null, selectedPackageId: null, storage: null });
    this.bulkReimport = Object.freeze({ state: "idle", completed: 0, total: 0, reimported: 0, skipped: 0, failed: 0, message: "" });
    this.bulkReimportTask = null;
    this.bulkReimportCancelled = false;
    this.librarySelectionGeneration = 0;
    this.librarySelectionTail = Promise.resolve(null);
    this.desiredLibrarySelection = null;
    this.lastBoxingRecipeId = firstUseBoxingRecipeId;
    this.lastGameplayRulesetId = gameplayRulesetIds.flow;
    this.leaseParticipant = null;
    this.unregisterLease = null;
    this.fullscreenPending = false;
    this.fullscreenError = null;
    this.container = containerSnapshot(0, 0, 1, true, false);
    this.lastError = null;
    this.importAcquisitionSnapshot = null;
    this.menuOpen = false;
    this.menuPauseArmed = false;
    this.menuDisposition = "none";
    this.menuTransitionGeneration = 0;
    this.menuPauseTail = Promise.resolve();
    this.terminalServiceTail = Promise.resolve();
    this.terminalReconciledSessionGeneration = -1;
    this.menuStarting = false;
    this.sessionStartRequested = false;
    this.sessionGeneration = 0;
    // 0.0.63 C3 (2m10): per-hand glove-rotation tracker. Reset whenever the
    // session generation advances so an eased rotation never bleeds across a
    // session/mode change.
    this.gloveRotationTracker = createGloveRotationTracker();
    this.sessionActionGeneration = 0;
    this.sessionActionIntentOrdinal = 0;
    this.visualTestTransportArmedOrdinal = -1;
    this.pendingSessionActionOrdinal = 0;
    this.pendingSessionAction = "";
    this.activeSessionAction = "";
    this.audioSyncTail = Promise.resolve();
    this.lifecycleIntentGeneration = 0;
    this.lifecycleIntentActiveGeneration = 0;
    this.lifecycleIntentTail = Promise.resolve(null);
    this.transportIntentTail = Promise.resolve();
    this.desiredTransportSeekMs = null;
    this.transportSeekQueued = false;
    this.environmentMode = "aero";
    this.cameraCompositeMode = null;
    this.selectedEnvironmentId = defaultEnvironmentAssetId;
    this.environmentConfigs = new Map();
    this.environmentControlsCollapsed = false;
    this.environmentPickerRequest = null;
    this.environmentStatus = "";
    this.environmentLoadState = "idle";
    this.environmentLoadGeneration = 0;
    this.environmentObservedLoadPromise = null;
    this.environmentObservedLoadId = null;
    this.environmentLoadNeedsReconcile = false;
    this.musicPrerequisite = "";
    this.pendingLibrarySelection = null;
    this.menuFocusRestore = null;
    this.previewView = emptyPreviewView();
    this.previewGeneration = 0;
    this.previewTimer = 0;
    this.previewObjectUrl = null;
    this.previewListeners = null;
    /** @type {Map<number, string>} */
    this.debugCameraControlPointers = new Map();
    this.debugCameraSpeedMode = "normal";
    this.debugCameraUiSignature = "";
    this.debugCameraPosePickerRequest = null;
    this.testPresentationConfig = defaultTestPresentationConfig;
    this.testPresentationPickerRequest = null;
    this.testPresentationPickerGeneration = 0;
    this.testPresentationPickerToken = null;
    this.testPresentationAuthoringEnabled = false;
    this.testPresentationStatus = "";
    // Private session-level equipment authoring state. Grouped Test controls
    // atomically validate each accepted field change and render it immediately;
    // reconnect/teardown restores the baked defaults and preview-off state.
    this.equipmentConfig = validateEquipmentConfig(equipmentConfigDefaults);
    this.equipmentConfigDraft = this.equipmentConfig;
    this.equipmentConfigIdentity = null;
    this.equipmentConfigIdentityGeneration = 0;
    this.equipmentConfigCommitTail = Promise.resolve(false);
    this.equipmentConfigStatus = "";
    this.kneePadRotationTuning = DEFAULT_KNEE_PAD_ROTATIONS;
    this.visualTestInteractionEpoch = 0;
    this.visualTestInteractionActivationMs = null;
    this.visualTestEvidenceFrameSequence = 0;
    this.visualTestEvidenceTimestampMs = -1;
    this.currentEquipmentPoses = Object.freeze([]);
    // Last valid (length-2) equipment poses, held to bridge pre-freeze
    // low-confidence/no-frame windows so active play never drops to zero poses.
    this.lastValidEquipmentPoses = Object.freeze([]);
    // Per-hand last-known shoulder pivot (anchor space) for shoulder-based Flow
    // rotation; held when a shoulder drops, reset on a new calibration generation.
    this.lastKnownShoulderPivot = { left: null, right: null };
    this.lastKnownShoulderCalibrationId = null;
    // B2.4: DOM-only UI scale (persisted). Scales menus/panels/HUD for the
    // glasses-off distance test; never scales the 3D renderer canvas.
    this.uiScale = this.loadUiScale();
    this.cameraPoses = this.loadCameraPoses();
    // Tracks whether the input service's mid-game T-pose recalibration gesture is
    // disabled (active gameplay). Driven from the session state each frame.
    this.midGameRecalibrationDisabled = false;
    this.testEquipmentVisible = true;
    this.testWebcamFps = 0;
    this.testWebcamSampler = createTestWebcamSampler();
    this.testAutomaticFeedbackEnabled = true;
    this.testEquipmentMouseHand = "right";
    this.testEquipmentPointerPosition = null;
    this.testEquipmentTouchPointerId = null;
    this.boundTestEquipmentPointerDown = (event) => this.handleTestEquipmentPointerDown(event);
    this.boundTestEquipmentPointerMove = (event) => this.handleTestEquipmentPointerMove(event);
    this.boundTestEquipmentPointerRelease = (event) => this.handleTestEquipmentPointerRelease(event);
    this.boundTestPresentationFile = (event) => { void this.handleTestPresentationFile(event); };
    this.recordedTestPrepared = null;
    this.recordedTestPlayback = null;
    this.recordedTestLoadAbort = null;
    this.recordedTestAdvancePending = null;
    this.abDownloadPending = false;
    this.recordedTestFrame = null;
    this.recordedTestStatus = "";
    this.recordedTestPickerRequest = null;
    this.recordedTestAudioPending = false;
    this.boundRecordedTestFile = event => { void this.handleRecordedTestFile(event); };
    this.boundVisibility = () => { if (document.hidden) { this.resetTestEquipmentAuthoringState({ render:false }); this.detachPrivateCameraPresentation(); this.invalidateTestPresentationPicker(); this.testPresentationAuthoringEnabled=false; } void this.applyVisibility(); };
    this.boundFullscreen = () => { this.fullscreenPending = false; this.fullscreenError = null; this.measureContainer(); this.publish("fullscreen_changed"); };
    this.boundUiIntent = (event) => this.handleUiIntent(event);
    this.boundFpsCounterClick = () => this.toggleFpsCounter();
    // Diagnostic FPS overlay: independent requestAnimationFrame sampler. A
    // rolling window of frame timestamps is averaged for the display value and
    // the DOM text is throttled to a 500ms cadence to avoid layout thrash.
    this.fpsCounterVisible = true;
    this.fpsSampleTimestamps = [];
    this.fpsLastSampleAtMs = -Infinity;
    this.fpsLastDomCommitAtMs = -Infinity;
    this.fpsDisplaying = false;
    this.boundFpsSample = (now) => this.sampleFpsCounter(now);
    this.boundLocalZip = (event) => { void this.handleLocalZip(event); };
    this.boundCameraPoseFile = (event) => { void this.handleDebugCameraPoseFile(event); };
    this.boundEnvironmentConfigFile = (event) => { void this.handleEnvironmentConfigFile(event); };
    this.boundEnvironmentContextRestored = (event) => this.handleEnvironmentContextRestored(event);
    this.boundInteractionClick = (event) => { void this.handleInteractionClick(event); };
    this.boundInteractionInput = (event) => this.handleInteractionInput(event);
    this.boundInteractionBlur = (event) => this.handleInteractionBlur(event);
    this.boundInteractionKeydown = (event) => this.handleInteractionKeydown(event);
    this.boundDebugCameraPointerDown = (event) => this.handleDebugCameraPointerDown(event);
    this.boundDebugCameraPointerRelease = (event) => this.handleDebugCameraPointerRelease(event);
    this.bottomUiNearBottom = false;
    this.bottomUiTouchActive = false;
    this.boundBottomUiPointer = (event) => this.handleBottomUiPointer(event);
    this.boundBottomUiPointerDown = (event) => this.handleBottomUiPointerDown(event);
    this.boundBottomUiPointerRelease = (event) => this.handleBottomUiPointerRelease(event);
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = template();
    this.installGameSetupControls();
    this.localZipPicker = document.createElement("input"); this.localZipPicker.type = "file"; this.localZipPicker.accept = ".zip,application/zip"; this.localZipPicker.hidden = true; root.prepend(this.localZipPicker);
    this.cameraPosePicker = document.createElement("input"); this.cameraPosePicker.type = "file"; this.cameraPosePicker.accept = ".json,application/json"; this.cameraPosePicker.hidden = true; this.cameraPosePicker.dataset.role = "debug-camera-pose-picker"; root.prepend(this.cameraPosePicker);
    this.environmentConfigPicker = document.createElement("input"); this.environmentConfigPicker.type = "file"; this.environmentConfigPicker.accept = ".json,application/json"; this.environmentConfigPicker.hidden = true; this.environmentConfigPicker.dataset.role = "environment-config-picker"; root.prepend(this.environmentConfigPicker);
    this.testPresentationPicker = document.createElement("input"); this.testPresentationPicker.type = "file"; this.testPresentationPicker.accept = ".json,application/json"; this.testPresentationPicker.hidden = true; this.testPresentationPicker.dataset.role = "test-presentation-config-picker"; root.prepend(this.testPresentationPicker);
  }

  connectedCallback() {
    if (this.lifecycle === "connected") return;
    this.applyUiScale();
    this.instanceId = this.getAttribute("instance-id") || this.instanceId;
    this.connectedGeneration += 1;
    this.lifecycle = "connected";
    this.activeAbort = new AbortController(); this.audioSyncPending = false;
    this.memorySongFamilies = new Map(); this.activeMemorySongFamily = null;
    this.latestPoseTimestampMs = -1; this.lastFreshPoseAtMs = -Infinity; this.lastInputAdvanceAtMs = -Infinity; this.lastContentSyncAtMs = -Infinity; this.runtimeUiSignature = ""; this.contentPresenterSignature = ""; this.desiredGameSetup=getGameSetupSnapshot(); this.activeSessionSetup=null; this.activeGameplayConfiguration=null;this.preparedKneeContent=null; this.endPlayMovementRecording("stopped", true); this.playMovementRecorder=null; this.playMovementRecordingSessionGeneration=-1; this.playMovementCameraSurface=null; this.lastAppliedScaleId=null; this.gameSetupDrafts.clear();
    this.menuOpen = true; this.menuPauseArmed = false; this.menuDisposition = "none"; this.menuTransitionGeneration += 1; this.menuPauseTail = Promise.resolve(); this.terminalServiceTail = Promise.resolve(); this.terminalReconciledSessionGeneration = -1; this.menuStarting = false; this.sessionStartRequested = false; this.sessionGeneration += 1; this.sessionActionGeneration += 1; this.sessionActionIntentOrdinal = 0; this.pendingSessionActionOrdinal = 0; this.pendingSessionAction = ""; this.activeSessionAction = ""; this.audioSyncTail = Promise.resolve(); this.lifecycleIntentGeneration += 1; this.lifecycleIntentActiveGeneration = 0; this.lifecycleIntentTail = Promise.resolve(null); this.transportIntentTail = Promise.resolve(); this.desiredTransportSeekMs = null; this.transportSeekQueued = false; this.environmentMode = "aero"; this.cameraCompositeMode = null; this.selectedEnvironmentId = defaultEnvironmentAssetId; this.environmentConfigs = new Map(environmentAssetCatalog.map((entry) => [entry.descriptor.id, entry.defaultConfig])); this.environmentControlsCollapsed = false; this.environmentPickerRequest = null; this.environmentStatus = ""; this.environmentLoadState = "idle"; this.resetEnvironmentLoadObservation(); this.environmentConfigInput().value = ""; this.musicPrerequisite = ""; this.pendingLibrarySelection = null; this.menuFocusRestore = null; this.debugCameraControlPointers.clear(); this.debugCameraSpeedMode = "normal"; this.debugCameraUiSignature = ""; this.debugCameraPosePickerRequest = null; this.cameraPoseInput().value = ""; this.testPresentationConfig = defaultTestPresentationConfig; this.invalidateTestPresentationPicker(); this.testPresentationAuthoringEnabled = false; this.testPresentationStatus = ""; this.equipmentConfig = validateEquipmentConfig(equipmentConfigDefaults); this.equipmentConfigDraft = this.equipmentConfig; this.equipmentConfigStatus = ""; this.kneePadRotationTuning = DEFAULT_KNEE_PAD_ROTATIONS; this.testEquipmentVisible = true; this.testAutomaticFeedbackEnabled = true; this.testEquipmentMouseHand = "right"; this.testEquipmentPointerPosition = null; this.testEquipmentTouchPointerId = null;
    this.equipmentConfigIdentity = null; this.equipmentConfigIdentityGeneration += 1; this.equipmentConfigCommitTail = Promise.resolve(false); this.visualTestInteractionEpoch = 0; this.visualTestInteractionActivationMs = null; this.visualTestEvidenceFrameSequence = 0; this.visualTestEvidenceTimestampMs = -1; this.currentEquipmentPoses = Object.freeze([]); this.lastValidEquipmentPoses = Object.freeze([]);
    this.stopPreview({ render: false });
    this.browsedMaps.clear(); this.beatSaverView = emptyBeatSaverView(); this.libraryView = Object.freeze({ collections: Object.freeze([]), selectedCollectionId: null, selectedPackageId: null, storage: null });
    this.bulkReimport = Object.freeze({ state: "idle", completed: 0, total: 0, reimported: 0, skipped: 0, failed: 0, message: "" }); this.bulkReimportTask = null; this.bulkReimportCancelled = false;
    this.librarySelectionGeneration += 1; this.librarySelectionTail = Promise.resolve(null); this.desiredLibrarySelection = null;
    try {
      this.assertPrivateEnvironmentAsset();
      this.graph = this.serviceGraphFactory({ instanceId: this.instanceId,
        beforeContentWork: (signal) => this.rootXrGate.wait(signal),
        reprojectEquipmentPose: (pose) => this.scoringFrameEquipmentProjector
          ? this.scoringFrameEquipmentProjector(pose)
          : reprojectSplineEquipmentPose(pose, this.equipmentConfig,
            this.splineProjectionVisualTest ? { left: null, right: null } : this.lastKnownShoulderPivot)
      });
      const graph = this.graph; const generation = this.connectedGeneration;
      graph.input.setCalibrationCaptureEnabled(this.webcamCalibrationCaptureEnabled);
      if (typeof graph.renderer.setDebugCameraAuthoringInputEnabled === "function") graph.renderer.setDebugCameraAuthoringInputEnabled(true);
      if (typeof graph.renderer.setTestPresentationConfig === "function") graph.renderer.setTestPresentationConfig(this.testPresentationConfig);
      applyThemeKitGameplay(graph.renderer, this.themeKitSettings);
      this.applyGameSetup(graph,this.desiredGameSetup);
       this.syncKneeCalibrationRequirement(graph);
      graph.audio.setMix(getAudioMixSnapshot());
      this.unsubscribe.push(subscribeAudioMix((mix) => { if (!this.isCurrent(generation, graph)) return; graph.audio.setMix(mix); this.renderVisualTestTransport(); }, false));
      this.unsubscribe.push(subscribeGameSetup((setup) => { if (!this.isCurrent(generation, graph)) return;void this.enqueueLifecycleIntent("game-setup-sync",async(owner)=>{if(!this.isLifecycleIntentOwner(owner))return null;const prior=this.desiredGameSetup;this.desiredGameSetup=setup;if(this.recordedTestPrepared){this.renderGameSetupControls();return null;}this.syncKneeCalibrationRequirement(graph);this.extendSelectedScoringClock(setup);if(prior.guardSpacing!==setup.guardSpacing||prior.uppercutOppositeLane!==setup.uppercutOppositeLane||prior.anyOppositeLane!==setup.anyOppositeLane)await this.reprocessSelectedBoxing(setup,owner);const state=graph.gameplay.getSnapshot().session?.state;if(!graph.gameplay.getSnapshot().session?.packageId||["idle","stopped","completed"].includes(state))this.applyGameSetup(graph,setup);if(prior.guidanceBandMode!==setup.guidanceBandMode)this.renderGuidanceModeFrame(setup);this.renderGameSetupControls();this.renderColliderVolumeControls();if(prior.renderScale!==setup.renderScale)this.measureContainer();this.renderGameplay(graph);return null;}).catch((error)=>this.handleError(error)); }, false));
      this.renderGameSetupControls();
      this.attachStableSurfaces();
      this.bindGraph();
      this.bindLease();
      this.bindHostLifecycle();
      this.attachFpsCounter();
      this.mountVrButton(generation, graph);
      this.createBridge();
      this.measureContainer();
      this.renderPresenters();
      queueMicrotask(() => { if (this.isConnected && this.menuOpen) this.menuButtonElement()?.focus(); });
      this.publish("ready");
      // The standalone drawer starts open. Its Library may be below the fold;
      // the hosted game instead requests the list from its Library route.
      const library = this.shadowRoot?.querySelector("aero-content-library");
      if (library && !this.hasAttribute("data-host-library") && typeof IntersectionObserver === "function") {
        this.libraryObserver = new IntersectionObserver((entries) => {
          if (this.isCurrent(generation, graph) && entries.some((entry) => entry.isIntersecting)) void this.ensureLibraryListed();
        });
        this.libraryObserver.observe(library);
      }
    } catch (error) {
      this.handleError(error);
      this.teardown("error");
    }
  }

  disconnectedCallback() { this.teardown("disconnected"); }

  assertPrivateEnvironmentAsset() {
    if (environmentAssetCatalog.length !== 8 || !this.environmentEntry()) throw new Error("Private environment catalog drifted");
  }

  environmentEntry(id = this.selectedEnvironmentId) { return environmentAssetCatalog.find((entry) => entry.descriptor.id === id) ?? null; }
  environmentConfig(id = this.selectedEnvironmentId) { const entry = this.environmentEntry(id); if (!entry) throw new Error("Environment selection is unavailable"); return this.environmentConfigs.get(id) ?? entry.defaultConfig; }

  /** Configure plain host-owned options without starting media. */
  configure(options = {}) {
    this.assertConnected();
    this.configuration = safeData(options, 0, 64);
    const theme = dataValue(this.configuration, "theme");
    if (theme !== undefined) this.setTheme(theme);
    const themeKit = dataValue(this.configuration, "themeKit");
    if (themeKit !== undefined) this.setThemeKit(themeKit);
    this.publish("capabilities_changed");
    return this.getSnapshot();
  }

  /** Direct-embed-only stream injection; stream never enters snapshots or iframe messages. */
  injectCameraStream(stream, options = {}) {
    this.assertConnected();
    if (!(stream instanceof MediaStream)) throw new TypeError("injectCameraStream requires a MediaStream");
    const source = createLiveCameraSourceDescriptor({ sourceId: boundedString(dataValue(options, "sourceId"), "host-camera"), mirrored: dataValue(options, "mirrored") !== false });
    this.graph.video.injectCameraStream(stream, { source, ownership: "host-owned" });
    this.attachRetainedCamera();
    return this.getSnapshot();
  }

  /** Full next-run choices; no preference store or mid-run evidence rewrite. */
  getWorkoutModifiersSnapshot() {
    const state = this.graph?.gameplay.getSnapshot().session.state;
    const locked = Boolean(this.menuStarting || this.pendingSessionAction || this.sessionStartRequested && !["idle", "stopped", "completed"].includes(state) || ["countdown", "playing", "paused_manual", "paused_tracking"].includes(state));
    return Object.freeze({ ...(this.workoutModifiers ?? defaultWorkoutModifiers), locked });
  }

  /** Replace all six choices atomically between runs; omissions restore defaults. @param {unknown} value */
  async setWorkoutModifiers(value) {
    this.assertConnected();
    if (this.getWorkoutModifiersSnapshot().locked) throw new Error("Workout modifiers are locked until the run ends");
    const next = normalizeWorkoutModifiers(value);
    this.invalidatePendingSessionStart();
    return this.enqueueLifecycleIntent("workout-modifiers", async (owner) => {
      if (!this.isLifecycleIntentOwner(owner)) return this.getWorkoutModifiersSnapshot();
      if (this.getWorkoutModifiersSnapshot().locked) throw new Error("Workout modifiers are locked until the run ends");
      if (next.oneHanded !== null && typeof owner.graph.input.setActiveHand !== "function") throw new Error("Chosen-hand input support is unavailable");
      if (next.speed !== 1 && typeof owner.graph.audio.setPlaybackRate !== "function") throw new Error("Playback speed support is unavailable");
      const before = this.workoutModifiers ?? defaultWorkoutModifiers;
      if (before.seated !== next.seated && typeof owner.graph.input.resetCalibration !== "function") throw new Error("Seated calibration support is unavailable");
      const content = owner.graph.content.getSnapshot(), selected = content.selectedVariant;
      // Native original-pitch support may refuse a non-1x rate before any selection.
      if (typeof owner.graph.audio.setPlaybackRate === "function") owner.graph.audio.setPlaybackRate(next.speed);
      try {
        if (selected) {
          this.syncContentPlayback();
          await owner.graph.content.selectVariant(selected.provenance?.baseVariantId ?? selected.variantId, { modifierIds: [...(selected.provenance?.requestedModifierIds ?? []).filter(id => !workoutRuntimeModifierIds.includes(id)), ...workoutModifierIds(next, selected.mode)].sort() });
          if (!this.isLifecycleIntentOwner(owner)) return this.getWorkoutModifiersSnapshot();
        }
      } catch (error) {
        if (this.isLifecycleIntentOwner(owner) && typeof owner.graph.audio.setPlaybackRate === "function") owner.graph.audio.setPlaybackRate(before.speed);
        throw error;
      }
      this.workoutModifiers = next;
      this.preparedKneeContent = null;
      this.preparedAuthoredTransitions = null;
      this.authoredEquipmentFrameKey = null;
      this.syncAuthoredTransitionPresentation(null);
      this.renderGameSetupControls();
      if (typeof owner.graph.input.setActiveHand === "function") owner.graph.input.setActiveHand(next.oneHanded);
      if (before.seated !== next.seated) owner.graph.input.resetCalibration("explicit_reset");
      if ((before.oneHanded !== next.oneHanded || before.seated !== next.seated) && this.xrPresentation) { this.xrPresentation.playCalibrationId = null; this.xrPresentation.keptCalibration = false; this.xrPresentation.tposeSinceMs = null; }
      if (selected) this.configureGameplayFromContent(false);
      return this.getWorkoutModifiersSnapshot();
    });
  }

  async start() { return this.startSession("play", { requireDownloaded: false }); }

  /** Internal radio entry, no UI (4cfzk.6.3): the next Play start joins the song at this position. @param {number|null} songPositionMs */
  [LIVE_ENTRY](songPositionMs) {
    if (songPositionMs !== null && !(Number.isFinite(songPositionMs) && songPositionMs >= 0)) throw new TypeError("Live entry position is invalid");
    this.armedLiveEntryMs = songPositionMs;
  }

  /** Internal radio slot, no UI (4cfzk.6.5): the next Play start reports its song as this slot.
   * @param {import('./live-entry.js').RadioSlot|null} slot */
  [RADIO_SLOT](slot) { this.armedRadioSlot = slot; }

  /** Serialize every content/selection/action intent in physical user order. The active token—not merely connection liveness—owns every continuation commit. */
  enqueueLifecycleIntent(kind, operation) {
    this.assertConnected();
    const generation = ++this.lifecycleIntentGeneration; const connectionGeneration = this.connectedGeneration; const graph = this.graph;
    const owner = Object.freeze({ generation, connectionGeneration, graph, kind });
    const previous = this.lifecycleIntentTail;
    const result = previous.catch(() => null).then(async () => {
      if (!this.isCurrent(connectionGeneration, graph)) return this.getSnapshot();
      this.lifecycleIntentActiveGeneration = generation;
      // A queued Test is now preparing; the owner transition need not emit a CV update.
      if (kind === "session-test" && typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true && this.pendingSessionAction === "test") this.renderRuntimePresentation();
      try { return await operation(owner); }
      finally { if (this.lifecycleIntentActiveGeneration === generation) this.lifecycleIntentActiveGeneration = 0; }
    });
    this.lifecycleIntentTail = result.catch(() => null);
    return result;
  }

  /** Import acquisition precedes authoring; its failures must not leave the authoring idle/queued status on screen. */
  enqueueImportIntent(kind, operation) {
    return this.enqueueLifecycleIntent(kind, async (owner) => {
      this.importAcquisitionSnapshot = Object.freeze({ ...owner.graph.authoring.getSnapshot(), jobId: `acquisition-${owner.generation}`, state: "acquiring", progress: 0, errorCode: null, errorMessage: null, result: null });
      this.lastError = null;
      this.renderPresenters();
      try {
        const result = await operation(owner);
        if (this.isLifecycleIntentOwner(owner)) { this.importAcquisitionSnapshot = null; this.renderPresenters(); }
        return result;
      } catch (error) {
        if (this.isLifecycleIntentOwner(owner)) {
          this.importAcquisitionSnapshot = Object.freeze({ ...this.importProgressSnapshot(), state: "failed", progress: 1, errorCode: errorCode(error, "assembly_error"), errorMessage: errorMessage(error), result: null });
          this.renderPresenters();
          this.emitGameEvent("import_changed", { snapshot: this.importProgressSnapshot() });
        }
        throw error;
      }
    });
  }

  importProgressSnapshot() { return this.importAcquisitionSnapshot ?? this.graph.authoring.getSnapshot(); }

  isLifecycleIntentOwner(owner) { return this.lifecycleIntentActiveGeneration === owner.generation && this.lifecycleIntentGeneration >= owner.generation && this.isCurrent(owner.connectionGeneration, owner.graph); }
  isActionIntentOwner(owner, sessionGeneration, actionGeneration) { return this.sessionActionGeneration === actionGeneration && this.isLifecycleIntentOwner(owner) && this.isSessionCurrent(sessionGeneration, owner.connectionGeneration, owner.graph); }

  async equipmentIdentityFor(config) {
    const input = canonicalEquipmentConfigIdentityInput(config);
    const value = await sha256Hex(input);
    return createEquipmentConfigIdentity({ schema:"aerobeat/equipment_config_identity", version:1, algorithm:"sha256", value });
  }

  async ensureEquipmentConfigIdentity(config = this.equipmentConfig) {
    if (config === this.equipmentConfig && this.equipmentConfigIdentity !== null) return this.equipmentConfigIdentity;
    const generation = ++this.equipmentConfigIdentityGeneration;
    const identity = await this.equipmentIdentityFor(config);
    if (generation !== this.equipmentConfigIdentityGeneration || config !== this.equipmentConfig) return this.ensureEquipmentConfigIdentity(this.equipmentConfig);
    this.equipmentConfigIdentity = identity;
    return identity;
  }

  invalidateVisualTestInteraction() {
    this.testWebcamSampler.reset();
    this.sampledTestEquipmentPreview = null;
    if (this.visualTestInteractionEpoch >= Number.MAX_SAFE_INTEGER) throw new Error("Visual Test interaction epoch exhausted");
    this.visualTestInteractionEpoch += 1;
    this.visualTestInteractionActivationMs = null;
    this.visualTestEvidenceFrameSequence = 0;
    this.visualTestEvidenceTimestampMs = -1;
    this.currentEquipmentPoses = Object.freeze([]);
    this.lastValidEquipmentPoses = Object.freeze([]);
    this.testEquipmentTouchPointerId = null;
  }

  /** Lifecycle only; entitlement remains the existing menu/API owner's responsibility. */
  authoredTransitionLocked() {
    const state = this.graph?.gameplay.getSnapshot().session.state;
    return Boolean(this.menuStarting || this.sessionStartRequested && !["idle", "stopped", "completed"].includes(state));
  }

  /** Read-only loaded capabilities and package-matching next-run selection. */
  getAuthoredTransitionSnapshot() {
    this.assertConnected();
    return authoredTransitionCapabilities(this.graph.content, this.authoredTransitionSelection, this.authoredTransitionLocked());
  }

  /**
   * A playlist's first song can reach Start on a sibling difficulty package of the one its Mix/360
   * selection named (the Preview's warmed copy or a difficulty re-select). Every match-or-ignore check
   * would then skip the authored plan and play plain Flow (rpop4). Rebind the selection to the loaded
   * sibling of the same song; a selection for a different song is left alone.
   */
  rebindAuthoredSelectionToLoadedSibling() {
    const selection = this.authoredTransitionSelection, loaded = this.graph?.content.getSnapshot().packageId;
    if (!selection || !loaded || selection.packageId === loaded || this.authoredTransitionLocked()) return;
    const sibling = (this.libraryView?.collections ?? []).some((collection) => collection.difficulties.some((entry) => entry.packageId === loaded) && collection.difficulties.some((entry) => entry.packageId === selection.packageId));
    if (!sibling) { console.warn(`[aerobeat] Mix/360 selection ${selection.packageId} does not match the loaded package ${loaded}; playing its plain chart`); return; }
    this.authoredTransitionSelection = Object.freeze({ ...selection, packageId: loaded });
    this.preparedAuthoredTransitions = null;
    this.authoredEquipmentFrameKey = null;
  }

  /** Explicit package-bound next-run selection; annotations alone never enable it. */
  async setAuthoredTransitionSelection(value) {
    const selection = normalizeAuthoredTransitionSelection(value);
    this.assertConnected();
    if (this.authoredTransitionLocked()) throw new Error("Authored transitions are locked until the run ends");
    return this.enqueueLifecycleIntent("authored-transition-select", async (owner) => {
      if (!this.isLifecycleIntentOwner(owner)) return this.authoredTransitionSelection;
      if (this.authoredTransitionLocked()) throw new Error("Authored transitions are locked until the run ends");
      this.authoredTransitionSelection = selection;
      this.preparedAuthoredTransitions = null;
      this.authoredEquipmentFrameKey = null;
      this.syncAuthoredTransitionPresentation(null);
      return selection;
    });
  }

  authoredTransitionsForContent() {
    const prepared = this.preparedAuthoredTransitions;
    if (!prepared || prepared.graph !== this.graph) return null;
    const content = this.graph.content.getSnapshot();
    return content.state === "ready" && content.packageId === prepared.packageId && content.generation === prepared.generation ? prepared : null;
  }

  /** Prospective native stream at exact audio time, before the cut frame is judged. */
  authoredSessionAt(session, songMs) {
    const prepared = this.authoredTransitionsForContent();
    if (!prepared) return session;
    const selected = authoredContentAt(prepared, songMs).selectedVariant;
    const heading = authoredTransitionStateAt(prepared.timeline, songMs).headingDegrees;
    const key = `${selected.mode}:${heading}`;
    if (key !== this.authoredEquipmentFrameKey) {
      this.authoredEquipmentFrameKey = key;
      this.lastValidEquipmentPoses = Object.freeze([]);
      this.currentEquipmentPoses = Object.freeze([]);
      this.xrEquipment = null;
    }
    return { ...session, rulesetId: selected.rulesetId, mode: selected.mode };
  }

  authoredXrCalibrationForFrame(mode, songMs) {
    const presentation = this.xrPresentation, prepared = this.authoredTransitionsForContent();
    if (!prepared) return presentation.calibration;
    if (presentation.mode !== mode) {
      presentation.mode = mode;
      presentation.calibration = xrModeCalibration(presentation.body, mode);
      this.graph.renderer.setXrRig(xrRendererRig(presentation.calibration));
    }
    const heading = authoredTransitionStateAt(prepared.timeline, songMs).headingDegrees;
    return authoredXrLaneState(presentation.calibration, heading).calibration;
  }

  syncAuthoredTransitionPresentation(prepared) {
    // The common HUD owns score/text, not the approved native V6 signs.
    // Hosted play uses the actual shared menu world; standalone uses its active kit.
    const worldId = (this.hostedVr ?? this.hostedFlat)?.theme?.id ?? this.themeKitSettings?.id;
    const theme = worldId === "winter-holidays" ? "winter" : worldId === "new-years" ? "newyear" : "aqua";
    if (prepared === this.presentedAuthoredTransitions && theme === this.presentedTransitionTheme) return;
    const renderer = this.graph.renderer;
    if (prepared && typeof renderer.setTransitionCueTimeline !== "function") throw new Error("Renderer does not support authored transition cues");
    renderer.setTransitionCueTimeline?.(prepared?.timeline.cues ?? [], { theme });
    this.presentedAuthoredTransitions = prepared;
    this.presentedTransitionTheme = theme;
  }

  configureAuthoredTransitionGameplay(prepared, purpose, setup) {
    if (!this.equipmentConfigIdentity) throw new Error("Authored transitions require the real equipment identity before Start");
    const graph = this.graph, scoring = graph.profiles.getActive("between_run_ruleset");
    if (prepared.modePlan && typeof graph.gameplay.configureAuthoredModePlan !== "function" || prepared.headingPlan && typeof graph.gameplay.configureAuthoredHeadingPlan !== "function") throw new Error("Gameplay runtime does not support the selected authored transition plans");
    const configure = (content) => ({ packageId: content.packageId, selectedVariant: content.selectedVariant, resolvedEvents: content.resolvedEvents, profileIdentity: scoring.identity, scoringSettings: scoring.settings, obstaclesEnabled: setup.obstaclesEnabled,
      ...(content.selectedVariant.mode === "flow" ? { flowColliderSettings: gameplayFlowColliderSettings(setup) } : { boxingColliderSettings: gameplayBoxingColliderSettings(setup) }) });
    const initialConfiguration = configure(prepared.initial);
    this.activeSessionSetup = setup;
    this.applyGameSetup(graph, setup);
    const previous = graph.gameplay.getSnapshot().session;
    if (!["idle", "calibrating", "completed"].includes(previous.state)) graph.gameplay.stop(Math.max(performance.now(), Number(previous.timestampMs ?? 0)));
    const options = purpose === "visual_test" ? VISUAL_TEST_CONTENT_OPTIONS : undefined;
    if (prepared.modePlan) graph.gameplay.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configure(prepared.flow), boxingConfiguration: configure(prepared.boxing), equipmentConfigIdentities: { flow: this.equipmentConfigIdentity, boxing: this.equipmentConfigIdentity } }, options);
    else graph.gameplay.configureContent(initialConfiguration, options);
    if (prepared.headingPlan) graph.gameplay.configureAuthoredHeadingPlan(prepared.headingPlan);
    this.activeGameplayConfiguration = initialConfiguration;
    for (const content of prepared.modePlan ? [prepared.flow, prepared.boxing] : [prepared.initial]) {
      const minimum = this.selectedScoringClockMinimum(content, setup);
      if (minimum !== undefined && ["ready", "playing", "paused", "stopped"].includes(graph.audio.getStatus().state) && graph.audio.getSource()?.id === `${prepared.packageId}:audio`) graph.audio.ensureMinimumDurationSeconds(minimum);
    }
  }

  /** Start or restart one exact purpose from song time zero. Every accepted call owns one serialized action ordinal and one fresh gameplay generation. @param {"play"|"visual_test"} purpose @param {{requireDownloaded?:boolean,transportAlreadySerialized?:boolean,input?:"camera"|"xr"}} [options] */
  async startSession(purpose, options = {}) {
    options.signal?.throwIfAborted();
    const wait = (operation) => options.signal ? abortablePreparation(operation, options.signal) : operation;
    const xrInput = purpose === "play" && options.input === "xr";
    const pointerMode = purpose === "play" && this.hostedFlat?.pointerMode;
    const webcamPlay = purpose === "play" && !xrInput && !pointerMode;
    this.assertConnected();
    if (purpose === "play") this.rebindAuthoredSelectionToLoadedSibling?.();
    if (this.authoredTransitionSelection?.packageId === this.graph.content.getSnapshot().packageId) {
      assertAuthoredTransitionInput(this.authoredTransitionSelection, xrInput);
      if (this.recordedTestPrepared) throw new Error("Recorded Test cannot replace an authored transition run");
    }
    if (!this.hostedVr && !this.hostedFlat) this.ensureOwnSurface();
    if (purpose !== "play" && purpose !== "visual_test") throw new TypeError("Session purpose is invalid");
    const liveEntryMs = purpose === "play" ? this.armedLiveEntryMs ?? null : null;
    this.armedLiveEntryMs = null;
    const radioSlot = purpose === "play" ? this.armedRadioSlot ?? null : null;
    this.armedRadioSlot = null;
    if (this.recordedTestPlayback) { this.recordedTestPlayback.pause(performance.now()); this.stopFrameLoop(); }
    if (this.recordedTestLoadAbort) { this.recordedTestLoadAbort.abort(); this.recordedTestLoadAbort = null; }
    if (purpose === "play" && this.recordedTestPrepared) await this.clearRecordedTest(false);
    if (purpose === "visual_test") { this.recordedTestPlayback?.dispose(); this.recordedTestPlayback = null; this.recordedTestAdvancePending = null; }
    const graph = this.graph; const connectionGeneration = this.connectedGeneration; const action = purpose === "visual_test" ? "test" : "start"; const actionGeneration = this.sessionActionGeneration; const actionIntentOrdinal = ++this.sessionActionIntentOrdinal;
    this.pendingSessionActionOrdinal = actionIntentOrdinal; this.pendingSessionAction = action; this.menuStarting = true; this.lastError = null; this.musicPrerequisite = ""; this.renderPresenters();
    // Athlete score: close the outgoing song, then (Play only) load the chart the controller starts on
    // and hold all its sibling charts. Its own intent, so a different start package is selected
    // exactly like a library selection before this session's generation is taken.
    this.finishAdaptiveSong("restart");
    // Set after the outgoing song posted under its own slot.
    this.radioSlot = radioSlot;
    this.radioCountPending = false;
    this.stationFollow = { episode: null, latencyMs: this.stationFollow?.latencyMs, seekDelayMs: this.stationFollow?.seekDelayMs, whole: liveEntryMs === null };
    this.songLeaderboard = purpose === "play" ? this.nextSongLeaderboard : null;
    this.nextSongLeaderboard = null;
    this.songAward = null;
    this.songPost = null;
    if (purpose === "play") this.lastAthleteResult = null;
    const difficulty = this.athleteDifficulty;
    let adaptivePrepareError = null;
    const authored = this.authoredTransitionSelection?.packageId === graph.content.getSnapshot().packageId ? this.authoredTransitionSelection : null;
    const packageAuto = (authored?.mode === "mixed" || authored?.mode === "boxing") && difficulty.mode === "automatic" && !this.forcedDifficultyPackageId;
    const adaptivePrepare = purpose === "play" && !this.recordedTestPrepared && (!authored || packageAuto) ? this.enqueueLifecycleIntent("adaptive-prepare", (owner) => this.prepareAdaptiveSong(owner, xrInput ? "xr" : "camera", difficulty).catch((error) => { this.adaptivePrepared = null; if (packageAuto || difficulty.mode === "fixed") adaptivePrepareError = error; console.warn("Adaptive difficulty off for this song:", error instanceof Error ? error.message : String(error)); return null; })) : this.adaptiveContentDirty ? this.enqueueLifecycleIntent("adaptive-restore", (owner) => this.restoreSplicedContent(owner).catch((error) => { this.handleError(error); return null; })) : null;
    if (!adaptivePrepare) this.adaptivePrepared = null;
    if (!packageAuto || purpose !== 'play' || this.recordedTestPrepared) this.authoredAutoCarry = null;
    const intent = this.enqueueLifecycleIntent(`session-${action}`, async (owner) => {
      if (this.bodyCalibration?.running) await this.cancelBodyCalibration();
      const participant = this.leaseParticipant; const sessionGeneration = ++this.sessionGeneration;
      this.preparedKneeContent = null;
      const previousTransportTail = this.transportIntentTail; const previousTerminalTail = this.terminalServiceTail; const previousMenuPauseTail = this.menuPauseTail; const previousAudioSyncTail = this.audioSyncTail;
      // Atomic mode swap: the outgoing mode's transport truth (sessionStartRequested/activeSessionAction) is NOT cleared here — it flips only at the commit point below, so the old transport stays visible until the new session commits.
      this.stopPreview(); this.menuTransitionGeneration += 1; this.menuPauseTail = Promise.resolve(); this.desiredTransportSeekMs = null; this.transportSeekQueued = false; this.transportIntentTail = Promise.resolve(); this.terminalReconciledSessionGeneration = -1; this.menuDisposition = "none"; this.menuPauseArmed = false;
      let needsWebcamMeasurement = false;
      let mediaLeaseGeneration = null; let mediaLeaseAcquired = false; let retainedCameraBefore = null; let cameraAcquisitionAttempted = false; let videoPlayAttempted = false; let cvStartAttempted = false; let gameplayStartAttempted = false; let sessionCommitted = false; let operationError = null; let ownershipBailed = false;
      // Ownership bails: a SUPERSEDED action (a newer ordinal was accepted) is a clean no-op. But the NEWEST accepted action must never silently abandon an in-flight restart — UNLESS it was deliberately invalidated by a user intent (profile/gesture selection calls invalidatePendingSessionStart, which clears pendingSessionActionOrdinal and menuStarting); that path already restored coherent idle truth, so we honor it as a clean no-op too. A genuine ownership race on the newest still-active action sets ownershipBailed=true so its finally rolls back media and restores actionable idle.
      const deliberatelyInvalidated = () => this.pendingSessionActionOrdinal !== actionIntentOrdinal && !this.menuStarting;
      const checkOwnership = () => { options.signal?.throwIfAborted(); if (this.isActionIntentOwner(owner, sessionGeneration, actionGeneration)) return undefined; if (actionIntentOrdinal === this.sessionActionIntentOrdinal && !deliberatelyInvalidated()) { ownershipBailed = true; return undefined; } return this.getSnapshot(); };
      try {
        if (checkOwnership()) return this.getSnapshot();
        if (adaptivePrepareError) throw adaptivePrepareError;
        if (options.transportAlreadySerialized !== true) await wait(previousTransportTail);
        await wait(previousAudioSyncTail);
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        this.audioSyncPending = false;
        await wait(previousMenuPauseTail);
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        await wait(previousTerminalTail);
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        if (options.requireDownloaded === true && !this.selectedDownloadedContentPlayable()) throw new Error("Download Music first.");
        if (this.authoredTransitionSelection?.packageId === graph.content.getSnapshot().packageId) {
          assertAuthoredTransitionInput(this.authoredTransitionSelection, xrInput);
          if (this.recordedTestPrepared) throw new Error("Recorded Test cannot replace an authored transition run");
        }
        const contentPlayable = playableContent(graph.content.getSnapshot());
        this.stopFrameLoop(); this.detachPrivateCameraPresentation();
        await wait(Promise.allSettled([graph.audio.stop(), graph.cv.stop()]));
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        graph.video.pause(this.videoElement());
        if (typeof graph.audio.seek === "function") await wait(graph.audio.seek((liveEntryMs ?? 0) / 1000));
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        await wait(this.ensureEquipmentConfigIdentity());
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        if (!this.recordedTestPrepared) {
          const choices = this.workoutModifiers ?? defaultWorkoutModifiers;
          if (choices.oneHanded !== null && typeof graph.input.setActiveHand !== "function") throw new Error("Chosen-hand input support is unavailable");
          if (choices.speed !== 1 && typeof graph.audio.setPlaybackRate !== "function") throw new Error("Playback speed support is unavailable");
          if (typeof graph.audio.setPlaybackRate === "function") graph.audio.setPlaybackRate(choices.speed);
        }
        if (this.hostedVr?.afterCompletedSong) {
          await wait(this.songChangeSlice());
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        }
        // A paused mode switch is deliberately future-only for the old run. A
        // fresh Play/Test starts at zero, so replace that truncated snapshot
        // with the full chosen chart (including its requested modifiers).
        if (contentPlayable) {
          const contentBeforeStart = graph.content.getSnapshot(), selected = contentBeforeStart.selectedVariant;
          if (selected?.variantId) {
            const headingOnly = this.authoredTransitionSelection?.packageId === contentBeforeStart.packageId && this.authoredTransitionSelection.mode === null;
            const preferred = !headingOnly && !this.recordedTestPrepared && (isBoxingColliderRulesetId(selected.rulesetId))
              ? preferredBoxingColliderVariant(contentBeforeStart.variants, false, xrInput) ?? selected // Upper-body knee actions compose onto the ordinary controller/webcam chart.
              : selected;
            graph.content.setPlaybackState({state:"idle",positionMs:0,judgedEventIds:[],activeEventIds:[]});
            const requested = this.recordedTestPrepared ? selected.provenance?.requestedModifierIds ?? [] : [...(selected.provenance?.requestedModifierIds ?? []).filter(id => !workoutRuntimeModifierIds.includes(id)), ...workoutModifierIds(this.workoutModifiers ?? defaultWorkoutModifiers, preferred.mode)].sort();
            // Compile the played chart for this immutable start input before either
            // renderer or judge sees it. Recorded Test retains its captured chart.
            await graph.content.selectVariant(preferred.provenance?.baseVariantId || preferred.variantId, {modifierIds:requested,
              ...(!this.recordedTestPrepared ? { inputKind: purpose === "play" && !xrInput ? "camera" : "xr" } : {})});
            if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          }
        }
        if (purpose === "play" && contentPlayable && this.desiredGameSetup.kneeStrikesEnabled && this.authoredTransitionSelection?.packageId !== graph.content.getSnapshot().packageId) {
          const base = graph.content.getSnapshot(), composed = await this.composeSelectedKneeContent(base);
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          const current = graph.content.getSnapshot();
          if (current.packageId !== base.packageId || current.selectedVariant?.variantId !== base.selectedVariant.variantId || current.resolvedEvents !== base.resolvedEvents) throw new Error("Content changed during knee composition");
          if (composed !== base) this.preparedKneeContent = { graph, base, canonical: composed, bound: null, inputKind: xrInput ? "xr" : "camera" };
        }
        this.preparedAuthoredTransitions = null;
        this.authoredEquipmentFrameKey = null;
        if (contentPlayable && this.authoredTransitionSelection?.packageId === graph.content.getSnapshot().packageId) {
          const prepared = await prepareAuthoredTransitionContent(graph.content, { selection: this.authoredTransitionSelection, xr: xrInput,
            workoutModifiers: this.workoutModifiers ?? defaultWorkoutModifiers,
            ...(purpose === "play" ? { composeKneeContent: (content) => this.composeSelectedKneeContent(content) } : {}) });
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          this.preparedAuthoredTransitions = { ...prepared, graph };
        }
        this.syncAuthoredTransitionPresentation(this.authoredTransitionsForContent());
        const adaptivePlan = purpose === "play" ? this.adaptivePrepared : null; this.adaptivePrepared = null;
        let adaptiveSiblings = adaptivePlan?.packageBound || adaptivePlan?.difficulty.mode === "fixed" ? new Map() : null;
        if (adaptivePlan && !adaptiveSiblings && graph.content.getSnapshot().siblingCharts) {
          try {
            adaptiveSiblings = new Map();
            for (const entry of adaptivePlan.collection.difficulties) {
              const chart = await graph.content.getSiblingChartEvents(entry.difficultyId);
              const composed = await this.composeSelectedKneeContent({ ...graph.content.getSnapshot(), packageId: chart.packageId, selectedVariant: chart.variant, resolvedEvents: chart.resolvedEvents });
              adaptiveSiblings.set(entry.difficultyId, { difficulty: chart.difficulty, packageId: chart.packageId, resolvedEvents: composed.resolvedEvents });
              if (this.hostedVr?.afterCompletedSong) await wait(this.songChangeSlice());
            }
          } catch (error) { adaptiveSiblings = null; console.warn("Adaptive difficulty off for this song:", error instanceof Error ? error.message : String(error)); }
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        }
        if (purpose === "visual_test" && this.recordedTestPrepared) {
          // Fresh starts re-resolve the full selected chart above. Bind those
          // actual current events, never an outgoing future-only snapshot.
          this.recordedTestPrepared = await prepareRecordedTest(this.recordedTestPrepared.capture, graph.content.getSnapshot());
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        }
        this.invalidateVisualTestInteraction();
        if (!this.recordedTestPrepared && typeof graph.input.setActiveHand === "function") graph.input.setActiveHand(activeWorkoutHand(graph.content.getSnapshot().selectedVariant?.modifierIds ?? []));
        if (this.hostedVr?.afterCompletedSong) {
          await wait(this.songChangeFrame());
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          if (contentPlayable) await wait(this.prepareSongChangeChart());
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        }
        if (contentPlayable) this.configureGameplayFromContent(false, purpose, true, purpose === "play" && !xrInput);
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        // Ordinary starts only touch gameplay to leave a previous live run.
        const liveEntry = contentPlayable && liveEntryMs !== null;
        if (liveEntry || graph.gameplay.getSnapshot().live) {
          graph.gameplay.setLiveEntry(liveEntry);
          // A mid-song join starts in warm-up: translucent and miss-free until the first hit.
          graph.gameplay.setJoinWarmup(liveEntry);
        }
        this.liveStation = liveEntry ? { positionSeconds: liveEntryMs / 1000, atMs: performance.now() } : null;
        this.livePartialPosted = false;
        const resources = webcamPlay ? Object.freeze(["camera", "audio"]) : Object.freeze(["audio"]);
        const leaseBefore = aeroGameMediaLeaseCoordinator.snapshot();
        const leaseAfter = await aeroGameMediaLeaseCoordinator.requestActionResources(participant, resources);
        mediaLeaseGeneration = leaseAfter.generation; mediaLeaseAcquired = leaseAfter.generation !== leaseBefore.generation;
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
        if (webcamPlay) {
          retainedCameraBefore = graph.video.getRetainedCameraStream();
          if (!retainedCameraBefore) {
            cameraAcquisitionAttempted = true;
            options.onProgress?.({ phase: "camera-acquisition" });
            if (ownershipBailed || checkOwnership()) return this.getSnapshot();
            const result = await wait(graph.video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: "aero.mediapipe.live", mirrored: true }), { signal: options.signal ?? this.activeAbort.signal }));
            if (ownershipBailed || checkOwnership()) return this.getSnapshot();
            if (result.status !== "granted") throw new Error(result.message);
          }
          this.attachRetainedCamera();
          options.onProgress?.({ phase: "video-readiness" });
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          videoPlayAttempted = true; await wait(graph.video.play(this.videoElement()));
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          // Setup closes capture. Only a compatible profile can replace a fresh Play measurement.
          needsWebcamMeasurement = this.bodyCalibration?.source !== "webcam" || !this.restoreBodyCalibrationForPlay();
          if (this.hostedFlat) this.hostedFlat.webcamModel = needsWebcamMeasurement ? null : this.bodyCalibration.measuredModel;
          options.onProgress?.({ phase: "tracking-model" });
          if (ownershipBailed || checkOwnership()) return this.getSnapshot();
          cvStartAttempted = true;
          const cvOperation = this.startCv();
          const stopModelDownloadRepaint = this.watchPublicModelDownload(owner, sessionGeneration, actionGeneration, actionIntentOrdinal);
          try { await wait(cvOperation); } finally { stopModelDownloadRepaint(); }
        } else {
          graph.video.pause(this.videoElement());
          this.detachPrivateCameraPresentation();
          this.activeCvSource = null;
        }
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        // Commit-point lifecycle guard: an accepted action must never commit onto a destroyed/disconnected element — that would leave active/pending truth with no live transport (a committed split state). The finally rolls the uncommitted media back and clears pending truth for any other owner.
        if (this.lifecycle !== "connected" || this.graph !== graph) { ownershipBailed = true; return this.getSnapshot(); }
        graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
        this.sessionStartRequested = true; this.activeSessionAction = action; gameplayStartAttempted = true;
        this.sessionInputKind = xrInput ? "xr" : "camera";
        // 6tcm: a new run reads only its own XR session (the one presenting now, else none until it presents);
        // the ended session's mode stays until here, so a song it interrupted still posts as played in it.
        this.sessionXrMode = xrInput ? this.xrPresentation?.xrMode ?? null : null;
        if (pointerMode) {
          const owner = this.hostedFlat;
          owner.pointer?.dispose();
          const hand = activeWorkoutHand(graph.content.getSnapshot().selectedVariant?.modifierIds ?? []);
          owner.pointer = bindPointerWorkout(owner.app.graphicsDevice.canvas, graph.renderer, pointerMode, hand, this.sessionGeneration);
        }
        if (this.xrPresentation) {
          this.xrPresentation.playCalibrationId = null; this.xrPresentation.tposeSinceMs = null; this.xrPresentation.lostSinceMs = null;
          this.xrPresentation.hostedStart = Boolean(this.hostedVr && xrInput);
        }
        if (action === "test") { this.testEquipmentVisible = true; this.resetTestEquipmentAuthoringState({ render:false }); }
        if (action === "test") this.visualTestTransportArmedOrdinal = this.sessionActionIntentOrdinal;
        if (purpose === "visual_test" && this.recordedTestPrepared) this.beginRecordedTestPlayback(graph);
        else {
          this.beginXrCapture(graph, purpose, xrInput);
          const authored = this.authoredTransitionsForContent();
          if (this.radioSlot) this.joinLateStationSong(graph);
          if (!this.preparedKneeForContent() && (!authored?.kneeContent || authored.kneesBound) && !(this.radioSlot && this.holdStationStart())) graph.gameplay.requestStart(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), purpose === "visual_test" ? VISUAL_TEST_START_REQUEST : xrInput ? XR_PLAY_START_REQUEST : this.hostedFlat?.pointerMode ? POINTER_PLAY_START_REQUEST : PLAY_START_REQUEST);
        }
        // A waiting station count reports from awaitHostedGameplayReady: the athlete may not be needed.
        if (!this.radioCountPending) options.onProgress?.({ phase: pointerMode || this.hostedFlat?.webcamModel ? "session-start" : "body-readiness", state: graph.gameplay.getSnapshot().session.state });
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        if (this.recordedTestPlayback) await graph.audio.pause();
        else await this.commitInitialAudioForAction(owner, sessionGeneration, actionGeneration, options.signal);
        if (ownershipBailed || checkOwnership()) return this.getSnapshot();
        sessionCommitted = true;
        const mixed = purpose === "play" && this.authoredTransitionsForContent()?.segments;
        this.songFever = purpose === "play" ? createSongFever(mixed
          ? mixed.flatMap(segment => segment.content.resolvedEvents)
          : this.activeGameplayConfiguration?.resolvedEvents) : null;
        this.webcamPlayCaptureGeneration = needsWebcamMeasurement ? sessionGeneration : null;
        if (adaptivePlan && adaptiveSiblings) this.beginAdaptiveSong(graph, adaptivePlan, adaptiveSiblings, sessionGeneration);
        if (webcamPlay) this.beginPlayMovementRecording(graph);
        else { this.endPlayMovementRecording("stopped", true); this.playMovementRecorder = null; this.playMovementRecordingSessionGeneration = -1; }
        this.startFrameLoop(); this.syncContentPlayback();
        this.publish("session_changed");
        return this.getSnapshot();
      } catch (error) { operationError = error; throw error; }
      finally {
        let rollbackError = null;
        if (!sessionCommitted && (mediaLeaseGeneration !== null || cameraAcquisitionAttempted || videoPlayAttempted || cvStartAttempted)) {
          try { await this.rollbackUncommittedMediaAction(graph, participant, mediaLeaseGeneration, mediaLeaseAcquired, retainedCameraBefore, cameraAcquisitionAttempted, gameplayStartAttempted); }
          catch (error) { rollbackError = error; }
        }
        if (!sessionCommitted && this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) { this.preparedKneeContent = null; this.sessionStartRequested = false; this.activeSessionAction = ""; }
        if (this.isCurrent(connectionGeneration, graph) && this.pendingSessionActionOrdinal === actionIntentOrdinal) { this.pendingSessionActionOrdinal = 0; this.pendingSessionAction = ""; this.menuStarting = false; this.renderPresenters(); }
        if (!operationError && rollbackError) throw rollbackError;
      }
    });
    // The first click render precedes enqueueLifecycleIntent's generation increment.
    // Repaint queued Test after enqueuing, while the preceding Play still owns the drain.
    if (action === "test" && typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true) this.renderRuntimePresentation();
    return intent;
  }

  /** Await the initial action-owned audio state so stale playback cannot outlive or mutate a later restart. */
  async commitInitialAudioForAction(owner, sessionGeneration, actionGeneration, signal) {
    const graph = owner.graph; const session = graph.gameplay.getSnapshot().session;
    if (document.hidden) return;
    const live = Boolean(graph.gameplay.getSnapshot().live) && liveEntryAudioPlays(session.state);
    if (session.state !== "playing" && !live) { await this.pauseAudioForGameplay(graph, session, ["calibrating", "paused_tracking", "countdown"].includes(session.state)); return; }
    this.audioSyncPending = true;
    // A suspended context can leave resume() pending indefinitely. Track only the
    // owned wait: failed starts roll back the lease and invalidate the old play.
    let operation = graph.audio.play();
    let timer;
    if (live) {
      const blocked = () => Object.assign(new Error("Click Retry to start audio."), { code: "audio_autoplay_blocked" });
      const deadline = new AbortController();
      timer = setTimeout(() => deadline.abort(blocked()), 5000);
      operation = abortablePreparation(operation, signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal).then(result => {
        if (result?.status?.autoplayState === "blocked") throw blocked();
        return result;
      });
    }
    const tracked = operation.then(() => undefined, () => undefined); this.audioSyncTail = tracked;
    try { await operation; }
    finally {
      clearTimeout(timer);
      if (this.audioSyncTail === tracked && this.isActionIntentOwner(owner, sessionGeneration, actionGeneration)) this.audioSyncPending = false;
    }
  }

  /** Compensate media owned or partially activated by one uncommitted action without disturbing a later lease generation. */
  async rollbackUncommittedMediaAction(graph, participant, leaseGeneration, leaseAcquired, retainedCameraBefore, cameraAcquisitionAttempted, pauseGameplay) {
    let rollbackError = null; let ownsSideEffects = false;
    if (leaseGeneration !== null) {
      if (leaseAcquired) {
        try { ownsSideEffects = (await aeroGameMediaLeaseCoordinator.releaseOwnedGeneration(participant, leaseGeneration)).released; }
        catch (error) { rollbackError = error; ownsSideEffects = aeroGameMediaLeaseCoordinator.snapshot().ownerInstanceId !== participant?.instanceId; }
      } else {
        const currentLease = aeroGameMediaLeaseCoordinator.snapshot();
        ownsSideEffects = currentLease.generation === leaseGeneration && currentLease.ownerInstanceId === participant?.instanceId;
      }
    }
    if (ownsSideEffects) {
      this.stopFrameLoop(); this.detachPrivateCameraPresentation();
      await Promise.allSettled([graph.audio.stop(), graph.cv.stop()]);
      try { graph.video.pause(this.videoElement()); } catch { /* disconnected stable surface or disposed video */ }
      if (cameraAcquisitionAttempted && graph.video.getRetainedCameraStream() !== retainedCameraBefore) { try { graph.video.releaseLease({ releaseStream: true }); } catch { /* preserve the first rollback failure */ } }
      if (pauseGameplay) { try { graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), "media_action_rollback"); this.synchronizePausedClock(graph); } catch { /* stale or unconfigured gameplay */ } }
      if (this.graph === graph) this.activeCvSource = null;
    }
    if (this.graph === graph && this.lifecycle === "connected") { try { graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot()); } catch (error) { if (!rollbackError) rollbackError = error; } }
    if (rollbackError) throw rollbackError;
  }

  /** Polled by the hosted menu even when the gameplay loop is paused. Pose
   * confidence and wrist visibility are deliberately not connection signals. */
  isWebcamDisconnected() {
    const graph = this.graph, host = this.hostedFlat, lease = aeroGameMediaLeaseCoordinator.snapshot();
    const session = graph?.gameplay.getSnapshot().session;
    if (!host || host.pointerMode || host.preparing || this.hostedPlayEnding || this.sessionInputKind !== "camera" ||
        !this.sessionStartRequested || this.activeSessionAction !== "start" || session?.purpose !== "play" ||
        !["playing", "countdown", "paused_tracking", "paused_manual"].includes(session.state)) {
      this.webcamConnection = null;
      return false;
    }
    let watch = this.webcamConnection;
    if (watch?.host !== host || watch.generation !== this.sessionGeneration) {
      watch = this.webcamConnection = { host, generation: this.sessionGeneration, lost: false, nextCheck: 0 };
    }
    if (document.hidden || lease.ownerInstanceId !== this.instanceId) return watch.lost;
    const now = performance.now(), track = graph.video.getRetainedCameraStream()?.getVideoTracks()[0];
    if (!track && !watch.track) return false; // no established camera yet
    if (track !== watch.track) { watch.track = track; watch.mutedAt = null; watch.bound = false; }
    if (!track?.muted) watch.mutedAt = null;
    else watch.mutedAt ??= now;
    if (!watch.lost) {
      if (track?.readyState === "live" && (!track.muted || now - watch.mutedAt < 1500)) return false;
      watch.lost = true;
      // Never change the reason for a pause the athlete already requested.
      watch.pending = session.state === "paused_manual" ? graph.cv.stop() : this.pause("webcam_disconnected");
      Promise.resolve(watch.pending).catch(() => { watch.blocked = true; }).finally(() => { watch.pending = null; });
      return true;
    }
    if (watch.pending || watch.blocked || session.state !== "paused_manual") return true;
    if (track?.readyState === "live" && track.muted) { watch.bound = false; return true; }
    if (watch.bound) {
      const video = this.videoElement();
      if (track?.readyState === "live" && graph.cv.running && !video.paused && video.readyState >= 2 && video.currentTime > watch.boundAt) {
        watch.lost = false;
        return false;
      }
      if (track?.readyState === "live") return true;
      watch.bound = false;
    }
    if (now < watch.nextCheck) return true;
    watch.nextCheck = now + 1500;
    const leaseGeneration = lease.generation;
    const current = () => this.webcamConnection === watch && this.graph === graph && this.hostedFlat === host &&
      this.sessionGeneration === watch.generation && !this.hostedPlayEnding && this.sessionStartRequested && !document.hidden &&
      aeroGameMediaLeaseCoordinator.snapshot().generation === leaseGeneration && graph.gameplay.getSnapshot().session.state === "paused_manual";
    watch.pending = this.rebindDisconnectedCamera(watch, current).catch(() => { watch.blocked = true; }).finally(() => { watch.pending = null; });
    return true;
  }

  async rebindDisconnectedCamera(watch, current) {
    const graph = this.graph;
    if (watch.track?.readyState !== "live") {
      // Never open a permission prompt or repeat a rejected camera request.
      const permission = await navigator.permissions?.query({ name: "camera" });
      if (!current() || permission?.state !== "granted") return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (!current() || !devices.some(device => device.kind === "videoinput")) return;
      const result = await graph.video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: "aero.mediapipe.live", mirrored: true }), { signal: this.activeAbort.signal });
      if (!current()) return;
      if (result.status !== "granted") { watch.blocked = true; return; }
      watch.track = result.stream.getVideoTracks()[0];
    }
    this.attachRetainedCamera();
    const video = this.videoElement();
    await graph.video.play(video);
    if (!current()) return;
    await this.startCv();
    if (!current()) return;
    watch.boundAt = video.currentTime;
    watch.bound = true;
  }

  async pause(reason = "manual") {
    this.assertConnected();
    if (this.recordedTestPlayback) { await this.pauseRecordedTest(); return this.getSnapshot(); }
    const generation = this.connectedGeneration; const graph = this.graph;
    this.invalidateVisualTestInteraction(); this.webcamPauseHold?.suspend();
    // Visible hosted webcam Pause borrows the same raw CV feed for menu wrists.
    // The gameplay loop stops: these paused frames never enter body-grid input.
    const keepWebcam = Boolean(this.hostedFlat && !this.hostedFlat.preparing && !this.hostedPlayEnding &&
      this.sessionInputKind === "camera" && graph.gameplay.getSnapshot().session.purpose === "play" &&
      !this.menuOpen && !document.hidden && ["manual", "round5_pause", "tpose"].includes(reason) &&
      ["playing", "countdown", "paused_manual"].includes(graph.gameplay.getSnapshot().session.state) &&
      graph.cv.running && this.activeCvSource);
    this.stopFrameLoop(); if (!keepWebcam) this.detachPrivateCameraPresentation();
    // The current display frame can still reconcile audio after a T-pose.
    // Publish pause before awaiting suspend so it cannot restart the song.
    try { graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), boundedString(reason, "manual")); } catch { /* not configured */ }
    await Promise.allSettled([graph.audio.pause(), ...(keepWebcam ? [] : [graph.cv.stop()])]);
    if (!this.isCurrent(generation, graph)) return this.getSnapshot();
    if (!keepWebcam) graph.video.pause(this.videoElement());
    try { if (graph.gameplay.getSnapshot().session.state === "paused_manual") this.synchronizePausedClock(graph); } catch { /* not configured */ }
    this.syncContentPlayback(); this.publish("session_changed");
    return this.getSnapshot();
  }

  async resume() {
    this.assertConnected();
    if (this.bodyCalibration?.pausedOwner && this.bodyCalibration.running && this.isPausedBodyCalibrationCurrent(this.bodyCalibration)) throw new Error("Finish or cancel paused calibration before resuming");
    if (this.recordedTestPlayback) { await this.resumeRecordedTest(); return this.getSnapshot(); }
    const connectionGeneration = this.connectedGeneration; const sessionGeneration = this.sessionGeneration; const graph = this.graph; const participant = this.leaseParticipant;
    const visualTest = graph.gameplay.getSnapshot().session.purpose === "visual_test"; const xrInput = !visualTest && this.sessionInputKind === "xr"; const retainedCameraBefore = graph.video.getRetainedCameraStream();
    if (visualTest) this.invalidateVisualTestInteraction();
    let mediaLeaseGeneration = null; let mediaLeaseAcquired = false; let mediaActivated = false; let gameplayResumed = false; let resumeCommitted = false; let operationError = null;
    try {
      const leaseBefore = aeroGameMediaLeaseCoordinator.snapshot();
      const leaseAfter = await aeroGameMediaLeaseCoordinator.requestActionResources(participant, visualTest || xrInput || this.hostedFlat?.pointer ? Object.freeze(["audio"]) : Object.freeze(["camera", "audio"]));
      mediaLeaseGeneration = leaseAfter.generation; mediaLeaseAcquired = leaseAfter.generation !== leaseBefore.generation;
      if (!this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) || document.hidden) return this.getSnapshot();
      graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      if (!visualTest && !xrInput && !this.hostedFlat?.pointer) {
        const borrowedPauseFeed = this.hostedFlat && graph.cv.running && this.activeCvSource && !this.videoElement().paused;
        if (!borrowedPauseFeed) {
          if (retainedCameraBefore) { this.attachRetainedCamera(); mediaActivated = true; await graph.video.play(this.videoElement()); }
          if (!this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) || document.hidden) return this.getSnapshot();
          mediaActivated = true; await this.startCv();
          if (!this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) || document.hidden) return this.getSnapshot();
        }
      }
      if (!this.radioCountPending && (graph.gameplay.getSnapshot().live || this.radioSlot?.positionMs)) {
        const paused = graph.gameplay.getSnapshot();
        // A whole song paused after it started is about to skip audio.
        if (this.stationFollow?.whole && paused.live && !paused.live.joinedAtMs && paused.session.state === "paused_manual" && paused.session.timelinePositionMs > 0) this.stationFollow.rejoinedAtMs ??= paused.session.timelinePositionMs;
        if (!await resumeLiveStation(graph.audio, graph.gameplay, this.radioSlot)) await seekLiveStation(graph.audio, graph.gameplay.getSnapshot(), this.liveStation, performance.now());
        if (!this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) || document.hidden) return this.getSnapshot();
      }
      try {
        const resumeAtMs = Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0));
        // Paused before a station count ever began: back to the gate (it joins live if now late).
        if (this.radioCountPending) graph.gameplay.reset(resumeAtMs); else graph.gameplay.resume(resumeAtMs);
        gameplayResumed = true;
      } catch { /* not configured */ }
      if (!gameplayResumed || !this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) || document.hidden) return this.getSnapshot();
      resumeCommitted = true;
      this.syncAudioForGameplay(); this.startFrameLoop(); this.syncContentPlayback(); this.publish("session_changed");
      return this.getSnapshot();
    } catch (error) { operationError = error; throw error; }
    finally {
      if (!resumeCommitted && (mediaLeaseGeneration !== null || mediaActivated)) {
        try { await this.rollbackUncommittedMediaAction(graph, participant, mediaLeaseGeneration, mediaLeaseAcquired, retainedCameraBefore, false, gameplayResumed); }
        catch (rollbackError) { if (!operationError) throw rollbackError; }
      }
    }
  }

  /** Serialize one current Visual Test transport operation without leaking rejection state into later intents. @param {()=>Promise<void>} operation @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>} graph */
  enqueueTransportOperation(operation, connectionGeneration, sessionGeneration, graph) {
    this.transportIntentTail = this.transportIntentTail.then(operation, operation).catch((error) => { if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.handleError(error); });
  }

  enqueueVisualTestPause() {
    const connectionGeneration = this.connectedGeneration; const sessionGeneration = this.sessionGeneration; const graph = this.graph;
    if (!graph) return;
    if (this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) { this.enqueueTransportOperation(async () => { await this.pause("transport"); }, connectionGeneration, sessionGeneration, graph); return; }
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    this.enqueueTransportOperation(async () => { await this.pauseVisualTestTransport(connectionGeneration, sessionGeneration, graph); }, connectionGeneration, sessionGeneration, graph);
  }

  enqueueVisualTestPlay() {
    const connectionGeneration = this.connectedGeneration; const sessionGeneration = this.sessionGeneration; const graph = this.graph;
    if (!graph) return;
    if (this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) { this.enqueueTransportOperation(async () => { await this.resume(); }, connectionGeneration, sessionGeneration, graph); return; }
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    this.enqueueTransportOperation(async () => { await this.resumeVisualTestTransport(connectionGeneration, sessionGeneration, graph); }, connectionGeneration, sessionGeneration, graph);
  }

  /** @param {unknown} value */
  enqueueVisualTestSeek(value) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return;
    const connectionGeneration = this.connectedGeneration; const sessionGeneration = this.sessionGeneration; const graph = this.graph;
    if (!graph || !(this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph))) return;
    this.desiredTransportSeekMs = value;
    if (this.transportSeekQueued) return;
    this.transportSeekQueued = true;
    this.enqueueTransportOperation(async () => {
      try { await this.drainTransportSeeks(connectionGeneration, sessionGeneration, graph); }
      finally { if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.transportSeekQueued = false; }
    }, connectionGeneration, sessionGeneration, graph);
  }

  /** @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>} graph */
  async pauseVisualTestTransport(connectionGeneration, sessionGeneration, graph) {
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    if (this.recordedTestPlayback) { await this.pauseRecordedTest(graph); return; }
    this.invalidateVisualTestInteraction();
    this.stopFrameLoop();
    await graph.audio.pause();
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    await graph.cv.stop();
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    graph.video.pause(this.videoElement());
    const session = graph.gameplay.getSnapshot().session;
    if (session.state !== "paused_manual") { try { graph.gameplay.pause(Math.max(performance.now(), Number(session.timestampMs ?? 0)), "visual_test_transport"); } catch { /* current session may already be paused */ } }
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
    this.synchronizePausedClock(graph); this.syncContentPlayback(); this.renderGameplay(graph); this.renderVisualTestTransport(); this.publish("session_changed");
  }

  /** @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>} graph */
  async resumeVisualTestTransport(connectionGeneration, sessionGeneration, graph) {
    if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || document.hidden) return;
    if (this.recordedTestPlayback) { await this.resumeRecordedTest(graph); return; }
    this.invalidateVisualTestInteraction();
    const session = graph.gameplay.getSnapshot().session; const durationMs = this.visualTestDurationMs(graph);
    if (durationMs > 0 && Number(session.timelinePositionMs) >= durationMs) {
      await this.startSession("visual_test", { requireDownloaded: false, transportAlreadySerialized: true });
      return;
    }
    const participant = this.leaseParticipant; const retainedCameraBefore = graph.video.getRetainedCameraStream();
    let mediaLeaseGeneration = null; let mediaLeaseAcquired = false; let gameplayResumed = false; let transportCommitted = false; let operationError = null;
    try {
      const leaseBefore = aeroGameMediaLeaseCoordinator.snapshot();
      const leaseAfter = await aeroGameMediaLeaseCoordinator.requestActionResources(participant, Object.freeze(["audio"]));
      mediaLeaseGeneration = leaseAfter.generation; mediaLeaseAcquired = leaseAfter.generation !== leaseBefore.generation;
      if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || document.hidden) return;
      graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      try { graph.gameplay.resume(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0))); gameplayResumed = true; } catch { /* unconfigured or already playing */ }
      if (!gameplayResumed || !this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || document.hidden) return;
      this.audioSyncPending = true;
      try {
        await graph.audio.play();
      } catch (error) {
        if (this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) {
          try { graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), "visual_test_transport_audio_failed"); this.synchronizePausedClock(graph); } catch { /* current session may already be paused */ }
        }
        throw error;
      } finally {
        if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.audioSyncPending = false;
      }
      if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || document.hidden) return;
      transportCommitted = true;
      this.startFrameLoop(); this.syncContentPlayback(); this.renderVisualTestTransport(); this.publish("session_changed");
    } catch (error) { operationError = error; throw error; }
    finally {
      if (!transportCommitted && mediaLeaseGeneration !== null) {
        try { await this.rollbackUncommittedMediaAction(graph, participant, mediaLeaseGeneration, mediaLeaseAcquired, retainedCameraBefore, false, gameplayResumed); }
        catch (rollbackError) { if (!operationError) throw rollbackError; }
      }
    }
  }

  /** @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>} graph */
  async drainTransportSeeks(connectionGeneration, sessionGeneration, graph) {
    while ((this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) || this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) && this.desiredTransportSeekMs !== null) {
      const desiredMs = this.desiredTransportSeekMs; this.desiredTransportSeekMs = null;
      if (this.recordedTestPlayback && this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) {
        await this.pauseRecordedTest(graph);
        await aeroGameMediaLeaseCoordinator.requestActionResources(this.leaseParticipant, Object.freeze(["audio"]));
        if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
        graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
        this.recordedTestPlayback.seek(Math.min(this.visualTestDurationMs(graph), desiredMs), performance.now());
        this.startFrameLoop();
        continue;
      }
      if (this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) {
        const session = graph.gameplay.getSnapshot().session;
        if (session.state === "completed" || session.state === "stopped") {
          const seekMs = Math.min(this.visualTestDurationMs(graph), Math.max(0, Math.round(desiredMs)));
          this.stopFrameLoop();
          this.audioSyncPending = true;
          try {
            if (graph.audio.getStatus().state === "playing") await graph.audio.pause();
            if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
            await graph.audio.seek(seekMs / 1000);
            if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
            graph.gameplay.seekAndPlay(graph.audio.getClockSnapshot().positionSeconds * 1000);
            if (!document.hidden) {
              try { await graph.audio.play(); }
              catch (error) {
                graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), "transport_seek_audio_failed");
                throw error;
              }
            }
            if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
            this.startFrameLoop();
            this.syncContentPlayback(); this.renderGameplay(graph); this.renderVisualTestTransport(); this.publish("session_changed");
          } finally { if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.audioSyncPending = false; }
          return;
        }
        if (session.state !== "playing" && session.state !== "paused_manual") continue;
        const seekMs = Math.min(this.visualTestDurationMs(graph), Math.max(0, Math.round(desiredMs)));
        // Freeze frame evaluation while audio changes position; restore the
        // running clock only after both owners have committed the same seek.
        this.stopFrameLoop();
        this.audioSyncPending = true;
        try {
          if (graph.audio.getStatus().state === "playing") await graph.audio.pause();
          if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
          await graph.audio.seek(seekMs / 1000);
          if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
          graph.gameplay.seekTo(graph.audio.getClockSnapshot().positionSeconds * 1000);
          if (session.state === "playing" && !document.hidden) {
            try { await graph.audio.play(); }
            catch (error) {
              graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), "transport_seek_audio_failed");
              throw error;
            }
          }
          if (!this.isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
          if (session.state === "playing" && !document.hidden) this.startFrameLoop();
          this.syncContentPlayback(); this.renderGameplay(graph); this.renderVisualTestTransport(); this.publish("session_changed");
        } finally { if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.audioSyncPending = false; }
        continue;
      }
      const session = graph.gameplay.getSnapshot().session;
      if (session.state !== "paused_manual" || graph.audio.getStatus().state === "playing") await this.pauseVisualTestTransport(connectionGeneration, sessionGeneration, graph);
      if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
      const seekMs = Math.min(this.visualTestDurationMs(graph), Math.max(0, Math.round(desiredMs)));
      await graph.audio.seek(seekMs / 1000);
      if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
      graph.gameplay.seekTo(graph.audio.getClockSnapshot().positionSeconds * 1000);
      if (!this.isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph)) return;
      this.invalidateVisualTestInteraction(); this.gloveRotationTracker.reset();
      this.syncContentPlayback(); this.renderGameplay(graph); this.renderVisualTestTransport();
    }
  }

  async stop() {
    this.assertConnected();
    this.hostedCompletion = null; this.hostedContinuationFeedback = null;
    this.finishAdaptiveSong("stopped");
    const generation = this.connectedGeneration; const graph = this.graph; const participant = this.leaseParticipant; const previousTransportTail = this.transportIntentTail;
    this.sessionStartRequested = false; this.activeSessionAction = ""; this.pendingSessionAction = ""; this.pendingSessionActionOrdinal = 0; this.visualTestTransportArmedOrdinal = -1; this.sessionActionGeneration += 1; this.sessionGeneration += 1; this.desiredTransportSeekMs = null; this.transportSeekQueued = false; this.transportIntentTail = Promise.resolve(); this.audioSyncPending = false;
    this.resetTestEquipmentAuthoringState({ render:false });
    this.stopFrameLoop(); this.detachPrivateCameraPresentation();
    await previousTransportTail;
    if (!this.isCurrent(generation, graph)) return this.getSnapshot();
    const stoppedTail = this.audioSyncTail;
    await Promise.allSettled([graph.audio.stop(), graph.cv.stop()]);
    if (!this.isCurrent(generation, graph)) return this.getSnapshot();
    // stop invalidated the old audio operation even if its browser promise never settles.
    if (this.audioSyncTail === stoppedTail) this.audioSyncTail = Promise.resolve();
    graph.video.pause(this.videoElement());
    try { graph.gameplay.stop(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0))); } catch { /* not configured */ }
    await aeroGameMediaLeaseCoordinator.release(participant);
    if (!this.isCurrent(generation, graph)) return this.getSnapshot();
    this.preparedAuthoredTransitions = null;
    this.authoredEquipmentFrameKey = null;
    this.syncAuthoredTransitionPresentation(null);
    graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot()); this.syncContentPlayback(); this.publish("session_changed");
    return this.getSnapshot();
  }

  reset() {
    this.assertConnected();
    this.resetTestEquipmentAuthoringState({ render:false });
    this.graph.input.resetCalibration("explicit_reset");
    try { this.graph.gameplay.reset(performance.now()); } catch { /* not configured */ }
    this.resetEnvironmentLoadObservation(); this.observeEnvironmentLoad();
    this.publish("calibration_changed");
    return this.getSnapshot();
  }

  /** Source-specific, read-only pre-song calibration state; never gameplay readiness. */
  getBodyCalibrationSnapshot() {
    const state = this.bodyCalibration;
    if (!state) return Object.freeze({ source: null, status: "idle", fresh: false, tracking: false, calibrationId: null, measuredProfile: null });
    const limit = state.source === "xr" ? XR_LOSS_PAUSE_MS : state.graph.input.getCalibrationModel().interpretation.calibrationDefaults.trackingLossPauseMs;
    const age = performance.now() - state.measuredAt;
    const fresh = state.running && state.graph === this.graph && (!state.pausedOwner || this.isPausedBodyCalibrationCurrent(state)) && !document.hidden && age >= 0 && age < limit;
    const tracking = fresh && (state.source === "webcam" ? state.graph.input.captureBodyMetrics() !== null :
      state.trackingCurrent === true && state.host.app.xr.active && state.host.app.xr.session === state.xrSession);
    // A genuine commit survives transient pose loss; live fields remain independent.
    const status = state.status;
    let progress = state.captureProgress ?? 0;
    if (state.source === "webcam" && state.running && !document.hidden) {
      const hold = state.graph.input.getSnapshot()?.calibration;
      progress = status === "measured" ? 1 : hold?.holdDurationMs > 0 ? hold.holdProgressMs / hold.holdDurationMs : 0;
    }
    return Object.freeze({ source: state.source, status, fresh, tracking, calibrationId: tracking ? state.calibrationId : null,
      measuredProfile: this.captureBodyMetrics(state.source), progress: state.running && !document.hidden ? progress : 0 });
  }

  /** Return only the genuine measured-commit candidate; current tracking is separate. */
  captureBodyMetrics(source) {
    const state = this.bodyCalibration;
    return state && state.source === source && state.graph === this.graph ? state.measuredProfile : null;
  }

  /** Independent native full-body landmark visibility, not an upper-body Play gate. */
  getBodyFramingSnapshot() {
    this.assertConnected();
    const snapshot = this.graph.input.getFramingSnapshot();
    const age = performance.now() - snapshot.measuredAt;
    const limit = this.graph.input.getCalibrationModel().interpretation.calibrationDefaults.trackingLossPauseMs;
    if (!snapshot.fresh || snapshot.measuredAt !== null && age >= 0 && age < limit) return snapshot;
    return Object.freeze({ ...snapshot, fresh: false, fullBodyVisible: false,
      visible: Object.freeze(Object.fromEntries(snapshot.requiredAnchorNames.map(name => [name, false]))),
      confidence: Object.freeze(Object.fromEntries(snapshot.requiredAnchorNames.map(name => [name, null]))) });
  }

  /** Prepare the SAME native model/camera without resetting input or measuring a T-pose. */
  prepareBodyTracking({ retry = false } = {}) {
    this.assertConnected();
    if (this.sessionStartRequested || this.menuStarting) return Promise.reject(new Error("Stop the workout before body tracking"));
    const graph = this.graph;
    let state = this.bodyTracking;
    if (!state || state.graph !== graph || state.cameraError || state.abort.signal.aborted) {
      void this.cancelBodyTracking().catch(() => {});
      state = { graph, connectionGeneration: this.connectedGeneration, abort: new AbortController(), cameraError: null,
        cameraReady: false, cvReady: false, cvTask: null, leaseGeneration: undefined, video: null, videoFrameHandle: null, frameVersion: null, cameraTask: null };
      this.bodyTracking = state;
      const current = state;
      // The worker streams identical progress for HTTP cache hits and misses.
      // Probe only the page-local model cache; the worker owns the sole network GET.
      if (typeof __AEROBEAT_PAGE_MEDIAPIPE__ !== "undefined" && __AEROBEAT_PAGE_MEDIAPIPE__ && graph.cv.getPreparationStatus().state !== "ready") {
        const model = new URL("assets/mediapipe/pose_landmarker_lite.task", document.baseURI);
        void fetch(model, { mode: "same-origin", cache: "only-if-cached", signal: current.abort.signal }).then(response => {
          current.modelMissing = response.status === 504;
          return response.body?.cancel();
        }, error => {
          // Chromium rejects a cache-only miss rather than returning HTTP 504.
          current.modelMissing = error?.name === "TypeError";
        }).catch(() => {});
      }
      current.cameraTask = this.enqueueLifecycleIntent("body-tracking", async (owner) => {
        const participant = this.leaseParticipant;
        const check = () => {
          if (!this.isBodyTrackingCurrent(current) || !this.isLifecycleIntentOwner(owner) || document.hidden)
            throw new DOMException("Body tracking cancelled", "AbortError");
        };
        try {
          check();
          await this.cancelBodyCalibration({ preserveRequest: true });
          check();
          const lease = await aeroGameMediaLeaseCoordinator.requestActionResources(participant, Object.freeze(["camera", "audio"]));
          current.leaseGeneration = lease.generation;
          check();
          const retained = graph.video.getRetainedCameraStream();
          if (!retained || !retained.getVideoTracks().some(track => track.readyState === "live")) {
            const result = await graph.video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: "aero.mediapipe.live", mirrored: true }), { signal: current.abort.signal });
            check();
            if (result.status !== "granted") {
              throw new DOMException(result.message || "Camera unavailable", result.errorName || "NotFoundError");
            }
          }
          check();
          const video = this.videoElement();
          // attachRetainedCamera also resets native calibration identity. Do not
          // do that until Next requests real calibration. This is only a feed.
          graph.video.attachCameraStream(video);
          await graph.video.play(video);
          check();
          current.video = video; current.cameraReady = true;
          this.observeBodyFeed(current, () => this.isBodyTrackingCurrent(current));
        } catch (error) {
          if (this.bodyTracking === current && !current.abort.signal.aborted) current.cameraError = errorMessage(error);
          if (!this.isBodyTrackingCurrent(current) && current.leaseGeneration !== undefined)
            await aeroGameMediaLeaseCoordinator.releaseOwnedGeneration(participant, current.leaseGeneration);
          throw error;
        }
      });
    }
    if (retry && state.cvReady && !graph.cv.running) { state.cvTask = null; state.cvReady = false; }
    // Start model work on this explicit call, in parallel with native permission.
    // The lifecycle queue owns camera side effects, not a second CV instance.
    const pending = Promise.all([state.cameraTask, graph.cv.prepare({ retry, signal: state.abort.signal })])
      .then(async () => {
        if (!this.isBodyTrackingCurrent(state) || document.hidden) throw new DOMException("Body tracking cancelled", "AbortError");
        if (!state.cvTask) {
          const surface = graph.video.describeSurface(state.video);
          state.sourceId = surface.sourceId; state.mirrored = surface.mirrored;
          // Run inference on the existing native service, but never feed these
          // frames into input.processPoseSample: that also advances calibration.
          state.cvTask = graph.cv.start(createLockedVideoFrameSource(state.video, surface));
        }
        await state.cvTask;
        if (!this.isBodyTrackingCurrent(state) || document.hidden) throw new DOMException("Body tracking cancelled", "AbortError");
        state.cvReady = true;
        return this.getBodyTrackingSnapshot();
      }).catch(error => {
        if (this.isBodyTrackingCurrent(state) && error?.name !== "AbortError") state.cameraError = errorMessage(error);
        throw error;
      });
    pending.catch(() => {}); // synchronous host Retry is safe to fire-and-observe
    return pending;
  }

  isBodyTrackingCurrent(state) {
    if (!state || this.bodyTracking !== state || state.abort.signal.aborted || !this.isCurrent(state.connectionGeneration, state.graph)) return false;
    const lease = aeroGameMediaLeaseCoordinator.snapshot();
    return state.leaseGeneration === undefined || lease.ownerInstanceId === this.instanceId && lease.generation === state.leaseGeneration;
  }

  /** Track decoded frames independently of the calibration animation loop. */
  observeBodyFeed(state, current) {
    const video = state.video;
    if (typeof video.requestVideoFrameCallback !== "function") return;
    const frame = (_now, facts) => {
      if (!current()) return;
      if (Number.isFinite(facts.presentedFrames) && facts.presentedFrames >= 0) state.frameVersion = facts.presentedFrames;
      state.videoFrameHandle = video.requestVideoFrameCallback(frame);
    };
    state.videoFrameHandle = video.requestVideoFrameCallback(frame);
  }

  /** Read-only preparation truth plus a borrowed, decoded native frame; no polling by the SDK. */
  getBodyTrackingSnapshot() {
    const preparation = this.graph?.cv.getPreparationStatus() ?? { state: "idle", error: null, progress: null };
    const state = this.bodyTracking;
    let feed = null;
    const current = this.isBodyTrackingCurrent(state);
    const calibration = this.bodyCalibration;
    const owner = current && state.cameraReady ? state :
      calibration?.running && calibration.source === "webcam" && calibration.graph === this.graph &&
      calibration.resourcesActive && !document.hidden && this.graph.cv.running &&
      (calibration.pausedOwner ? this.isPausedBodyCalibrationCurrent(calibration) :
        calibration.leaseGeneration === aeroGameMediaLeaseCoordinator.snapshot().generation) ? calibration : null;
    if (owner?.video) {
      const video = owner.video;
      const version = typeof video.requestVideoFrameCallback === "function" ? owner.frameVersion : video.getVideoPlaybackQuality?.().totalVideoFrames;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && Number.isFinite(version) && version >= 0)
        feed = Object.freeze({ source: video, frameVersion: version, width: video.videoWidth, height: video.videoHeight });
      if (feed && owner === calibration) {
        // CV runs on unflipped pixels. Only the preview mirrors these named points.
        const frame = this.graph.cv.getLatestPoseFrame(), source = this.activeCvSource;
        if (frame?.landmarks.length && source && frame.sourceId === source.sourceId && frame.mirrored === source.mirrored) {
          const now = performance.now();
          const expires = frame.timestampMs + this.graph.input.getCalibrationModel().interpretation.calibrationDefaults.trackingLossPauseMs;
          if (now >= frame.timestampMs && now < expires)
            feed = Object.freeze({ ...feed, poseVersion: frame.timestampMs, landmarks: frame.landmarks.map(point => ({ ...point })) });
        }
      }
    }
    const ready = current && state.cvReady && this.graph.cv.running && state.cameraReady &&
      state.video.readyState >= 2 && state.video.videoWidth > 0 && state.video.videoHeight > 0;
    const error = state?.cameraError ?? preparation.error ?? (current && state.cvReady && !this.graph.cv.running ? this.graph.cv.getStatus().error : null);
    let framing = null;
    if (!error && ready && preparation.state === "ready") {
      const frame = this.graph.cv.getLatestPoseFrame(), now = performance.now();
      const defaults = this.graph.input.getCalibrationModel().interpretation.calibrationDefaults;
      const fresh = frame && frame.sourceId === state.sourceId && frame.mirrored === state.mirrored &&
        now >= frame.timestampMs && now - frame.timestampMs < defaults.trackingLossPauseMs;
      const points = new Map(fresh ? frame.landmarks.map(point => [point.name, point]) : []);
      const inFrame = fresh ? ["nose", "left_shoulder", "right_shoulder", "left_wrist", "right_wrist"].every(name => {
        const point = points.get(name);
        return point && point.confidence >= defaults.requiredConfidence && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
      }) : null;
      framing = Object.freeze({ inFrame, measuredAt: fresh ? frame.timestampMs : null });
    }
    return Object.freeze({ ...preparation, state: error ? "failed" : state && preparation.state === "ready" && !ready ? "loading" : preparation.state,
      downloading: current && !error && state.modelMissing === true && preparation.state === "loading" &&
        preparation.progress?.modelVerified !== true,
      // The worker includes WASM; setup only displays the initial model transfer.
      progress: preparation.progress?.verified && preparation.progress.totalBytes > mediaPipeDefaultModelSizeBytes
        ? Object.freeze({ ...preparation.progress, totalBytes: mediaPipeDefaultModelSizeBytes,
            receivedBytes: Math.min(preparation.progress.receivedBytes, mediaPipeDefaultModelSizeBytes) })
        : preparation.progress,
      error, feed, framing });
  }

  /** End only this preparation/feed observation. Handoff retains the exact native camera lease. */
  async cancelBodyTracking({ handoff = false } = {}) {
    const state = this.bodyTracking;
    if (!state) return;
    this.bodyTracking = null;
    state.abort.abort();
    if (state.videoFrameHandle != null) state.video?.cancelVideoFrameCallback?.(state.videoFrameHandle);
    state.videoFrameHandle = null;
    if (state.cvTask) await state.graph.cv.stop();
    if (!handoff && state.leaseGeneration !== undefined)
      await aeroGameMediaLeaseCoordinator.releaseOwnedGeneration(this.leaseParticipant, state.leaseGeneration);
  }

  /** Allow new webcam measurements without stopping native tracking or saved restore. @param {boolean} enabled */
  setWebcamCalibrationCaptureEnabled(enabled) {
    if (typeof enabled !== "boolean") throw new TypeError("Webcam calibration capture permission must be boolean");
    this.webcamCalibrationCaptureEnabled = enabled;
    if (this.graph) this.graph.input.setCalibrationCaptureEnabled(enabled);
  }

  /** End only the pre-song owner; keep committed native geometry for the next Play. */
  async cancelBodyCalibration({ preserveRequest = false } = {}) {
    // Back must also invalidate Next queued behind a pending camera permission,
    // before a calibration owner/state exists at all.
    if (!preserveRequest) this.bodyCalibrationRequestGeneration = (this.bodyCalibrationRequestGeneration ?? 0) + 1;
    const state = this.bodyCalibration;
    if (!state || !state.running && !state.resourcesActive) return this.getBodyCalibrationSnapshot();
    if (state.source === "webcam" && state.graph === this.graph &&
        (!state.pausedOwner || this.isPausedBodyCalibrationCurrent(state))) this.setWebcamCalibrationCaptureEnabled(false);
    state.running = false;
    state.resourcesActive = false;
    if (state.videoFrameHandle != null) state.video.cancelVideoFrameCallback?.(state.videoFrameHandle);
    state.video = null;
    if (state.pausedOwner) {
      // This operation borrowed the current run's resources, not a separate lease.
      // An old completion/cleanup must never stop a replacement run's camera.
      const current = () => this.isPausedBodyCalibrationCurrent(state);
      if (state.status === "pending") state.status = "cancelled";
      const choices = this.workoutModifiers ?? defaultWorkoutModifiers;
      const restorePrior = state.status === "cancelled" && state.priorProfile && current() &&
        state.activeHand === choices.oneHanded && state.seated === choices.seated;
      if (restorePrior && state.source === "xr") {
        // Existing xrPlayFrame must validate NEW head/controllers before it can
        // re-anchor these proportions and create its own new native commit ID.
        const presentation = state.pausedOwner.presentation;
        presentation.bodyMetricsProfile = state.priorProfile; presentation.bodyMetricsHand = state.activeHand; presentation.bodyMetricsSeated = state.seated;
        presentation.keptCalibration = true;
      }
      if (current() && state.source === "webcam") {
        if (state.status === "cancelled") {
          state.graph.input.resetCalibration("explicit_reset");
          if (restorePrior && state.priorCameraIdentity === this.lastCameraIdentity) state.graph.input.restoreBodyMetrics(state.priorProfile);
        }
        // The visible Pause menu still borrows raw wrist frames after capture ends.
        if (!this.hostedFlat || this.hostedFlat.preparing || this.menuOpen || !state.graph.cv.running || !this.activeCvSource) {
          this.detachPrivateCameraPresentation();
          await state.graph.cv.stop();
          if (current()) state.graph.video.pause(this.videoElement());
        }
      }
      return this.getBodyCalibrationSnapshot();
    }
    if (state.status === "pending" || state.status === "cancelled") {
      state.status = "cancelled";
      if (state.source === "webcam") state.graph.input.resetCalibration("explicit_reset");
    }
    if (state.frameHandle !== null) cancelAnimationFrame(state.frameHandle);
    if (state.onFrame) state.host.app.off("update", state.onFrame);
    if (state.source === "webcam") {
      const participant = this.leaseParticipant;
      await state.graph.cv.stop();
      if (state.graph === this.graph) state.graph.video.pause(this.videoElement());
      if (state.leaseGeneration !== undefined) await aeroGameMediaLeaseCoordinator.releaseOwnedGeneration(participant, state.leaseGeneration);
    }
    return this.getBodyCalibrationSnapshot();
  }

  /** Re-request saved native proportions for the next real camera frame, not cached readiness. */
  restoreBodyCalibrationForPlay() {
    const state = this.bodyCalibration, choices = this.workoutModifiers ?? defaultWorkoutModifiers;
    if (!state || state.source !== "webcam" || state.graph !== this.graph || !["measured", "restored"].includes(state.status) ||
        !state.nativeProfile || state.cameraIdentity !== this.lastCameraIdentity || state.seated !== choices.seated) return false;
    // A half T-pose only measures the chosen arm, regardless of the prior workout.
    if ((state.activeHand ?? state.workoutHand) !== choices.oneHanded) return false;
    this.graph.input.restoreBodyMetrics(state.nativeProfile);
    return true;
  }

  /** Native first-run/manual calibration without a song, audio, or gameplay configuration. */
  async requestBodyCalibration({ source, profile = null, host = null, activeHand } = {}) {
    this.assertConnected();
    if (!["webcam", "xr"].includes(source)) throw new TypeError("Choose webcam or xr body calibration");
    if (activeHand !== undefined && activeHand !== null && activeHand !== "left" && activeHand !== "right") throw new TypeError("Choose left, right or two-handed body calibration");
    if (profile !== null && !(source === "webcam" ? isBodyMetricsProfile(profile) : isXrBodyMetrics(profile))) throw new TypeError("Invalid source-specific body profile");
    if (this.sessionStartRequested || this.menuStarting) throw new Error("Stop the workout before body calibration");
    if (source === "xr" && (!host?.app?.xr?.active || !host?.camera || !host.app.xr.session)) throw new Error("Body calibration requires a current XR host session");
    const requestGeneration = (this.bodyCalibrationRequestGeneration ?? 0) + 1;
    this.bodyCalibrationRequestGeneration = requestGeneration;
    return this.enqueueLifecycleIntent("body-calibration", async (owner) => {
      const current = () => requestGeneration === this.bodyCalibrationRequestGeneration && this.isLifecycleIntentOwner(owner);
      if (!current()) return this.getBodyCalibrationSnapshot();
      await this.cancelBodyTracking({ handoff: source === "webcam" });
      await this.cancelBodyCalibration({ preserveRequest: true });
      if (!current()) return this.getBodyCalibrationSnapshot();
      const graph = owner.graph, choices = this.workoutModifiers ?? defaultWorkoutModifiers;
      const state = { source, profile, host, graph, status: "pending", running: true, calibrationId: null, measuredProfile: null,
        measuredAt: -Infinity, tposeSinceMs: null, frameHandle: null, onFrame: null, lastPoseTimestamp: null,
        activeHand: activeHand === undefined ? choices.oneHanded : activeHand, workoutHand: choices.oneHanded,
        seated: choices.seated, xrSession: host?.app?.xr?.session ?? null, cameraIdentity: null, poseIdentity: null };
      this.bodyCalibration = state;
      try {
        if (source === "webcam") {
          if (typeof graph.input.restoreBodyMetrics !== "function" || typeof graph.input.captureBodyMetrics !== "function") throw new Error("Native body metrics input support is unavailable");
          if (document.hidden) throw new Error("Body calibration requires a visible page");
          // Existing lease policy always includes audio authority; no audio source is
          // loaded, decoded, started, sought, or used by this calibration-only path.
          const lease = await aeroGameMediaLeaseCoordinator.requestActionResources(this.leaseParticipant, Object.freeze(["camera", "audio"]));
          state.leaseGeneration = lease.generation; state.resourcesActive = true;
          if (!current() || !state.running) { await this.cancelBodyCalibration({ preserveRequest: true }); return this.getBodyCalibrationSnapshot(); }
          const retained = graph.video.getRetainedCameraStream();
          if (!retained || !retained.getVideoTracks().some(track => track.readyState === "live")) {
            const result = await graph.video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: "aero.mediapipe.live", mirrored: true }), { signal: this.activeAbort.signal });
            if (result.status !== "granted") throw new DOMException(result.message || "Camera unavailable", result.errorName || "NotFoundError");
          }
          if (!current() || !state.running) { await this.cancelBodyCalibration({ preserveRequest: true }); return this.getBodyCalibrationSnapshot(); }
          this.attachRetainedCamera();
          await graph.video.play(this.videoElement());
          if (!current() || !state.running) { await this.cancelBodyCalibration({ preserveRequest: true }); return this.getBodyCalibrationSnapshot(); }
          // Initial metadata belongs to this owner, not a later camera change.
          this.updateCameraIdentity(graph.video.describeSurface(this.videoElement()));
          this.setWebcamCalibrationCaptureEnabled(true);
          graph.input.setActiveHand(state.activeHand);
          graph.input.setMidGameRecalibrationEnabled(true);
          graph.input.resetCalibration("explicit_reset");
          state.cameraIdentity = this.lastCameraIdentity;
          if (profile !== null) graph.input.restoreBodyMetrics(profile);
          // This path deliberately bypasses startCv's outgoing Visual Test purpose check.
          // It owns only the existing live video/CV service, never a gameplay session.
          await graph.cv.start(this.activeCvSource);
          if (!current() || !state.running) { await this.cancelBodyCalibration({ preserveRequest: true }); return this.getBodyCalibrationSnapshot(); }
          state.video = this.videoElement();
          this.observeBodyFeed(state, () => state.running && this.bodyCalibration === state && state.graph === this.graph);
          const tick = () => {
            if (!state.running) return;
            this.runBodyCalibrationFrame(state, performance.now());
            if (state.running) state.frameHandle = requestAnimationFrame(tick);
          };
          state.frameHandle = requestAnimationFrame(tick);
        } else {
          // Returning setup can close before the first update. Keep validated
          // proportions now, not a body pose or a live calibration ID.
          this.hostedVrCalibration = profile ? { session: state.xrSession, body: null, mode: "flow", seq: 0,
            bodyMetricsProfile: profile, activeHand: state.workoutHand, seated: state.seated } : null;
          state.onFrame = () => this.runBodyCalibrationFrame(state, performance.now());
          host.app.on("update", state.onFrame);
        }
      } catch (error) { await this.cancelBodyCalibration({ preserveRequest: true }); throw error; }
      return this.getBodyCalibrationSnapshot();
    });
  }

  /** Consume current native measurements only; this pump never advances gameplay/audio. */
  runBodyCalibrationFrame(state, now) {
    if (!state.running || this.bodyCalibration !== state) return;
    const graph = state.graph, choices = this.workoutModifiers ?? defaultWorkoutModifiers;
    if (graph !== this.graph || document.hidden || state.workoutHand !== choices.oneHanded || state.seated !== choices.seated) {
      state.status = "cancelled"; state.measuredProfile = null; this.hostedVrCalibration = null;
      void this.cancelBodyCalibration(); return;
    }
    if (state.source === "webcam") {
      if (aeroGameMediaLeaseCoordinator.snapshot().ownerInstanceId !== this.instanceId) { state.status = "pending"; void this.cancelBodyCalibration(); return; }
      const surface = graph.video.describeSurface(this.videoElement());
      this.updateCameraIdentity(surface);
      if (this.lastCameraIdentity !== state.cameraIdentity) { state.status = "pending"; void this.cancelBodyCalibration(); return; }
      const frame = graph.cv.getLatestPoseFrame();
      if (frame && frame.timestampMs !== state.lastPoseTimestamp) {
        // A changed pose/mirror identity must cancel a queued restore, not silently re-request it.
        const identity = `${frame.sourceId}|${frame.mirrored}`;
        if (state.poseIdentity !== null && state.poseIdentity !== identity) { state.status = "pending"; void this.cancelBodyCalibration(); return; }
        state.poseIdentity = identity; state.lastPoseTimestamp = frame.timestampMs;
        graph.input.processPoseSample(frame, { sourceAspectRatio: surface.sourceAspectRatio, sourceChangeId: this.lastCameraIdentity });
      } else graph.input.advanceTime(now);
      const model = graph.input.getCalibrationModel(), captured = graph.input.captureBodyMetrics();
      if (!model.freshCalibrationRequired && captured !== null) {
        // Only an actual new native T-pose commit replaces prior measured geometry.
        if (model.calibrationMethod === "measured_t_pose" && state.calibrationId !== model.calibrationId) {
          state.profile = null; state.measuredProfile = captured;
        }
        state.calibrationId = model.calibrationId;
        state.measuredAt = state.lastPoseTimestamp;
        state.nativeProfile = state.profile ?? captured;
        state.measuredModel = model;
        state.status = model.calibrationMethod === "measured_t_pose" ? "measured" : "restored";
      } else if (!state.profile && !state.measuredProfile && !state.nativeProfile) { state.status = "pending"; state.calibrationId = null; }
      return;
    }
    state.trackingCurrent = false;
    const xr = state.host.app.xr;
    if (!xr.active || xr.session !== state.xrSession) { state.status = "pending"; this.hostedVrCalibration = null; void this.cancelBodyCalibration(); return; }
    if (!xr.views?.list?.length) { state.tposeSinceMs = null; state.captureProgress = 0; if (!state.profile && !state.measuredProfile && now - state.measuredAt >= XR_LOSS_PAUSE_MS) this.hostedVrCalibration = null; return; }
    const sources = (xr.input?.inputSources ?? []).filter(input => input.grip && !input.hand && (state.activeHand ? input.handedness === state.activeHand : ["left", "right"].includes(input.handedness)));
    if (state.xrSources && (state.xrSources.length !== sources.length || state.xrSources.some((input, index) => input !== sources[index]))) {
      state.status = "pending"; this.hostedVrCalibration = null; void this.cancelBodyCalibration(); return;
    }
    if (sources.length) state.xrSources = sources;
    const pose = (p, q) => p && q && [p.x, p.y, p.z, q.x, q.y, q.z, q.w].every(Number.isFinite) && Math.hypot(q.x, q.y, q.z, q.w) > 0 ?
      { position: { x: p.x, y: p.y, z: p.z }, orientation: { x: q.x, y: q.y, z: q.z, w: q.w } } : null;
    const head = pose(state.host.camera.getLocalPosition(), state.host.camera.getLocalRotation());
    const grips = { left: null, right: null };
    for (const input of xr.input?.inputSources ?? []) {
      if (["left", "right"].includes(input.handedness) && input.grip && !input.hand) grips[input.handedness] = pose(input.getLocalPosition?.(), input.getLocalRotation?.());
    }
    const current = { head, grips, activeHand: state.activeHand };
    const controllers = (state.activeHand ? [state.activeHand] : ["left", "right"]).map(side => (xr.input?.inputSources ?? []).find(input =>
      input.handedness === side && input.grip && !input.hand));
    const held = controllers.every(input => input && (input.selecting === true || input.squeezing === true));
    // These are native calibration conditions, NOT menu-selection polling. A required
    // controller releasing resets the real pose timer and permits another capture.
    if (!held) { state.tposeSinceMs = null; state.captureProgress = 0; state.captureConsumed = false; }
    const profile = state.profile ?? state.measuredProfile;
    const restored = profile && restoreXrBodyMetrics(profile, current);
    const capturing = held && !state.captureConsumed;
    const body = capturing ? (head ?
      xrTposeCalibration(grips, head, { activeHand: state.activeHand, seated: state.seated }) : null) : restored?.calibration;
    state.trackingCurrent = Boolean(restored || body);
    if (restored) state.measuredAt = now;
    if (!body) {
      state.tposeSinceMs = null; state.captureProgress = 0;
      if (!profile && now - state.measuredAt >= XR_LOSS_PAUSE_MS) { state.status = "pending"; state.calibrationId = null; this.hostedVrCalibration = null; }
      return;
    }
    // Replacement attempts retain a genuine prior commit until a new full hold succeeds.
    if (capturing && !profile) state.status = "pending";
    if (!capturing && state.status !== "pending") { state.measuredAt = now; return; }
    if (capturing) {
      if (state.tposeSinceMs === null) { state.tposeSinceMs = now; state.captureProgress = 0; return; }
      state.captureProgress = Math.max(0, Math.min(1, (now - state.tposeSinceMs) / XR_TPOSE_HOLD_MS));
      if (state.captureProgress < 1) return;
    }
    const seq = (this.bodyCalibrationSequence ?? 0) + 1;
    const calibrationId = `${this.instanceId}:body-calibration:${seq}`;
    // The native helper derives symmetric full-grid reach from the selected arm,
    // or measures both controllers when calibration is two-handed.
    const measuredProfile = capturing ? captureXrBodyMetrics({ committed: true, calibrationId, calibration: body, head, grips, activeHand: state.activeHand, seated: state.seated }) : state.measuredProfile;
    if (capturing && measuredProfile === null) { state.tposeSinceMs = null; state.captureProgress = 0; return; }
    this.bodyCalibrationSequence = seq;
    state.calibrationId = calibrationId; state.measuredProfile = measuredProfile; state.measuredAt = now;
    state.status = capturing ? "measured" : "restored";
    if (capturing) { state.profile = null; state.captureConsumed = true; state.tposeSinceMs = null; }
    // Partial holds never replace saved geometry. Only the genuine commit above
    // installs a new measured profile; Play still reanchors against CURRENT poses.
    // Keep the workout compatibility guard separate from the arm used to measure.
    this.hostedVrCalibration = { session: state.xrSession, body, mode: "flow", seq,
      bodyMetricsProfile: state.profile ?? measuredProfile, activeHand: state.workoutHand, seated: state.seated };
  }

  /** Pause-only capability: borrow the admitted run, never acquire another lease/session. */
  canRequestPausedBodyCalibration() {
    const graph = this.graph, host = this.hostedVr ?? this.hostedFlat;
    const calibration = this.bodyCalibration;
    if (!graph || !host || host.preparing || this.hostedPlayEnding || document.hidden ||
        (calibration?.running && (!calibration.pausedOwner || this.isPausedBodyCalibrationCurrent(calibration))) ||
        !this.sessionStartRequested || this.activeSessionAction !== "start" || !this.isCurrent(this.connectedGeneration, graph)) return false;
    const session = graph.gameplay.getSnapshot().session;
    if (session.purpose !== "play" || session.state !== "paused_manual" || !["camera", "xr"].includes(this.sessionInputKind)) return false;
    if (this.sessionInputKind === "xr") return Boolean(this.hostedVr && this.xrPresentation && host.app.xr.active && host.app.xr.session && this.equipmentModeForSession(session));
    const lease = aeroGameMediaLeaseCoordinator.snapshot();
    return lease.ownerInstanceId === this.instanceId && Boolean(graph.video.getRetainedCameraStream()?.getVideoTracks().some(track => track.readyState === "live"));
  }

  /** Exact native run/host ownership, including while asynchronous camera start/stop settles. */
  isPausedBodyCalibrationCurrent(state) {
    const owner = state.pausedOwner, graph = state.graph;
    if (!owner || this.bodyCalibration !== state || !this.isSessionCurrent(owner.sessionGeneration, owner.connectionGeneration, graph) ||
        (this.hostedVr ?? this.hostedFlat) !== owner.host || this.hostedPlayEnding || document.hidden ||
        !this.sessionStartRequested || this.activeSessionAction !== "start" || this.sessionInputKind !== owner.inputKind) return false;
    const session = graph.gameplay.getSnapshot().session;
    if (session.purpose !== "play" || session.state !== "paused_manual") return false;
    if (state.source === "xr") return this.xrPresentation === owner.presentation && state.host.app.xr.active && state.host.app.xr.session === state.xrSession;
    const lease = aeroGameMediaLeaseCoordinator.snapshot();
    return lease.ownerInstanceId === this.instanceId && lease.generation === owner.leaseGeneration;
  }

  /** Start a NEW measured hold in the current paused run; the existing host tick consumes frames. */
  async requestPausedBodyCalibration() {
    this.assertConnected();
    if (!this.canRequestPausedBodyCalibration()) throw new Error("Paused body calibration is unavailable");
    const graph = this.graph, host = this.hostedVr ?? this.hostedFlat, choices = this.workoutModifiers ?? defaultWorkoutModifiers;
    const source = this.sessionInputKind === "xr" ? "xr" : "webcam", previous = this.bodyCalibration;
    const compatiblePrevious = previous?.source === source && previous.graph === graph && previous.activeHand === choices.oneHanded && previous.seated === choices.seated &&
      previous.cameraIdentity === this.lastCameraIdentity && (!previous.pausedOwner || this.isPausedBodyCalibrationCurrent(previous));
    // Geometry only. Never feed this into the NEW hold; Cancel may re-request it
    // through the normal current-pose restore path, without old readiness/IDs.
    const priorProfile = source === "webcam" ? graph.input.captureBodyMetrics() ?? (compatiblePrevious ? previous.nativeProfile ?? previous.priorProfile : null) :
      this.xrPresentation.bodyMetricsHand === choices.oneHanded && this.xrPresentation.bodyMetricsSeated === choices.seated ? this.xrPresentation.bodyMetricsProfile : null;
    const state = { source, profile: null, priorProfile, priorCameraIdentity: this.lastCameraIdentity, host, graph, status: "pending", running: true, resourcesActive: true,
      calibrationId: null, measuredProfile: null, measuredAt: -Infinity, tposeSinceMs: null,
      frameHandle: null, onFrame: null, lastPoseTimestamp: null, activeHand: choices.oneHanded, workoutHand: choices.oneHanded, seated: choices.seated,
      xrSession: source === "xr" ? host.app.xr.session : null, cameraIdentity: null, poseIdentity: null,
      pausedOwner: { host, presentation: this.xrPresentation, inputKind: this.sessionInputKind,
        connectionGeneration: this.connectedGeneration, sessionGeneration: this.sessionGeneration,
        leaseGeneration: aeroGameMediaLeaseCoordinator.snapshot().generation } };
    this.bodyCalibration = state;
    try {
      if (source === "xr") {
        // No video/CV/camera recovery or XR enter path is reachable from this branch.
        this.hostedVrCalibration = null;
        const presentation = this.xrPresentation;
        presentation.playCalibrationId = null; presentation.tposeSinceMs = null; presentation.keptCalibration = false;
        presentation.bodyMetricsProfile = null; presentation.recalibrate = false;
      } else {
        this.attachRetainedCamera();
        await graph.video.play(this.videoElement());
        if (!state.running || !this.isPausedBodyCalibrationCurrent(state)) {
          if (this.bodyCalibration === state) await this.cancelPausedBodyCalibration();
          return this.getBodyCalibrationSnapshot();
        }
        this.updateCameraIdentity(graph.video.describeSurface(this.videoElement()));
        state.cameraIdentity = this.lastCameraIdentity;
        this.setWebcamCalibrationCaptureEnabled(true);
        graph.input.setActiveHand(state.activeHand);
        graph.input.setMidGameRecalibrationEnabled(true);
        graph.input.resetCalibration("explicit_reset");
        await graph.cv.start(this.activeCvSource);
        if (!state.running || !this.isPausedBodyCalibrationCurrent(state)) {
          // No cleanup against a newer owner. Its own lifecycle owns that stream.
          if (this.bodyCalibration === state) await this.cancelPausedBodyCalibration();
        } else {
          state.video = this.videoElement();
          this.observeBodyFeed(state, () => state.running && this.isPausedBodyCalibrationCurrent(state));
        }
      }
      return this.getBodyCalibrationSnapshot();
    } catch (error) {
      if (this.bodyCalibration === state) await this.cancelPausedBodyCalibration();
      throw error;
    }
  }

  /** Called by the ALREADY mounted menu update; no additional loop or synthetic samples. */
  advancePausedBodyCalibration() {
    const state = this.bodyCalibration;
    if (!state?.pausedOwner || !state.running) return this.getBodyCalibrationSnapshot();
    if (!this.isPausedBodyCalibrationCurrent(state)) {
      state.status = "cancelled"; state.running = false; state.resourcesActive = false;
      return this.getBodyCalibrationSnapshot();
    }
    this.runBodyCalibrationFrame(state, performance.now());
    const snapshot = this.getBodyCalibrationSnapshot();
    if (state.source === "xr" && state.appliedCalibrationId !== snapshot.calibrationId && state.measuredProfile &&
        ["measured", "restored"].includes(snapshot.status) && snapshot.fresh && snapshot.tracking && this.isPausedBodyCalibrationCurrent(state)) {
      const presentation = state.pausedOwner.presentation, body = this.hostedVrCalibration.body;
      const mode = this.equipmentModeForSession(state.graph.gameplay.getSnapshot().session);
      presentation.estimatedBody = false;
      presentation.body = body; presentation.mode = mode; presentation.calibration = xrModeCalibration(body, mode);
      presentation.playCalibrationSeq += 1;
      presentation.playCalibrationId = `xr-play-calibration:${this.sessionGeneration}:${presentation.playCalibrationSeq}`;
      presentation.tposeSinceMs = null; presentation.lostSinceMs = null; presentation.recalibrate = false; presentation.recentred = true;
      presentation.replaceBody = false; presentation.spaceReset = false; // Just measured here: Resume must not place it again.
      presentation.bodyMetricsProfile = state.measuredProfile; presentation.bodyMetricsHand = state.activeHand; presentation.bodyMetricsSeated = state.seated;
      state.graph.renderer.setXrRig(xrRendererRig(presentation.calibration));
      state.appliedCalibrationId = snapshot.calibrationId;
    }
    return snapshot;
  }

  /** End only this borrowed calibration owner, leaving the actual run paused. */
  async cancelPausedBodyCalibration() {
    if (!this.bodyCalibration?.pausedOwner) return this.getBodyCalibrationSnapshot();
    return this.cancelBodyCalibration();
  }

  /** Recover the active Play transport, not just its calibration label. Serialized with Start/selection so no stale camera operation can commit after a newer action. */
  async forceCalibrate() { return this.recoverPlayCamera(true); }

  async recoverPlayCamera(forceReset = false) {
    this.assertConnected();
    return this.enqueueLifecycleIntent("recover-play-camera", async (owner) => {
      const graph = owner.graph; const connectionGeneration = owner.connectionGeneration; const sessionGeneration = this.sessionGeneration;
      const participant = this.leaseParticipant;
      const current = () => this.isLifecycleIntentOwner(owner) && this.isSessionCurrent(sessionGeneration, connectionGeneration, graph);
      if (!current() || graph.gameplay.getSnapshot().session.purpose === "visual_test" || !this.sessionStartRequested || this.activeSessionAction !== "start" || ["completed", "stopped"].includes(graph.gameplay.getSnapshot().session.state)) return this.getSnapshot();
      const previousTransportTail = this.transportIntentTail;
      const menuTransition = this.menuTransitionGeneration;
      const recoveryCurrent = () => current() && this.menuTransitionGeneration === menuTransition;
      const failRecovery = (error) => {
        if (!current()) return;
        this.menuOpen = true; this.menuDisposition = "active-paused"; this.menuPauseArmed = true;
        this.handleError(new Error(`Camera calibration unavailable: ${errorMessage(error)}. Retry Calibrate or Start.`));
        this.publish("session_changed");
      };
      await Promise.all([this.menuPauseTail, previousTransportTail, this.audioSyncTail]);
      if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
      this.stopFrameLoop(); this.detachPrivateCameraPresentation();
      // Freeze gameplay before the first asynchronous pause settles. The audio
      // service may continue briefly; no display frame can judge that interval.
      const playingBeforePause = graph.gameplay.getSnapshot().session;
      if (playingBeforePause.state === "playing" || playingBeforePause.state === "countdown") {
        graph.gameplay.pause(Math.max(performance.now(), Number(playingBeforePause.timestampMs ?? 0)), "force_calibration");
      }
      await Promise.allSettled([graph.audio.pause(), graph.cv.stop()]);
      if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
      graph.video.pause(this.videoElement());
      // Force only a fresh input pose. Gameplay reset/seek clears the scored run,
      // so retain its exact timeline and judgement generation through recovery.
      // Audio pause settles before alignment; never synchronizePausedClock here:
      // that coordinator method is an explicit seek which clears run truth.
      try { await this.pauseAudioForGameplay(graph, graph.gameplay.getSnapshot().session, true); }
      catch (error) { failRecovery(error); return this.getSnapshot(); }
      if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
      // 0.0.90 (htsg): only reset calibration if no valid calibration exists.
      // Once calibrated, it persists until an explicit reset or page refresh.
      const inputSnapshot = graph.input.getSnapshot();
      const hasCalibration = inputSnapshot?.calibration?.calibrationId != null;
      if (forceReset || !hasCalibration) graph.input.resetCalibration(forceReset ? "explicit_reset" : "calibration_required");
      const retainedBefore = graph.video.getRetainedCameraStream();
      let leaseGeneration = null; let leaseAcquired = false; let cameraAcquisitionAttempted = false; let committed = false;
      try {
        if (document.hidden) throw new Error("Camera recovery needs a visible page. Return to the tab and retry Calibrate.");
        const before = aeroGameMediaLeaseCoordinator.snapshot();
        const lease = await aeroGameMediaLeaseCoordinator.requestActionResources(participant, Object.freeze(["camera", "audio"]));
        leaseGeneration = lease.generation; leaseAcquired = lease.generation !== before.generation;
        if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
        graph.gameplay.setLeaseSnapshot(lease);
        const retained = graph.video.getRetainedCameraStream();
        if (!retained || (typeof retained.getVideoTracks === "function" && !retained.getVideoTracks().some((track) => track.readyState === "live"))) {
          cameraAcquisitionAttempted = true;
          const result = await graph.video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: "aero.mediapipe.live", mirrored: true }), { signal: this.activeAbort.signal });
          if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
          if (result.status !== "granted") throw new Error(result.message || "Camera unavailable");
        }
        this.attachRetainedCamera();
        const surface = await graph.video.play(this.videoElement());
        if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
        if (surface?.playbackState === "error") throw new Error("Camera preview could not play");
        await this.startCv();
        if (!recoveryCurrent()) { if (current() && !this.menuOpen) failRecovery(new Error("Recovery was interrupted")); return this.getSnapshot(); }
        if (graph.cv.getStatus().lifecycleState !== "running") throw new Error("Camera detection did not start");
        committed = true;
        this.lastError = null;
        this.startFrameLoop(); this.syncCameraPresentation(); this.publish("session_changed");
        return this.getSnapshot();
      } catch (error) {
        if (current()) failRecovery(error);
        return this.getSnapshot();
      } finally {
        if (!committed && leaseGeneration !== null) {
          await this.rollbackUncommittedMediaAction(graph, participant, leaseGeneration, leaseAcquired, retainedBefore, cameraAcquisitionAttempted, false).catch((error) => { if (current()) this.handleError(error); });
          if (current()) { this.activeCvSource = null; this.syncCameraPresentation(); }
        }
      }
    });
  }

  /** Prepare a real API package family without exporting or persisting it. */
  async prepareConvertedSong(bundle, song, source, options = {}) {
    this.assertConnected();
    const graph = this.graph, generation = this.connectedGeneration;
    const sourceAudio = bundle?.audioManifest?.source?.provider === "beatsaver" && bundle.audioManifest.source.serverDelivered === false;
    // Original server JSON contains source-audio hashes, not the rendered Ogg hash.
    // Only unchanged server-final providers retain the encoded-family fast path.
    const encodedFamilyJson = sourceAudio ? undefined : options.encodedFamilyJson;
    const signal = this.activeAbort?.signal
      ? options.signal ? AbortSignal.any([options.signal, this.activeAbort.signal]) : this.activeAbort.signal
      : options.signal;
    signal?.throwIfAborted();
    if (!bundle || bundle.schema !== "aerobeat/generated-converted-charts" || bundle.version !== 1 || !Array.isArray(bundle.packages) || !bundle.packages.length) throw new TypeError("Unsupported converted chart bundle");
    const name = bundle.songFilename;
    if (typeof name !== "string" || !name || name.includes("/") || name.includes("\\")) throw new TypeError("Invalid bundle songFilename");
    if (sourceAudio) {
      const manifest = validateGeneratedAudioManifest(bundle.audioManifest);
      if (source.sourceProvider !== "beatsaver" || source.sourceId.toLowerCase() !== manifest.source.mapId) throw new TypeError("BeatSaver source identity mismatch");
    } else if (bundle.audioManifest?.source?.serverDelivered !== true || bundle.audioManifest?.edits?.leadSeconds !== 0 || bundle.audioManifest?.edits?.gainDb !== 0 || bundle.audioManifest?.verify?.kind !== "sha256") throw new TypeError("Server-final audio required");
    if (!(song instanceof Uint8Array)) throw new TypeError("Rendered song bytes required");
    const annotations = Object.getOwnPropertyDescriptor(bundle, "musicalVariants");
    if (annotations && (!("value" in annotations) || !annotations.enumerable)) throw new TypeError("musicalVariants must be an own data field");
    // Existing source-family worker validates original selected bindings BEFORE
    // replacing audio, hashes the actual rendered bytes and rebinds native packages.
    // 51lp1: it receives the original response text and returns encoded JSON for
    // Content's own Worker plus small per-package summaries; no package graph is
    // cloned or walked here. Programmatic object callers serialize once.
    const rebound = sourceAudio ? await prepareRenderedSourceFamily(options.encodedFamilyJson ?? JSON.stringify(bundle), song, source, { ...options, signal }) : null;
    if (rebound) options.onProgress?.({ phase: 'import', state: 'rebound' });
    // Lookahead can validate source bytes early, but must not replace the next
    // song's exclusive audio token or prepared library family before playback.
    if (options.waitForTurn) await abortablePreparation(options.waitForTurn(), signal);
    const asset = rebound ? rebound.assets[0]
      : { path: name, kind: "audio", hash: `sha256:${bundle.audioManifest.verify.sha256}`, bytes: song };
    const packageIds = new Set();
    const entries = rebound ? rebound.entries : bundle.packages.map((entry) => {
      if (typeof entry.packageId !== "string" || !entry.packageId || entry.packageId !== entry.package?.packageId || packageIds.has(entry.packageId) || typeof entry.packageHash !== "string" || !entry.packageHash) throw new TypeError("Immutable final package identity/hash required");
      packageIds.add(entry.packageId);
      return { packageId: entry.packageId, difficultyId: entry.difficulty, label: entry.difficulty,
        wrapper: { package: entry.package, packageHash: entry.packageHash, assets: [asset], ...(annotations ? { musicalVariants: annotations.value } : {}) } };
    });
    if (rebound) for (const entry of entries) packageIds.add(entry.packageId);
    const initialEntry = initialPreparedDifficulty(entries, options.difficulty);
    // The original API JSON is what gets stored. Entries and bundle may be summaries (package-summary.js);
    // Content validated the whole family and plays it through its own handle.
    const family = { packageId: initialEntry.packageId, entries, bundle, song, source, cacheJson: options.encodedFamilyJson,
      graph, generation, signal, cacheState: "pending", published: false, contentHandle: null, audioToken: null, collectionId: "", collection: null };
    try {
      if (options.checkpoint) await abortablePreparation(Promise.resolve().then(options.checkpoint), signal);
      signal?.throwIfAborted();
      if (!this.isCurrent(generation, graph)) throw new DOMException("Song preparation stale", "AbortError");
      if (annotations) {
        const bindings = Object.getOwnPropertyDescriptor(annotations.value, "chartBindings")?.value;
        if (!Array.isArray(bindings) || bindings.length !== entries.length || new Set(bindings.map(binding => binding?.packageId)).size !== entries.length || bindings.some(binding => !packageIds.has(binding?.packageId))) throw new TypeError("musicalVariants must bind exactly the bundle packages");
      }
      // Warm this attached renderer's real programs during Preview/loading,
      // alongside acquisition/preparation, and join the SAME request before use.
      // A mid-run lookahead skips this: the same graph already warmed them, and
      // shader/GPU work must not compete with the song being played.
      // 51lp1: warm the surface hosted play actually uses. Warming the element's
      // own canvas is lost when Start calls attachHosted, whose fresh hosted
      // world then links its pool programs during song 1.
      // A parked world warms its own pools (renderer attachHosted → prewarmGameplayPools);
      // a second prepareGameplayPrograms pass only redraws cached programs, and ran
      // through song 1. Only a refused park warms (and joins) the element's canvas.
      const parked = Boolean(options.prewarmPrograms && options.programHost && this.parkRendererInHost(graph, options.programHost));
      const programsReady = options.prewarmPrograms && !parked && typeof graph.renderer?.prepareGameplayPrograms === "function"
        ? abortablePreparation(graph.renderer.prepareGameplayPrograms({ signal }), signal) : null;
      if (programsReady) void programsReady.catch(() => {});
      // Normal Audio validates the descriptor and verifies the final byte SHA
      // before decode. Its owned token may warm while Content validates the full
      // family; neither may activate until BOTH preparations have completed.
      const audioPreparation = options.prewarmAudio && graph.audio?.[nextAudioSource];
      let audioReady;
      if (audioPreparation) {
        // These bytes were already checked against the manifest (BeatSaver: in the import worker;
        // server-final: while acquiring). Audio checks its own copy again before decoding.
        const whole = song.byteOffset === 0 && song.byteLength === song.buffer.byteLength;
        const input = { ...songAudioDetails(family.packageId, initialEntry.wrapper.package.song, sourceAudio ? validateGeneratedAudioManifest(bundle.audioManifest) : null),
          arrayBuffer: whole ? song.buffer : song.slice().buffer,
          expectedHash: { algorithm: "SHA-256", value: asset.hash.slice(7) } };
        this.preparedAudioFamily = family;
        audioReady = abortablePreparation(audioPreparation.prepare(input, { signal }), signal);
        void audioReady.catch(() => {}); // Observe early rejection while the full family is pending.
        // Content copies the same bytes next: let a frame run between the two.
        if (options.checkpoint) await abortablePreparation(Promise.resolve().then(options.checkpoint), signal);
        signal?.throwIfAborted();
        if (!this.isCurrent(generation, graph)) throw new DOMException("Song preparation stale", "AbortError");
      }
      // API families forward encoded text (the original response, or the import
      // Worker's rebound family), not a main-thread serialization. The normal SDK
      // Worker parses and fully validates it. Programmatic server-final object
      // callers retain the SDK's unchanged atomic API.
      const contentStarted = performance.now();
      const contentHandle = rebound ? graph.content.prepareEncodedPackageFamily(rebound.familyJson, { assets: rebound.assets, signal })
        : encodedFamilyJson === undefined ? graph.content.preparePackageFamily(entries.map((entry) => entry.wrapper), { signal })
          : graph.content.prepareEncodedPackageFamily(encodedFamilyJson, { assets: [asset], signal });
      songPrepMeasure("content-capture", contentStarted);
      family.contentHandle = await contentHandle;
      songPrepMeasure("content-family", contentStarted);
      options.onProgress?.({ phase: 'import', state: 'content-ready' });
      signal?.throwIfAborted();
      const identity = { sourceProvider: source.sourceProvider, sourceId: source.sourceId, packageHashes: entries.map(entry => entry.wrapper.packageHash) };
      family.collectionId = `collection:${(await prefixedSha256(canonicalJson(identity))).slice(7)}`;
      signal?.throwIfAborted();
      if (!this.isCurrent(generation, graph)) throw new DOMException("Song preparation stale", "AbortError");
      family.collection = { collectionId: family.collectionId, songName: source.songName || String(entries[0].wrapper.package.songName ?? source.sourceId),
        sourceProvider: `aerobeat-api-${source.sourceProvider}`, sourceId: source.sourceId,
        difficulties: entries.map(({ packageId, difficultyId, label }) => ({ packageId, difficultyId, label })) };
      if (audioReady) family.audioToken = await audioReady;
      // Home/Preview warm the parked hosted world in the background: Start unparks
      // that same world and the warm keeps running through the countdown, which
      // joins it (holdCountdownForHostedWarm), so song 1 links nothing.
      // A refused park (busy renderer) warms the element's own canvas instead: join that as before.
      if (programsReady && !await programsReady) throw new Error("Gameplay programs could not be prepared");
      signal?.throwIfAborted();
      if (!this.isCurrent(generation, graph)) throw new DOMException("Song preparation stale", "AbortError");
    } catch (error) { this.releaseMemorySongFamily(family); throw error; }
    family.collection = Object.freeze({ ...family.collection, activePackageId: family.packageId });
    this.memorySongFamilies ??= new Map();
    // Retain the playing family and at most one incoming family, not the whole library.
    for (const [id, prior] of this.memorySongFamilies) if (prior !== this.activeMemorySongFamily) {
      this.memorySongFamilies.delete(id);
      this.releaseMemorySongFamily(prior);
    }
    this.memorySongFamilies.set(family.collectionId, family);
    if (family.audioToken && signal) {
      const abort = () => {
        if (family !== this.activeMemorySongFamily && family !== this.pendingMemorySongFamily && this.memorySongFamilies.get(family.collectionId) === family) this.memorySongFamilies.delete(family.collectionId);
        this.releaseMemorySongFamily(family);
      };
      signal.addEventListener("abort", abort, { once: true });
      family.dropPreparationAbort = () => signal.removeEventListener("abort", abort);
    }
    const selection = Object.freeze({ collectionId: family.collectionId, packageId: family.packageId });
    if (!options.deferRefresh) await this.refreshLibrary(generation, { autoSelect: false, preparedSelection: selection, signal: options.signal });
    options.signal?.throwIfAborted();
    return selection;
  }

  /** Menu-idle preparation: build the hosted gameplay world in the menu's app
   * and park it hidden, the same state every hosted run ends in. Its pool
   * programs then link before Start, and hosted Start only unparks it.
   * No-op while gameplay renders or a hosted run owns the renderer.
   * Returns whether the hosted world is parked in this host.
   * @param {AeroGame["graph"]} graph @param {{app:any,camera:any,parent?:any}} host */
  parkRendererInHost(graph, host) {
    const renderer = graph?.renderer;
    if (!host?.app || !host.camera?.camera || typeof renderer?.attachHosted !== "function" || typeof renderer.parkHosted !== "function") return false;
    // The measured pre-song webcam owner stays running on Home/Preview until Start
    // (restoreBodyCalibrationForPlay). It draws nothing with the renderer, so it must
    // not block this; skipping here left song 1 linking the fresh hosted world (51lp1).
    const calibration = this.bodyCalibration;
    if (calibration?.running && (calibration.source !== "webcam" || calibration.pausedOwner)) return false;
    if (this.hostedVr || this.hostedFlat || this.hostedPlayEnding || this.xrPresentation || this.frameLoop) return false;
    const hosted = renderer.describe?.().hosted;
    if (hosted?.parked && renderer.app === host.app) { renderer.releaseHostedScene?.(); return true; }
    if (hosted?.active) return false;
    // attachHosted destroys the standalone app. Let pending GLB callbacks use
    // its texture handlers first, but never wait on shader warm-up or a hung load.
    if (renderer.app && renderer.app !== host.app && renderer.gameplayAssetLoader?.state === "loading") {
      const now = performance.now();
      if (this.pendingPark?.app !== renderer.app) this.pendingPark = { app: renderer.app, deadline: now + 1000 };
      if (now < this.pendingPark.deadline) return false; // Menu retries every 500 ms.
    }
    this.pendingPark = null;
    renderer.attachHosted(host);
    renderer.parkHosted();
    return true;
  }

  /** 51lp1: the initial hosted count holds on "1" while the parked world's pool warm
   * is still linking (renderer gameplayAssets "loading"), so song 1 links no programs.
   * The countdown itself never waits; "1" is held at most HOSTED_WARM_JOIN_MAX_MS
   * once per session, so a slow or stuck warm costs Start at most 2.3 s.
   * @returns {boolean} true while this frame must not advance the countdown */
  holdCountdownForHostedWarm(graph, session, countdown, nowMs) {
    if (this.radioSlot?.untilStartMs) return false; // Radio: no other hold may push a song past its slot start.
    if (countdown?.gameplayTimeFrozen === false) return false; // A radio live countdown runs over playing audio and is never held.
    if (!(this.hostedFlat || this.hostedVr) || session.purpose !== "play" || session.state !== "countdown"
      || countdown?.reason !== "initial_start" || countdown.value !== 1) return false;
    let hold = this.hostedWarmHold;
    if (hold?.sessionGeneration !== this.sessionGeneration || hold.graph !== graph) {
      hold = this.hostedWarmHold = { sessionGeneration: this.sessionGeneration, graph, sinceMs: nowMs, released: false };
    }
    if (hold.released) return false;
    if (nowMs - hold.sinceMs >= HOSTED_WARM_JOIN_MAX_MS || graph.renderer?.describe?.().gameplayAssets?.state !== "loading") hold.released = true;
    return !hold.released;
  }

  /** 8h3fe: refresh this frame's equipment poses for rendering only, never scoring.
   * XR rebuilds its grips like the transport-render path (no clock, result unscored);
   * webcam drops the stale override so renderGameplay resolves the live pose input. */
  refreshEquipmentWithoutScoring(graph, session, xrPlay, frameNow) {
    if (xrPlay) this.xrPlayFrame(graph, session, frameNow, null);
    this.currentEquipmentPoses = null;
  }

  /** Clear only this family's exclusive native preparation, never a newer owner's slot. */
  clearPreparedAudio(family) {
    if (this.preparedAudioFamily !== family) return;
    this.preparedAudioFamily = null;
    family.audioToken = null;
    family.graph.audio?.[nextAudioSource]?.clear();
  }

  /** Drop only an unneeded SDK handle; active/cache-deleted and selecting families still own it. */
  releaseMemorySongFamily(family, force = false) {
    if (!family) return;
    if (this.expectedNextMemorySongFamily === family) this.expectedNextMemorySongFamily = null;
    if (!force && (family === this.activeMemorySongFamily || family === this.pendingMemorySongFamily)) {
      family.releaseWhenUnused = true; return;
    }
    this.clearPreparedAudio(family);
    family.dropPreparationAbort?.();
    if (!family.contentHandle) return;
    const handle = family.contentHandle; family.contentHandle = null;
    try { family.graph.content.releasePreparedPackageFamily(handle); }
    catch (error) {
      // Aborted or destroyed SDK ownership is already unusable and must not block detach.
      if (!["operation_aborted", "prepared_family_invalid", "service_destroyed"].includes(error?.code)) throw error;
    }
  }

  /** Bind a consumed prefetch to this foreground map's native preparation deadline. */
  bindMemorySongPreparation(selection, signal) {
    const family = this.memorySongFamilies?.get(selection?.collectionId);
    if (!signal || family?.graph !== this.graph || family.generation !== this.connectedGeneration
      || !family.entries.some((entry) => entry.packageId === selection?.packageId)) return;
    signal.throwIfAborted();
    family.signal?.throwIfAborted();
    family.signal = family.signal ? AbortSignal.any([family.signal, signal]) : signal;
  }

  /** Caching is never a Start prerequisite; countdown/calibration are not real playback. */
  persistPlayingMemorySong(session) {
    const family = this.activeMemorySongFamily, graph = this.graph;
    if (!family || family.cacheState !== "pending" || family.signal?.aborted
      || !this.isCurrent(family.generation, family.graph) || family.graph !== graph
      || session.purpose !== "play" || session.state !== "playing" || !this.sessionStartRequested
      || this.desiredLibrarySelection?.collectionId !== family.collectionId
      || this.desiredLibrarySelection?.packageId !== session.packageId
      || graph.content.getSnapshot().packageId !== session.packageId
      || !family.entries.some((entry) => entry.packageId === session.packageId)) return;
    family.cacheState = "writing";
    // Defer construction/transfer until after the genuine native playing transition.
    // The worker owns this copy; it must not detach the active family's shared song.
    family.cachePromise = Promise.resolve().then(async () => {
      family.signal?.throwIfAborted();
      if (!this.isCurrent(family.generation, graph) || this.activeMemorySongFamily !== family) throw new DOMException("Song cache stale", "AbortError");
      const selection = await importConvertedSong(this, family.bundle, family.song.slice(), family.source, { signal: family.signal, deferRefresh: true, cacheJson: family.cacheJson });
      if (selection.collectionId !== family.collectionId) throw new Error("Cached song identity mismatch");
      family.cacheState = "stored";
      const collection = selection.collection;
      if (this.isCurrent(family.generation, graph) && this.memorySongFamilies?.get(family.collectionId) === family) {
        const persisted = productLibraryCollections([{ ...collection, sourceProvider: family.collection.sourceProvider }], this.libraryView.selectedCollectionId, this.libraryView.selectedPackageId)[0];
        if (!persisted) throw new Error("Cached song collection is unavailable");
        const collections = Object.freeze(this.libraryView.collections.map((entry) => entry.collectionId === family.collectionId ? persisted : entry));
        this.libraryView = Object.freeze({ ...this.libraryView, collections, songs: publicLibrarySongs(collections) });
        this.memorySongFamilies.delete(family.collectionId);
      }
      // Do not refresh/reselect/clear the live content or decode its audio again.
      if (this.isCurrent(family.generation, graph) && this.activeMemorySongFamily === family && !family.signal?.aborted) {
        this.emitGameEvent("import_changed", { collectionId: family.collectionId, packageCount: family.entries.length, cacheState: "stored" });
      }
    }).catch((error) => {
      family.cacheState = error?.name === "AbortError" ? "cancelled" : "failed";
      family.cacheError = error;
      if (this.isCurrent(family.generation, graph) && this.activeMemorySongFamily === family && !family.signal?.aborted) {
        this.emitGameEvent("import_changed", { collectionId: family.collectionId, cacheState: family.cacheState });
      }
    });
  }

  /** @param {unknown} source */
  async selectContent(source) {
    this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview();
    const normalized = contentSource(source);
    return this.enqueueLifecycleIntent("content-select", (owner) => this.performSelectContent(normalized, owner));
  }

  /** Only the selected downloaded difficulty is regenerated; never acquire BeatSaver again. */
  async reprocessSelectedBoxing(setup, owner) {
    const graph = owner.graph;
    const content = graph.content.getSnapshot();
    if (content.state !== "ready" || !this.libraryView.selectedPackageId || content.packageId !== this.libraryView.selectedPackageId) return;
    // Server-authored packages must retain the server's chart truth, including between runs.
    if (!["beatsaver", "local"].includes(this.libraryView.collections.find((entry) => entry.collectionId === this.libraryView.selectedCollectionId)?.sourceProvider)) return;
    const session = graph.gameplay.getSnapshot().session;
    // Active runs keep their locked gameplay truth; live reprocessing applies between runs.
    if (this.sessionStartRequested && !["idle", "stopped", "completed"].includes(session.state)) return;
    const target = librarySelectionTarget(this.libraryView.collections, this.libraryView.selectedCollectionId, this.libraryView.selectedPackageId);
    if (!target || typeof graph.authoring.reprocessBoxing !== "function" || typeof graph.content.replaceBoxingPackage !== "function") return;
    try {
      const replacement = await graph.authoring.reprocessBoxing({ key: target.packageKey, packageId: target.packageId }, {
        guardSpacing: setup.guardSpacing, ...(setup.sameHandPunchMinGapMs > 0 ? { sameHandPunchMinGapMs: setup.sameHandPunchMinGapMs } : {}), uppercutOppositeLane: setup.uppercutOppositeLane, anyOppositeLane: setup.anyOppositeLane
      });
      if (!this.isLifecycleIntentOwner(owner) || graph.content.getSnapshot().packageId !== target.packageId) return;
      if (this.sessionStartRequested && !["idle", "stopped", "completed"].includes(graph.gameplay.getSnapshot().session.state)) return;
      await graph.content.replaceBoxingPackage(replacement);
      if (!this.isLifecycleIntentOwner(owner)) return;
      if (!session.packageId || ["idle", "stopped", "completed"].includes(session.state)) this.configureGameplayFromContent(false);
      this.syncContentPlayback();
      this.publish("content_changed");
    } catch (error) {
      if (error?.code === "source_cache_unavailable") return;
      if (this.isLifecycleIntentOwner(owner)) throw error;
    }
  }

  /** Hide the finished song's scene when the next one does not follow at once (loading card, error, exit). */
  releaseKeptScene() { this.graph?.renderer.releaseHostedScene?.(); }

  /** Between playlist songs in VR only: draw a frame before the next piece of setup work. Recheck ownership after it. */
  async songChangeFrame() {
    const host = this.hostedVr;
    if (host?.preparing && host.app?.xr?.active) { await hostedFrameBreak(host.app); host.lastFrameBreakAt = performance.now(); }
  }

  /** At a playlist song change, let a frame through once about 8 ms of work has run since the last one (aq9l7). */
  async songChangeSlice() {
    const host = this.hostedVr;
    if (host?.afterCompletedSong && !(performance.now() - host.lastFrameBreakAt < 8)) await this.songChangeFrame();
  }

  /** Draw the flat page once if its redraws were held during a VR song change (aq9l7). */
  flushHeldPresenters() {
    this.presentersHeld = false;
    this.renderPresenters();
  }

  /** Check the next song's chart in slices of a few ms with a frame after each, so configuring gameplay is short (aq9l7). Changes no session state. */
  async prepareSongChangeChart() {
    const host = this.hostedVr, graph = this.graph, gameplay = graph?.gameplay;
    if (!host?.preparing || !host.app?.xr?.active || typeof gameplay?.prepareContentEvents !== "function") return;
    const authored = this.authoredTransitionsForContent(), snapshot = graph.content.getSnapshot();
    const charts = authored ? authored.modePlan ? [authored.flow, authored.boxing] : [authored.initial] : [this.preparedKneeForContent(snapshot)?.bound ?? snapshot];
    try {
      for (const { selectedVariant, resolvedEvents } of charts) {
        if (!selectedVariant) continue;
        const chart = { selectedVariant, resolvedEvents: resolvedEvents.filter((event) => event.variantId === selectedVariant.variantId && event.chartId === selectedVariant.chartId) };
        let next = 0, sliceStart = performance.now();
        while (next < chart.resolvedEvents.length) {
          next = gameplay.prepareContentEvents(chart, next, 25);
          if (performance.now() - sliceStart < 8) continue;
          await this.songChangeFrame();
          if (this.hostedVr !== host || !host.preparing || this.graph !== graph) return;
          sliceStart = performance.now();
        }
      }
    } catch { /* A rejected chart is reported by configuring it, which owns the recovery. */ }
  }

  async performSelectContent(normalized, owner, persisted = null, preparationSignal = undefined, memoryFamily = null) {
    const graph = owner.graph; const kind = normalized.kind;
    let profilePackage = kind === "direct" ? packageFromEnvelope(normalized.package) : null;
    try {
      if (kind === "persistence") {
        // Previously verified owned data may replace materialization only while official identity
        // matches. Generic persistence selection, mismatch and unsupported adapters stay strict.
        const reused = persisted && preparedNextFamilies.get(this)?.entries.some((entry) => entry.loaded === persisted);
        let loaded = persisted ?? await graph.authoring.loadPackage(normalized.handle);
        const prepared = await freshNextFamily(this, loaded.handle);
        if (reused && !prepared) loaded = await graph.authoring.loadPackage(normalized.handle);
        if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
        profilePackage = loaded.package;
        let activated = false;
        if (prepared?.token) {
          try {
            await graph.content[nextContentFamily].activate(prepared.token, loaded.handle.packageId, this.contentLoadOptions());
            prepared.activatedPackageId = loaded.handle.packageId;
            activated = true;
          } catch (error) {
            if (error?.code !== "operation_aborted") throw error;
            if (preparedNextFamilies.get(this) === prepared) preparedNextFamilies.delete(this);
          }
        }
        if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
        if (!activated) await graph.content.loadPersistenceHandle(loaded.handle, this.contentLoadOptions());
      }
      else if (kind === "external") await graph.content.loadExternalPackage(normalized.url, this.contentLoadOptions());
      else if (kind === "direct") {
        const options = { ...this.contentLoadOptions(), ...(preparationSignal ? { signal: preparationSignal } : {}) };
        if (memoryFamily) await graph.content.loadPreparedPackage(memoryFamily.contentHandle, profilePackage.packageId, options);
        else await graph.content.loadPackage(normalized.package, options);
      }
      else throw new TypeError("Unsupported content source kind");
    } catch (error) { if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot(); throw error; }
    this.adaptiveContentDirty = false;
    if (this.hostedVr?.afterCompletedSong) await this.songChangeFrame();
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    try { await this.loadSelectedAudio(graph, preparationSignal); preparationSignal?.throwIfAborted(); } catch (error) { if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot(); throw error; }
    // xydoa: let a frame through between the audio decode result and configuring gameplay (one 123 ms task on Quest 2).
    await new Promise(resolve => setTimeout(resolve, 0));
    if (this.hostedVr?.afterCompletedSong) { await this.songChangeFrame(); await this.prepareSongChangeChart(); }
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    preparationSignal?.throwIfAborted();
    if (profilePackage) this.synchronizeConverterProvenance(profilePackage);
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    try { this.configureGameplayFromContent(false); }
    catch (error) {
      if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
      await this.recoverFailedContentConfiguration(error, graph);
      throw error;
    }
    this.syncContentPlayback();
    this.publish("content_changed");
    if (this.hostedVr?.afterCompletedSong) await this.songChangeFrame();
    return this.getSnapshot();
  }

  /** After content has committed but gameplay rejected it, retire the old run and leave Start/Test usable. */
  async recoverFailedContentConfiguration(error, graph) {
    if (this.graph !== graph || this.lifecycle !== "connected") return;
    this.sessionStartRequested = false;
    this.activeSessionAction = "";
    this.sessionGeneration += 1;
    this.menuDisposition = "terminal";
    this.menuTransitionGeneration += 1;
    this.menuOpen = true;
    this.stopFrameLoop(); this.detachPrivateCameraPresentation();
    try { graph.gameplay.stop(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0))); } catch { /* prior session may be unconfigured */ }
    this.syncContentPlayback();
    this.handleError(error);
    this.publish("content_changed");
    await Promise.allSettled([graph.audio.pause(), graph.cv.stop()]);
  }

  async selectVariant(variantId, modifierIds = []) {
    this.assertConnected(); this.invalidatePendingSessionStart();
    const normalizedVariantId = boundedString(variantId, ""); const normalizedModifierIds = stringList(modifierIds, 16);
    return this.enqueueLifecycleIntent("variant-select", (owner) => this.performSelectVariant(normalizedVariantId, normalizedModifierIds, owner));
  }

  async performSelectVariant(variantId, modifierIds, owner) {
    const graph = owner.graph, content = graph.content.getSnapshot();
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    const target = content.variants.find(entry => entry.variantId === variantId);
    if (target?.rulesetId === "boxing_collider_knee_v1") throw new Error("Legacy leg-knee charts are no longer supported. Prepare a new chart.");
    if (!this.recordedTestPrepared) modifierIds = [...modifierIds.filter(id => !workoutRuntimeModifierIds.includes(id)), ...workoutModifierIds(this.workoutModifiers ?? defaultWorkoutModifiers, (target ?? content.selectedVariant)?.mode)].sort();
    this.syncContentPlayback();
    const gameplay = graph.gameplay.getSnapshot();
    const configured = gameplay.session?.packageId === graph.content.getSnapshot().packageId;
    const futureOnly = configured && ["calibrating", "paused_manual", "paused_tracking"].includes(gameplay.session.state) && this.sessionStartRequested;
    try {
      // Future mode/difficulty choices inherit the physical input frozen for the
      // current run; menu or pointer state must not change the played hand.
      const playedSelection = { modifierIds, ...(!this.recordedTestPrepared && configured && this.sessionStartRequested ? { inputKind: this.sessionInputKind } : {}) };
      if (futureOnly) await graph.content.swapFutureVariant(variantId, playedSelection);
      else await graph.content.selectVariant(variantId, playedSelection);
    } catch (error) { if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot(); throw error; }
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    if (futureOnly && this.gameplayContentPurpose() === "play") {
      const prior = this.preparedKneeContent;
      try { await this.prepareFutureKneeContent(); }
      catch (error) {
        if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
        await graph.content.swapFutureVariant(content.selectedVariant.provenance?.baseVariantId || content.selectedVariant.variantId, { modifierIds: content.selectedVariant.provenance?.requestedModifierIds ?? [] });
        this.preparedKneeContent = prior ? { ...prior, base: graph.content.getSnapshot() } : null;
        throw error;
      }
      if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    }
    const selectedRecipeId = graph.content.getSnapshot().selectedVariant?.recipeId;
    if (conversionRecipeIds.includes(selectedRecipeId)) this.lastBoxingRecipeId = selectedRecipeId;
    if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
    try {
      // A completed song has already stopped its audio clock. The audio API
      // correctly refuses to extend that ended clock; load the selected chart
      // afresh only at this terminal boundary, never during a paused run.
      const selectedMinimum = this.selectedScoringClockMinimum(graph.content.getSnapshot(), this.desiredGameSetup);
      const audioStatus = graph.audio.getStatus();
      if (graph.audio.getSource()?.id === `${graph.content.getSnapshot().packageId}:audio` && audioStatus.state === "stopped" && audioStatus.positionSeconds >= audioStatus.durationSeconds && audioStatus.positionSeconds > 0 && selectedMinimum !== undefined && selectedMinimum > audioStatus.durationSeconds && !["playing", "calibrating", "paused_manual", "paused_tracking"].includes(gameplay.session.state)) {
        await this.loadSelectedAudio(graph);
        if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
      }
      this.configureGameplayFromContent(futureOnly);
    } catch (error) {
      if (!this.isLifecycleIntentOwner(owner)) return this.getSnapshot();
      // Content already committed the selection; a fresh Start must be possible.
      await this.recoverFailedContentConfiguration(error, graph);
      return this.getSnapshot();
    }
    this.lastError = null;
    this.syncContentPlayback();
    this.publish("content_changed");
    return this.getSnapshot();
  }

  /** Resolve independent bounded gameplay axes to one exact authored variant. */
  async selectGameplayAxes(rulesetId, recipeId = this.lastBoxingRecipeId) {
    this.assertConnected();
    if (rulesetId === "boxing_collider_knee_v1") throw new Error("Legacy leg-knee charts are no longer supported. Prepare a new chart.");
    if (!rulesetIds.includes(rulesetId)) throw new TypeError("Gameplay ruleset intent is invalid");
    if (boxingGameplayRulesetIds.includes(rulesetId) && !conversionRecipeIds.includes(recipeId)) throw new TypeError("Boxing conversion intent is invalid");
    if (!boxingGameplayRulesetIds.includes(rulesetId) && !flowGameplayRulesetIds.includes(rulesetId)) throw new TypeError("Gameplay ruleset intent is invalid");
    this.invalidatePendingSessionStart();
    return this.enqueueLifecycleIntent("gameplay-mode-select", async (owner) => {
      const content = owner.graph.content.getSnapshot();
      if (!content.packageId && !this.libraryView.selectedPackageId) {
        // Gameplay is a preference even before the first song is downloaded.
        // Keep Play/Test gated on music; resolve an authored variant at import.
        this.lastGameplayRulesetId = rulesetId;
        if (boxingGameplayRulesetIds.includes(rulesetId)) this.lastBoxingRecipeId = recipeId;
        this.lastError = null;
        this.renderPresenters();
        return this.getSnapshot();
      }
      const target = isBoxingColliderRulesetId(rulesetId)
        ? preferredBoxingColliderVariant(content.variants, false)
        : exactGameplayVariant(content.variants, rulesetId, recipeId);
      if (!target?.variantId) {
        if (isBoxingColliderRulesetId(rulesetId)) {
          // 0.0.54 W2-E: the selected package predates Boxing collider authoring
          // (no boxing_collider_v1 variant exists in it). Surface the bounded
          // reimport reason through the same lastError/info-action UX path the
          // flow reimport reasons use instead of the generic unavailable throw.
          this.lastError = Object.freeze({ code: "boxing_collider_reimport_required", message: BOXING_REIMPORT_MESSAGES.boxing_collider_reimport_required });
          if (this.lifecycle === "connected") this.emitGameEvent("error", this.lastError);
          this.renderPresenters();
          return this.getSnapshot();
        }
        throw new Error("Selected gameplay variant is unavailable");
      }
      const result = await this.performSelectVariant(target.variantId, Object.freeze([]), owner);
      if (this.isLifecycleIntentOwner(owner) && owner.graph.content.getSnapshot().selectedVariant?.rulesetId === target.rulesetId) {
        this.lastGameplayRulesetId = target.rulesetId;
        if (boxingGameplayRulesetIds.includes(rulesetId)) this.lastBoxingRecipeId = recipeId;
      }
      return result;
    });
  }

  /** Select one registered experimental profile by bounded ID. */
  selectPrototypeProfile(profileId) {
    this.assertConnected(); this.invalidatePendingSessionStart();
    const id = boundedProfileIdentifier(profileId);
    const before = this.graph.profiles.getSnapshot();
    const target = before.profiles.find((profile) => profile.profileId === id);
    if (!target) throw new Error("Prototype profile is not registered");
    const sessionState = profileSessionState(this.graph.gameplay.getSnapshot());
    const selected = this.graph.profiles.select(id, { sessionState });
    if (selected.identity.class === "between_run_ruleset") this.applyActiveScoringProfile();
    this.publish("profiles_changed");
    return this.getSnapshot();
  }

  /** Atomically import one direct-host profile bundle. Bundles never cross iframe messaging. */
  importPrototypeProfiles(bundle) {
    this.assertConnected(); this.invalidatePendingSessionStart();
    const before = this.graph.profiles.getSnapshot();
    this.graph.profiles.importProfiles(bundle, { sessionState: profileSessionState(this.graph.gameplay.getSnapshot()) });
    const after = this.graph.profiles.getSnapshot();
    if (before.active.scoring.identity.contentHash !== after.active.scoring.identity.contentHash) this.applyActiveScoringProfile();
    this.publish("profiles_changed");
    return this.getSnapshot();
  }

  /** Export an immutable direct-host bundle. Callers keep it outside snapshots and iframe traffic. */
  exportPrototypeProfiles() { this.assertConnected(); return this.graph.profiles.exportProfiles(); }

  resetPrototypeProfiles() {
    this.assertConnected(); this.invalidatePendingSessionStart();
    const state = profileSessionState(this.graph.gameplay.getSnapshot());
    if (!["idle", "calibrating", "paused_manual", "paused_tracking", "completed", "stopped"].includes(state)) throw new Error("Profile reset requires an idle, paused, or between-run session");
    const appliedHash = this.graph.profiles.getSnapshot().appliedConverterHash;
    this.graph.profiles.reset();
    this.restoreAppliedConverterSelection(appliedHash);
    this.applyActiveScoringProfile(); this.publish("profiles_changed");
    return this.getSnapshot();
  }

  async browseBeatSaver(query = {}) {
    this.assertConnected();
    this.stopPreview();
    const generation = this.connectedGeneration; const graph = this.graph; const normalized = safeData(query, 0, 32);
    const latest = dataValue(normalized, "latest") === true; const vendorQuery = Object.freeze(Object.fromEntries(Object.entries(normalized).filter(([key]) => key !== "latest")));
    this.beatSaverView = Object.freeze({ ...this.beatSaverView, state: "loading", query: boundedString(dataValue(normalized, "text"), ""), errorMessage: "" }); this.renderPresenters();
    try {
      const results = latest ? await graph.vendor.listLatestMaps(vendorQuery, { signal: this.activeAbort.signal }) : await graph.vendor.searchMaps(vendorQuery, { signal: this.activeAbort.signal });
      if (!this.isCurrent(generation, graph)) return results;
      const previousMapId = this.beatSaverView.selectedMap?.mapId;
      const compatibleMaps = Object.freeze(results.maps.filter((map) => playableVersions(map).length > 0).slice(0, 20));
      this.browsedMaps.clear(); for (const map of compatibleMaps) this.browsedMaps.set(map.mapId.toUpperCase(), map);
      const summaries = Object.freeze(compatibleMaps.map(mapSummary));
      this.beatSaverView = Object.freeze({ ...emptyBeatSaverView(), state: summaries.length ? "ready" : "empty", query: boundedString(dataValue(normalized, "text"), ""), results: summaries });
      const deterministicSelection = summaries.find((summary) => summary.mapId === previousMapId) ?? summaries[0];
      if (deterministicSelection) this.selectBrowsedMap(deterministicSelection.mapId); else this.renderPresenters();
      this.emitGameEvent("beatsaver_results", { resultCount: summaries.length, maps: summaries });
      return Object.freeze({ ...results, maps: compatibleMaps });
    } catch (error) {
      if (!this.isCurrent(generation, graph)) return null;
      this.beatSaverView = Object.freeze({ ...this.beatSaverView, state: "error", errorMessage: errorMessage(error) }); this.renderPresenters();
      throw error;
    }
  }

  async browseLatestBeatSaver(options = {}) { return this.browseBeatSaver({ ...safeData(options, 0, 32), latest: true }); }

  async importBeatSaver(map, versionIdentifier, authoringOptions) {
    this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview();
    const safeMap = safeData(map, 0, 64); const safeVersion = typeof versionIdentifier === "string" ? versionIdentifier : undefined;
    return this.enqueueImportIntent("beatsaver-import", async (owner) => {
      let acquired;
      try { acquired = await owner.graph.vendor.acquireVersion(safeMap, safeVersion, { signal: this.activeAbort.signal, onProgress: (progress) => { if (this.isLifecycleIntentOwner(owner)) this.emitGameEvent("import_changed", { phase: progress.phase, loadedBytes: progress.loadedBytes, totalBytes: progress.totalBytes ?? null }); } }); }
      catch (error) { if (!this.isLifecycleIntentOwner(owner)) return null; throw error; }
      if (!this.isLifecycleIntentOwner(owner)) return null;
      return this.convertAcquired(acquired, authoringOptions, owner);
    });
  }

  async importBeatSaverById(mapId, versionIdentifier, authoringOptions, requireBrowsed = false) {
    this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview();
    const safeMapId = boundedIdentifier(mapId, "BeatSaver map ID"); const safeVersion = typeof versionIdentifier === "string" ? versionIdentifier : undefined;
    const browsedMap = this.browsedMaps.get(safeMapId.toUpperCase());
    if (browsedMap && this.importBeatSaver !== AeroGame.prototype.importBeatSaver) return this.importBeatSaver(browsedMap, safeVersion, authoringOptions);
    return this.enqueueImportIntent("beatsaver-id-import", async (owner) => {
      let map = this.browsedMaps.get(safeMapId.toUpperCase());
      if (!map && requireBrowsed) throw new Error("Iframe import must reference a child-browsed BeatSaver map");
      if (!map) { try { map = await owner.graph.vendor.getMapById(safeMapId, { signal: this.activeAbort.signal }); } catch (error) { if (!this.isLifecycleIntentOwner(owner)) return null; throw error; } }
      if (!this.isLifecycleIntentOwner(owner)) return null;
      const acquired = await owner.graph.vendor.acquireVersion(safeData(map, 0, 64), safeVersion, { signal: this.activeAbort.signal, onProgress: (progress) => { if (this.isLifecycleIntentOwner(owner)) this.emitGameEvent("import_changed", { phase: progress.phase, loadedBytes: progress.loadedBytes, totalBytes: progress.totalBytes ?? null }); } });
      if (!this.isLifecycleIntentOwner(owner)) return null;
      return this.convertAcquired(acquired, authoringOptions, owner);
    });
  }

  /** Acquire, validate and persist fallback content without selecting a profile/song or touching transport.
   * The caller owns the deadline. Refresh/select the returned identity only at foreground handoff.
   * @param {string} mapId @param {{signal?:AbortSignal,checkpoint?:()=>Promise<void>|void,onProgress?:(progress:object)=>void}} [options]
   * @returns {Promise<{collectionId:string,packageId:string}>}
   */
  async prepareBeatSaverById(mapId, { signal: callerSignal, checkpoint, onProgress } = {}) {
    this.assertConnected();
    const safeMapId = boundedIdentifier(mapId, "BeatSaver map ID");
    const signal = callerSignal ? AbortSignal.any([callerSignal, this.activeAbort.signal]) : this.activeAbort.signal;
    signal.throwIfAborted();
    const result = this.enqueueImportIntent("beatsaver-id-prepare", async (owner) => {
      const check = async () => { signal.throwIfAborted(); await abortablePreparation(checkpoint?.(), signal); signal.throwIfAborted(); if (!this.isLifecycleIntentOwner(owner)) throw new DOMException("Preparation stale", "AbortError"); };
      await check();
      let map = this.browsedMaps.get(safeMapId.toUpperCase());
      if (!map) {
        onProgress?.({ phase: "metadata" }); signal.throwIfAborted();
        map = await abortablePreparation(owner.graph.vendor.getMapById(safeMapId, { signal }), signal);
      }
      await check();
      const acquired = await abortablePreparation(owner.graph.vendor.acquireVersion(safeData(map, 0, 64), undefined, { signal,
        onProgress: (progress) => { if (!signal.aborted && this.isLifecycleIntentOwner(owner)) onProgress?.(progress); } }), signal);
      await check();
      const converted = await this.convertAcquired(acquired, undefined, owner, undefined, { signal, checkpoint, onProgress, deferSelection: true });
      await check();
      if (!converted) throw new DOMException("Preparation stale", "AbortError");
      return Object.freeze({ collectionId: converted.collection.collectionId, packageId: converted.defaultPackage.packageId });
    });
    return abortablePreparation(result, signal);
  }

  async importLocalZip(input, authoringOptions) {
    this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview();
    if (!(input instanceof Blob || input instanceof ArrayBuffer || input instanceof Uint8Array)) throw new TypeError("Local import requires Blob, ArrayBuffer, or Uint8Array");
    return this.enqueueImportIntent("local-import", async (owner) => {
      let acquired;
      try { acquired = await owner.graph.vendor.importLocalArchive(input, { signal: this.activeAbort.signal }); }
      catch (error) { if (!this.isLifecycleIntentOwner(owner)) return null; throw error; }
      if (!this.isLifecycleIntentOwner(owner)) return null;
      // A ZIP import has no BeatSaver provider identity: record it as `local`, keyed by the
      // archive's SHA-1, so Reimport later rebuilds from the cached source instead of asking
      // BeatSaver for a map that was never downloaded from there.
      return this.convertAcquired(acquired, { ...(authoringOptions ?? {}), sourceProvider: "local", sourceId: `local:${acquired.archiveSha1}` }, owner);
    });
  }

  cancelImport() {
    this.assertConnected();
    if (this.bulkReimportTask) this.bulkReimportCancelled = true;
    this.invalidatePendingSessionStart(); this.lifecycleIntentGeneration += 1; this.lifecycleIntentActiveGeneration = 0;
    this.importAcquisitionSnapshot = this.importAcquisitionSnapshot?.state === "acquiring"
      ? Object.freeze({ ...this.importAcquisitionSnapshot, state: "cancelled", errorCode: null, errorMessage: null }) : null;
    const result = this.graph.authoring.cancel();
    this.renderPresenters();
    this.emitGameEvent("import_changed", { snapshot: this.importProgressSnapshot() });
    return result;
  }
  async deletePackage(handle) { this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview(); const safeHandle = safeData(handle, 0, 16); return this.enqueueLifecycleIntent("package-delete", async (owner) => { const deleted = await owner.graph.authoring.deletePackage(safeHandle); if (!this.isLifecycleIntentOwner(owner)) return deleted; this.desiredLibrarySelection = null; await this.refreshLibrary(owner.connectionGeneration, { autoSelect: false }); if (this.isLifecycleIntentOwner(owner)) this.publish("content_changed"); return deleted; }); }
  /** 0.0.87 (Derrick): bulk library actions. */
  async deleteAllLibraryCollections() {
    this.assertConnected();
    const ids = this.libraryView.collections.map((entry) => String(entry.collectionId ?? "")).filter((value) => value !== "");
    // Deleting the selected collection clears the selection, so snapshot it first.
    for (const collectionId of ids) await this.deleteLibraryCollection(collectionId);
    this.publish("library_changed");
    return Object.freeze({ deleted: ids.length });
  }

  /**
   * A song imported from a ZIP file has no provider to download from again, so Reimport
   * rebuilds its source from the Info.dat, difficulty bytes and audio cached at import time.
   * The rebuilt source must hash to the recorded provider version, otherwise the stored copy is
   * not the source that produced this song and reimport stops instead of replacing it.
   * @param {{authoring: Record<string, unknown>, vendor: Record<string, unknown>}} graph
   * @param {string} collectionId
   */
  async rebuildLocalAcquired(graph, collectionId) {
    if (typeof graph.authoring.getCollectionStoredSource !== "function" || typeof graph.vendor.rebuildSourceFromEntries !== "function") return null;
    const stored = await graph.authoring.getCollectionStoredSource(collectionId);
    if (!stored || !Array.isArray(stored.entries) || stored.entries.length === 0 || !stored.audio) return null;
    const source = await graph.vendor.rebuildSourceFromEntries([...stored.entries, stored.audio]);
    const sourceHash = await graph.vendor.computeBeatSaverMapHash(source);
    if (sourceHash !== stored.sourceVersionHash) throw new Error("Stored source does not match the version this song was imported from");
    return Object.freeze({ source, sourceHash, map: null, stored });
  }

  /** Replace one selected song only after its verified source and every difficulty are ready. */
  async reimportSelectedLibraryCollection(collectionIdValue) {
    this.assertConnected();
    const collectionId = boundedString(collectionIdValue, "");
    if (!collectionId || collectionId !== this.libraryView.selectedCollectionId || !this.libraryView.collections.some((entry) => entry.collectionId === collectionId)) return null;
    this.invalidatePendingSessionStart(); this.stopPreview();
    return this.enqueueImportIntent("collection-reimport", async (owner) => {
      const graph = owner.graph;
      const source = await graph.authoring.getCollectionReimportSource(collectionId);
      if (!this.isLifecycleIntentOwner(owner)) return null;
      if (!boundedString(source?.sourceId, "") || !/^[a-f0-9]{40}$/iu.test(source?.sourceVersionHash ?? "")) return null;
      // A song imported from a local ZIP (new imports say `local`; older ones wrote the
      // `beatsaver` provider with a `local` source id) has no map to download again.
      if (source.sourceProvider === "local" || source.sourceId === "local") {
        const rebuilt = await this.rebuildLocalAcquired(graph, collectionId);
        if (!this.isLifecycleIntentOwner(owner)) return null;
        if (!rebuilt) { this.publish("library_changed"); throw new Error("This song's stored source is incomplete. Import its ZIP file again to reimport it."); }
        return this.convertAcquired(rebuilt, { sourceProvider: "local", sourceId: source.sourceId }, owner, collectionId);
      }
      if (source.sourceProvider !== "beatsaver") return null;
      const map = await graph.vendor.getMapById(source.sourceId, { signal: this.activeAbort.signal });
      if (!this.isLifecycleIntentOwner(owner)) return null;
      const acquired = await graph.vendor.acquireVersion(safeData(map, 0, 64), source.sourceVersionHash, { signal: this.activeAbort.signal, onProgress: (progress) => { if (this.isLifecycleIntentOwner(owner)) this.emitGameEvent("import_changed", { phase: progress.phase, loadedBytes: progress.loadedBytes, totalBytes: progress.totalBytes ?? null }); } });
      if (!this.isLifecycleIntentOwner(owner)) return null;
      if (acquired.sourceHash !== source.sourceVersionHash) throw new Error("BeatSaver version does not match the selected song");
      return this.convertAcquired(acquired, { sourceId: source.sourceId }, owner, collectionId);
    });
  }

  /** Re-import from private persisted collection provenance, not the public library projection. */
  async reimportAllLibraryCollections() {
    this.assertConnected();
    if (this.bulkReimportTask) return this.bulkReimportTask;
    const graph = this.graph; const generation = this.connectedGeneration;
    this.bulkReimportCancelled = false;
    const update = (status) => { if (this.isCurrent(generation, graph)) { this.bulkReimport = Object.freeze(status); this.renderPresenters(); } };
    const task = (async () => {
      const reimported = [], skipped = [], failed = [];
      update({ state: "running", completed: 0, total: 0, reimported: 0, skipped: 0, failed: 0, message: "Preparing Reimport All…" });
      try {
        // libraryView is intentionally presentation-only: it must not carry source IDs.
        const collections = await graph.authoring.listCollections();
        if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
        if (!Array.isArray(collections)) throw new Error("Downloaded library list is unavailable");
        const entries = collections.filter((item) => boundedString(item?.collectionId, "") !== "");
        // Reimport replaces each song's existing collection in place. Group entries by source
        // identity so a source whose converter profile changed (and thus carries a stale duplicate
        // collection) collapses to exactly one freshly reimported collection — no duplicates, no
        // revision numbers.
        const bySource = new Map();
        for (const entry of entries) {
          const songName = boundedString(entry.songName, boundedString(entry.collectionId, "Downloaded song"));
          const source = await graph.authoring.getCollectionReimportSource(entry.collectionId).catch(() => null);
          if (!source) { failed.push(songName); continue; }
          const local = source.sourceProvider === "local" || source.sourceId === "local";
          if (!local && source.sourceProvider !== "beatsaver") { skipped.push(songName); continue; }
          if (!boundedString(source.sourceId, "") || !/^[a-f0-9]{40}$/iu.test(source.sourceVersionHash)) { failed.push(songName); continue; }
          const key = local ? `local:${source.sourceVersionHash}` : `${source.sourceId}:${source.sourceVersionHash}`;
          const bucket = bySource.get(key);
          if (bucket) bucket.collectionIds.push(entry.collectionId);
          else bySource.set(key, { source, songName, collectionIds: [entry.collectionId], local });
        }
        const total = bySource.size;
        let completed = skipped.length + failed.length;
        update({ state: "running", completed, total, reimported: 0, skipped: skipped.length, failed: failed.length, message: `Reimport All: ${completed}/${total} checked; preparing ${total} song${total === 1 ? "" : "s"}…` });
        for (const { source, songName, collectionIds, local } of bySource.values()) {
          if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
          if (this.bulkReimportCancelled) break;
          try {
            // Local songs rebuild from their cached source in place, keeping the existing
            // collection id, so they are never deleted before the replacement is ready.
            if (local) {
              const rebuilt = await this.rebuildLocalAcquired(graph, collectionIds[0]);
              if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
              const converted = rebuilt ? await this.convertAcquired(rebuilt, { sourceProvider: "local", sourceId: source.sourceId }, null, collectionIds[0]) : null;
              if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
              if (converted === null) failed.push(songName); else reimported.push(songName);
              completed = reimported.length + skipped.length + failed.length;
              update({ state: "running", completed, total, reimported: reimported.length, skipped: skipped.length, failed: failed.length, message: `Reimport All: ${completed}/${total} checked; ${reimported.length} reimported, ${skipped.length} skipped, ${failed.length} failed.` });
              continue;
            }
            for (const id of collectionIds) { if (this.isCurrent(generation, graph)) await graph.authoring.deleteCollection(id); }
            const imported = this.isCurrent(generation, graph) ? await this.importBeatSaverById(source.sourceId, source.sourceVersionHash) : null;
            if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
            if (this.bulkReimportCancelled) break;
            if (imported === null) failed.push(songName); else reimported.push(songName);
          } catch (error) {
            if (!this.isCurrent(generation, graph)) return Object.freeze({ reimported, skipped, failed });
            if (this.bulkReimportCancelled) break;
            failed.push(songName);
          }
          completed = reimported.length + skipped.length + failed.length;
          update({ state: "running", completed, total, reimported: reimported.length, skipped: skipped.length, failed: failed.length, message: `Reimport All: ${completed}/${total} checked; ${reimported.length} reimported, ${skipped.length} skipped, ${failed.length} failed.` });
        }
        const completedFinal = reimported.length + skipped.length + failed.length;
        const cancelled = this.bulkReimportCancelled;
        const message = cancelled ? `Reimport All cancelled after ${completedFinal} of ${total} songs; remaining songs were not attempted.` : (total === 0 && skipped.length === 0 && failed.length === 0) ? "No downloaded songs to reimport." : `Reimport All finished: ${reimported.length} reimported, ${skipped.length} skipped, ${failed.length} failed.${failed.length ? ` Retry ${failed[0]} individually.` : ""}`;
        update({ state: cancelled ? "cancelled" : failed.length ? "failed" : "complete", completed: completedFinal, total, reimported: reimported.length, skipped: skipped.length, failed: failed.length, message });
        this.publish("library_changed");
        return Object.freeze({ reimported, skipped, failed });
      } catch (error) {
        update({ state: "failed", completed: reimported.length + skipped.length + failed.length, total: 0, reimported: reimported.length, skipped: skipped.length, failed: failed.length + 1, message: "Reimport All could not read the downloaded library. Retry or import songs individually." });
        throw error;
      }
    })();
    this.bulkReimportTask = task;
    try { return await task; } finally { if (this.bulkReimportTask === task) this.bulkReimportTask = null; }
  }

  async deleteLibraryCollection(collectionIdValue) { this.assertConnected(); this.invalidatePendingSessionStart(); this.stopPreview(); const collectionId = boundedString(collectionIdValue, ""); if (!collectionId) throw new Error("Downloaded song is unavailable"); this.librarySelectionGeneration += 1; this.desiredLibrarySelection = null; const legacyTarget = this.libraryView.collections.find((entry) => entry.collectionId === collectionId)?.difficulties[0]; return this.enqueueLifecycleIntent("collection-delete", async (owner) => { const graph = owner.graph; const deleted = typeof graph.authoring.deleteCollection === "function" ? await graph.authoring.deleteCollection(collectionId) : legacyTarget ? await graph.authoring.deletePackage({ key: legacyTarget.packageKey, packageId: legacyTarget.packageId }) : false; if (!this.isLifecycleIntentOwner(owner)) return deleted; await this.refreshLibrary(owner.connectionGeneration, { autoSelect: false }); if (this.isLifecycleIntentOwner(owner)) this.publish("content_changed"); return deleted; }); }

  setTheme(theme) {
    this.assertConnected();
    const normalized = safeData(theme, 0, 32);
    this.configuration = Object.freeze({ ...this.configuration, hostTheme: normalized });
    this.graph.renderer.setTheme(normalized);
    this.renderPresenters();
    this.publish("capabilities_changed");
    return this.getSnapshot();
  }

  /**
   * Use a theme kit (aerobeat/theme_kit v1 manifest, e.g. a theme's theme.json) for gameplay
   * colours and the VR floor; null restores frutiger-aero. Only `gameplay` and `floor` are read
   * and validated: an invalid kit throws TypeError and changes nothing. Works before connection.
   * @param {unknown} kit
   */
  setThemeKit(kit) {
    const settings = themeKitGameplay(kit);
    this.themeKitSettings = settings;
    if (this.graph) applyThemeKitGameplay(this.graph.renderer, settings);
    return settings.id;
  }

  /** Id of the active theme kit ("frutiger-aero" by default). */
  get themeKitId() { return this.themeKitSettings.id; }

  async enterFullscreen() {
    this.assertConnected();
    if (!this.requestFullscreen) throw new Error("Fullscreen is unavailable");
    this.fullscreenPending = true; this.fullscreenError = null; this.renderPresenters();
    try { await this.requestFullscreen(); }
    catch (error) { this.fullscreenPending = false; this.fullscreenError = errorCode(error, "fullscreen_request_failed"); this.publish("fullscreen_changed"); throw error; }
    return this.getSnapshot();
  }

  async exitFullscreen() {
    this.assertConnected();
    if (document.fullscreenElement !== this || !document.exitFullscreen) return this.getSnapshot();
    this.fullscreenPending = true; this.renderPresenters();
    try { await document.exitFullscreen(); }
    catch (error) { this.fullscreenPending = false; this.fullscreenError = errorCode(error, "fullscreen_exit_failed"); throw error; }
    return this.getSnapshot();
  }

  /** Execute one validated public host command. */
  executeCommand(command) {
    this.assertConnected();
    if (!isGameCommand(command) || !isSafeIframePayload(command.payload)) throw new TypeError("Invalid game command");
    const payload = command.payload ?? {};
    switch (command.type) {
      case "configure": return this.configure(payload);
      case "start": return command.payload === null ? this.start() : this.startSession(dataValue(payload, "purpose") === "visual_test" ? "visual_test" : "play", { requireDownloaded: false });
      case "pause": return this.pause("host_command");
      case "resume": return this.resume();
      case "stop": return this.stop();
      case "reset_calibration": return this.reset();
      case "request_fullscreen": throw new Error("Fullscreen commands require a child user gesture");
      case "select_content": return this.selectContent(payload);
      case "select_variant": return this.selectVariant(boundedString(dataValue(payload, "variantId"), ""), dataValue(payload, "modifierIds") ?? []);
      case "browse_beatsaver": return this.browseBeatSaver(payload);
      case "cancel_import": return this.cancelImport();
      case "delete_package": return this.deletePackage(dataValue(payload, "handle"));
      case "set_theme": return this.setTheme(dataValue(payload, "theme"));
      case "destroy": return this.destroy();
      case "import_beatsaver": return this.importBeatSaverById(dataValue(payload, "mapId"), dataValue(payload, "versionHash"), { difficulty: dataValue(payload, "difficultyId"), sourceId: dataValue(payload, "mapId"), modifiers: dataValue(payload, "modifierIds") ?? [] }, true);
      case "import_local_zip": throw new Error("Raw local archives cannot cross iframe commands");
      default: throw new Error("Unsupported command");
    }
  }

  getSnapshot() {
    const graph = this.graph;
    const candidate = typeof __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ !== "undefined" && __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ === "gpu-after-result";
    const cvStatus = candidate && graph ? graph.cv.getStatus() : null;
    // A requested GPU is not an actual GPU until the Worker reports its delegate.
    const actualProvider = cvStatus?.providerId === "gpu-webgl" || cvStatus?.providerId === "cpu-wasm" ? cvStatus.providerId : null;
    const cvProfile = candidate ? { ...lockedProductionCvProfile, providerId: actualProvider, requestedProviderId: "gpu-webgl", schedulingMode: "after-result" } : lockedProductionCvProfile;
    return safeData({
      schema: "aerobeat/game_snapshot", version: 1, instanceId: this.instanceId,
      app: { version: appMetadata.packageVersion, buildStamp: appMetadata.buildStamp, cacheBust: appMetadata.cacheBust },
      lifecycle: this.lifecycle, generation: this.connectedGeneration, container: this.container,
      capabilities: this.capabilities(), fullscreen: this.fullscreenSnapshot(),
      interaction: { menuOpen: this.menuOpen, menuDisposition: this.menuDisposition, menuPauseArmed: this.menuPauseArmed, menuStarting: this.menuStarting },
      iframe: this.bridge?.getSnapshot() ?? { schema: "aerobeat/iframe_bridge_snapshot", version: 1, framed: false, connected: false, parentOrigin: null },
      lease: aeroGameMediaLeaseCoordinator.snapshot(), cvProfile,
      services: graph ? {
        vendor: graph.vendor.snapshot(), authoring: graph.authoring.getSnapshot(), content: contentTelemetry(graph.content.getSnapshot()),
        video: graph.video.describeStatus(), cv: graph.cv.getStatus(), input: inputTelemetry(graph.input.getSnapshot()), audio: { ...graph.audio.getStatus(), decodedFacts: graph.audio.getSource()?.decodedFacts, playbackTransform: graph.audio.getSource()?.playbackTransform },
        profiles: profileTelemetry(graph.profiles.getSnapshot()), gameplay: gameplayTelemetry(graph.gameplay.getSnapshot()), renderer: rendererTelemetry(graph.renderer.describe()), cadence: this.cadenceSnapshot()
      } : null,
      error: this.lastError
    }, 0, 2048);
  }

  /**
   * Read-only accessor for the live equipment config: the frozen validated
   * object currently driving per-hand transforms, glove rotation states, and
   * the saber zone map. Test oracles compare it before/after direct grouped
   * control edits and deterministic export; public `getSnapshot()` deliberately
   * omits it under the environment/test-presentation UI-privacy rule.
   *
   * @returns {Readonly<Record<PropertyKey, unknown>>} Frozen live equipment config.
   */
  describeEquipmentConfig() { return Object.freeze(structuredClone(this.equipmentConfig)); }

  /** B2.4: UI scale presets (DOM-only, glasses-off distance test). */
  static get uiScalePresets() { return Object.freeze([{ label: "Standard", value: 1 }, { label: "Larger", value: 1.15 }, { label: "Large", value: 1.3 }, { label: "Largest", value: 1.45 }]); }

  /** @returns {number} */
  loadUiScale() {
    try {
      const raw = globalThis.localStorage?.getItem("aerobeat.uiScale");
      const value = raw === null || raw === undefined ? 1 : Number(raw);
      return Number.isFinite(value) && value >= 0.75 && value <= 2 ? value : 1;
    } catch { return 1; }
  }

  /** Apply the persisted UI scale to the host CSS variable (DOM layers only). */
  applyUiScale() {
    const host = this; if (!(host instanceof HTMLElement)) return;
    host.style.setProperty("--aero-ui-scale", String(this.uiScale));
  }

  /** @param {number} value */
  setUiScale(value) {
    const clamped = Number.isFinite(value) ? Math.min(2, Math.max(0.75, value)) : 1;
    this.uiScale = clamped;
    try { globalThis.localStorage?.setItem("aerobeat.uiScale", String(clamped)); } catch { /* non-persistable context */ }
    if (this.isConnected) this.applyUiScale();
    this.renderPresenters?.();
  }

  /** Each mode retains its own complete, strictly validated camera pose. */
  loadCameraPoses() {
    const defaults = { flow: defaultGameplayCameraPose, boxing: defaultBoxingCameraPose };
    try {
      const raw = globalThis.localStorage?.getItem("aerobeat.cameraPoses");
      if (raw === null || raw === undefined) return defaults;
      const stored = JSON.parse(raw);
      if (!stored || typeof stored !== "object" || Array.isArray(stored) || Object.keys(stored).length !== 2 || !Object.hasOwn(stored, "flow") || !Object.hasOwn(stored, "boxing")) return defaults;
      return { flow: normalizeGameplayCameraPose(stored.flow), boxing: normalizeGameplayCameraPose(stored.boxing) };
    } catch { return defaults; }
  }

  /** @param {"flow"|"boxing"} mode @param {{y:number,z:number,xPitch:number,yYaw:number}} values */
  setCameraPose(mode, values) {
    if (mode !== "flow" && mode !== "boxing") throw new TypeError("Camera mode must be flow or boxing");
    if (!values || typeof values !== "object" || Object.keys(values).length !== 4 || !["y", "z", "xPitch", "yYaw"].every((key) => Object.hasOwn(values, key))) throw new TypeError("Camera controls require height, depth, pitch and yaw");
    const current = this.cameraPoses[mode];
    const pose = normalizeGameplayCameraPose({ ...current, position: { ...current.position, y: values.y, z: values.z }, rotationEulerDegrees: { ...current.rotationEulerDegrees, xPitch: values.xPitch, yYaw: values.yYaw, zRoll: 0 } });
    this.cameraPoses = { ...this.cameraPoses, [mode]: pose };
    try { globalThis.localStorage?.setItem("aerobeat.cameraPoses", JSON.stringify(this.cameraPoses)); } catch { /* non-persistable context */ }
    this.renderCameraPoseControls();this.renderColliderVolumeControls();
    if (this.graph && this.equipmentModeForSession(this.graph.gameplay.getSnapshot().session) === mode && this.lifecycle === "connected") this.graph.renderer.setGameplayCameraPose(mode, pose);
    return pose;
  }

  /** @param {"flow"|"boxing"} mode */
  resetCameraPose(mode) {
    if (mode !== "flow" && mode !== "boxing") throw new TypeError("Camera mode must be flow or boxing");
    const pose = mode === "flow" ? defaultGameplayCameraPose : defaultBoxingCameraPose;
    this.cameraPoses = { ...this.cameraPoses, [mode]: pose };
    try { globalThis.localStorage?.setItem("aerobeat.cameraPoses", JSON.stringify(this.cameraPoses)); } catch { /* non-persistable context */ }
    this.renderCameraPoseControls();this.renderColliderVolumeControls();
    if (this.graph && this.equipmentModeForSession(this.graph.gameplay.getSnapshot().session) === mode && this.lifecycle === "connected") this.graph.renderer.setGameplayCameraPose(mode, pose);
  }

  cameraControlMode() {
    const content = this.graph?.content.getSnapshot();
    // The selected variant owns the drawer and the next run, even when an older
    // completed/paused session still publishes its previous ruleset.
    if (content?.selectedVariant?.rulesetId) return boxingGameplayRulesetIds.includes(content.selectedVariant.rulesetId) ? "boxing" : "flow";
    return this.equipmentModeForSession(this.graph?.gameplay.getSnapshot().session) ?? "flow";
  }

  renderCameraPoseControls() {
    return; // camera settings locked in — hidden from Game Setup
    const mode = this.cameraControlMode();
    const label = this.shadowRoot?.querySelector("[data-role='camera-pose-mode']");
    if (label instanceof HTMLElement) label.textContent = `${mode === "flow" ? "Flow" : "Boxing"} camera`;
    const pose = this.cameraPoses[mode];
    for (const input of this.shadowRoot?.querySelectorAll("input[data-camera-pose-field]") ?? []) {
      if (!(input instanceof HTMLInputElement) || this.shadowRoot?.activeElement === input) continue;
      const field = input.dataset.cameraPoseField;
      if (field === "y" || field === "z") input.value = String(pose.position[field]);
      else if (field === "xPitch" || field === "yYaw") input.value = String(pose.rotationEulerDegrees[field]);
    }
  }

  /** Terminal until a disconnect/reconnect creates a fresh graph. */
  destroy() { this.teardown("destroyed"); return this.getSnapshot(); }

  attachStableSurfaces() {
    const entry = this.environmentEntry(); const config = this.environmentConfig();
    this.graph.renderer.setEnvironmentTransform(config.transform);
    this.graph.renderer.setEnvironmentAsset(entry.descriptor);
    this.graph.renderer.attach(this.canvasElement()); this.trackEnvironmentLoad(entry.descriptor.id); this.graph.renderer.clear({ color: [0, 0, 0, 0] });
    const video = this.videoElement();
    video.muted = true; video.playsInline = true;
  }

  bindGraph() {
    if (typeof this.graph.input.subscribe === "function") this.unsubscribe.push(this.graph.input.subscribe(() => { this.renderRuntimePresentation(); this.emitGameEvent("calibration_changed", { snapshot: this.snapshotForType("calibration_changed") }); }));
    if (typeof this.graph.content.subscribe === "function") this.unsubscribe.push(this.graph.content.subscribe((snapshot) => {
      this.applyContentVisualTruth(snapshot);
      const signature = contentPresenterDataSignature(snapshot); const presenterDataChanged = signature !== this.contentPresenterSignature; this.contentPresenterSignature = signature;
      if (this.menuOpen && presenterDataChanged) this.renderPresenters();
      // In VR the page is hidden and runDisplayFrame refreshes it at ~4 Hz; a hit must not pay for it (aerobeat-web-assembly-cg4q6).
      else if (!this.xrPresentation || presenterDataChanged) this.renderRuntimePresentation();
      // Running playback republishes on every position tick (~15/s); a full snapshot event each time
      // made periodic GC stalls on Quest (aerobeat-web-assembly-4fd2b). Pause, stop and data changes still emit.
      if (!presenterDataChanged && snapshot?.playback?.state === "running") return;
      this.emitGameEvent("content_changed", { snapshot: this.snapshotForType("content_changed") });
    }));
    if (typeof this.graph.authoring.subscribe === "function") this.unsubscribe.push(this.graph.authoring.subscribe(() => { if (this.menuOpen) this.renderPresenters(); else this.renderRuntimePresentation(); this.emitGameEvent("import_changed", { snapshot: this.snapshotForType("import_changed") }); }));
    this.unsubscribe.push(this.graph.profiles.subscribe(() => { this.applyActiveVisualProfile(); if (this.menuOpen) this.renderPresenters(); else this.renderRuntimePresentation(); this.emitGameEvent("profiles_changed", { snapshot: profileTelemetry(this.graph.profiles.getSnapshot()) }); }));
  }

  bindLease() {
    const graph = this.graph; const generation = this.connectedGeneration;
    const participant = {
      instanceId: this.instanceId,
      pauseForLease: async () => { if (!this.isCurrent(generation, graph)) return; if (this.bodyTracking?.leaseGeneration !== undefined) await this.cancelBodyTracking({ handoff: true }); this.recordedTestPlayback?.pause(performance.now()); this.detachPrivateCameraPresentation(); this.stopFrameLoop(); await Promise.allSettled([graph.audio.pauseForLease(), graph.cv.stop()]); if (!this.isCurrent(generation, graph)) return; graph.video.pauseForLease(); graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot()); try { if (this.shouldPauseLifecycleSession(graph)) { graph.gameplay.pause(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)), "media_lease_transferred"); if (graph.gameplay.getSnapshot().session.state === "paused_manual") this.synchronizePausedClock(graph); } } catch { /* not configured */ } this.syncContentPlayback(); },
      activateLease: async (context) => { if (!this.isCurrent(generation, graph)) return; if (context?.resources.includes("camera")) graph.video.activateLease(); else { this.detachPrivateCameraPresentation(); graph.video.releaseLease({ releaseStream: false }); } await graph.audio.activateLease(); },
      releaseLease: async () => { if (this.bodyTracking?.leaseGeneration !== undefined) await this.cancelBodyTracking({ handoff: true }); this.detachPrivateCameraPresentation(); graph.video.releaseLease({ releaseStream: false }); await graph.audio.releaseLease(); }
    };
    this.leaseParticipant = participant;
    this.unregisterLease = aeroGameMediaLeaseCoordinator.register(participant);
  }

  bindHostLifecycle() {
    document.addEventListener("visibilitychange", this.boundVisibility);
    document.addEventListener("fullscreenchange", this.boundFullscreen);
    this.shadowRoot?.addEventListener(aeroUiIntentEventName, this.boundUiIntent);
    this.shadowRoot?.addEventListener("click", this.boundInteractionClick);
    this.shadowRoot?.addEventListener("input", this.boundInteractionInput);
    this.shadowRoot?.addEventListener("change", this.boundInteractionInput);
    this.shadowRoot?.addEventListener("focusout", this.boundInteractionBlur);
    this.shadowRoot?.addEventListener("keydown", this.boundInteractionKeydown);
    this.shadowRoot?.addEventListener("pointerdown", this.boundDebugCameraPointerDown);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) this.shadowRoot?.addEventListener(type, this.boundDebugCameraPointerRelease);
    this.shadowRoot?.addEventListener("pointerleave", this.boundDebugCameraPointerRelease, true);
    this.localZipInput().addEventListener("change", this.boundLocalZip);
    this.cameraPoseInput().addEventListener("change", this.boundCameraPoseFile);
    this.environmentConfigInput().addEventListener("change", this.boundEnvironmentConfigFile);
    this.testPresentationInput().addEventListener("change", this.boundTestPresentationFile);
    this.recordedTestInput().addEventListener("change", this.boundRecordedTestFile);
    this.canvasElement().addEventListener("webglcontextrestored", this.boundEnvironmentContextRestored);
    this.canvasElement().addEventListener("pointerdown", this.boundTestEquipmentPointerDown);
    this.canvasElement().addEventListener("pointermove", this.boundTestEquipmentPointerMove);
    for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, this.boundTestEquipmentPointerRelease);
    // Mouse/pen proximity is separate from touch-down/release: mobile idle
    // transparency must not depend on a finger moving across the screen.
    document.addEventListener("pointermove", this.boundBottomUiPointer);
    document.addEventListener("pointerdown", this.boundBottomUiPointerDown);
    for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, this.boundBottomUiPointerRelease);
    document.addEventListener("touchend", this.boundBottomUiPointerRelease);
    document.addEventListener("touchcancel", this.boundBottomUiPointerRelease);
    this.resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.measureContainer()) : null;
    this.resizeObserver?.observe(this);
    globalThis.addEventListener("resize", this.boundFullscreen);
  }

  createBridge() {
    if (globalThis.parent === globalThis) return;
    const expectedOrigin = this.getAttribute("parent-origin") || referrerOrigin();
    if (!expectedOrigin) return;
    this.bridge = createAeroGameIframeBridge({ parentWindow: globalThis.parent, instanceId: this.instanceId, expectedOrigin, onConnect: () => this.emitGameEvent("ready", { snapshot: this.getSnapshot() }), onCommand: (command) => { Promise.resolve(this.executeCommand(command)).catch((error) => this.handleError(error)); }, onError: (error) => this.handleError(error) });
  }

  async convertAcquired(acquired, options, owner, replaceCollectionId, preparation = {}) {
    const generation = this.connectedGeneration; const graph = this.graph;
    const signal = preparation.signal ?? this.activeAbort.signal;
    const wait = (operation) => preparation.signal ? abortablePreparation(operation, signal) : operation;
    const ownsImport = () => { signal.throwIfAborted(); return owner ? this.isLifecycleIntentOwner(owner) : this.isCurrent(generation, graph); };
    const raw = options === undefined ? Object.freeze({}) : safeData(options, 0, 32);
    const converter = graph.profiles.getActive("converter_regeneration");
    let result;
    this.importAcquisitionSnapshot = null;
    let unsubscribeProgress;
    try {
      if (!ownsImport()) return null;
      await wait(preparation.checkpoint?.());
      if (!ownsImport()) return null;
      const musicalKnees = await wait(importKneeAnalysis(acquired, { signal }));
      if (!ownsImport()) return null;
      if (preparation.signal || preparation.onProgress) unsubscribeProgress = graph.authoring.subscribe?.((snapshot) => {
        // The producer normalizes its converter profile before attaching the external signal.
        // Keep this exact queued job observed until it settles, including an abort in that gap.
        if (signal.aborted) { if (snapshot.state === "inspecting") graph.authoring.cancel?.(snapshot.jobId); return; }
        if (owner ? this.isLifecycleIntentOwner(owner) : this.isCurrent(generation, graph)) preparation.onProgress?.({ phase: snapshot.state });
      });
      result = await graph.authoring.convertAllStandardAndPersist(acquired.source, {
      ...(musicalKnees ? { musicalKnees, expectedAudioContentHash: musicalKnees.audioContentHash } : {}),
      sourceProvider: dataValue(raw, "sourceProvider") === "local" ? "local" : "beatsaver",
      sourceId: boundedString(dataValue(raw, "sourceId"), boundedString(acquired.map?.mapId, "local")),
      sourceVersionHash: acquired.sourceHash,
      ...(replaceCollectionId ? { replaceCollectionId } : {}),
      modifiers: stringList(dataValue(raw, "modifiers") ?? [], 5), includeAudio: true,
      converterProfile: converter.profile,
      // Cache source difficulties locally so lane controls can reprocess without a download.
      cacheSourceEntries: true,
      converterSettings: Object.freeze({ guardSpacing: this.desiredGameSetup.guardSpacing, ...(this.desiredGameSetup.sameHandPunchMinGapMs > 0 ? { sameHandPunchMinGapMs: this.desiredGameSetup.sameHandPunchMinGapMs } : {}), ...(this.desiredGameSetup.repeatedPunchSwitchChancePercent > 0 ? { repeatedPunchSwitchChancePercent: this.desiredGameSetup.repeatedPunchSwitchChancePercent } : {}), ...(this.desiredGameSetup.repeatedGuardReplaceChancePercent > 0 ? { repeatedGuardReplaceChancePercent: this.desiredGameSetup.repeatedGuardReplaceChancePercent } : {}), ...(this.desiredGameSetup.kneeStrikeChancePercent > 0 ? { kneeStrikeChancePercent: this.desiredGameSetup.kneeStrikeChancePercent } : {}), uppercutOppositeLane: this.desiredGameSetup.uppercutOppositeLane, anyOppositeLane: this.desiredGameSetup.anyOppositeLane }),
      signal
    }); } catch (error) { if (!ownsImport()) return null; throw error; }
    finally { unsubscribeProgress?.(); }
    if (!ownsImport()) return null;
    const defaultLoaded = await wait(graph.authoring.loadPackage(result.defaultPackage.handle));
    if (!ownsImport()) return null;
    if (!packageCarriesConverterProfile(defaultLoaded.package, converter.profile)) throw new Error("Authored package converter provenance is incomplete");
    // Same validated persisted result as foreground import, with deferred library publication.
    if (preparation.deferSelection === true) return result;
    graph.profiles.select(converter.profile.profileId, { sessionState: profileSessionState(graph.gameplay.getSnapshot()), regeneratedPackageProfileHash: converter.profile.contentHash });
    if (!ownsImport()) return null;
    this.emitGameEvent("import_changed", { collectionId: result.collection.collectionId, packageCount: result.packages.length });
    await this.refreshLibrary(generation, { autoSelect: false });
    if (!ownsImport()) return null;
    const target = librarySelectionTarget(this.libraryView.collections, result.collection.collectionId, result.defaultPackage.packageId);
    if (target && owner) {
      // Reimport keeps the same package ID, so the different-song retirement
      // path cannot clear the outgoing run. Natural audio EOF can leave gameplay
      // paused_manual just short of the scoring clock's end; treating only
      // completed/stopped as terminal restarted that run behind the open menu.
      // Retire only after the replacement persisted, whatever the old state.
      if (owner.kind === "collection-reimport") {
        const session = graph.gameplay.getSnapshot().session;
        this.sessionActionGeneration += 1;
        this.sessionGeneration += 1;
        this.sessionStartRequested = false;
        this.activeSessionAction = "";
        this.visualTestTransportArmedOrdinal = -1;
        this.menuTransitionGeneration += 1;
        this.menuDisposition = "terminal";
        this.menuOpen = true;
        this.stopFrameLoop(); this.detachPrivateCameraPresentation();
        graph.video.pause(this.videoElement());
        try { graph.gameplay.stop(Math.max(performance.now(), Number(session.timestampMs ?? 0))); } catch { /* unconfigured prior session */ }
        await Promise.allSettled([graph.audio.pause(), graph.cv.stop()]);
        await aeroGameMediaLeaseCoordinator.release(this.leaseParticipant);
        if (!ownsImport()) return null;
        graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      }
      const selectionGeneration = ++this.librarySelectionGeneration;
      this.desiredLibrarySelection = Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
      const activatedCollections = activateLibraryCollection(this.libraryView.collections, target.collectionId, target.packageId);
      this.libraryView = Object.freeze({ ...this.libraryView, selectedCollectionId: target.collectionId, selectedPackageId: target.packageId, collections: activatedCollections, songs: publicLibrarySongs(activatedCollections) });
      await this.selectLibraryPackage(target, selectionGeneration, owner);
    }
    return result;
  }

  contentLoadOptions() {
    return {
      defaultTheme: dataValue(this.configuration, "defaultTheme"), playlistTheme: dataValue(this.configuration, "playlistTheme"),
      athleteTheme: dataValue(this.configuration, "athleteTheme"), hostTheme: dataValue(this.configuration, "hostTheme") ?? dataValue(this.configuration, "theme"),
      defaultBackground: dataValue(this.configuration, "defaultBackground"), playlistBackground: dataValue(this.configuration, "playlistBackground"),
      athleteBackground: dataValue(this.configuration, "athleteBackground"), hostBackground: dataValue(this.configuration, "hostBackground")
    };
  }

  /** Use the next song's prepared audio when its verified hash is this song's, without copying, hashing and comparing the file again (aq9l7). False: load as usual. */
  async loadVerifiedNextAudio(graph, content, audioManifest, preparationSignal) {
    const next = graph.audio?.[nextAudioSource], memory = this.pendingMemorySongFamily ?? this.activeMemorySongFamily;
    if (typeof next?.consumeVerified !== "function" || !memory?.audioToken || this.preparedAudioFamily !== memory || memory.graph !== graph || memory.generation !== this.connectedGeneration
      || memory.signal?.aborted || !memory.entries.some(entry => entry.packageId === content.packageId)) return false;
    const minimumDurationSeconds = this.selectedScoringClockMinimum(content, this.desiredGameSetup);
    const manifest = audioManifest ? validateGeneratedAudioManifest(audioManifest) : null, details = songAudioDetails(content.packageId, content.song, manifest);
    // The hash checked during preparation must also be the one this song's manifest names.
    if (!details.expectedHash || manifest && (manifest.verify.kind !== "sha256" || manifest.verify.sha256 !== details.expectedHash.value)) return false;
    const loaded = await next.consumeVerified(memory.audioToken, details,
      { signal: preparationSignal ?? this.activeAbort.signal, ...(minimumDurationSeconds === undefined ? {} : { minimumDurationSeconds }) });
    if (!loaded) return false;
    memory.audioToken = null;
    if (this.preparedAudioFamily === memory) this.preparedAudioFamily = null;
    return true;
  }

  async loadSelectedAudio(graph = this.graph, preparationSignal = undefined) {
    const content = graph.content.getSnapshot();
    const audio = content.song?.audio;
    if (!audio || typeof audio.filePath !== "string") return;
    const audioManifest = selectedAudioManifest(graph.content);
    if (await this.loadVerifiedNextAudio(graph, content, audioManifest, preparationSignal)) return;
    const bytes = graph.content.readAsset(audio.filePath);
    const source = await songAudioSource(content.packageId, content.song, bytes, audioManifest);
    if (this.hostedVr?.afterCompletedSong) await this.songChangeFrame();
    preparationSignal?.throwIfAborted();
    const minimumDurationSeconds = this.selectedScoringClockMinimum(content, this.desiredGameSetup);
    const options = { signal: preparationSignal ?? this.activeAbort.signal, ...(minimumDurationSeconds === undefined ? {} : { minimumDurationSeconds }) };
    const memory = this.pendingMemorySongFamily ?? this.activeMemorySongFamily;
    if (memory?.audioToken && this.preparedAudioFamily === memory && memory.graph === graph && memory.generation === this.connectedGeneration && !memory.signal?.aborted && memory.entries.some(entry => entry.packageId === content.packageId)) {
      const token = memory.audioToken; memory.audioToken = null; this.preparedAudioFamily = null;
      if (await graph.audio[nextAudioSource]?.consume(token, source, options)) return;
    }
    const prepared = await freshNextFamily(this);
    if (prepared?.audioToken && prepared.graph === graph && !prepared.signal.aborted && prepared.activatedPackageId === content.packageId && prepared.settings === JSON.stringify(this.boxingReprocessSettings())) {
      const token = prepared.audioToken; prepared.audioToken = null;
      if (this.preparedAudioFamily === prepared) this.preparedAudioFamily = null;
      if (await graph.audio[nextAudioSource]?.consume(token, source, options)) return;
    }
    await graph.audio.load(source, options);
  }

  /** @param {ReturnType<ReturnType<typeof import("@aerobeat/web-content").createAeroContentRuntime>["getSnapshot"]>} content @param {import("./game-setup-coordinator.js").AeroGameSetupSnapshot} setup */
  selectedScoringClockMinimum(content, setup) {
    const variant = content.selectedVariant;
    if (content.state !== "ready" || !variant || !Array.isArray(content.resolvedEvents)) return undefined;
    const settings = variant.rulesetId === gameplayRulesetIds.flow ? gameplayFlowColliderSettings(setup) : isBoxingColliderRulesetId(variant.rulesetId) ? gameplayBoxingColliderSettings(setup) : null;
    return settings ? scoringClockMinimumDurationSeconds(content.resolvedEvents, variant, settings) : undefined;
  }

  /** Extend only; never restart or re-decode the selected music when the scoring deadline grows. */
  extendSelectedScoringClock(setup = this.desiredGameSetup) {
    const content = this.graph.content.getSnapshot();
    const minimum = this.selectedScoringClockMinimum(content, setup);
    if (minimum === undefined || this.graph.audio.getSource()?.id !== `${content.packageId}:audio`) return;
    const status = this.graph.audio.getStatus();
    // A source ID survives a failed decode; only decoded-ready encoded audio
    // can extend its scoring clock. Do not turn a selectable fixture into audio.
    if (!["ready", "playing", "paused", "stopped"].includes(status.state)) return;
    // On a naturally completed song the next Start rewinds first. Extending
    // while ended is forbidden by audio, and the explicit completed-variant
    // path reloads first if a newly selected chart needs a longer duration.
    if (status.state === "stopped" && status.positionSeconds >= status.durationSeconds && status.positionSeconds > 0) return;
    this.graph.audio.ensureMinimumDurationSeconds(minimum);
  }

  /** Configure content for the explicit action purpose, preserving active Visual Test truth without entering Play calibration. @param {boolean} futureOnly @param {"play"|"visual_test"} [purpose] @param {boolean} [bindDesiredSetup] @param {boolean} [webcamPlay] */
  configureGameplayFromContent(futureOnly, purpose = this.gameplayContentPurpose(), bindDesiredSetup=false, webcamPlay=false) {
    // Bind once at Play start. Scoring, recording, projection and the timing rings
    // must all see the same reach without changing saved Test or XR settings.
    const desired = this.desiredGameSetup;
    const playSetup = webcamPlay ? Object.freeze({ ...desired, boxingColliderVolume: Object.freeze({
      ...desired.boxingColliderVolume, colliderDepthBackward: Math.max(4, desired.boxingColliderVolume.colliderDepthBackward),
      colliderDepthBackwardAthleteFacing: true
    }) }) : desired;
    const authored = this.authoredTransitionsForContent();
    if (authored) {
      if (futureOnly) throw new Error("Authored transition streams are locked for the run");
      this.configureAuthoredTransitionGameplay(authored, purpose, bindDesiredSetup || !this.activeSessionSetup ? playSetup : this.activeSessionSetup);
      return;
    }
    const baseContent = this.graph.content.getSnapshot();
    const prepared = purpose === "play" ? this.preparedKneeForContent(baseContent) : null;
    const content = prepared?.bound ?? baseContent;
    if (content.state !== "ready" || !content.selectedVariant) return;
    if (content.selectedVariant.rulesetId === "boxing_collider_knee_v1" || content.resolvedEvents.some(event => event.type === "knee_left" || event.type === "knee_right")) throw new Error("Legacy leg-knee charts are no longer supported. Prepare a new chart.");
    if (this.recordedTestPrepared && content.packageId !== this.recordedTestPrepared.content.packageId) void this.clearRecordedTest(false);
    if (purpose === "visual_test" && this.recordedTestPrepared) {
      assertRecordedContentMatches(this.recordedTestPrepared.capture, content);
      const binding = this.recordedTestPrepared.bindings[0];
      this.activeSessionSetup = binding.setup; this.applyGameSetup(this.graph, binding.setup);
      this.extendSelectedScoringClock(binding.setup);
      this.graph.gameplay.configureContent(binding.configuration, recordedTestContentOptions);
      this.activeGameplayConfiguration = binding.configuration;
      return;
    }
    const session=this.graph.gameplay.getSnapshot().session;
    const newSong = Boolean(session?.packageId) && session.packageId !== content.packageId;
    if (newSong) purpose = "play"; // Never preserve an outgoing Test while installing a different song.
    const runActive=Boolean(session?.packageId)&&!newSong&&!["idle","stopped","completed"].includes(session?.state),scoring = this.graph.profiles.getActive("between_run_ruleset"),setup=bindDesiredSetup||!runActive||!this.activeSessionSetup?playSetup:this.activeSessionSetup;
    // Fresh configureContent clears run truth and binds the selected Game Setup.
    // Future-only swaps retain the coordinator's immutable collider identities,
    // including defaults for a ruleset the current run never configured.

    // Content's future swap retains old judged/past/active objects with their
    // original variant IDs, so the published snapshot is deliberately MIXED and
    // that mixed state persists until the next select. Gameplay separately
    // preserves those same objects and their immutable truth; only new-variant
    // events may reach its strict validator.
    //
    // 0.0.86: this filter is UNCONDITIONAL. Gating it on `futureOnly` only
    // protected the swap itself, so any later configure from the still-mixed
    // snapshot (pressing Play/Test after a mode switch while paused) passed the
    // outgoing Flow events into normalizeEvents and hard-locked the session with
    // "Resolved events must belong to the selected variant and chart". Derrick
    // reported this on completed AND paused runs; it is the paused path that
    // actually seeds the mixed snapshot.
    const selectedVariantEvents = content.resolvedEvents.filter((event) => event.variantId === content.selectedVariant.variantId && event.chartId === content.selectedVariant.chartId);
    // If NOTHING belongs to the selected variant this is not a mixed future-swap
    // snapshot, it is a genuine content/variant inconsistency. Pass it through
    // untouched so gameplay's strict validator still rejects it rather than
    // silently degrading to an empty chart.
    // A bound future stream can contain only retained outgoing owners, never rebind them.
    const resolvedEvents = prepared || selectedVariantEvents.length > 0 ? selectedVariantEvents : content.resolvedEvents;
    // Run-locked settings and the desired next-run settings can each require a
    // later clock deadline; extending does not alter an active music node.
    if (futureOnly && this.activeSessionSetup) this.extendSelectedScoringClock(this.activeSessionSetup);
    this.extendSelectedScoringClock(setup);
    if (futureOnly && setup !== this.desiredGameSetup) this.extendSelectedScoringClock(this.desiredGameSetup);
    const configuration = { packageId: content.packageId, selectedVariant: content.selectedVariant, resolvedEvents, profileIdentity: scoring.identity, scoringSettings: scoring.settings, obstaclesEnabled:setup.obstaclesEnabled, ...(content.selectedVariant.rulesetId === gameplayRulesetIds.flow ? { ...(!futureOnly ? { flowColliderSettings: gameplayFlowColliderSettings(setup) } : {}) } : {}), ...(!futureOnly && isBoxingColliderRulesetId(content.selectedVariant.rulesetId) ? { boxingColliderSettings: gameplayBoxingColliderSettings(setup) } : {}) };
    if (futureOnly) this.graph.gameplay.applyFutureContent(configuration);
    else {
      // A new package cannot inherit the outgoing song's active Test transport.
      // Retire it before configuring B so gameplay cannot preserve A's timeline.
      if (newSong) {
        this.sessionStartRequested = false;
        this.activeSessionAction = "";
        this.sessionGeneration += 1;
        this.menuTransitionGeneration += 1;
        this.menuDisposition = "terminal";
        this.menuOpen = true;
        this.stopFrameLoop();
        try { this.graph.gameplay.stop(Math.max(performance.now(), Number(session.timestampMs ?? 0))); } catch { /* unconfigured outgoing session */ }
      }
      this.activeSessionSetup=setup;this.applyGameSetup(this.graph,setup);this.graph.gameplay.configureContent(configuration, purpose === "visual_test" ? VISUAL_TEST_CONTENT_OPTIONS : undefined);
    }
    this.activeGameplayConfiguration = configuration;
  }

  gameplayContentPurpose() {
    const session = this.graph?.gameplay.getSnapshot().session;
    const activeVisualTest = this.menuDisposition !== "terminal" && this.sessionStartRequested && this.activeSessionAction === "test" && session?.purpose === "visual_test" && ["playing", "paused_manual"].includes(session.state);
    return this.pendingSessionAction === "test" || activeVisualTest ? "visual_test" : "play";
  }

  applyContentVisualTruth(snapshot=this.graph?.content.getSnapshot()) {
    if(!this.graph||snapshot?.state!=="ready")return;
    if(snapshot.theme)this.graph.renderer.setTheme(snapshot.theme);
  }

  applyActiveVisualProfile() {
    if (!this.graph) return;
    const visual = this.graph.profiles.getActive("live_visual");
    this.graph.renderer.importTuning({ identity: visual.identity, settings: visual.settings });
    const activeScaleSetup = this.activeSessionSetup ?? this.desiredGameSetup;
    if (typeof this.graph.renderer.setVisualScales === "function") this.graph.renderer.setVisualScales(rendererVisualScales(activeScaleSetup));
  }

  setEnvironmentMode(mode) {
    if (mode !== "aero" && mode !== "camera") throw new TypeError("Environment choice is invalid");
    this.environmentMode = mode;
    this.renderInteractionShell(); this.syncCameraPresentation();
  }

  cameraPreviewForced() {
    if (!this.graph || !this.sessionStartRequested || this.menuOpen) return false;
    const gameplay = this.graph.gameplay.getSnapshot(); const state = gameplay.session.state;
    if (gameplay.session.purpose === "visual_test" || (this.hostedFlat && !this.hostedFlat.pointerMode)) return false;
    return (state === "calibrating" && !gameplay.safety.ready) || state === "paused_tracking" || gameplay.safety.freshCalibrationRequired === true;
  }

  syncCameraPresentation() {
    if (!this.graph) return;
    const retained = Boolean(this.graph.video.getRetainedCameraStream());
    const visible = !document.hidden && retained && (this.environmentMode === "camera" || this.cameraPreviewForced());
    const video = this.videoElement(), previewVisible = visible ? "true" : "false";
    // Runs every frame: even an unchanged write makes the browser recalculate styles.
    if (video.dataset.previewVisible !== previewVisible) video.dataset.previewVisible = previewVisible;
    if (video.getAttribute("aria-hidden") !== "true") video.setAttribute("aria-hidden", "true");
    const compositeMode = visible ? "camera" : "aero";
    if (this.cameraCompositeMode !== compositeMode) {
      this.graph.renderer.setEnvironmentVisible(compositeMode === "aero");
      this.graph.renderer.setBackgroundProjection(visible ? CAMERA_BACKGROUND_PROJECTION : AERO_BACKGROUND_PROJECTION);
      this.cameraCompositeMode = compositeMode; this.renderEnvironmentControls(false);
    }
  }

  applyActiveScoringProfile() {
    if (!this.graph) return;
    const content = this.graph.content.getSnapshot();
    if (content.state !== "ready" || !content.selectedVariant) return;
    const session = this.graph.gameplay.getSnapshot().session;
    const configured = session.packageId === content.packageId;
    const futureOnly = configured && ["calibrating", "paused_manual", "paused_tracking"].includes(session.state);
    this.configureGameplayFromContent(futureOnly);
  }

  synchronizeConverterProvenance(packageValue) {
    const profile = converterProfileFromPackage(packageValue);
    if (!profile || !packageCarriesConverterProfile(packageValue, profile)) return;
    const snapshot = this.graph.profiles.getSnapshot();
    const applied = snapshot.profiles.find((entry) => entry.class === "converter_regeneration" && entry.contentHash === profile.contentHash);
    if (!applied) return;
    const desiredId = snapshot.active.converter.profile.profileId;
    this.graph.profiles.select(applied.profileId, { regeneratedPackageProfileHash: applied.contentHash });
    if (desiredId !== applied.profileId) this.graph.profiles.select(desiredId);
  }

  restoreAppliedConverterSelection(appliedHash) {
    const content = this.graph.content.getSnapshot();
    const profile = dataValue(content.lineage, "converterProfile");
    if (!profile || dataValue(profile, "contentHash") !== appliedHash) return;
    const snapshot = this.graph.profiles.getSnapshot(); const desiredId = snapshot.active.converter.profile.profileId;
    const applied = snapshot.profiles.find((entry) => entry.class === "converter_regeneration" && entry.contentHash === appliedHash);
    if (!applied) return;
    this.graph.profiles.select(applied.profileId, { regeneratedPackageProfileHash: appliedHash });
    if (desiredId !== applied.profileId) this.graph.profiles.select(desiredId);
  }

  syncContentPlayback() {
    if (!this.graph || this.graph.content.getSnapshot().state !== "ready") return;
    const gameplay = this.graph.gameplay.getSnapshot(); const session = gameplay.session;
    // A different downloaded package is not the old run: its content selection
    // must be selectable, not treated as the previous song's paused playback.
    const samePackage = Boolean(session.packageId) && session.packageId === this.graph.content.getSnapshot().packageId;
    const state = !samePackage ? "idle" : session.state === "playing" ? "running" : session.state === "completed" || session.state === "destroyed" ? "stopped" : session.packageId ? "paused" : "idle";
    this.graph.content.setPlaybackState({ state, positionMs: samePackage ? session.timelinePositionMs : 0, judgedEventIds: samePackage ? gameplay.judgedEventIds : [], activeEventIds: samePackage ? gameplay.activeEventIds : [] });
    if (samePackage) this.persistPlayingMemorySong?.(session);
  }

  synchronizePausedClock(graph = this.graph) {
    if (!graph) return;
    const session = graph.gameplay.getSnapshot().session;
    graph.gameplay.synchronizePausedClock({ timestampMs: Math.max(performance.now(), session.timestampMs), clock: graph.audio.getClockSnapshot() });
  }

  /** Radio: the slot start is still further off than one count, so no count may begin yet. */
  radioCountWaits() { return Boolean(this.radioSlot) && stationCountdownEarly(this.radioSlot, this.stationFollow?.latencyMs); }

  /** Radio: note a start request withheld because its count is not due yet; the display frame makes it then. */
  holdStationStart() { return this.radioCountPending = this.radioCountWaits(); }

  /** Radio: only the clock holds this run before its count, so no readiness prompt belongs on screen. */
  radioCountIdle(gameplay) {
    if (!this.radioSlot || gameplay.session.state !== "calibrating" || !this.radioCountWaits()) return false;
    const xr = this.xrPresentation;
    return this.sessionInputKind === "xr" ? !(xr && !xr.hostedStart && !xr.playCalibrationId && !xr.keptCalibration) : Boolean(gameplay.safety?.ready);
  }

  /** Radio: a whole song whose count can no longer end on its slot start joins live instead. */
  joinLateStationSong(graph) {
    if (!this.stationFollow?.whole || !joinLateStation(this.radioSlot, graph.gameplay, this.stationFollow.latencyMs)) return;
    this.stationFollow.whole = false;
    graph.gameplay.setJoinWarmup(true);
    this.liveStation = { positionSeconds: this.radioSlot.positionMs() / 1000, atMs: performance.now() };
  }

  /** Radio: hold the run on the station clock (followStation), one audio operation at a time. */
  followStationFrame(graph, nowMs) {
    const seek = followStation(this.stationFollow ??= { episode: null }, { slot: this.radioSlot, gameplay: graph.gameplay, audio: graph.audio, media: graph.songMedia?.(),
      beatsMs: this.renderEventIndex?.guidanceTimeline, firstNoteMs: () => this.activeGameplayConfiguration?.resolvedEvents?.reduce((first, event) => Math.min(first, Number(event.centerTimestampMs)), Infinity),
      busy: this.audioSyncPending || document.hidden, nowMs });
    if (!seek) return;
    const generation = this.connectedGeneration;
    this.audioSyncPending = true;
    const tracked = seek.then(() => undefined, (error) => { if (this.isCurrent(generation, graph)) this.handleError(error); }).finally(() => { if (this.audioSyncTail === tracked) this.audioSyncPending = false; });
    this.audioSyncTail = tracked;
  }

  syncAudioForGameplay() {
    const generation = this.connectedGeneration; const graph = this.graph;
    if (!graph || this.audioSyncPending || document.hidden) return;
    if (this.recordedTestPlayback) { this.syncRecordedTestAudio(graph, this.recordedTestPlayback); return; }
    const { session, live } = graph.gameplay.getSnapshot(); const clock = graph.audio.getClockSnapshot(); const isPlaying = graph.audio.getStatus().state === "playing";
    // followStation cuts an expired live countdown on the next frame. Starting it
    // here lets its stale play suspend the shared context under the next song.
    if (live && session.state === "countdown" && this.radioSlot?.untilEndMs?.() <= 0) return;
    // An ended live song must not restart: play() at the end rewinds, before gameplay sees the end.
    const liveEnded = Boolean(live) && clock.durationSeconds > 0 && clock.positionSeconds >= clock.durationSeconds;
    const shouldPlay = !liveEnded && (session.state === "playing" || (Boolean(live) && liveEntryAudioPlays(session.state)));
    const freezeAtGameplayTimeline = !live && ["calibrating", "paused_tracking", "countdown"].includes(session.state);
    const clockAligned = audioClockAlignedWithGameplay(session, clock);
    if (shouldPlay === isPlaying && (!freezeAtGameplayTimeline || clockAligned)) return;
    this.audioSyncPending = true;
    const operation = shouldPlay
      ? graph.audio.play()
      : this.pauseAudioForGameplay(graph, session, freezeAtGameplayTimeline);
    const tracked = operation.then(() => {
      if (!this.isCurrent(generation, graph) || shouldPlay || freezeAtGameplayTimeline) return;
      if (graph.gameplay.getSnapshot().session.state === "paused_manual") this.synchronizePausedClock(graph);
    }).catch((error) => { if (this.isCurrent(generation, graph)) this.handleError(error); }).finally(() => { if (this.isCurrent(generation, graph) && this.audioSyncTail === tracked) this.audioSyncPending = false; });
    this.audioSyncTail = tracked;
  }

  async pauseAudioForGameplay(graph, session, freezeAtGameplayTimeline) {
    if (graph.audio.getStatus().state === "playing") await graph.audio.pause();
    if (!freezeAtGameplayTimeline || !this.isCurrent(this.connectedGeneration, graph)) return;
    const clock = graph.audio.getClockSnapshot();
    if (audioClockAlignedWithGameplay(session, clock)) return;
    if (typeof graph.audio.seek !== "function") throw new Error("Audio service cannot align a frozen gameplay countdown");
    await graph.audio.seek(Number(session.timelinePositionMs ?? 0) / 1000);
  }

  detachPrivateCameraPresentation() {
    this.privateCameraPresentation?.dispose();
    this.privateCameraPresentation = null;
    if (typeof __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ !== "undefined" && __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ === "gpu-after-result") this.activeCvSource = null;
  }

  attachRetainedCamera() {
    const candidate = typeof __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ !== "undefined" && __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ === "gpu-after-result";
    if (candidate) this.detachPrivateCameraPresentation();
    const surface = this.graph.video.attachCameraStream(this.videoElement());
    this.updateCameraIdentity(surface);
    if (candidate) {
      this.privateCameraPresentation = createPrivateGameplayCameraPresentation(this.videoElement(), surface);
      this.activeCvSource = this.privateCameraPresentation.source;
    } else this.activeCvSource = createLockedVideoFrameSource(this.videoElement(), surface);
  }

  updateCameraIdentity(surface) {
    const aspectFinite = Number.isFinite(surface.sourceAspectRatio);
    // A transient 0×0 surface (no intrinsic dimensions yet, e.g. mid stream
    // renegotiation) must not reset calibration: keep the last known identity.
    if (!aspectFinite && this.lastCameraIdentity !== "") return;
    const aspect = aspectFinite ? Number(surface.sourceAspectRatio).toFixed(8) : "unknown";
    const identity = `${surface.sourceChangeId}|${surface.sourceId}|${surface.mirrored === true}|${aspect}`;
    if (identity === this.lastCameraIdentity) return;
    this.lastCameraIdentity = identity; this.graph.input.resetCalibration("media_source_changed");
  }

  async startCv() {
    if (this.graph?.gameplay.getSnapshot().session.purpose === "visual_test" || !this.activeCvSource || document.hidden) return;
    const candidate = typeof __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ !== "undefined" && __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ === "gpu-after-result";
    if (candidate && !this.privateCameraPresentation) return;
    // The candidate wrapper owns start/stop generations: an older start may
    // resolve after a replacement has already queued its newer start. Never
    // stop the shared CV service from that stale continuation.
    await this.graph.cv.start(this.activeCvSource);
  }

  /** Start the independent rAF FPS sampler for active gameplay (idempotent). */
  startFpsCounter() {
    if (this.fpsDisplaying || document.hidden) return;
    this.fpsDisplaying = true;
    this.fpsSampleTimestamps.length = 0;
    this.fpsLastSampleAtMs = -Infinity;
    this.fpsLastDomCommitAtMs = -Infinity;
    requestAnimationFrame(this.boundFpsSample);
  }

  /** Stop the FPS sampler and park the overlay at its idle placeholder. */
  stopFpsCounter() {
    if (!this.fpsDisplaying) return;
    this.fpsDisplaying = false;
    this.fpsSampleTimestamps.length = 0;
    this.fpsLastSampleAtMs = -Infinity;
    this.fpsLastDomCommitAtMs = -Infinity;
    this.renderFpsCounter();
  }

  /** One rAF tick: record the frame timestamp, then continue sampling while active. */
  sampleFpsCounter(now) {
    if (!this.fpsDisplaying) return;
    if (document.hidden) { this.stopFpsCounter(); return; }
    this.fpsSampleTimestamps.push(now);
    if (this.fpsSampleTimestamps.length > 30) this.fpsSampleTimestamps.shift();
    if (now - this.fpsLastDomCommitAtMs >= 500) { this.fpsLastDomCommitAtMs = now; this.renderFpsCounter(); }
    requestAnimationFrame(this.boundFpsSample);
  }

  /** Publish the rolling ~30-frame average as an integer to the overlay. */
  renderFpsCounter() {
    const counter = this.fpsCounterElement();
    if (!counter) return;
    counter.toggleAttribute("hidden", !this.fpsCounterVisible);
    if (!this.fpsCounterVisible) return;
    const samples = this.fpsSampleTimestamps;
    if (samples.length < 2) { if (counter.textContent !== "-- fps") counter.textContent = "-- fps"; return; }
    const fps = Math.round((samples.length - 1) / ((samples[samples.length - 1] - samples[0]) / 1000));
    const text = `${fps} fps`;
    if (counter.textContent !== text) counter.textContent = text;
  }

  /** Click-to-toggle visibility of the diagnostic FPS overlay. */
  toggleFpsCounter() {
    this.fpsCounterVisible = !this.fpsCounterVisible;
    this.renderFpsCounter();
  }

  fpsCounterElement() { const value = this.shadowRoot?.querySelector("[data-role='fps-counter']"); return value instanceof HTMLElement ? value : null; }

  /** Bind the click-to-toggle on the FPS overlay (idempotent per connection). */
  attachFpsCounter() {
    const counter = this.fpsCounterElement();
    if (!counter) return;
    counter.removeEventListener("click", this.boundFpsCounterClick);
    counter.addEventListener("click", this.boundFpsCounterClick);
    this.renderFpsCounter();
  }

  startFrameLoop() {
    this.stopFrameLoop();
    if (this.webcamPlayCaptureGeneration != null && this.webcamPlayCaptureGeneration === this.sessionGeneration) this.setWebcamCalibrationCaptureEnabled(true);
    // While presenting VR the XR session calls runDisplayFrame once per XRFrame; in flat hosted play the host's update does.
    if (this.xrPresentation || this.hostedFlat) { this.frameTimer = 1; return; }
    const generation = this.connectedGeneration; const graph = this.graph;
    this.cadenceStartedAtMs = performance.now(); this.cadenceLatestFrameAtMs = 0; this.displayFrameCount = 0; this.freshPoseConsumptionCount = 0; this.inputAdvanceCount = 0; this.privatePlayEquipmentCounters = null;
    const loop = createAeroDisplayLoop({ callback: () => { if (!this.isCurrent(generation, graph) || document.hidden) { if (this.frameLoop === loop) this.stopFrameLoop(); else loop.stop(); return; } this.runDisplayFrame(graph); } });
    this.frameLoop = loop; this.frameTimer = 1; loop.start();
    this.startFpsCounter();
  }

  beginPlayMovementRecording(graph) {
    this.endPlayMovementRecording("stopped", true);
    this.playMovementRecorder = null;
    this.playMovementRecordingSessionGeneration = this.sessionGeneration;
    const generation = this.sessionGeneration;
    // Arm observation now, but allocate the run budget only at first countdown.
    // Once started, keep every observation, including pause/recalibration.
    const observeInput = input => {
      if (this.graph !== graph || this.playMovementRecordingSessionGeneration !== generation) return;
      const raw = graph.cv.getLatestPoseFrame();
      const consumedRaw = raw?.timestampMs === input.calibrationChecklist?.measuredAt ? raw : null;
      const observation = this.playMovementFrameContext(graph, performance.now(), input, this.playMovementCameraSurface, consumedRaw);
      if (observation) this.playMovementRecorder.observe(observation);
    };
    this.playMovementCameraSurface = null;
    this.playMovementUnsubscribe = graph.input.subscribe(observeInput);
  }

  startReadyPlayMovementRecording(graph) {
    try {
      this.playMovementCameraSurface = graph.video.describeSurface(this.videoElement()); this.playMovementStartedAtMs = performance.now();
      this.playMovementRecorder = createPlayMovementRecorder({ metadata: {
        capture: buildAbJudgementCapture({ build: { version: appMetadata.packageVersion, buildStamp: appMetadata.buildStamp }, gameplay: graph.gameplay.getSnapshot(), content: graph.content.getSnapshot(), colliderSettings: this.activeSessionSetup ?? getGameSetupSnapshot() }),
        configuration: this.activeGameplayConfiguration,
        equipment: this.equipmentConfig,
        equipmentIdentity: this.equipmentConfigIdentity,
        initialCalibrationModel: graph.input.getCalibrationModel()
      } });
    } catch {
      // Observation must never prevent a real session from starting.
      this.playMovementRecorder = createPlayMovementRecorder({ metadata: { captureError: "session_metadata_unavailable" } });
      this.playMovementRecorder.fail("metadata_unavailable");
    }
  }

  endPlayMovementRecording(state, dispose = false) {
    const recorder = this.playMovementRecorder;
    recorder?.finish(state);
    this.playMovementUnsubscribe?.(); this.playMovementUnsubscribe = null;
    if (dispose && recorder) { this.playMovementRecorder = null; void recorder.dispose().catch(() => {}); }
    if (!this.playMovementRecorder) this.playMovementRecordingSessionGeneration = -1;
  }

  playMovementFrameContext(graph, timestampMs, input, surface, rawPose = null) {
    if (this.playMovementRecordingSessionGeneration !== this.sessionGeneration || (this.playMovementRecorder && this.playMovementRecorder.getStatus().status !== "recording")) return null;
    const session = graph.gameplay.getSnapshot().session;
    if (session.purpose !== "play") return null;
    if (!this.playMovementRecorder) {
      if (!["countdown", "playing"].includes(session.state)) return null;
      this.startReadyPlayMovementRecording(graph);
      surface = this.playMovementCameraSurface;
      const raw = graph.cv.getLatestPoseFrame();
      rawPose = raw?.timestampMs === input?.calibrationChecklist?.measuredAt ? raw : null;
    }
    if (this.playMovementRecorder.getStatus().status !== "recording") return null;
    const calibration = input?.calibration;
    return {
      timestampMs, input, rawPose,
      modelKey: [calibration?.calibrationId, calibration?.state, calibration?.readiness, calibration?.bounds, input?.sourceIdentity, input?.tracking?.freshCalibrationRequired, this.midGameRecalibrationDisabled, this.desiredGameSetup.kneeStrikesEnabled, surface?.sourceAspectRatio],
      configurationKey: [this.activeGameplayConfiguration, this.activeSessionSetup, this.desiredGameSetup, this.equipmentConfig, this.equipmentConfigIdentity, this.kneePadRotationTuning, this.lastCameraIdentity, surface?.intrinsicWidth, surface?.intrinsicHeight, surface?.mirrored, surface?.fitMode, surface?.playbackState, surface?.readabilityState],
      getCalibrationModel: () => graph.input.getCalibrationModel(),
      getConfiguration: () => ({ gameplay: this.activeGameplayConfiguration, setup: this.activeSessionSetup, presentationSetup: this.desiredGameSetup, equipment: this.equipmentConfig, equipmentIdentity: this.equipmentConfigIdentity, kneePadRotations: this.kneePadRotationTuning, camera: surface ? Object.fromEntries(Object.entries({ sourceKind: surface.sourceKind, sourceId: surface.sourceId, intrinsicWidth: surface.intrinsicWidth, intrinsicHeight: surface.intrinsicHeight, sourceAspectRatio: surface.sourceAspectRatio, mirrored: surface.mirrored, fitMode: surface.fitMode, sourceChangeId: surface.sourceChangeId, calibrationSourceIdentity: surface.calibrationSourceIdentity, playbackState: surface.playbackState, readabilityState: surface.readabilityState }).filter(([, value]) => value !== undefined)) : null })
    };
  }

  /** Read the native measured T-pose checklist; Pause never commits body metrics. */
  updateWebcamPauseHold(graph, now) {
    const session = graph.gameplay.getSnapshot().session;
    this.webcamPauseHold ??= createWebcamPauseHold();
    const enabled = Boolean(this.hostedFlat && !this.hostedFlat.preparing && !this.hostedPlayEnding &&
      this.sessionInputKind === "camera" && session.purpose === "play" && session.state === "playing" &&
      !this.menuOpen && !document.hidden && graph.cv.running);
    if (this.webcamPauseHold.advance({ enabled, sessionId: this.sessionGeneration,
      input: graph.input.getSnapshot(), now, source: this.activeCvSource })) void this.pause("tpose").catch(error => this.handleError(error));
  }

  runDisplayFrame(graph = this.graph) {
    if (!graph || this.bodyTracking?.graph === graph) return;
    try {
      const frameNow = performance.now();
      if (this.recordedTestPlayback && this.activeSessionAction === "test" && graph.gameplay.getSnapshot().session.purpose === "visual_test") { this.runRecordedTestFrame(graph, frameNow); return; }
      this.syncKneeCalibrationRequirement(graph);
      const visualTest = graph.gameplay.getSnapshot().session.purpose === "visual_test";
      const xrPlay = !visualTest && this.sessionInputKind === "xr";
      const pointer = this.hostedFlat?.pointer;
      const webcamPlay = !visualTest && !xrPlay && !pointer;
      let freshPlayPose = false;
      let movementSurface = null;
      if (webcamPlay) {
        const surface = graph.video.describeSurface(this.videoElement()); this.updateCameraIdentity(surface); movementSurface = surface; this.playMovementCameraSurface = surface;
        const frame = graph.cv.getLatestPoseFrame();
        if (frame && frame.timestampMs !== this.latestPoseTimestampMs) {
          this.latestPoseTimestampMs = frame.timestampMs; this.lastFreshPoseAtMs = frameNow; this.lastInputAdvanceAtMs = frameNow; this.freshPoseConsumptionCount += 1;
          if (!this.menuOpen) {
            graph.input.processPoseSample(frame, { sourceAspectRatio: surface.sourceAspectRatio, sourceChangeId: this.lastCameraIdentity });
            freshPlayPose = true;
            if (this.webcamPlayCaptureGeneration != null && this.webcamPlayCaptureGeneration === this.sessionGeneration) {
              const model = graph.input.getCalibrationModel();
              if (!model.freshCalibrationRequired && model.calibrationMethod === "measured_t_pose" && graph.input.captureBodyMetrics() !== null) {
                if (this.hostedFlat) this.hostedFlat.webcamModel = model;
                this.webcamPlayCaptureGeneration = null;
                this.setWebcamCalibrationCaptureEnabled(false);
              }
            }
          }
        } else if (!this.menuOpen && frameNow - this.lastFreshPoseAtMs >= 100 && frameNow - this.lastInputAdvanceAtMs >= 1000 / 15) {
          this.lastInputAdvanceAtMs = frameNow; this.inputAdvanceCount += 1; graph.input.advanceTime(frameNow);
        }
      }
      try {
        const { session: beforeAdvance, countdown, live } = graph.gameplay.getSnapshot(); const audioClock = graph.audio.getClockSnapshot();
        if (live) this.liveStation = trackLiveStation(this.liveStation, { session: beforeAdvance, live }, audioClock, frameNow);
        // Disable the mid-game T-pose recalibration gesture while the session is in
        // active gameplay (playing/countdown) so a T-pose held during a move never
        // commits a new calibration generation that would pause the game. Initial
        // calibration and pause-screen / recovery recalibration remain enabled.
        const midGameActive = beforeAdvance.state === "playing" || beforeAdvance.state === "countdown";
        if (this.midGameRecalibrationDisabled !== midGameActive) {
          this.midGameRecalibrationDisabled = midGameActive;
          if (typeof graph.input.setMidGameRecalibrationEnabled === "function") graph.input.setMidGameRecalibrationEnabled(!midGameActive);
        }
        if (xrPlay) {
          const xr = this.hostedVr?.app?.xr;
          this.stickPauseHold ??= createStickPauseHold();
          const enabled = xr?.active && beforeAdvance.purpose === "play" && beforeAdvance.state === "playing" &&
            !this.hostedPlayEnding && !this.menuOpen && !document.hidden && xr.session?.visibilityState === "visible";
          if (this.stickPauseHold.advance(xr?.session?.inputSources, enabled, frameNow)) {
            void this.pause().catch(error => this.handleError(error));
          }
        } else if (webcamPlay) this.updateWebcamPauseHold(graph, frameNow);
        const audioStatus = graph.audio.getStatus();
        // A native lead handoff freezes the real clock while metadata/seek/play
        // settle. Keep the existing advance barrier without inventing playing
        // clock facts or ignoring later media stalls and explicit pauses.
        const awaitingAudioStart = beforeAdvance.state === "playing" && ((this.audioSyncPending && audioStatus.state !== "playing")
          || (audioStatus.state === "playing" && audioStatus.nativeStartupPending === true && audioClock.playing === false));
        const audioFreeze = !live && ["calibrating", "paused_tracking", "countdown"].includes(beforeAdvance.state) && (this.audioSyncPending || !audioClockAlignedWithGameplay(beforeAdvance, audioClock));
        const hostedWarmHold = !audioFreeze && this.holdCountdownForHostedWarm(graph, beforeAdvance, countdown, frameNow);
        const awaitingAudioFreeze = audioFreeze || hostedWarmHold;
        let frameEquipmentPoses = null;
        // A T-pose can synchronously pause at a newer timestamp. Discard the
        // pre-pause frame, but still reconcile audio and render the paused state.
        const pausedDuringHold = this.sessionInputKind === "camera" && beforeAdvance.state === "playing"
          && graph.gameplay.getSnapshot().session.state === "paused_manual";
        if (!pausedDuringHold && !awaitingAudioStart && !awaitingAudioFreeze) {
          const prospectiveSession = this.authoredSessionAt(beforeAdvance, authoredFrameSongMs(beforeAdvance, audioClock));
          const sampledTestFrame = visualTest ? (this.xrPresentation ? this.xrTestProductionFrame(graph, prospectiveSession, audioClock, frameNow) : this.visualTestProductionFrame(prospectiveSession, audioClock, frameNow)) : null;
          // Sampling affects the visible Test webcam even when feedback is synthetic.
          // Only automatic-feedback OFF admits its evidence to production scoring.
          const productionTestFrame = this.testAutomaticFeedbackEnabled === false ? sampledTestFrame : null;
          const xrPlayFrame = xrPlay ? this.xrPlayFrame(graph, prospectiveSession, frameNow, audioClock) : null;
          const input = visualTest ? productionTestFrame?.input : xrPlay ? xrPlayFrame?.input : pointer ? pointer.sample(Math.max(frameNow, beforeAdvance.timestampMs ?? 0)) : graph.input.getSnapshot();
          const poseInput = visualTest ? (sampledTestFrame?.preview ?? testEquipmentInput(this.testEquipmentMouseHand, this.testEquipmentPointerPosition)) : input;
          const measuredTimestampMs = !visualTest && Number.isFinite(input?.latestEvidence?.measurementTimestampMs) ? Number(input.latestEvidence.measurementTimestampMs) : frameNow;
          const advanceTimestampMs = Math.max(frameNow, measuredTimestampMs, Number(productionTestFrame?.timestampMs ?? 0), Number(beforeAdvance.timestampMs ?? 0));
          if (!visualTest) this.bindPreparedKneeContent(graph, advanceTimestampMs);
          // Built on demand: XR poses come from the controllers and never read it (renderGameplay builds the drawn frame).
          let builtPoseFrame = null;
          const poseFrame = () => builtPoseFrame ??= this.rendererFrame(prospectiveSession === beforeAdvance ? null : authoredFrameSongMs(beforeAdvance, audioClock));
          if (webcamPlay) poseFrame(); // Play recording needs the pre-advance time.
          frameEquipmentPoses = this.resolveEquipmentPoses(graph, prospectiveSession, poseInput, poseFrame);
          this.currentEquipmentPoses = frameEquipmentPoses;
          if (live) scheduleLiveGo(graph.gameplay, audioClock, this.renderEventIndex?.guidanceTimeline);
          // Only the global chosen-hand modifier changes required wrist roles.
          // Keep the existing pre-freeze hold policy without inventing an inactive hand.
          const equipmentModifierIds = graph.gameplay.getSnapshot().selectedVariant?.modifierIds ?? [];
          const freshEquipmentValid = workoutEquipmentPosesMatch(frameEquipmentPoses, equipmentModifierIds);
          if (freshEquipmentValid) this.lastValidEquipmentPoses = frameEquipmentPoses;
          const equipmentMode = this.equipmentModeForSession(prospectiveSession);
          const clockInput = webcamPlay && this.hostedFlat?.webcamModel
            ? webcamPlayInput(input, this.hostedFlat.webcamModel, equipmentMode === null || freshEquipmentValid, this.equipmentConfigIdentity) : input;
          const advanceEquipmentPoses = clockInput?.webcamTrackingAbsent ? null : freshEquipmentValid ? frameEquipmentPoses : (beforeAdvance.state === "playing" && workoutEquipmentPosesMatch(this.lastValidEquipmentPoses, equipmentModifierIds) && this.lastValidEquipmentPoses.every(pose => pose.mode === equipmentMode) ? this.lastValidEquipmentPoses : null);
          if (typeof graph.gameplay.setBoxingHeightTuning === "function") graph.gameplay.setBoxingHeightTuning(this.boxingHeightTuning(graph));
          // Equipment resolution above updates the current shoulder pivots.
          // Reuse the pure Flow field only inside this synchronous advance;
          // never carry a projected orientation into the next frame or run.
          // XR keeps the real controller rotation between samples (slerp), never the webcam angle field.
          this.scoringFrameEquipmentProjector = (visualTest || xrPlay) && this.xrPresentation ? xrIdentityEquipmentProjector : createFrameSplineEquipmentProjector(this.equipmentConfig,
            visualTest ? { left: null, right: null } : this.lastKnownShoulderPivot);
          // 14zh3: read the published snapshot's shared judgements instead of copying the whole array per frame.
          const judgementsBefore = this.xrPresentation ? graph.gameplay.getSnapshot().judgements.length : 0;
          // gkgix: webcam and VR both muffle on a new bomb touch, so the count is always captured.
          const hazardOutcomesBefore = graph.gameplay.getSnapshot().hazardOutcomes?.length ?? 0;
          try {
            graph.gameplay.advance({ timestampMs:advanceTimestampMs, clock:audioClock, ...(visualTest ? (productionTestFrame === null ? {} : {input:productionTestFrame.input,interaction:productionTestFrame.interaction}) : xrPlay ? (input ? {input} : {}) : {input:clockInput}), ...(equipmentMode === null || advanceEquipmentPoses === null ? {} : {equipmentPoses:advanceEquipmentPoses}), lease:this.leaseSnapshotForGameplay() });
          } finally { this.scoringFrameEquipmentProjector = null; }
          // Lock the lane to the athlete at the end of the initial count, not
          // while selecting the song. Later glances and resumes must not steer it.
          if (xrPlay && this.hostedVr && beforeAdvance.state === "countdown" && countdown?.reason === "initial_start" && graph.gameplay.getSnapshot().session.state === "playing") {
            const head = graph.renderer.getXrViewerPose(), rig = this.xrPresentation;
            if (head && rig?.mode) {
              const { facingYawRad } = xrCalibrationFromHead(head);
              rig.body = createXrCalibration({ ...rig.body, facingYawRad });
              rig.calibration = xrModeCalibration(rig.body, rig.mode);
              graph.renderer.setXrRig(xrRendererRig(rig.calibration));
            }
          }
          this.songFever?.observe(graph.gameplay.getSnapshot());
          if (this.xrPresentation) this.pulseXrHits(graph, judgementsBefore, hazardOutcomesBefore);
          if (this.xrPresentation) this.pulseXrKneeGuide(graph);
          muffleNewBombContacts(graph.hazardMuffle, graph.gameplay.getSnapshot(), hazardOutcomesBefore);
          if (webcamPlay) {
            const resultState = graph.gameplay.getSnapshot().session.state;
            const recorded = this.playMovementFrameContext(graph, advanceTimestampMs, input, movementSurface);
            if (recorded) this.playMovementRecorder.record({ ...recorded, clock: audioClock, equipmentPoses: equipmentMode === null ? null : advanceEquipmentPoses, renderTimelineMs: Number(builtPoseFrame?.nowMs ?? audioClock.positionSeconds * 1000), sessionState: beforeAdvance.state, resultState });
            if (this.playMovementRecordingSessionGeneration === this.sessionGeneration && ["completed", "stopped"].includes(resultState)) { this.endPlayMovementRecording(resultState); if (resultState === "completed") this.queueWebcamCapture(graph); }
          }
          const equipmentCounts = this.privatePlayEquipmentCounters;
          if (equipmentCounts && equipmentCounts.graph === graph && equipmentCounts.sessionGeneration === this.sessionGeneration && !visualTest && beforeAdvance.purpose === "play" && beforeAdvance.state === "playing" && freshPlayPose) {
            equipmentCounts.freshProcessed += 1;
            if (frameEquipmentPoses.length === 2) {
              equipmentCounts.freshValidPair += 1;
              if (poseInput?.tracking?.anchorsFrozen === true || poseInput?.latestEvidence?.provenance === "frozen") equipmentCounts.freshHeldPair += 1;
            }
          }
          if (!visualTest && this.sessionStartRequested && (!this.preparedKneeForContent() || this.preparedKneeContent.bound !== null) && (!this.authoredTransitionsForContent()?.kneeContent || this.authoredTransitionsForContent().kneesBound) && graph.gameplay.getSnapshot().session.state === "calibrating" && graph.gameplay.getSnapshot().safety.ready && !(this.radioSlot && this.radioCountWaits())) {
            if (this.radioSlot) this.joinLateStationSong(graph);
            // A station count that waited has not named its input kind to gameplay yet.
            graph.gameplay.requestStart(advanceTimestampMs, this.radioCountPending ? (xrPlay ? XR_PLAY_START_REQUEST : this.hostedFlat?.pointerMode ? POINTER_PLAY_START_REQUEST : PLAY_START_REQUEST) : undefined);
            this.radioCountPending = false;
            // requestStart is not an advance. Snapshot the exact first-ready
            // input/model/settings now; ticks begin with the next actual advance.
            const initial = xrPlay ? null : this.playMovementFrameContext(graph, advanceTimestampMs, input, movementSurface);
            if (initial) this.playMovementRecorder.observe(initial);
          }
        }
        // 8h3fe: a held "1" never advances, but the athlete's sabers/gloves keep moving.
        if (hostedWarmHold && !pausedDuringHold) this.refreshEquipmentWithoutScoring(graph, beforeAdvance, xrPlay, frameNow);
        this.adaptiveFrame(graph);
        if (this.radioSlot) this.followStationFrame(graph, frameNow);
        this.syncAudioForGameplay();
        if (frameNow - this.lastContentSyncAtMs >= 1000 / 15) { this.lastContentSyncAtMs = frameNow; this.syncContentPlayback(); }
      } catch (error) {
        // NARROW catch: guards ONLY the idle window before `configureContent` —
        // advance()/requestStart() throw a "gameplay_not_configured"-class error
        // there and every display frame in that window would otherwise surface.
        // Any OTHER error here is a production defect (e.g. an input snapshot
        // contract rejection freezing the coordinator clock); it must route
        // through the app's diagnostics path, never be swallowed.
        const sessionState = graph.gameplay.getSnapshot().session.state;
        if (sessionState === "idle" && !visualTest) { this.lastContentSyncAtMs = frameNow; this.syncContentPlayback(); } else this.handleError(error);
      }
      this.observeEnvironmentLoad(graph); this.syncCameraPresentation(); const rendererStartedAtMs=performance.now(); this.renderGameplay(graph,this.currentEquipmentPoses); const rendererCpuMs=performance.now()-rendererStartedAtMs; this.privatePerformance.record({ timestampMs:frameNow, rendererCpuMs, poseTimestampMs:graph.cv.getStatus().running&&this.latestPoseTimestampMs>=0?this.latestPoseTimestampMs:null, cv:graph.cv.getPerformanceSample?.(), camera:cameraPerformanceFormat(graph,this.videoElement()) }); this.syncDebugCameraControlState(); this.renderVisualTestTransport();
      if (graph.gameplay.getSnapshot().session.state === "completed") void this.reconcileTerminalServices(graph);
      this.syncAbDownloadButton(graph.gameplay.getSnapshot());
      this.displayFrameCount += 1; this.cadenceLatestFrameAtMs = frameNow;
      if (this.container.devicePixelRatio !== currentDpr()) this.measureContainer();
      // The DOM is invisible while presenting VR: refresh it at ~4 Hz, not every frame.
      if (!this.xrPresentation || frameNow - (this.xrDomRefreshAtMs ?? 0) >= 250) { this.xrDomRefreshAtMs = frameNow; this.renderRuntimePresentation(); }
      this.syncAthleteDevOverlay(graph, frameNow);
    } catch (error) { this.handleError(error); }
  }

  /** VR is offered for Visual Test only (camera-free); Play needs slice 3. */
  vrEligible() {
    const session = this.graph?.gameplay.getSnapshot().session;
    if (!this.graph || this.lifecycle !== "connected" || !this.sessionStartRequested || this.recordedTestPlayback) return false;
    return (this.activeSessionAction === "test" && session?.purpose === "visual_test") || (this.activeSessionAction === "start" && session?.purpose === "play" && this.sessionInputKind === "xr");
  }

  /** @param {number} generation @param {ReturnType<typeof createAeroGameServiceGraph>} graph */
  mountVrButton(generation, graph) {
    const root = this.shadowRoot; if (!root) return;
    this.vrButton?.remove();
    const button = document.createElement("button");
    button.type = "button"; button.className = "vr-button"; button.dataset.role = "vr-button"; button.hidden = true; button.textContent = "Enter VR";
    button.addEventListener("click", (event) => { event.stopPropagation(); if (!this.isCurrent(generation, graph)) return; (this.xrPresentation ? this.exitVr() : this.enterVr()).catch((error) => console.warn("VR:", error instanceof Error ? error.message : String(error))); });
    root.append(button); this.vrButton = button;
    this.vrPlayButton?.remove();
    const play = document.createElement("button");
    play.type = "button"; play.className = "vr-button vr-play-button"; play.dataset.role = "vr-play-button"; play.hidden = true; play.textContent = "Play in VR";
    play.addEventListener("click", (event) => { event.stopPropagation(); if (this.isCurrent(generation, graph)) void this.playInVr(); });
    const actions = root.querySelector("aero-session-actions");
    if (actions) actions.after(play); else root.append(play);
    this.vrPlayButton = play;
    if (typeof graph.renderer.onXrAvailabilityChange === "function") this.unsubscribe.push(graph.renderer.onXrAvailabilityChange(() => this.syncVrButton()));
    this.syncVrButton();
  }

  syncVrButton() {
    const button = this.vrButton; if (!button) return;
    const available = typeof this.graph?.renderer.isXrAvailable === "function" && this.graph.renderer.isXrAvailable();
    button.hidden = !this.xrPresentation && !(available && this.vrEligible() && !this.menuOpen);
    button.textContent = this.xrPresentation ? "Exit VR" : "Enter VR";
    // Stays in place while a library selection settles (disabled, not hidden), so a quick tap never
    // falls through to the camera Start button underneath; playInVr waits for the selection.
    if (this.vrPlayButton) { const pending = Boolean(this.pendingLibrarySelection); this.vrPlayButton.hidden = !(available && !this.xrPresentation && this.menuOpen && (pending || this.downloadedPlayable()) && this.lifecycle === "connected"); this.vrPlayButton.disabled = false; this.vrPlayButton.setAttribute("aria-busy", pending ? "true" : "false"); }
  }

  /**
   * Camera-free VR Play (slice 3): enter VR from the user gesture, then start Play driven by the
   * controllers or hands. Slice 6: a VR menu hands over here with `{collectionId, packageId}`
   * (call it inside the menu's XR select so the new session keeps the user activation); the song
   * is selected after the session starts, since requestSession must run first in the gesture.
   * A menu playlist (`{maps:[{id}]}`, BeatSaver map ids) imports its first map inside VR,
   * with an in-world "Loading" panel, and plays it.
   * @param {{collectionId?:string,packageId?:string,maps?:ReadonlyArray<{id?:string,name?:string}>}} [selection]
   */
  async playInVr(selection = {}, options = {}) {
    const signal = options.signal;
    signal?.throwIfAborted();
    const wait = (operation) => signal ? abortablePreparation(operation, signal) : operation;
    const graph = this.graph; if (!graph || this.xrPresentation) return;
    const generation = this.connectedGeneration;
    const active = () => { signal?.throwIfAborted(); return Boolean(this.xrPresentation) && (!options.hostedOwner || this.hostedVr === options.hostedOwner); };
    const wanted = typeof selection?.collectionId === "string" ? selection : null;
    this.bindMemorySongPreparation?.(wanted, signal);
    const map = !wanted && Array.isArray(selection?.maps) ? selection.maps.find((entry) => typeof entry?.id === "string" && entry.id) ?? null : null;
    try {
      // Hosted (one scene with the VR menu): no fade from black, the menu's world stays in view.
      const pendingSelection = this.pendingLibrarySelection;
      options.onProgress?.({ phase: "xr-presentation" });
      signal?.throwIfAborted();
      await wait(this.enterVr({ play: true, signal, hostedOwner: options.hostedOwner, anySong: wanted !== null || map !== null || Boolean(pendingSelection), fadeIn: !this.hostedVr && (wanted !== null || map !== null) }));
      // A tap while the library selection was still settling: VR started in the gesture; wait for the song.
      if (pendingSelection && active() && this.isCurrent(generation, graph)) { this.xrLoadingLabel = "Selecting song"; try { await wait(pendingSelection.catch(() => null)); } finally { if (!options.hostedOwner || this.hostedVr === options.hostedOwner) this.xrLoadingLabel = null; } }
      if (options.hostedOwner?.afterCompletedSong && active()) await wait(this.songChangeFrame());
      let target = null;
      if (wanted && active() && this.isCurrent(generation, graph)) { target = wanted; await wait(this.requestLibrarySelection(wanted.collectionId, wanted.packageId)); }
      if (map && active() && this.isCurrent(generation, graph)) {
        this.xrLoadingLabel = String(map.name ?? map.id).slice(0, 48);
        try {
          if (signal) {
            target = await this.prepareBeatSaverById(map.id, { signal, onProgress: options.onProgress });
            await wait(this.refreshLibrary(generation, { autoSelect: false, preparedSelection: target, signal }));
            signal.throwIfAborted();
            if (!active()) return;
            await wait(this.requestLibrarySelection(target.collectionId, target.packageId));
          } else target = importedSelectionTarget(await this.importBeatSaverById(map.id));
        } finally { if (!options.hostedOwner || this.hostedVr === options.hostedOwner) this.xrLoadingLabel = null; }
      }
      if (!active() || !this.isCurrent(generation, graph)) return;
      await wait(this.startWhenPlayable("play", { input: "xr", onProgress: options.onProgress, ...(signal ? { signal } : {}) }, generation, graph, target, active));
      if (active() && this.isCurrent(generation, graph) && this.sessionStartRequested && this.activeSessionAction === "start") {
        if (options.hostedOwner) options.hostedOwner.preparing = false;
        this.setMenuOpen(false, { freshSession: true });
        if (this.presentersHeld) this.flushHeldPresenters();
      }
    } catch (error) {
      // Hosted cleanup belongs to playInHostedVr's exact owner, never a newer host.
      if (options.hostedOwner) throw error;
      if (this.isCurrent(generation, graph)) { this.handleError(error); if (this.hostedVr) { this.hostedPlayEnding = true; try { graph.renderer.parkHosted?.(); } finally { this.hostedPlayEnding = false; } this.releaseHostedVr(); } else await this.exitVr(); }
    }
  }

  /**
   * Wait until the library selection has settled and the selected song is playable (m5ix.24). An import
   * or a library selection settles asynchronously: the import's own selection, the boot library refresh,
   * or the adaptive start chart can still be switching packages. Waits for the pending selection and every
   * queued content intent; when nothing is pending and the selection is not playable (a superseded switch
   * left the library and the loaded song out of step), selects `target` (or the current selection) again.
   * Bounded by `deadline` (performance.now() ms). Resolves false when the game is no longer current or no
   * song is selected at all (startSession then reports "Download Music first.").
   * @param {number} generation @param {AeroGame["graph"]} graph @param {{collectionId:string,packageId?:string}|null} target @param {number} deadline @param {() => boolean} active
   */
  async settlePlayableSelection(generation, graph, target, deadline, active, signal) {
    signal?.throwIfAborted();
    const wait = (operation) => signal ? abortablePreparation(operation, signal) : operation;
    const live = () => { signal?.throwIfAborted(); return this.isCurrent(generation, graph) && active(); };
    for (let reselected = 0; ;) {
      const remaining = () => Math.max(0, deadline - performance.now());
      const pending = this.pendingLibrarySelection;
      let timer = 0;
      try {
        const settled = Promise.all([pending ? pending.catch(() => null) : null, this.lifecycleIntentTail]);
        await wait(Promise.race([settled, new Promise((resolve) => { timer = setTimeout(resolve, remaining()); })]));
      }
      finally { clearTimeout(timer); }
      if (!live()) return false;
      if (this.downloadedPlayable()) return true;
      if (performance.now() >= deadline) throw new Error(`hosted_song_not_ready: the song did not become playable within ${Math.round(HOSTED_SELECTION_SETTLE_MS / 1000)} s`);
      if (this.pendingLibrarySelection) continue;
      const view = this.libraryView, wantedId = target?.collectionId ?? view.selectedCollectionId;
      const collection = view.collections.find((entry) => entry.collectionId === wantedId) ?? null;
      const packageId = target?.packageId && collection?.difficulties.some((entry) => entry.packageId === target.packageId) ? target.packageId : view.selectedCollectionId === wantedId && view.selectedPackageId ? view.selectedPackageId : collection?.activePackageId;
      if (!wantedId) return false;
      if (!collection) { if (!target || reselected++ >= 3) return false; await wait(this.refreshLibrary(generation, { autoSelect: false, preparedSelection: target, signal }).catch(() => null)); continue; }
      if (reselected++ >= 3) throw new Error("hosted_song_not_ready: the song could not be selected");
      await wait(this.requestLibrarySelection(collection.collectionId, packageId).catch(() => null));
    }
  }

  /**
   * Hosted start (flat and VR): start the session only once the selection is settled and playable, and
   * start again when the selection moved under a start that had not committed yet (a library selection
   * cancels a pending start; the content it replaces fails "Download Music first."). Bounded.
   * @param {"play"|"visual_test"} purpose @param {{input?:"camera"|"xr",signal?:AbortSignal,onProgress?:(progress:object)=>void}} options @param {number} generation @param {AeroGame["graph"]} graph
   * @param {{collectionId:string,packageId?:string}|null} target @param {() => boolean} active
   */
  async startWhenPlayable(purpose, options, generation, graph, target, active) {
    // Preserve the existing selection bound; the host's signal covers the whole preparation.
    const deadline = performance.now() + HOSTED_SELECTION_SETTLE_MS;
    for (let attempt = 1; ; attempt++) {
      options.signal?.throwIfAborted();
      options.onProgress?.({ phase: "selection-settling" });
      await this.settlePlayableSelection(generation, graph, target, deadline, active, options.signal);
      options.signal?.throwIfAborted();
      if (!this.isCurrent(generation, graph) || !active()) return;
      const moved = () => attempt < 3 && performance.now() < deadline && this.isCurrent(generation, graph) && active() && (Boolean(this.pendingLibrarySelection) || !this.downloadedPlayable());
      try { options.onProgress?.({ phase: "session-start" }); options.signal?.throwIfAborted(); await this.startSession(purpose, { ...options, requireDownloaded: true }); }
      catch (error) { if (error instanceof Error && error.message === "Download Music first." && moved()) continue; throw error; }
      if (this.sessionStartRequested || !moved()) return;
    }
  }

  /**
   * One VR scene from a VR menu (slice 6, Quest 2): play inside the host's PlayCanvas application and
   * its running VR session, so the athlete never leaves VR. `host` = { app, camera, parent } where
   * parent is the camera's rig in reference-space metres (the menu's athlete). The gameplay world is
   * built under that rig (renderer attachHosted), placed by the same VR calibration as standalone VR,
   * and the frames come from the host session's XR update. No new requestSession. When the host's
   * session ends (Exit VR) or the start fails, the gameplay world is parked (hidden in the host scene)
   * and aerobeat-xr-change { presenting: false } fires.
   * Playlist advance (m5ix.20): call it again in the same host session after aerobeat-hosted-play-end
   * (e.g. {reason:"completed"}): the parked world comes back without a rebuild. Reuse measured
   * calibration when available; otherwise derive the rig from live tracking for this song only.
   * @param {{app:any,camera:any,parent?:any,theme?:{id:string}}} host Shared menu theme identifies the actual world for native signs.
   * @param {Parameters<AeroGame["playInVr"]>[0]} [selection]
   * @param {{signal?:AbortSignal,awaitReady?:boolean,onProgress?:(progress:object)=>void}} [options] By default resolves at Start commit; awaitReady waits native countdown/playing under the caller's whole-preparation deadline. Abort parks only this owner, never the host XR session.
   */
  async playInHostedVr(host, selection = {}, options = {}) {
    const signal = options.signal ? AbortSignal.any([options.signal, this.activeAbort.signal]) : this.activeAbort.signal;
    signal.throwIfAborted();
    const graph = this.graph, generation = this.connectedGeneration;
    if (!graph || this.xrPresentation || this.hostedVr || this.hostedFlat || this.hostedPlayEnding || typeof graph.renderer.attachHosted !== "function") throw new Error("hosted_vr_unavailable");
    if (!host?.app?.xr?.active) throw new Error("xr_host_not_presenting");
    options.onProgress?.({ phase: "host-attach" });
    signal.throwIfAborted();
    graph.renderer.attachHosted(host);
    this.hostedXrHudVisible = true;
    graph.renderer.setFeedbackTextVisible?.(true);
    this.removeAttribute?.("data-hosted-native-hud-hidden");
    const xrSession = host.app.xr.session;
    const onVisibility = () => {
      if (this.hostedVr === owner && xrSession.visibilityState !== "visible") this.recentreHostedVr();
      if (this.hostedVr !== owner || owner.preparing || this.hostedPlayEnding || xrSession.visibilityState === "visible") return;
      const session = graph.gameplay.getSnapshot().session;
      if (session.purpose === "play" && ["playing", "countdown", "paused_tracking"].includes(session.state)) void this.pause("xr_visibility").catch(error => this.handleError(error));
    };
    const owner = { ...host, preparing: true, afterCompletedSong: options.afterCompletedSong === true, removeVisibility: () => xrSession?.removeEventListener?.("visibilitychange", onVisibility) };
    xrSession?.addEventListener?.("visibilitychange", onVisibility, { signal: this.activeAbort.signal });
    this.hostedVr = owner; this.hostedAttachSessionGeneration = this.sessionGeneration;
    let readinessOwner = null;
    try {
      await abortablePreparation(this.playInVr(selection, { signal, hostedOwner: owner, onProgress: options.onProgress }), signal);
      signal.throwIfAborted();
      if (options.awaitReady === true) {
        readinessOwner = { sessionGeneration: this.sessionGeneration, actionGeneration: this.sessionActionGeneration };
        await this.awaitHostedGameplayReady(graph, generation, owner, { signal, onProgress: options.onProgress });
        signal.throwIfAborted();
      }
    } catch (error) {
      if (this.isCurrent(generation, graph) && this.hostedVr === owner && (!readinessOwner || (this.sessionGeneration === readinessOwner.sessionGeneration && this.sessionActionGeneration === readinessOwner.actionGeneration))) {
        if (!signal.aborted) this.handleError(error);
        await this.endHostedPlay("host");
      }
      throw error;
    }
  }

  /** The headset was off, left or recentred: place the playfield at the athlete again when the song resumes. */
  recentreHostedVr({ reset = false } = {}) {
    if (this.hostedVr && this.xrPresentation) { this.xrPresentation.replaceBody = true; if (reset) this.xrPresentation.spaceReset = true; }
    else if (this.hostedVrCalibration) this.hostedVrCalibration.replaceBody = true; // Between two songs.
  }

  /** Whether hosted VR waits for a held T-pose (an asked-for recalibration), not just for tracked controllers. */
  get hostedNeedsPose() { const xr = this.xrPresentation; return Boolean(this.hostedVr && xr && !xr.hostedStart && !xr.playCalibrationId && !xr.keptCalibration); }

  /** icydw: the VR/AR session ended mid-song and the paused song still belongs to this host (Workout Interrupted). */
  /** @returns {"vr"|"ar"|null} */
  get hostedInterrupted() { return this.hostedVr?.interrupted && !this.xrPresentation && !this.hostedPlayEnding ? this.hostedVr.interrupted.mode : null; }

  /**
   * icydw: take the interrupted paused song back into the host's new VR/AR session. Same run, song,
   * clock and score; no new session start and no T-pose prompt (the measured body is placed
   * at the head on Resume). The song stays paused: the athlete resumes from the normal VR Pause.
   * @param {{app:any,camera:any,parent:any}} host
   */
  async rejoinHostedVr(host) {
    const graph = this.graph, previous = this.hostedVr;
    if (!graph || !previous?.interrupted || this.xrPresentation || this.hostedPlayEnding || !host?.app?.xr?.active) throw new Error("hosted_vr_not_interrupted");
    if (graph.gameplay.getSnapshot().session.state !== "paused_manual") throw new Error("hosted_vr_not_paused");
    graph.renderer.attachHosted(host);
    const xrSession = host.app.xr.session;
    const onVisibility = () => {
      if (this.hostedVr === owner && xrSession.visibilityState !== "visible") this.recentreHostedVr();
      if (this.hostedVr !== owner || owner.preparing || this.hostedPlayEnding || xrSession.visibilityState === "visible") return;
      const session = graph.gameplay.getSnapshot().session;
      if (session.purpose === "play" && ["playing", "countdown", "paused_tracking"].includes(session.state)) void this.pause("xr_visibility").catch(error => this.handleError(error));
    };
    const owner = { ...host, preparing: true, afterCompletedSong: false, removeVisibility: () => xrSession?.removeEventListener?.("visibilitychange", onVisibility) };
    xrSession?.addEventListener?.("visibilitychange", onVisibility, { signal: this.activeAbort.signal });
    this.hostedVr = owner; this.hostedXrHudVisible = true; graph.renderer.setFeedbackTextVisible?.(true);
    try {
      await this.enterVr({ play: true, anySong: true, hostedOwner: owner });
      if (this.hostedVr !== owner || !this.xrPresentation) throw new Error("hosted_vr_rejoin_failed");
      // The head places the athlete in the new session's space, with the proportions already measured (no T-pose prompt).
      Object.assign(this.xrPresentation, { hostedStart: true, replaceBody: true, measuredProfile: previous.interrupted.profile ?? null, rejoinCalibrationId: previous.interrupted.calibrationId ?? null, playCalibrationSeq: previous.interrupted.seq ?? 0 });
      owner.preparing = false;
    } catch (error) {
      // Still interrupted: End workout must keep stopping this song.
      if (this.hostedVr === owner) { owner.interrupted = previous.interrupted; owner.preparing = false; owner.removeVisibility(); if (!this.xrPresentation) graph.renderer.parkHosted?.(); }
      throw error;
    }
    this.publish("session_changed");
  }

  /** Whether playInHostedVr can run the next song of a playlist in the same host session (playlist advance). */
  get hostedAdvance() { return true; }

  /**
   * Flat hosted play (m5ix.20, no XR): gameplay draws inside the host's PlayCanvas application, seen from
   * the host camera, so a flat menu and its song stay one scene (the host's sky and world in view, no
   * gameplay photosphere). `host` = { app, camera, parent } as for playInHostedVr (parent = the camera's
   * rig, standing on the host's ground y = 0). Frames come from the host app's "update" (the host keeps
   * ticking and rendering). Input as the element's own Play/Test: Play uses the webcam (camera
   * permission), Visual Test the pointer. `selection`: {collectionId, packageId} (library) or
   * {maps:[{id}]} (a BeatSaver map imported first), or {} for the current song. When the run ends
   * (completed, stopped, or endHostedPlay) the world is parked and aerobeat-hosted-play-end
   * { reason, summary, hosted: "flat" } fires; the host camera's pose comes back.
   * @param {{app:any,camera:any,parent?:any,theme?:{id:string}}} host Shared menu theme identifies the actual world for native signs.
   * @param {Parameters<AeroGame["playInVr"]>[0]} [selection]
   * @param {{purpose?:"play"|"visual_test",signal?:AbortSignal,awaitReady?:boolean,afterCompletedSong?:boolean,onProgress?:(progress:object)=>void}} [options] By default resolves at Start commit; afterCompletedSong marks a playlist song change; awaitReady waits native countdown/playing under the caller's whole-preparation deadline.
   */
  async playInHosted(host, selection = {}, options = {}) {
    const signal = options.signal ? AbortSignal.any([options.signal, this.activeAbort.signal]) : this.activeAbort.signal;
    signal.throwIfAborted();
    const graph = this.graph, purpose = options?.purpose === "visual_test" ? "visual_test" : "play";
    // The next song of a playlist may start before the previous run's automatic end: end it first.
    if (this.hostedFlat && !this.hostedPlayEnding) await abortablePreparation(this.endHostedPlay(graph?.gameplay.getSnapshot().session.state === "completed" ? "completed" : "host"), signal);
    signal.throwIfAborted();
    if (!graph || this.xrPresentation || this.hostedVr || this.hostedFlat || this.hostedPlayEnding || typeof graph.renderer.startHostedFlat !== "function") throw new Error("hosted_unavailable");
    if (!host?.app || !host?.camera?.camera) throw new Error("hosted_requires_app_camera");
    const generation = this.connectedGeneration;
    const wanted = typeof selection?.collectionId === "string" ? selection : null;
    this.bindMemorySongPreparation?.(wanted, signal);
    const map = !wanted && Array.isArray(selection?.maps) ? selection.maps.find((entry) => typeof entry?.id === "string" && entry.id) ?? null : null;
    this.stopFrameLoop();
    options.onProgress?.({ phase: "host-attach" });
    signal.throwIfAborted();
    graph.renderer.attachHosted(host);
    this.hostedXrHudVisible = true;
    graph.renderer.setFeedbackTextVisible?.(true);
    this.removeAttribute?.("data-hosted-native-hud-hidden");
    const pointerMode = purpose === "play" && ["mouse", "touch"].includes(options.pointerMode) ? options.pointerMode : null;
    const owner = { ...host, purpose, pointerMode, preparing: true };
    this.hostedFlat = owner; this.hostedAttachSessionGeneration = this.sessionGeneration;
    const active = () => this.hostedFlat === owner && !signal.aborted;
    let readinessOwner = null;
    try {
      graph.renderer.startHostedFlat({ onFrame: () => { if (active()) this.runHostedFlatFrame(graph, generation); } });
      owner.portraitCamera = attachPortraitCamera(graph.renderer, globalThis.location?.search, sport => this.cameraPoses[sport]);
      owner.disposeFloorJoin = attachPortraitFloorJoin(graph.renderer, owner.portraitCamera);
      let target = wanted;
      if (map) {
        target = await this.prepareBeatSaverById(map.id, { signal, onProgress: options.onProgress });
        signal.throwIfAborted();
        if (!active() || !this.isCurrent(generation, graph)) return;
        await abortablePreparation(this.refreshLibrary(generation, { autoSelect: false, preparedSelection: target, signal }), signal);
      }
      signal.throwIfAborted();
      if (!active() || !this.isCurrent(generation, graph)) return;
      if (target) await abortablePreparation(this.requestLibrarySelection(target.collectionId, target.packageId), signal);
      signal.throwIfAborted();
      if (!active() || !this.isCurrent(generation, graph)) return;
      await abortablePreparation(this.startWhenPlayable(purpose, { signal, onProgress: options.onProgress }, generation, graph, target, active), signal);
      signal.throwIfAborted();
      if (!active() || !this.isCurrent(generation, graph)) return;
      if (this.sessionStartRequested) { owner.preparing = false; this.setMenuOpen(false, { freshSession: true }); }
      if (!this.sessionStartRequested) throw new Error(this.lastError?.message ?? "hosted_start_failed");
      if (options.awaitReady === true) {
        readinessOwner = { sessionGeneration: this.sessionGeneration, actionGeneration: this.sessionActionGeneration };
        await this.awaitHostedGameplayReady(graph, generation, owner, { signal, onProgress: options.onProgress });
        signal.throwIfAborted();
      }
    } catch (error) {
      if (this.isCurrent(generation, graph) && this.hostedFlat === owner && (!readinessOwner || (this.sessionGeneration === readinessOwner.sessionGeneration && this.sessionActionGeneration === readinessOwner.actionGeneration))) {
        if (!signal.aborted) this.handleError(error);
        await this.endHostedPlay("host");
      }
      throw error;
    }
  }

  /** Observe native readiness without adding calibration criteria or another deadline.
   * @param {NonNullable<AeroGame["graph"]>} graph @param {number} generation @param {object} owner
   * @param {{signal?:AbortSignal,onProgress?:(progress:object)=>void}} [options] @returns {Promise<void>}
   */
  async awaitHostedGameplayReady(graph, generation, owner, { signal, onProgress } = {}) {
    signal?.throwIfAborted();
    const sessionGeneration = this.sessionGeneration, actionGeneration = this.sessionActionGeneration;
    return new Promise((resolve, reject) => {
      let unsubscribe = () => {}, settled = false, lastState;
      const finish = (error) => {
        if (settled) return;
        settled = true; signal?.removeEventListener("abort", onAbort); unsubscribe();
        if (error) reject(error); else resolve();
      };
      const onAbort = () => finish(signal.reason);
      signal?.addEventListener("abort", onAbort, { once: true });
      const observe = (snapshot) => {
        if (settled) return;
        try {
          if (!this.isCurrent(generation, graph) || this.sessionGeneration !== sessionGeneration || this.sessionActionGeneration !== actionGeneration || (this.hostedVr ?? this.hostedFlat) !== owner) {
            finish(new DOMException("Hosted preparation was superseded", "AbortError")); return;
          }
          const state = snapshot.session.state;
          const xr = this.xrPresentation;
          const needsPose = Boolean(xr && !xr.hostedStart && !xr.playCalibrationId && !xr.keptCalibration);
          // A station count waiting for its moment is still starting, not waiting for the athlete.
          const phase = owner.pointerMode || owner.webcamModel || (this.radioSlot && this.radioCountIdle(snapshot)) ? "session-start" : "body-readiness";
          const key = `${phase}:${state}:${needsPose}`;
          if (key !== lastState) { lastState = key; onProgress?.({ phase, state, needsPose }); }
          if (state === "countdown" || state === "playing") finish();
          else if (["idle", "stopped", "completed", "destroyed", "error"].includes(state)) finish(new Error(`hosted_start_not_ready: ${state}`));
        } catch (error) { finish(error); }
      };
      try {
        unsubscribe = graph.gameplay.subscribe(observe);
        // subscribe notifies synchronously, including ready/aborted initial snapshots.
        if (settled) unsubscribe();
        else if (signal?.aborted) onAbort();
      } catch (error) { finish(error); }
    });
  }

  /** Flat hosted: one gameplay frame per host update; a finished run ends the hosted play. */
  runHostedFlatFrame(graph, generation) {
    if (!this.hostedFlat || this.hostedFlat.preparing || this.hostedPlayEnding || !this.isCurrent(generation, graph) || document.hidden) return;
    if (this.frameTimer !== 0) this.runDisplayFrame(graph); else { this.observeEnvironmentLoad(graph); this.renderGameplay(graph); }
    this.updateHostedCompletion(graph);
  }

  /** One completion owner for flat/XR frames; all freshness work and ending stay off the frame stack. */
  updateHostedCompletion(graph) {
    const session = graph.gameplay.getSnapshot().session, host = this.hostedVr ?? this.hostedFlat;
    if (!host || host.preparing || this.hostedPlayEnding || this.sessionGeneration === this.hostedAttachSessionGeneration || session.state !== "completed") {
      this.hostedCompletion = null; this.hostedCompletedAtMs = null;
      return;
    }
    const generation = this.connectedGeneration, sessionGeneration = this.sessionGeneration;
    let owner = this.hostedCompletion;
    if (!owner || owner.graph !== graph || owner.sessionGeneration !== sessionGeneration || owner.host !== host) {
      owner = { graph, sessionGeneration, host, ending: false };
      this.hostedCompletion = owner; this.hostedCompletedAtMs = performance.now();
      const prepared = preparedNextFamilies.get(this), incoming = this.incomingMemorySongFamily(graph, generation);
      const current = () => this.hostedCompletion === owner && this.isCurrent(generation, graph) && this.sessionGeneration === sessionGeneration && (this.hostedVr ?? this.hostedFlat) === host && !this.hostedPlayEnding && graph.gameplay.getSnapshot().session.state === "completed";
      // sipcu: the run's imported and decoded next API song (an in-memory family) also skips the dwell.
      const next = incoming ?? prepared;
      const ready = () => current() && session.purpose === "play" && (incoming ? this.incomingMemorySongFamily(graph, generation) === incoming : prepared && preparedNextFamilies.get(this) === prepared
        && !prepared.signal.aborted && prepared.libraryView === this.libraryView && prepared.librarySelectionGeneration === this.librarySelectionGeneration
        && prepared.token && prepared.librarySnapshot
        && prepared.entries.some((entry) => entry.handle.packageId === prepared.selection.packageId) && prepared.collectionId === prepared.selection.collectionId);
      // One bounded check, never a database read or async chain per animation frame.
      setTimeout(async () => {
        try {
          if (!ready()) return;
          if (!incoming && await freshNextFamily(this) !== prepared) return;
          if (!ready() || owner.ending) return;
          owner.ending = true;
          this.hostedContinuationFeedback = { graph, generation, countdownGeneration: null, host, prepared: next, score: 0 };
          void this.endHostedPlay("completed");
        } catch {} // Missing/failed freshness retains the normal terminal dwell.
      }, 0);
    }
    // Radio: a song that ran past its slot has no time to spare before the next one.
    if (!owner.ending && (performance.now() - this.hostedCompletedAtMs > 1500 || this.radioSlot?.untilEndMs?.() < -1000)) {
      owner.ending = true;
      setTimeout(() => {
        if (this.hostedCompletion === owner && this.isCurrent(generation, graph) && this.sessionGeneration === sessionGeneration && (this.hostedVr ?? this.hostedFlat) === host && !this.hostedPlayEnding && graph.gameplay.getSnapshot().session.state === "completed") void this.endHostedPlay("completed");
      }, 0);
    }
  }

  /** The app's run lookahead finished its next queued song: remember that incoming memory family. */
  [Symbol.for("aerobeat.web-assembly.internal-expected-next-song")](selection) {
    const family = this.memorySongFamilies?.get(dataValue(selection, "collectionId"));
    this.expectedNextMemorySongFamily = family?.entries.some((entry) => entry.packageId === dataValue(selection, "packageId")) ? family : null;
  }

  /** The expected next family, only while it is the one fully prepared non-active family. */
  incomingMemorySongFamily(graph, generation) {
    const family = this.expectedNextMemorySongFamily;
    if (!family) return null;
    const others = [...(this.memorySongFamilies?.values() ?? [])].filter((entry) => entry !== this.activeMemorySongFamily);
    if (others.length !== 1 || others[0] !== family || family === this.pendingMemorySongFamily) return null;
    if (family.graph !== graph || family.generation !== generation || family.signal?.aborted || !family.contentHandle) return null;
    return graph.audio?.[nextAudioSource] && !family.audioToken ? null : family;
  }

  /** Keep the outgoing result only for the immediately following, matching hosted Play countdown. */
  hostedCountdownFeedback(graph, session) {
    const feedback = this.hostedContinuationFeedback, host = this.hostedVr ?? this.hostedFlat;
    if (!feedback) return null;
    const prepared = feedback.prepared;
    if (!this.isCurrent(feedback.generation, graph) || feedback.graph !== graph || !host || host.app !== feedback.host.app || host.camera !== feedback.host.camera
      || prepared.signal?.aborted || session.purpose !== "play"
      || (feedback.countdownGeneration !== null && this.sessionGeneration !== feedback.countdownGeneration)
      || session.state === "playing") {
      this.hostedContinuationFeedback = null;
      return null;
    }
    if (session.state !== "countdown") return null;
    if (this.libraryView.selectedCollectionId !== prepared.collectionId || !prepared.entries.some((entry) => (entry.handle?.packageId ?? entry.packageId) === this.libraryView.selectedPackageId)) {
      this.hostedContinuationFeedback = null;
      return null;
    }
    // Selection and adaptive sibling installs legitimately retire one or more generations before Start.
    feedback.countdownGeneration ??= this.sessionGeneration;
    return feedback;
  }

  /**
   * End a hosted run WITHOUT ending the host's XR session (VR menu → results): stops the session
   * (unless it completed) and parks the gameplay world: hidden in the host scene, kept for the next
   * song (no teardown, no new application: m5ix.19). Fires aerobeat-xr-change { presenting: false,
   * hosted: true } (VR) and aerobeat-hosted-play-end { reason, summary }. Also called automatically
   * after the completed dwell (or immediately when a validated next family is ready), reason "completed",
   * and from the pause panel's "Menu"
   * (reason "menu"). The element's own canvas is re-attached only when it plays on its own again.
   * Concurrent calls for this owner share one cleanup promise; stop/park failures reject it.
   * @param {"completed"|"menu"|"host"|"stopped"} [reason] @returns {Promise<void>}
   */
  endHostedPlay(reason = "host") {
    if (reason !== "completed") this.graph?.renderer?.releaseHostedScene?.();
    const hostedOwner = this.hostedVr ?? this.hostedFlat, graph = this.graph, sessionGeneration = this.sessionGeneration;
    if (this.hostedPlayEndPromise && (!hostedOwner || this.hostedPlayEndOwner === hostedOwner)) return this.hostedPlayEndPromise;
    if (!hostedOwner || this.hostedPlayEnding) return Promise.resolve();
    this.hostedPlayEnding = true; this.hostedPlayEndOwner = hostedOwner;
    if (reason !== "completed") this.hostedContinuationFeedback = null;
    // Publish the shared promise before work can notify another Exit/Skip caller.
    const cleanup = Promise.resolve().then(async () => {
      try {
        if (this.graph !== graph || (this.hostedVr ?? this.hostedFlat) !== hostedOwner) return;
        if (reason === "completed") {
          if (!graph || this.sessionGeneration !== sessionGeneration || graph.gameplay.getSnapshot().session.state !== "completed") return;
          // Preserve completed scores, but retire the requested workout before the
          // host admits calibration or the next song. Its old CV/lease cleanup
          // must settle first so it cannot stop services owned by that successor.
          await this.reconcileTerminalServices(graph);
          if (this.graph !== graph || (this.hostedVr ?? this.hostedFlat) !== hostedOwner || this.sessionGeneration !== sessionGeneration || graph.gameplay.getSnapshot().session.state !== "completed") return;
          this.sessionStartRequested = false; this.activeSessionAction = "";
        }
        this.finishAdaptiveSong(reason === "completed" ? "completed" : "stopped");
        const summary = graph ? (() => {
          const g = graph.gameplay.getSnapshot();
          const partitions = Array.isArray(g.scorePartitions) ? g.scorePartitions : [], p = partitions[0];
          const award = reason === "completed" ? this.songAward : null;
          const stats = award?.stats ?? hostedSongStats(g, this.songFever);
          const packageId = g.chartSwaps?.at(-1)?.toPackageId ?? g.session.packageId;
          const difficulty = libraryPackageTarget(this.libraryView?.collections ?? [], packageId)?.difficultyId;
          const score = award?.score ?? Number(p?.score ?? 0);
          if (this.hostedContinuationFeedback) this.hostedContinuationFeedback.score = score;
          return { servedLevel: difficultyLevels[difficulty], missingScore: !g.warmup?.armed && (p?.score == null || partitions.some(part => part?.score == null)),
            score, ...(g.live && livePartialJoinMs(g, this.stationFollow?.rejoinedAtMs) !== null ? { joinedAtMs: livePartialJoinMs(g, this.stationFollow?.rejoinedAtMs) } : {}), songRankable: Boolean(award?.songRankable && this.songLeaderboard?.rankable), songPost: this.songPost, maxCombo: Number(p?.maxCombo ?? 0), ...stats, ...(award?.awards && { awards: award.awards }), state: g.session.state, timelinePositionMs: g.session.timelinePositionMs, athlete: this.lastAthleteResult, ...songActivity(g.session, this.sessionInputKind, p, this.athleteWeightKg), scoreModifiers: award ? this.songAwardModifiers ?? null : null }; })() : null;
        this.hostedPlayEndReason = reason;
        const flat = Boolean(this.hostedFlat);
        let stopFailure = null;
        if (this.isConnected && this.lifecycle === "connected" && reason !== "completed" && reason !== "stopped") {
          try { await this.stop(); } catch (error) { stopFailure = { error }; }
        }
        if (this.graph !== graph || (this.hostedVr ?? this.hostedFlat) !== hostedOwner) return;
        // Keep the T-pose for the next song in this host session (playlist advance).
        const presentation = this.xrPresentation, xrSession = this.hostedVr?.app?.xr?.session ?? null;
        if (presentation && !presentation.estimatedBody && presentation.playCalibrationId !== null && xrSession) this.hostedVrCalibration = { session: xrSession, body: presentation.body, mode: presentation.mode, seq: presentation.playCalibrationSeq, measuredProfile: presentation.bodyMetricsProfile ?? presentation.measuredProfile ?? null, replaceBody: presentation.replaceBody === true };
        if (flat) this.stopFrameLoop();
        // The next playlist song is ready: leave the finished track and sabers up until its first frame (tn7go).
        const keepScene = reason === "completed" && Boolean(this.hostedVr && this.hostedContinuationFeedback);
        // An estimated body is not a calibration to keep, but the visible scene must stay where it is.
        this.hostedVrPlacement = keepScene && presentation ? { session: xrSession, body: presentation.body, mode: presentation.mode, frameCalibration: presentation.frameCalibration } : null;
        this.hostedFlat?.portraitCamera?.update(false);
        this.graph?.renderer.parkHosted?.({ keepScene });
        this.releaseHostedVr();
        this.dispatchEvent(new CustomEvent("aerobeat-hosted-play-end", { detail: { reason, summary, ...(flat ? { hosted: "flat" } : {}) } }));
        if (stopFailure) throw stopFailure.error;
      } finally {
        if (this.hostedPlayEndPromise === cleanup) {
          this.hostedPlayEndPromise = null; this.hostedPlayEndOwner = null;
          this.hostedPlayEnding = false; this.hostedPlayEndReason = null;
        }
      }
    });
    this.hostedPlayEndPromise = cleanup;
    return cleanup;
  }

  /**
   * Lightweight current hosted Play/recorded-Play HUD; null outside an admitted run.
   * Missing native fields stay null. Score/combo are the unique native score-owning
   * partition (the start chart across live swaps), never an invented total across modes/settings. Level uses the
   * existing host 1..5 convention (Easy..ExpertPlus), from the served chart only.
   * Feedback captions the actual committed tier; its age uses renderer song time.
   */
  getHostedGameplayHudSnapshot() {
    const graph = this.graph, host = this.hostedVr ?? this.hostedFlat;
    if (!graph || !host || host.preparing || this.hostedPlayEnding || !this.sessionStartRequested ||
        !this.isCurrent(this.connectedGeneration, graph)) return null;
    const gameplay = graph.gameplay.getSnapshot(), session = gameplay.session;
    const replay = session.purpose === "visual_test" && this.activeSessionAction === "test" && this.recordedTestPrepared && this.recordedTestPlayback
      ? this.recordedTestPlayback.getSnapshot() : null;
    if ((session.purpose !== "play" && !replay) || !["countdown", "playing", "paused_manual", "paused_tracking"].includes(session.state)) return null;
    const variant = gameplay.selectedVariant, profile = gameplay.profileIdentity, settings = gameplay.scoringSettings;
    // The SDK deliberately carries the starting chart's score/combo across live swaps.
    // Mixed mode transitions instead publish their mode-local variant/profile.
    // Ambiguous equipment/collider partitions have no public current selector.
    const anchor = Array.isArray(gameplay.chartSwaps) ? gameplay.chartSwaps[0]?.fromChartId : null;
    const scoreChartId = typeof anchor === "string" && anchor ? anchor : null;
    const candidates = variant && profile && settings && Array.isArray(gameplay.scorePartitions) ? gameplay.scorePartitions.filter((entry) =>
      entry.chartId === (scoreChartId ?? variant.chartId) && entry.rulesetId === variant.rulesetId && entry.recipeId === variant.recipeId &&
      (scoreChartId !== null || (entry.variantId === variant.variantId && entry.mapHash?.value === variant.mapHash?.value && entry.scoreIdentityHash?.value === variant.scoreIdentityHash?.value)) &&
      Array.isArray(entry.modifierIds) && Array.isArray(variant.modifierIds) && entry.modifierIds.length === variant.modifierIds.length && entry.modifierIds.every((id, index) => id === variant.modifierIds[index]) &&
      entry.profileId === profile.profileId && entry.profileVersion === profile.profileVersion && entry.profileHash === profile.contentHash &&
      entry.profileClass === profile.class && entry.regenerationRequired === profile.regenerationRequired &&
      ["hitPoints", "missPenalty", "comboBonusPerHit"].every((key) => entry.scoringSettings?.[key] === settings[key])) : [];
    // Before the first judgement the SDK has not created a score partition yet.
    const partition = Array.isArray(gameplay.scorePartitions) && gameplay.scorePartitions.length === 0
      ? { score: 0, combo: 0 } : candidates.length === 1 ? candidates[0] : null;
    const nowMs = session.timelinePositionMs, hasTime = typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0;
    const content = graph.content.getSnapshot(), clock = graph.audio.getClockSnapshot?.();
    const metadataDuration = content.packageId === session.packageId ? content.song?.durationSec : null;
    const duration = typeof clock?.durationSeconds === "number" && Number.isFinite(clock.durationSeconds) && clock.durationSeconds > 0 ? clock.durationSeconds : metadataDuration;
    const prepared = hasTime ? this.authoredTransitionsForContent() : null;
    const cue = prepared ? authoredTransitionStateAt(prepared.timeline, nowMs).cue : null;
    const sign = cue ? Object.freeze({ kind: cue.kind,
      label: cue.kind === "flow" ? "FLOW" : cue.kind === "boxing" ? "BOXING" : cue.kind === "left" ? "TURN LEFT" : cue.kind === "right" ? "TURN RIGHT" : "SWITCH STANCE",
      direction: cue.kind === "left" || cue.kind === "right" ? cue.kind : null }) : null;
    const run = this.adaptiveRun?.sessionGeneration === this.sessionGeneration ? this.adaptiveRun : null;
    const servedPackageId = Array.isArray(gameplay.chartSwaps) ? gameplay.chartSwaps.at(-1)?.toPackageId ?? session.packageId : session.packageId;
    const difficulty = run?.servedDifficulty ?? libraryPackageTarget(this.libraryView?.collections ?? [], servedPackageId)?.difficultyId;
    const servedLevel = difficultyLevels[difficulty];
    // Mixed keeps points per mode but shares the streak. Count each partition
    // once, even when a cut returns to a previous mode.
    const score = prepared?.modePlan && partition
      ? gameplay.scorePartitions.reduce((total, part) => total + part.score, 0)
      : partition?.score;
    return Object.freeze({
      score: typeof score === "number" && Number.isFinite(score) ? score : null,
      combo: typeof partition?.combo === "number" && Number.isFinite(partition.combo) ? partition.combo : null,
      multiplier: typeof partition?.combo === "number" && Number.isFinite(partition.combo) ? comboMultiplierLabel(partition.combo) : null,
      sign, level: Number.isFinite(servedLevel) ? servedLevel - 1 : null,
      pauseHoldProgress: session.state === "playing" ? (this.sessionInputKind === "xr" ? this.stickPauseHold : this.webcamPauseHold)?.progress ?? 0 : 0,
      positionSec: hasTime ? nowMs / 1000 : null,
      beatPhase: hasTime && session.state === "playing" ? guidanceBeatPhase(this.renderEventIndex, nowMs) : null,
      durationSec: typeof duration === "number" && Number.isFinite(duration) && duration >= 0 ? duration : null,
      feedback: hasTime && session.state === "playing" && (!replay || (replay.playing && !replay.rebuilding && !replay.complete && replay.frame))
        ? projectHostedGameplayFeedback(gameplay, nowMs, Boolean(replay), this.renderEventIndex) : null
    });
  }

  /**
   * Let a mounted hosted card own score HUD in VR or 2D without changing native V6 signs, input or target effects.
   * The shared flat HUD owns feedback words. In VR the renderer keeps them on the two sides of the lane.
   * Native UI is visible by default. Pass false only while the shared HUD is mounted, true when it leaves.
   * Non-hosted presentation is unaffected; host release/disconnect restores the default.
   * @param {boolean} [visible=true]
   */
  setHostedXrHudVisible(visible = true) {
    const next = Boolean(visible), changed = this.hostedXrHudVisible !== next;
    this.hostedXrHudVisible = next;
    this.toggleAttribute?.("data-hosted-native-hud-hidden", Boolean((this.hostedVr || this.hostedFlat) && !next));
    // Runs every frame, and the renderer answers with a full status report: only call it for a change.
    const renderer = this.graph?.renderer, words = !this.hostedFlat || next;
    if (renderer?.feedbackTextVisible !== words) renderer?.setFeedbackTextVisible?.(words);
    if (this.graph) this.syncAuthoredTransitionPresentation?.(this.authoredTransitionsForContent?.() ?? null);
    if (changed && (this.hostedVr || this.hostedFlat) && this.xrPresentation && this.graph) this.syncXrHud(this.graph);
  }

  /** The PlayCanvas module the game renders with; a VR menu sharing the scene (playInHostedVr) must be built with it. */
  get playcanvas() { return this.graph?.renderer?.playcanvas ?? null; }

  getHostedArThemeWindow() {
    const lane = this.xrPresentation?.arLane;
    if (!lane || this.hostedVr?.app?.xr?.type !== "immersive-ar") return null;
    const root = this.graph?.renderer?.gameplayRoot, pc = this.playcanvas;
    if (!root || !pc) return null;
    // lss: turn the portal with the new lane's glass reveal, not at the later cut.
    const offset = this.laneSwitchYawOffsetDegrees(lane.yawDegrees);
    let worldTransform = root.getWorldTransform();
    if (offset) {
      const p = lane.pivot, local = new pc.Mat4().setTranslate(p.x, p.y, p.z).mul(new pc.Mat4().setFromEulerAngles(0, offset, 0)).mul(new pc.Mat4().setTranslate(-p.x, -p.y, -p.z));
      worldTransform = new pc.Mat4().mul2(worldTransform, local);
    }
    return arThemeWindowForLane({ pc, worldTransform, lane });
  }

  /** lss: HUD yaw = the lane yaw the athlete sees. With a renderer that reports its lane switch, follow it
   * exactly (same as the AR portal); otherwise keep the old cut-time blend.
   * @param {any} timeline @param {number} nowMs */
  hudLaneYawDegrees(timeline, nowMs) {
    if (typeof this.graph?.renderer?.currentLaneSwitch !== "function") return authoredHudYawAt(timeline, nowMs);
    const laneYaw = authoredXrLaneState(this.xrPresentation.calibration, authoredTransitionStateAt(timeline, nowMs).headingDegrees).lane.yawDegrees;
    return laneYaw + this.laneSwitchYawOffsetDegrees(laneYaw);
  }

  /** lss: how far the visible lane has turned past the submitted lane yaw, following the renderer's
   * glass reveal (0 when no switch is showing). The AR portal and the world-space HUD both use it,
   * so they move together with the new lane as it appears.
   * @param {number} laneYawDegrees */
  laneSwitchYawOffsetDegrees(laneYawDegrees) {
    return laneSwitchYawOffset(this.graph?.renderer?.currentLaneSwitch?.() ?? null, laneYawDegrees);
  }

  /**
   * After a hosted run: forget the host. The renderer keeps the parked world in the host scene; this
   * element's own canvas (a new PlayCanvas application) is attached again only when it renders on its
   * own (ensureOwnSurface), never at the end of a hosted song (m5ix.19).
   */
  releaseHostedVr() {
    this.hostedXrHudVisible = true;
    this.graph?.renderer?.setFeedbackTextVisible?.(true);
    this.removeAttribute?.("data-hosted-native-hud-hidden");
    if (!this.hostedVr && !this.hostedFlat) return;
    this.hostedFlat?.portraitCamera?.dispose();
    this.hostedFlat?.pointer?.dispose();
    this.hostedFlat?.disposeFloorJoin?.();
    this.hostedVr?.removeVisibility?.();
    this.hostedVr = null; this.hostedFlat = null; this.hostedCompletedAtMs = null; this.hostedCompletion = null;
    this.syncVrButton();
    if (this.presentersHeld) this.flushHeldPresenters();
  }

  /** Re-attach the element's own canvas if the renderer is still parked in a host scene (flat play, standalone VR). */
  ensureOwnSurface() {
    const graph = this.graph;
    if (!graph || this.hostedVr || this.hostedFlat || this.lifecycle !== "connected") return;
    const hosted = graph.renderer.describe?.().hosted;
    if (hosted?.parked || hosted?.active) this.attachStableSurfaces();
  }

  /** Enter immersive VR for the running Visual Test. Call from a user gesture. */
  async enterVr(options = {}) {
    const graph = this.graph; if (!graph || this.xrPresentation || !(options.play === true ? (options.anySong === true || this.downloadedPlayable()) : this.vrEligible()) || typeof graph.renderer.startXrPresentation !== "function") return;
    const generation = this.connectedGeneration;
    const startMode = this.equipmentModeForSession(graph.gameplay.getSnapshot().session);
    if (!this.hostedVr) this.ensureOwnSurface();
    const presentation = { generation, body: createXrCalibration(), mode: startMode, calibration: xrModeCalibration(createXrCalibration(), startMode), recentred: false, automaticFeedback: this.testAutomaticFeedbackEnabled, playCalibrationId: null, playCalibrationSeq: 0, tposeSinceMs: null, lostSinceMs: null, pausePressed: false, resumePressed: false, stickPressed: false, recalibrate: false, menuSinceMs: null, exiting: false, fadeInFromMs: options.fadeIn === true ? -1 : null };
    // Next song in the same hosted session: keep the athlete's T-pose (no new prompt).
    const kept = this.hostedVr && this.hostedVrCalibration && this.hostedVrCalibration.session === (this.hostedVr.app?.xr?.session ?? null) ? this.hostedVrCalibration : null;
    if (kept) {
      if (kept.body) {
        presentation.body = kept.body; presentation.mode = kept.mode;
        presentation.calibration = xrModeCalibration(kept.body, kept.mode);
      }
      presentation.recentred = true; presentation.playCalibrationSeq = kept.seq; presentation.keptCalibration = true;
      presentation.bodyMetricsProfile = kept.bodyMetricsProfile ?? null;
      presentation.measuredProfile = kept.measuredProfile ?? null; // Proportions only: the kept body is not placed again.
      presentation.replaceBody = kept.replaceBody === true;
      presentation.bodyMetricsHand = kept.activeHand; presentation.bodyMetricsSeated = kept.seated;
    }
    else this.hostedVrCalibration = null;
    // Placement only, until the first frame measures the athlete as usual.
    const placement = this.hostedVrPlacement; this.hostedVrPlacement = null;
    if (placement?.body && placement.session && placement.session === this.hostedVr?.app?.xr?.session) {
      if (!kept) { presentation.body = placement.body; presentation.mode = placement.mode; presentation.calibration = xrModeCalibration(placement.body, placement.mode); }
      presentation.frameCalibration = placement.frameCalibration;
    }
    this.xrHudKey = ""; this.xrDevPanelKey = "";
    this.xrPresentation = presentation;
    // Controllers score for real in VR: automatic feedback off (restored on exit).
    if (this.testAutomaticFeedbackEnabled !== false) { this.invalidateVisualTestInteraction(); this.testAutomaticFeedbackEnabled = false; }
    const windowLoopActive = this.frameTimer !== 0;
    try {
      presentation.xrMode = this.hostedVr?.app?.xr?.type === "immersive-ar" ? "ar" : "vr";
      // kp69: song_play names the session a song played in, even when it is posted after that session ended.
      this.sessionXrMode = presentation.xrMode;
      await graph.renderer.startXrPresentation({
        mode: presentation.xrMode,
        rig: xrRendererRig(presentation.calibration),
        onFrame: () => this.runXrFrame(graph, presentation),
        onEnd: () => {
          if (this.xrPresentation !== presentation) return;
          this.xrPresentation = null;
          this.xrEquipment = null; this.xrHudKey = ""; this.hostedXrHudVisible = true; this.removeAttribute?.("data-hosted-native-hud-hidden"); this.xrDevPanelKey = ""; if (this.athleteDevOverlay) this.athleteDevOverlay.hidden = false;
          if (this.isCurrent(generation, graph)) graph.renderer.setFeedbackTextVisible?.(true);
          // Leaving VR mid-run pauses camera-free Play; Enter VR and A / X resume it.
          const ended = this.isCurrent(generation, graph) ? graph.gameplay.getSnapshot().session : null;
          // icydw: a hosted song interrupted by the end of the VR/AR session stays this run's, paused
          // (Workout Interrupted): rejoinHostedVr takes it back into a new session, endHostedPlay stops it.
          // A lock-step station run still leaves the station, and a song still loading keeps its own cleanup.
          if (this.hostedVr && !this.hostedVr.preparing && !this.hostedPlayEnding && !this.radioSlot && ended && this.sessionInputKind === "xr" && ended.purpose === "play" && ["playing", "countdown", "paused_manual", "paused_tracking"].includes(ended.state)) {
            // The same calibration identity carries into the new session, so the song resumes as itself.
            this.hostedVr.interrupted = { mode: presentation.xrMode === "ar" ? "ar" : "vr", calibrationId: presentation.playCalibrationId, seq: presentation.playCalibrationSeq, profile: presentation.bodyMetricsProfile ?? presentation.measuredProfile ?? null };
          }
          this.dispatchEvent(new CustomEvent("aerobeat-xr-change", { detail: { presenting: false, ...(this.hostedVr ? { hosted: true } : {}) } }));
          if (ended && !this.hostedPlayEnding && this.sessionInputKind === "xr" && ended.purpose === "play" && ["playing", "countdown", "paused_tracking"].includes(ended.state)) void this.pause("xr_exit").catch((error) => this.handleError(error));
          if (this.testAutomaticFeedbackEnabled !== presentation.automaticFeedback) { this.invalidateVisualTestInteraction(); this.testAutomaticFeedbackEnabled = presentation.automaticFeedback; }
          if (this.isCurrent(generation, graph)) this.renderEquipmentConfigControls(false);
          const running = this.frameTimer !== 0;
          this.frameTimer = 0;
          // The host session ended (Exit VR) during a hosted run: park the world. Mid-song (interrupted) keeps the run and its calibration for Re-enter; otherwise release it.
          if (this.hostedVr && !this.hostedPlayEnding) { const hostedOwner = this.hostedVr; this.hostedVrCalibration = null; setTimeout(() => { if (this.isCurrent(generation, graph) && this.hostedVr === hostedOwner && !this.xrPresentation) { if (hostedOwner.interrupted) { hostedOwner.removeVisibility?.(); graph.renderer.parkHosted?.(); return; } if (this.radioSlot && graph.gameplay.getSnapshot().session.state !== "completed") this.finishAdaptiveSong("stopped"); /* Exit VR leaves the station */ graph.renderer.parkHosted?.(); this.releaseHostedVr(); } }, 0); }
          if (this.isCurrent(generation, graph) && running && !document.hidden && !this.hostedVr) this.startFrameLoop();
          this.measureContainer(); this.syncVrButton();
          if (this.isCurrent(generation, graph)) { this.renderRuntimePresentation?.(); this.renderVisualTestTransport?.(); }
        }
      });
      options.signal?.throwIfAborted();
      if (this.xrPresentation !== presentation || options.hostedOwner && this.hostedVr !== options.hostedOwner) return;
      presentation.presenting = true;
      this.dispatchEvent(new CustomEvent("aerobeat-xr-change", { detail: { presenting: true } }));
      // The window loop yields to the XR session; frameTimer keeps meaning "gameplay frames are running".
      const loop = this.frameLoop; this.frameLoop = null; loop?.stop(); this.frameTimer = windowLoopActive ? 1 : 0;
    } catch (error) { if (this.xrPresentation === presentation) { this.xrPresentation = null; this.testAutomaticFeedbackEnabled = presentation.automaticFeedback; } throw error; }
    finally { this.syncVrButton(); }
  }

  /** Warm verified packages and shared assets without selecting content or planning adaptation. */
  async [Symbol.for("aerobeat.web-assembly.internal-next-package-family")](selection, { signal, checkpoint }) {
    const graph = this.graph, generation = this.connectedGeneration;
    const family = graph?.content[nextContentFamily];
    if (!selection || !family) return;
    const audioPreparation = graph.audio?.[nextAudioSource];
    const persistenceFreshness = graph.authoring[nextPersistenceFreshness];
    if (!persistenceFreshness) return; // Older/custom adapters keep the strict foreground path.
    const prepared = { graph, generation, signal, selection, collectionId: selection.collectionId, settings: JSON.stringify(this.boxingReprocessSettings()), libraryView: this.libraryView, librarySelectionGeneration: this.librarySelectionGeneration, authoringSnapshot: graph.authoring.getSnapshot?.(), persistenceFreshness, persistenceToken: null, librarySnapshot: null, entries: [], token: null, audioToken: null, activatedPackageId: null };
    preparedNextFamilies.set(this, prepared);
    family.clear(); audioPreparation?.clear(); this.preparedAudioFamily = prepared;
    // An abandoned run must not clear a newer run's preparation.
    const clear = () => { if (preparedNextFamilies.get(this) === prepared) { preparedNextFamilies.delete(this); family.clear(); this.clearPreparedAudio(prepared); } };
    signal.addEventListener("abort", clear, { once: true });
    const check = () => {
      signal.throwIfAborted();
      if (!this.isCurrent(generation, graph) || preparedNextFamilies.get(this) !== prepared || prepared.settings !== JSON.stringify(this.boxingReprocessSettings()) || prepared.libraryView !== this.libraryView || prepared.librarySelectionGeneration !== this.librarySelectionGeneration || prepared.authoringSnapshot !== graph.authoring.getSnapshot?.()) throw new DOMException("Song preparation stale", "AbortError");
    };
    try {
      check(); await checkpoint(); check();
      // Family import writes have finished before this job; capture BEFORE any persisted read.
      prepared.persistenceToken = await persistenceFreshness.capture(); check();
      if (!prepared.persistenceToken) { clear(); return; }
      const librarySnapshot = await readIncomingLibrarySnapshot(this, generation, graph, selection, signal); check();
      const collection = librarySnapshot.collection;
      const canReprocess = ["beatsaver", "local"].includes(collection.sourceProvider);
      const inputs = [];
      for (const entry of collection.packages) {
        await checkpoint(); check();
        const handle = { key: entry.packageKey, packageId: entry.packageId };
        const loaded = await graph.authoring.loadPackage(handle); check();
        let wrapper = { package: loaded.package, packageHash: loaded.handle.packageHash, ...(loaded.musicalVariants === undefined ? {} : { musicalVariants: loaded.musicalVariants }) };
        if (canReprocess && typeof graph.authoring.reprocessBoxing === "function") {
          await checkpoint(); check();
          try {
            const musicalKnees = await storedKneeAnalysis(loaded.package, { signal });
            check();
            wrapper = await graph.authoring.reprocessBoxing(handle, JSON.parse(prepared.settings), musicalKnees ? { musicalKnees } : {});
          }
          catch (error) { if (error?.code !== "source_cache_unavailable") throw error; }
          check();
        }
        const assets = [];
        if (inputs.length === 0) for (const path of loaded.assetPaths) {
          await checkpoint(); check();
          const bytes = await graph.authoring.readAsset(loaded.handle, path); check();
          assets.push({ path, bytes });
        }
        prepared.entries.push({ handle: loaded.handle, loaded });
        inputs.push({ ...wrapper, handle: loaded.handle, ...(inputs.length === 0 ? { assets } : {}) });
      }
      prepared.token = await family.prepare(inputs, { signal, checkpoint }); check();
      // Decode only the final encoded asset AFTER the normal family/hash checks. Never load N+1
      // into the active audio service here; the private slot cannot change N's source or clock.
      const first = inputs[0], song = first.package.song;
      const audioAsset = first.assets?.find((asset) => asset.path === song?.audio?.filePath);
      if (audioPreparation && audioAsset) {
        await checkpoint(); check();
        this.preparedAudioFamily = prepared;
        const manifestAsset = first.assets?.find(asset => asset.path === generatedAudioManifestEntry);
        const audioManifest = manifestAsset ? JSON.parse(new TextDecoder().decode(manifestAsset.bytes)) : undefined;
        const descriptor = await songAudioSource(first.handle.packageId, song, audioAsset.bytes, audioManifest); check();
        try { prepared.audioToken = await audioPreparation.prepare(descriptor, { signal }); }
        catch { signal.throwIfAborted(); } // A failed warm decode uses ordinary foreground loading.
        check();
      }
      // Keep only this checked incoming collection. Never enumerate unrelated persisted charts.
      if (await freshNextFamily(this) !== prepared) throw new DOMException("Song preparation stale", "AbortError");
      check(); prepared.librarySnapshot = librarySnapshot;
    } catch (error) { clear(); throw error; }
  }

  /** Lane settings a selected song's Boxing chart is regenerated with (library selection and its siblings). */
  boxingReprocessSettings() {
    const setup = this.desiredGameSetup;
    return { guardSpacing: setup.guardSpacing, ...(setup.sameHandPunchMinGapMs > 0 ? { sameHandPunchMinGapMs: setup.sameHandPunchMinGapMs } : {}), uppercutOppositeLane: setup.uppercutOppositeLane, anyOppositeLane: setup.anyOppositeLane };
  }

  /**
   * Athlete score, start of a Play song (plan 2026-12-01-athlete-score, slice 3a): plan the song with the
   * difficulty controller, load the chart it starts on (a library selection, without cancelling the
   * pending start) and hold every sibling difficulty package of the song in the content runtime.
   * Visual Test and recorded Test never come here, so only webcam and VR Play count.
   * @param {{generation:number, connectionGeneration:number, graph:ReturnType<typeof createAeroGameServiceGraph>, kind:string}} owner @param {"xr"|"camera"} input
   * @param {import("./athlete-adaptive.js").AthleteDifficulty} [difficulty]
   */
  async prepareAdaptiveSong(owner, input, difficulty = this.athleteDifficulty) {
    const graph = owner.graph; this.adaptivePrepared = null;
    const content = graph.content.getSnapshot(), mode = content.selectedVariant?.mode;
    if (!playableContent(content) || (mode !== "flow" && mode !== "boxing")) return null;
    const collection = this.libraryView.collections.find((entry) => entry.collectionId === this.libraryView.selectedCollectionId && entry.difficulties.some((difficulty) => difficulty.packageId === content.packageId)) ?? null;
    // Test hook (review runners, never shown to athletes): play exactly this difficulty package, no adapting.
    const forced = typeof this.forcedDifficultyPackageId === "string" && this.forcedDifficultyPackageId ? this.forcedDifficultyPackageId : null;
    if (forced) {
      this.adaptiveNote = `adaptive difficulty off: forced ${forced}`;
      if (forced === content.packageId && !this.adaptiveContentDirty) return null;
      const target = librarySelectionTarget(this.libraryView.collections, collection?.collectionId ?? this.libraryView.selectedCollectionId, forced);
      if (!target) throw new Error(`forced_difficulty_unknown:${forced}`);
      const selectionGeneration = ++this.librarySelectionGeneration;
      this.desiredLibrarySelection = Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
      const forcedCollections = activateLibraryCollection(this.libraryView.collections, target.collectionId, target.packageId);
      this.libraryView = Object.freeze({ ...this.libraryView, selectedCollectionId: target.collectionId, selectedPackageId: target.packageId, collections: forcedCollections, songs: publicLibrarySongs(forcedCollections) });
      await this.selectLibraryPackage(target, selectionGeneration, owner, true);
      return null;
    }
    const carry = this.authoredAutoCarry;
    this.authoredAutoCarry = null;
    const authored = this.authoredTransitionSelection;
    const packageBound = (authored?.mode === 'mixed' || authored?.mode === 'boxing') && authored.packageId === content.packageId && difficulty.mode === 'automatic';
    let plan = planAdaptiveSong({ store: this.athleteRatingStore, nowMs: Date.now(), mode, input, collection, difficulty });
    if (packageBound && !plan.disabled && !plan.firstSongOfSession && carry?.store === this.athleteRatingStore && carry.ratingKey === plan.ratingKey && carry.mode === authored.mode) {
      // Apply one deferred step only when the exact next chart is available.
      const next = plan.collection.difficulties.find(entry => entry.difficultyId === carry.next);
      if (next && plan.start.difficultyId === carry.from) plan = Object.freeze({ ...plan, start: next });
    }
    if (plan.disabled) { this.adaptiveNote = `adaptive difficulty off: ${plan.reason}`; return null; }
    const startedAtMs = performance.now();
    if (plan.start.packageId !== content.packageId || this.adaptiveContentDirty) {
      const target = librarySelectionTarget(this.libraryView.collections, plan.collection.collectionId, plan.start.packageId);
      if (!target) return null;
      const selectionGeneration = ++this.librarySelectionGeneration;
      this.desiredLibrarySelection = Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
      const collections = activateLibraryCollection(this.libraryView.collections, target.collectionId, target.packageId);
      this.libraryView = Object.freeze({ ...this.libraryView, selectedCollectionId: target.collectionId, selectedPackageId: target.packageId, collections, songs: publicLibrarySongs(collections) });
      await this.selectLibraryPackage(target, selectionGeneration, owner, true);
      if (!this.isLifecycleIntentOwner(owner) || graph.content.getSnapshot().packageId !== plan.start.packageId) return null;
    }
    // Mixed and Boxing Off bind their timelines to one package. Choose after the previous result,
    // then let normal authored preparation validate that sibling; never splice it.
    if (packageBound) {
      this.authoredTransitionSelection = Object.freeze({ ...authored, packageId: plan.start.packageId });
      this.adaptivePrepared = Object.freeze({ ...plan, packageBound: true });
      return this.adaptivePrepared;
    }
    // Fixed uses the ordinary library chart, not a second override or sibling/splice path.
    if (plan.difficulty.mode === "fixed") {
      this.adaptivePrepared = plan;
      return plan;
    }
    // Memory families use the same public sibling validation, without pretending
    // their packages have persistence handles or waiting for a database record.
    const memoryFamily = this.memorySongFamilies?.get(plan.collection.collectionId)
      ?? (this.activeMemorySongFamily?.collectionId === plan.collection.collectionId ? this.activeMemorySongFamily : null);
    if (memoryFamily?.graph === graph && memoryFamily.generation === this.connectedGeneration) {
      memoryFamily.signal?.throwIfAborted();
      if (plan.collection.difficulties.length !== memoryFamily.entries.length
        || !plan.collection.difficulties.every((entry) => memoryFamily.entries.some((value) => value.packageId === entry.packageId))) {
        throw new Error("Prepared sibling difficulty is unavailable");
      }
      await graph.content.loadSiblingPackages(memoryFamily.contentHandle);
      memoryFamily.signal?.throwIfAborted();
      if (!this.isLifecycleIntentOwner(owner)) return null;
      this.adaptivePrepared = Object.freeze({ ...plan, siblingLoadMs: performance.now() - startedAtMs });
      return this.adaptivePrepared;
    }
    // Planning stays here, after the previous result updates the athlete rating. Only package work
    // was warmed; the controller can still choose any sibling using the then-current rating.
    const prepared = await freshNextFamily(this);
    if (!this.isLifecycleIntentOwner(owner)) return null;
    const startEntry = prepared?.entries.find((entry) => entry.handle.packageId === plan.start.packageId);
    if (startEntry && matchingNextFamily(this, startEntry.handle) === prepared && prepared.activatedPackageId === plan.start.packageId && prepared.collectionId === plan.collection.collectionId && plan.collection.difficulties.length === prepared.entries.length && plan.collection.difficulties.every((entry) => prepared.entries.some((cached) => cached.handle.key === entry.packageKey && cached.handle.packageId === entry.packageId))) {
      try {
        graph.content[nextContentFamily].activateSiblings(prepared.token);
        this.adaptivePrepared = Object.freeze({ ...plan, siblingLoadMs: performance.now() - startedAtMs });
        return this.adaptivePrepared;
      } catch (error) {
        if (error?.code !== "operation_aborted") throw error;
        if (preparedNextFamilies.get(this) === prepared) preparedNextFamilies.delete(this);
      }
    }
    const loadedHash = graph.content.getSnapshot().packageHash?.value ?? null;
    const stored = [];
    for (const entry of plan.collection.difficulties) {
      const loaded = await graph.authoring.loadPackage({ key: entry.packageKey, packageId: entry.packageId });
      if (!this.isLifecycleIntentOwner(owner)) return null;
      stored.push({ entry, loaded });
    }
    // A selected song's Boxing chart is regenerated with the current lane settings (selectLibraryPackage);
    // regenerate every sibling the same way so all five charts match and the loaded one is among them.
    const startStored = stored.find((item) => item.entry.packageId === plan.start.packageId);
    const regenerate = ["beatsaver", "local"].includes(collection?.sourceProvider) && startStored && startStored.loaded.handle.packageHash.value !== loadedHash && typeof graph.authoring.reprocessBoxing === "function";
    const packages = [];
    for (const { entry, loaded } of stored) {
      let wrapper = { package: loaded.package, packageHash: loaded.handle.packageHash, ...(loaded.musicalVariants === undefined ? {} : { musicalVariants: loaded.musicalVariants }) };
      if (regenerate) {
        try {
          const musicalKnees = await storedKneeAnalysis(loaded.package, { signal: this.activeAbort.signal });
          if (!this.isLifecycleIntentOwner(owner)) return null;
          wrapper = await graph.authoring.reprocessBoxing({ key: entry.packageKey, packageId: entry.packageId }, this.boxingReprocessSettings(), musicalKnees ? { musicalKnees } : {});
        }
        catch (error) { if (error?.code !== "source_cache_unavailable") throw error; }
        if (!this.isLifecycleIntentOwner(owner)) return null;
      }
      packages.push(wrapper);
    }
    await graph.content.loadSiblingPackages(packages);
    if (!this.isLifecycleIntentOwner(owner)) return null;
    this.adaptivePrepared = Object.freeze({ ...plan, siblingLoadMs: performance.now() - startedAtMs });
    return this.adaptivePrepared;
  }

  /** Before a run that does not adapt (Visual Test), reload the selected chart when a live swap spliced it. */
  async restoreSplicedContent(owner) {
    const target = librarySelectionTarget(this.libraryView.collections, this.libraryView.selectedCollectionId, this.libraryView.selectedPackageId);
    if (!target || !this.adaptiveContentDirty) return null;
    const selectionGeneration = ++this.librarySelectionGeneration;
    this.desiredLibrarySelection = Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
    return this.selectLibraryPackage(target, selectionGeneration, owner, true);
  }

  /** Start the live adaptive run once the Play session has committed. */
  beginAdaptiveSong(graph, plan, siblings, sessionGeneration) {
    const timing = graph.content.getSnapshot().song?.timing;
    const tempo = timing?.tempoSegments;
    if (plan.difficulty.mode !== "fixed" && (!Array.isArray(tempo) || tempo.length !== 1 || (timing.stopSegments?.length ?? 0) > 0 || !(Number(tempo[0].bpm) > 0))) { this.adaptiveNote = "adaptive difficulty off: song has tempo changes"; return; }
    const beatsPerBar = Number(timing?.timeSignatureSegments?.[0]?.numerator) || 4;
    let served = plan.start.difficultyId, pending = null;
    const restore = async (difficulty, options, prepared) => {
      await graph.content.swapSiblingChart(difficulty, options);
      this.preparedKneeContent = prepared ? { ...prepared, base: graph.content.getSnapshot() } : null;
      served = difficulty; pending = null;
    };
    const content = {
      getSnapshot: () => this.preparedKneeForContent()?.bound ?? graph.content.getSnapshot(),
      swapSiblingChart: async (difficulty, options) => {
        if (pending && difficulty === pending.from) return restore(difficulty, options, pending.prepared);
        const previous = this.preparedKneeContent, from = served;
        await graph.content.swapSiblingChart(difficulty, options);
        try { await this.prepareFutureKneeContent(options.switchAtMs); }
        catch (error) { await restore(from, options, previous); throw error; }
        pending = { from, prepared: previous }; served = difficulty;
      }
    };
    const gameplay = {
      getSnapshot: () => graph.gameplay.getSnapshot(),
      applyLiveChartSwap: (configuration) => {
        const result = graph.gameplay.applyLiveChartSwap(configuration);
        pending = null;
        this.activeGameplayConfiguration = { ...this.activeGameplayConfiguration, ...configuration };
        return result;
      }
    };
    this.adaptiveRun = createAdaptiveSongRun(plan, {
      content, gameplay, siblings, sessionGeneration,
      timing: { bpm: Number(tempo?.[0]?.bpm) || 120, offsetMs: Number(timing?.anchorMs) || 0, beatsPerBar },
      // Everything already drawn must stay: switch beyond the longest presentation lead (spawn + sky prelude).
      visibleLeadMs: () => Math.max(Number(this.renderEventIndex?.maximumPresentationLeadMs) || 0, (this.renderSpawnDistanceWorldUnits ?? 0) / canonicalWorldUnitsPerMs, 1000),
      syncContentPlayback: () => this.syncContentPlayback(),
      onContentSpliced: () => { this.adaptiveContentDirty = true; }
    });
    this.adaptiveNote = null;
  }

  /** Per display frame: feed judgements, decide at 4-bar boundaries, switch charts; close the song when it completes. */
  adaptiveFrame(graph) {
    const run = this.adaptiveRun; if (!run) return;
    if (run.sessionGeneration !== this.sessionGeneration) { this.adaptiveRun = null; return; }
    try {
      if (graph.gameplay.getSnapshot().session.state === "completed") { this.finishAdaptiveSong("completed"); return; }
      run.frame();
    } catch (error) { run.disable(`adaptive difficulty off: ${error instanceof Error ? error.message : String(error)}`); }
  }

  /**
   * Close the current adaptive song: update the stored rating and keep the results (accuracy, average
   * stars, rating before/after, athlete score) for the end-of-song summary. Songs stopped in their
   * first minute do not count.
   * @param {"completed"|"stopped"|"restart"} reason
   */
  finishAdaptiveSong(reason) {
    let completedFallback = null;
    if (reason === "completed" && !this.songAward && (this.hostedVr || this.hostedFlat)) {
      const gameplay = this.graph.gameplay.getSnapshot();
      if (gameplay.session.purpose === "play" && gameplay.session.state === "completed") {
        const family = this.activeMemorySongFamily;
        const collection = this.libraryView?.collections?.find(entry => entry.collectionId === this.libraryView.selectedCollectionId);
        const packages = family?.bundle?.packages ?? collection?.difficulties;
        const variant = gameplay.selectedVariant ?? this.graph.content.getSnapshot().selectedVariant;
        const hand = activeWorkoutHand(variant?.modifierIds ?? []);
        const singleton = hand && (this.activeSessionSetup ?? this.desiredGameSetup)?.kneeStrikesEnabled;
        const mixed = this.authoredTransitionSelection?.mode === 'mixed';
        const annotations = singleton || mixed ? this.graph.content.getMusicalVariants?.() ?? family?.bundle?.musicalVariants : null;
        const plan = singleton && annotations?.kneePlans?.find(entry => entry.hands.length === 1 && entry.hands[0] === hand);
        const schedule = { mode: mixed ? 'mixed' : variant?.mode, annotations, singletonKneeMs: singleton ? plan?.cues.map(cue => cue.phases.contactMs) ?? null : undefined };
        // Capture once: the activity post precedes hosted teardown and the Results screen.
        const stats = hostedSongStats(gameplay, this.songFever);
        // A live join is partial, so it can never grade as a perfect run.
        const awards = songAwards({ ...stats, end: gameplay.live && livePartialJoinMs(gameplay, this.stationFollow?.rejoinedAtMs) !== null ? 'partial' : reason }, workoutGrade);
        this.songAward = { ...hostedSongScore(gameplay, packages, this.sessionInputKind, this.workoutModifiers, schedule), stats, awards };
        this.songAwardModifiers = appliedScoreModifiers(gameplay, packages, this.sessionInputKind, this.workoutModifiers, schedule);
        if (gameplay.live && livePartialJoinMs(gameplay, this.stationFollow?.rejoinedAtMs) !== null) this.songAward = { ...this.songAward, songRankable: false };
        // z4vuv: a finished song always posts once, rated or not. Fixed charts without an adaptive run post here;
        // an adaptive song whose rating does not count posts after its run closes.
        if (!(gameplay.live && livePartialJoinMs(gameplay, this.stationFollow?.rejoinedAtMs) !== null) && this.athleteApi && (this.songLeaderboard || this.radioSlot)) {
          if (this.adaptiveRun) completedFallback = gameplay;
          else this.postCompletedSongPlay(gameplay);
        }
      }
    }
    if (this.graph?.gameplay?.getSnapshot().live && this.finishLivePartialSong(reason)) return null;
    const run = this.adaptiveRun; if (!run) { this.postStoppedStationSong(reason); return null; }
    this.adaptiveRun = null; this.adaptiveLastRun = run;
    let result = null, finished = null;
    try { finished = run.finish(reason); result = recordAdaptiveSong(this.athleteRatingStore, run.plan, finished, Date.now(), reason); }
    catch (error) { console.warn("Athlete score:", error instanceof Error ? error.message : String(error)); result = null; }
    if (!(result && this.postAthletePlay(result, finished, reason)) && completedFallback) this.postCompletedSongPlay(completedFallback);
    if (!result) return null;
    this.authoredAutoCarry = null;
    if (reason === 'completed' && result.counted && run.plan.packageBound) {
      const { servedLevel, servedDifficulty, controllerLevel } = run.snapshot();
      if (controllerLevel > servedLevel) {
        this.authoredAutoCarry = { store: this.athleteRatingStore, ratingKey: result.ratingKey,
          mode: this.authoredTransitionSelection?.mode, from: servedDifficulty,
          next: Object.keys(difficultyLevels).find(id => difficultyLevels[id] === servedLevel + 1) };
      }
    }
    this.lastAthleteResult = result;
    this.postStoppedStationSong(reason);
    if (this.lifecycle === "connected") this.emitGameEvent("athlete_score_changed", { result });
    return result;
  }

  /** A station song stopped before its end always posts its played time (plan §6.2), even when it is too
   * short to rate or has no adaptive run. A counted rating has already posted it.
   * @param {"completed"|"stopped"|"restart"} reason */
  postStoppedStationSong(reason) {
    if (reason === "completed" || !this.radioSlot || this.songPost) return;
    const gameplay = this.graph?.gameplay.getSnapshot();
    if (gameplay?.session.purpose !== "play" || gameplay.session.state === "completed") return;
    const durationSec = Math.round(gameplay.session.timelinePositionMs / 1000);
    if (!(durationSec > 0)) return;
    const { caloriesEstimate } = songActivity(gameplay.session, this.sessionInputKind, gameplay.scorePartitions?.[0], this.athleteWeightKg);
    this.submitSongPlay({ kind: "song_play", completed: false, input: this.sessionInputKind === "xr" ? activityXrInput(this.sessionXrMode) : "webcam",
      ...(caloriesEstimate === undefined ? {} : { calories: caloriesEstimate }), durationSec,
      score: { points: Number(gameplay.scorePartitions?.[0]?.score ?? 0) } });
  }

  /** A partial live join never feeds the athlete rating, a board or a playlist completion; its played
   * minutes are posted once as an unfinished song. True when the run is partial.
   * @param {"completed"|"stopped"|"restart"} reason */
  finishLivePartialSong(reason) {
    const gameplay = this.graph?.gameplay.getSnapshot();
    if (!gameplay?.live || gameplay.session.purpose !== "play") return false;
    const joinedAtMs = livePartialJoinMs(gameplay, this.stationFollow?.rejoinedAtMs);
    // A whole station song stopped before its first judged note was still played from its start.
    if (joinedAtMs === null || (this.radioSlot && this.stationFollow?.whole && !gameplay.live.joinedAtMs && this.stationFollow.rejoinedAtMs === undefined)) return false;
    const rated = this.adaptiveRun !== null; this.adaptiveRun = null;
    // A rejoined whole song counts what it played before the pause, plus what it played after going live again.
    const before = this.stationFollow?.rejoinedAtMs, since = before === undefined ? joinedAtMs : gameplay.live.joinedAtMs ?? gameplay.session.timelinePositionMs;
    const durationSec = Math.round((Math.max(0, gameplay.session.timelinePositionMs - since) + (before ?? 0)) / 1000);
    // A station song posts whatever was played; other runs as for full runs: finished songs, or an
    // adaptive song stopped after its counted minimum.
    if (!this.livePartialPosted && durationSec > 0 && (this.radioSlot || reason === "completed" || (rated && durationSec >= 60))) {
      this.livePartialPosted = true;
      const { caloriesEstimate } = songActivity(gameplay.session, this.sessionInputKind, gameplay.scorePartitions?.[0], this.athleteWeightKg);
      this.submitSongPlay({ kind: "song_play", completed: false, input: this.sessionInputKind === "xr" ? activityXrInput(this.sessionXrMode) : "webcam",
        ...(caloriesEstimate === undefined ? {} : { calories: caloriesEstimate }), durationSec,
        score: { points: this.songAward?.score ?? Number(gameplay.scorePartitions?.[0]?.score ?? 0) } }, joinedAtMs);
    }
    return true;
  }

  /**
   * Report a counted song to the athlete's activity (web-api `postPlay`, song_play) when the host attached
   * a signed-in client with setAthleteApi. Signed-out clients send nothing. Never blocks or fails the game.
   */
  postAthletePlay(result, finished, reason) {
    const api = this.athleteApi, graph = this.graph;
    if (!api || !graph || !result?.counted || !finished?.counted) return false;
    try {
      const content = graph.content.getSnapshot(), gameplay = graph.gameplay.getSnapshot(), lineage = content.lineage ?? null;
      const partition = Array.isArray(gameplay.scorePartitions) ? gameplay.scorePartitions[0] : null;
      const provider = lineage?.sourceProvider ?? lineage?.provider ?? "beatsaver", sourceId = lineage?.sourceId ?? null;
      const eventTypes = new Map(content.resolvedEvents.map((event) => [String(event.eventId), String(event.authoredBeat?.type ?? "")]));
      const region = typeof this.athleteRegion === "function" ? this.athleteRegion() : this.athleteRegion;
      const event = songPlayEvent({ result, ...songActivity(gameplay.session, this.sessionInputKind, partition, this.athleteWeightKg), sections: finished.sections ?? [], song: sourceId ? `${provider}:${sourceId}` : null, completed: reason === "completed", mode: result.ratingKey.startsWith("boxing") ? "boxing" : "flow", input: result.ratingKey.endsWith("-vr") ? "xr" : "camera", xrMode: this.sessionXrMode, score: { points: this.songAward?.score ?? Number(partition?.score ?? 0), combo: Number(partition?.maxCombo ?? 0) }, judgements: gameplay.judgements, eventTypes, region });
      if (event) { this.submitSongPlay(event); return true; }
    } catch (error) { console.warn("Athlete activity:", error instanceof Error ? error.message : String(error)); }
    return false;
  }

  /** A finished song without a counted rating posts its plain completed play. @param {any} gameplay */
  postCompletedSongPlay(gameplay) {
    const board = this.songLeaderboard;
    const { caloriesEstimate } = songActivity(gameplay.session, this.sessionInputKind, gameplay.scorePartitions?.[0], this.athleteWeightKg);
    this.submitSongPlay({ kind: "song_play", completed: true, input: this.sessionInputKind === "xr" ? activityXrInput(this.sessionXrMode) : "webcam",
      song: this.radioSlot?.song ?? board.song ?? `${board.provider}:${board.id}`,
      ...((board?.playlist || this.radioSlot) && caloriesEstimate !== undefined ? { calories: caloriesEstimate } : {}),
      durationSec: Math.round(gameplay.session.timelinePositionMs / 1000), score: { points: this.songAward.score } });
  }

  submitSongPlay(event, joinedAtMs = null) {
    const api = this.athleteApi;
    if (!api) return;
    try {
      if (event.completed && this.songAward?.awards) {
        event = { ...event, score: { ...event.score, ...this.songAward.awards } };
      }
      if (this.radioSlot) {
        // Fever seconds for a whole radio song (the station grade's Fever ring); partial joins send none.
        const share = joinedAtMs ? null : this.songFever?.shareSoFar(this.graph?.gameplay.getSnapshot().session.timelinePositionMs);
        // A whole song that rejoined after a pause was joined at its start: the server caps the played
        // time at the slot length past joinedAtSec, so the rejoin point would drop the time before it.
        const radio = radioSongPlay(Number.isFinite(share) && Number.isFinite(event.durationSec) ? { ...event, feverSec: Math.round(share * event.durationSec) } : event, this.radioSlot, this.stationFollow?.rejoinedAtMs === undefined ? joinedAtMs : null);
        if (!radio) return;
        this.lastAthletePlayEvent = radio;
        const pending = Promise.resolve(api.postPlay(radio)).catch((error) => console.warn("Athlete activity:", error instanceof Error ? error.message : String(error)));
        this.songPost = { id: this.radioSlot.song, pending };
        return;
      }
      const board = event.completed ? this.songLeaderboard : null;
      const ranked = board?.rankable && this.songAward?.songRankable;
      // z4vuv: every finished workout song carries its completion ID, so Personal counts it ranked or not.
      const finish = board ? Object.freeze({ ...event, song: board.song ?? `${board.provider}:${board.id}`,
        ...(board.playlist ? { playlist: board.playlist } : {}), context: board.context,
        partial: false, completionId: board.completionId ?? crypto.randomUUID(),
        ...(ranked ? { leaderboard: { id: board.id } } : {}) }) : event;
      // Workout history (bfbg.50): every song of a host run, finished or not, names its run and
      // playlist. completionId stays the per-song finish ID the song board dedupes on.
      const run = this.songLeaderboard, runPlaylist = run?.runPlaylist && !finish.playlist ? run.runPlaylist : null;
      // enm7: a catalog playlist song names its mode, served level (1-5, the last chart played) and chart source.
      const facts = runPlaylist && run.boardFacts ? songBoardFacts(run.boardFacts, this.graph?.gameplay.getSnapshot(), this.libraryView?.collections ?? []) : null;
      const submission = run?.runId || runPlaylist ? Object.freeze({ ...finish, ...(run?.runId ? { runId: run.runId } : {}),
        ...(runPlaylist ? { playlist: runPlaylist } : {}), ...(facts ? { board: facts } : {}) }) : finish;
      this.lastAthletePlayEvent = submission;
      const pending = Promise.resolve(api.postPlay(submission)).catch((error) => console.warn("Athlete activity:", error instanceof Error ? error.message : String(error)));
      // History also waits for stopped tracks and completed ones without a ranked score.
      const posted = board ?? this.songLeaderboard;
      if (posted) this.songPost = { id: posted.id, pending };
    } catch (error) { console.warn("Athlete activity:", error instanceof Error ? error.message : String(error)); }
  }

  /**
   * Attach the signed-in athlete's web-api client (null on sign-out). Counted Play songs are then posted
   * as song_play activity. `region` is web-api's `browserRegion` (or its value): the ISO country from
   * the browser locale, for community totals; no geolocation prompt.
   * @param {{postPlay:(event: Readonly<Record<string, unknown>>)=>Promise<unknown>} | null} api @param {{region?: string | (() => string | undefined)}} [options]
   */
  setAthleteApi(api, options = {}) {
    if (api !== null && (!api || typeof api.postPlay !== "function")) throw new TypeError("athlete_api_invalid");
    this.athleteApi = api; this.athleteRegion = options.region;
    if (api === null) this.athleteWeightKg = undefined;
    if (api === null) this.setAthleteDifficulty(null);
  }

  /** The signed-in athlete's own saved weight in kg, or undefined for the 70 kg default. It only
   * scales calorie estimates; the weight itself is never posted or logged. @param {number | undefined} kg */
  setAthleteWeight(kg) { this.athleteWeightKg = Number.isFinite(kg) ? kg : undefined; }

  /** A standalone playlist records private completion even when ranking is disabled.
   * runId/runPlaylist (workout history): the host run's ID and playlist, sent on every song_play of the
   * run, finished or not; they never replace the song finish's completionId or a standalone playlist.
   * boardFacts (enm7, catalog playlists): the played mode and chart source; with the served level they are sent as `board`.
   * @param {{id:string, provider?:string, context:string, rankable?:boolean, song?:string, playlist?:string, completionId?:string, runId?:string, runPlaylist?:string, boardFacts?:{mode?:string, provider?:string}}|null} board */
  setSongLeaderboard(board) {
    this.nextSongLeaderboard = board?.id ? { id: board.id, provider: board.provider ?? 'beatsaver', context: board.context, rankable: board.rankable !== false,
      song: board.song, playlist: board.playlist, completionId: board.completionId,
      ...(typeof board.runId === 'string' && board.runId ? { runId: board.runId } : {}),
      ...(typeof board.runPlaylist === 'string' && board.runPlaylist ? { runPlaylist: board.runPlaylist } : {}),
      ...(board.boardFacts ? { boardFacts: { mode: board.boardFacts.mode, provider: board.boardFacts.provider } } : {}) } : null;
  }

  /** Host playlist option for the next Play: 'auto' or 1..5 (Easy..ExpertPlus), returns effective value.
   * Manual difficulty is free; the optional paid field is ignored for compatibility.
   * An already-started song keeps its captured chart and rating-neutral classification.
   * @param {unknown} difficulty @param {{paid?: unknown}} [options]
   */
  setAthleteDifficulty(difficulty, options = {}) {
    this.athleteDifficulty = effectiveAthleteDifficulty(difficulty, options);
    return this.athleteDifficulty.mode === "fixed" ? difficultyLevels[this.athleteDifficulty.level] - 1 : "auto";
  }

  /** The results of the last finished Play song (null before one counts): the menu's results place reads this. */
  get athleteResult() { return this.lastAthleteResult; }

  /**
   * Developer view of the athlete score (slice 4b's dev overlay reads this): the four stored ratings and the
   * blended score, the level playing, the controller's decisions and each live chart switch.
   */
  /**
   * Athlete score dev mode (admin and dev accounts). The signed-in host calls `setDevMode(me.devMode)` with
   * `/v1/me`'s devMode on sign-in (false on sign-out). While on, Play shows a read-only overlay of the hidden
   * athlete-score numbers (DOM panel in 2D, world-space panel in VR). It never changes a rating or a level.
   * @param {boolean} enabled
   */
  setDevMode(enabled) {
    if (typeof enabled !== "boolean") throw new TypeError("dev_mode_invalid");
    this.devModeEnabled = enabled;
    if (!enabled) this.hideAthleteDevOverlay();
    else this.athleteDevOverlayAtMs = 0;
  }

  get devMode() { return this.devModeEnabled; }

  /** Dev mode overlay: only while dev mode is on and a Play run is underway (calibrating through paused). Refreshed at ~4 Hz; read only. */
  syncAthleteDevOverlay(graph, frameNow) {
    const session = graph.gameplay.getSnapshot().session;
    const show = this.devModeEnabled && this.sessionStartRequested && session?.purpose === "play" && !["idle", "stopped", "completed"].includes(session.state);
    const xrGameplay = this.xrPresentation && (session?.state === "countdown" || session?.state === "playing");
    if (!show || xrGameplay) { this.hideAthleteDevOverlay(); return; }
    // In VR the DOM is invisible to the athlete (and drawn over the emulated eye view): the world-space panel shows it instead.
    if (this.athleteDevOverlay) this.athleteDevOverlay.hidden = Boolean(this.xrPresentation);
    if (frameNow - this.athleteDevOverlayAtMs < 250 && this.athleteDevOverlay) return;
    this.athleteDevOverlayAtMs = frameNow;
    let lines;
    try { lines = athleteDevOverlayLines(this.athleteScoreDebug); } catch (error) { lines = ["DEV athlete score", `unavailable: ${error instanceof Error ? error.message : String(error)}`.slice(0, 72)]; }
    const key = lines.join("\n");
    if (!this.athleteDevOverlay) {
      const panel = document.createElement("div");
      panel.className = "athlete-dev-overlay"; panel.dataset.role = "athlete-dev-overlay"; panel.setAttribute("aria-hidden", "true");
      this.shadowRoot?.querySelector(".game")?.append(panel); this.athleteDevOverlay = panel; this.athleteDevOverlayKey = "";
    }
    if (key !== this.athleteDevOverlayKey) { this.athleteDevOverlayKey = key; this.athleteDevOverlay.textContent = key; }
    this.athleteDevOverlay.hidden = Boolean(this.xrPresentation);
    if (this.xrPresentation && typeof graph.renderer.setXrDevPanel === "function" && key !== this.xrDevPanelKey) { this.xrDevPanelKey = key; graph.renderer.setXrDevPanel({ lines }); }
  }

  hideAthleteDevOverlay() {
    if (this.athleteDevOverlay) { this.athleteDevOverlay.remove(); this.athleteDevOverlay = null; this.athleteDevOverlayKey = ""; }
    if (this.xrDevPanelKey) { this.xrDevPanelKey = ""; try { this.graph?.renderer.setXrDevPanel?.(null); } catch { /* renderer gone */ } }
  }

  get athleteScoreDebug() {
    const state = this.athleteRatingStore.load(), run = this.adaptiveRun ?? this.adaptiveLastRun;
    return Object.freeze({
      store: this.athleteRatingStore.kind ?? "custom", ratings: state.ratings, playSeconds: state.playSeconds, songsThisSession: state.songsThisSession,
      blended: blendedAthleteScore(state), active: Boolean(this.adaptiveRun), note: this.adaptiveNote ?? null,
      song: run ? run.snapshot() : null, lastResult: this.lastAthleteResult
    });
  }

  /** Slice 4: a signed-in athlete's ratings come from the account instead of sessionStorage. @param {import("./athlete-adaptive.js").AthleteRatingStore} store */
  setAthleteRatingStore(store) { if (!store || typeof store.load !== "function" || typeof store.save !== "function") throw new TypeError("athlete_rating_store_invalid"); this.athleteRatingStore = store; }

  exitVr() { return typeof this.graph?.renderer.endXrPresentation === "function" ? this.graph.renderer.endXrPresentation() : Promise.resolve(); }

  /**
   * Capture Data (Bead m5ix.17): record a VR run (camera-free VR Play, or a Visual Test started while
   * in VR) so it can be re-judged offline (scripts/replay-vr-capture.mjs). Starts right before requestStart.
   */
  beginXrCapture(graph, purpose, xrInput) {
    this.finishXrCapture();
    this.lastXrCapture = null;
    if (!xrInput && !(purpose === "visual_test" && this.xrPresentation)) return;
    // Opted-out athletes are not recorded (signed out: recorded for Download Data only, never uploaded).
    if (this.captureSink.settings.optedOut) return;
    try {
      const content = graph.content.getSnapshot(), variant = content.selectedVariant, lineage = content.lineage ?? null, session = graph.gameplay.getSnapshot().session;
      const recorder = createXrCaptureRecorder({ coordinator: graph.gameplay, onTerminal: () => { if (this.xrCapture === recorder) this.finishXrCapture(); }, header: {
        build: { version: appMetadata.packageVersion, buildStamp: appMetadata.buildStamp },
        map: { packageId: content.packageId ?? null, songName: content.song?.songName ?? content.song?.name ?? null, beatSaverMapId: lineage?.sourceId ?? null, beatSaverVersionHash: lineage?.sourceVersionHash ?? null, difficulty: lineage?.difficulty ?? variant?.difficulty ?? null, characteristic: variant?.characteristic ?? null, variantId: variant?.variantId ?? null, chartId: variant?.chartId ?? null, rulesetId: variant?.rulesetId ?? null, mode: variant?.mode ?? null },
        purpose, inputKind: xrInput ? "xr" : "camera",
        coordinator: { sessionId: session.sessionId, instanceId: this.instanceId },
        settings: { setup: this.activeSessionSetup ?? null, equipmentIdentity: this.equipmentConfigIdentity ?? null, hosted: Boolean(this.hostedVr) }
      } });
      this.xrCapture = recorder; this.xrCaptureSessionGeneration = this.sessionGeneration;
    } catch (error) { this.xrCapture = null; console.warn("Capture Data:", error instanceof Error ? error.message : String(error)); }
  }

  /** Stop recording. A finished Play run with judgements is queued for idle upload (signed in, not opted out). */
  finishXrCapture() {
    const recorder = this.xrCapture; if (!recorder) return;
    recorder.finish(); this.lastXrCapture = recorder; this.xrCapture = null;
    const meta = recorder.describe();
    if (meta.purpose !== "play" || meta.summary.judgements === 0) return;
    this.captureSink.enqueueWhenIdle(async () => ({ blob: await recorder.toBlob(), meta: { ...meta, input: "vr" } }));
  }

  /** A finished webcam Play run: its movement recording (Download Data format) is queued for idle upload. */
  queueWebcamCapture(graph) {
    const recorder = this.playMovementRecorder; if (!recorder || !this.captureSink?.eligible) return;
    const capture = buildAbJudgementCapture({ build: { version: appMetadata.packageVersion, buildStamp: appMetadata.buildStamp }, gameplay: graph.gameplay.getSnapshot(), content: graph.content.getSnapshot(), colliderSettings: this.activeSessionSetup ?? getGameSetupSnapshot() });
    if (capture.summary.totalJudgements === 0) return;
    const variant = graph.content.getSnapshot().selectedVariant, startedAt = this.playMovementStartedAtMs ?? null;
    const meta = { capturedAt: capture.capturedAt, purpose: "play", input: "webcam", map: { packageId: capture.song.id, songName: capture.song.name, beatSaverMapId: capture.song.sourceId, beatSaverVersionHash: capture.song.sourceVersionHash, difficulty: capture.song.difficulty, variantId: capture.song.variantId, chartId: capture.song.chartId, rulesetId: capture.song.rulesetId, mode: variant?.mode ?? null }, summary: capture.summary, durationSec: startedAt === null ? null : Math.max(0, (performance.now() - startedAt) / 1000) };
    // Copy the export into memory: the recorder's temporary files go when the next run starts.
    this.captureSink.enqueueWhenIdle(async () => { const { file } = await recorder.exportFile(capture); return { blob: new Blob([await file.arrayBuffer()], { type: "application/gzip" }), meta }; });
  }

  /** True while a run is in motion: capture uploads and serialization wait. */
  captureBusy() { const session = this.graph?.gameplay.getSnapshot().session; return Boolean(this.sessionStartRequested && session && ["playing", "countdown", "calibrating"].includes(session.state)); }

  /**
   * Capture Data account hook for sign-in: `game.setCaptureAccount({ apiBase, getAccessToken })` after
   * sign-in (null after sign-out). Reads GET /v1/me (capture: true|false) and resends queued uploads.
   * @param {{apiBase:string,getAccessToken:()=>Promise<string|null>|string|null}|null} account
   */
  setCaptureAccount(account) { return this.captureSink.setAccount(account); }

  /** Account-settings toggle: `{ optedOut, setOptedOut(bool) }` (persists locally; PUT /v1/me/prefs when signed in). */
  get captureSettings() { return this.captureSink.settings; }

  /** The current (or last finished) VR capture as a gzip Blob, or null. */
  async xrCaptureBlob() { const recorder = this.xrCapture ?? this.lastXrCapture ?? null; return recorder ? recorder.toBlob() : null; }

  /** Download the current (or last finished) VR capture as a file. */
  async downloadXrCapture() {
    const recorder = this.xrCapture ?? this.lastXrCapture ?? null; if (!recorder) return false;
    const blob = await recorder.toBlob(), meta = recorder.describe();
    const name = `aerobeat-vr-capture-${String(meta.map?.beatSaverMapId ?? meta.map?.packageId ?? "song").replace(/[^a-z0-9_-]+/giu, "_").slice(0, 40)}-${String(meta.map?.difficulty ?? "").replace(/[^a-z0-9_-]+/giu, "_")}-${meta.capturedAt.replace(/[:.]/gu, "-")}.abxc.gz`;
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = name; link.rel = "noopener";
    (this.shadowRoot ?? document.body).appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    return true;
  }

  /**
   * Visual Test production frame from live controller grips (slice 2): the same
   * {timestampMs,input,interaction,preview} shape as the pointer path, stamped
   * at the XR frame-callback time.
   */
  xrTestProductionFrame(graph, session, audioClock, frameNow) {
    const presentation = this.xrPresentation;
    const mode = this.equipmentModeForSession(session);
    const active = presentation && session?.purpose === "visual_test" && session?.state === "playing" && audioClock?.playing === true && mode !== null && this.equipmentConfigIdentity !== null && !this.menuOpen;
    if (!active) { this.xrEquipment = null; return null; }
    if (this.visualTestInteractionActivationMs === null) this.visualTestInteractionActivationMs = Number.isFinite(audioClock.positionMs) ? Number(audioClock.positionMs) : Number(audioClock.positionSeconds) * 1000;
    const timestampMs = Math.max(Number(frameNow), Number(session.timestampMs ?? 0), this.visualTestEvidenceTimestampMs + 0.001);
    const sourceIdentity = `xr-controller-source:${this.sessionGeneration}:${this.visualTestInteractionEpoch}`;
    const calibrationId = `xr-calibration:${this.sessionGeneration}:${this.visualTestInteractionEpoch}`;
    const frameCalibration = this.authoredXrCalibrationForFrame(mode, authoredFrameSongMs(session, audioClock));
    const frameOptions = { mode, grips: this.xrInputPoses(graph), head: graph.renderer.getXrViewerPose(), ...this.xrGloveFrameOptions(mode, frameCalibration), calibration: frameCalibration, identity: { frameSequence: this.visualTestEvidenceFrameSequence + 1, timestampMs, sourceIdentity, calibrationId }, configIdentity: this.equipmentConfigIdentity };
    const frame = xrEquipmentFrame(frameOptions);
    this.xrCapture?.recordXrFrame(frameOptions, frame, this.xrRawInput, audioClock, presentation.body);
    if (!frame) { this.xrEquipment = null; return null; }
    this.visualTestEvidenceTimestampMs = timestampMs; this.visualTestEvidenceFrameSequence += 1;
    this.xrEquipment = { frame, renderPoses: xrRenderEquipmentPoses(frame) };
    const interaction = Object.freeze({ schema:"aerobeat/visual_test_interaction", version:1, mode:"production_judgement", epoch:this.visualTestInteractionEpoch, activationTimelineMs:this.visualTestInteractionActivationMs });
    return Object.freeze({ timestampMs, input: frame.input, interaction, preview: null });
  }

  /** Haptic pulse on the hand that scored each new hit this frame. */
  pulseXrHits(graph, judgementsBefore, hazardOutcomesBefore = Infinity) {
    // 14zh3: same published snapshot source as the before-count, no per-frame copy.
    const judgements = graph.gameplay.getSnapshot().judgements;
    for (let index = judgementsBefore; index < judgements.length; index += 1) {
      const judgement = judgements[index];
      const event = Array.isArray(this.renderEventSource) ? this.renderEventSource.find((entry) => entry?.eventId === judgement.eventId) : null;
      pulseXrJudgement(graph.renderer, judgement, event);
    }
    // r9y3j: a short strong rumble on both hands for each new bomb touch.
    pulseXrBombContacts(graph.renderer, graph.gameplay.getSnapshot().hazardOutcomes, hazardOutcomesBefore);
  }

  /** ffqhu: light rumble on each hand while its caught knee ring follows its guide dots, using the knee
   * tuning's own rumble settings (strength, pulse, gap, range; range defaults to the strike's Closeness).
   * The dots use the renderer's own guide clock. Never judges. */
  pulseXrKneeGuide(graph) {
    const snapshot = graph.gameplay.getSnapshot();
    const last = this.xrKneeGuidePulseMs ?? { left: -Infinity, right: -Infinity };
    if (snapshot.session?.state !== "playing" || this.menuOpen) { this.xrKneeGuidePulseMs = last; return; }
    const tuning = this.kneeStrikeTuning ?? defaultKneeStrikeTuning, look = tuning.look, rumble = tuning.rumble ?? defaultKneeStrikeTuning.rumble;
    const events = Array.isArray(this.renderEventSource) ? this.renderEventSource : [];
    // Rumble range: its own setting, or the strike's Closeness when unset.
    const pathRadiusFor = (eventId) => rumble.range ?? Number(events.find((entry) => entry?.eventId === eventId)?.kneeHandSequence?.pathRadius ?? tuning.judge.pathRadius);
    const hands = kneeGuideHandsInRange(snapshot.kneeHandSequences, Number(snapshot.session.timelinePositionMs), (phases, nowMs) => kneeGuideProgress(phases, nowMs, look), pathRadiusFor);
    this.xrKneeGuidePulseMs = pulseXrKneeGuide(graph.renderer, hands, performance.now(), last, { intensity: rumble.strength, durationMs: rumble.pulseMs, everyMs: rumble.gapMs });
  }

  /** While the finished scene is kept, its sabers or gloves still follow the hands. Nothing is scored. */
  followKeptEquipment(graph, presentation) {
    if (!presentation.mode || !this.equipmentConfigIdentity) return;
    const calibration = presentation.frameCalibration ?? presentation.calibration, grips = this.xrInputPoses(graph), head = graph.renderer.getXrViewerPose?.();
    const frame = head && xrEquipmentFrame({ mode: presentation.mode, grips, head, activeHand: activeWorkoutHand(graph.content.getSnapshot().selectedVariant?.modifierIds ?? []), depth: true,
      ...this.xrGloveFrameOptions(presentation.mode, calibration), calibration, configIdentity: this.equipmentConfigIdentity,
      identity: { frameSequence: this.visualTestEvidenceFrameSequence + 1, timestampMs: Math.max(performance.now(), this.visualTestEvidenceTimestampMs + 0.001), sourceIdentity: "xr-kept-scene", calibrationId: "xr-kept-scene" } });
    if (frame) graph.renderer.renderGameplayEquipment(xrRenderEquipmentPoses(frame), { grid: GAMEPLAY_CURSOR_GRID });
  }

  /** One display frame per XRFrame (frame-callback time, never predictedDisplayTime). */
  runXrFrame(graph, presentation) {
    if (this.xrPresentation !== presentation || !this.isCurrent(presentation.generation, graph)) return;
    if (this.hostedVr?.preparing) { if (graph.renderer.hosted?.sceneKept) this.followKeptEquipment(graph, presentation); return; }
    if (!presentation.recentred) {
      const head = graph.renderer.getXrViewerPose?.();
      if (head) { presentation.body = xrCalibrationFromHead(head); presentation.calibration = xrModeCalibration(presentation.body, presentation.mode); presentation.recentred = true; graph.renderer.setXrRig(xrRendererRig(presentation.calibration)); }
    }
    // Flow and Boxing use different VR geometry (Beat Saber lanes vs calibrated punch reach).
    const frameMode = this.equipmentModeForSession(graph.gameplay.getSnapshot().session);
    if (frameMode !== presentation.mode) { presentation.mode = frameMode; presentation.calibration = xrModeCalibration(presentation.body, frameMode); graph.renderer.setXrRig(xrRendererRig(presentation.calibration)); }
    this.pollXrButtons(graph, presentation);
    this.updateHostedCompletion(graph);
    // Comfort: a handoff from the VR menu arrives in black and fades in over 600 ms.
    if (presentation.fadeInFromMs !== null && typeof graph.renderer.setXrFade === "function") {
      const now = performance.now(); if (presentation.fadeInFromMs < 0) presentation.fadeInFromMs = now;
      const alpha = 1 - (now - presentation.fadeInFromMs) / 600; graph.renderer.setXrFade(Math.max(0, alpha)); if (alpha <= 0) presentation.fadeInFromMs = null;
    }
    if (this.frameTimer !== 0) this.runDisplayFrame(graph); else { this.observeEnvironmentLoad(graph); this.renderGameplay(graph, this.currentEquipmentPoses); }
    this.syncXrHud(graph);
    this.syncAthleteDevOverlay(graph, performance.now());
  }

  /** Controllers first, tracked hands where no controller is held (slice 5). */
  /** VR glove collider follows the visible glove: its size (renderer xrGloveMetresPerModelUnit) and, with a held controller, the fist centred on the grip (5ovqk). The resolved scale is passed explicitly so captures record it. @param {"flow"|"boxing"} mode @param {Readonly<import("./xr-equipment-source.js").XrCalibration>} calibration */
  xrGloveFrameOptions(mode, calibration) { return { ...(mode === "boxing" ? { scale: xrGloveScale(calibration, xrGloveMetresPerModelUnit()) } : {}), controllers: { left: this.xrHandSources?.left === "controller", right: this.xrHandSources?.right === "controller" } }; }
  xrInputPoses(graph) {
    const grips = graph.renderer.getXrGripPoses(), hands = typeof graph.renderer.getXrHandPoses === "function" ? graph.renderer.getXrHandPoses() : null;
    const merged = xrMergeHandInput(grips, hands);
    this.xrHandSources = merged.sources; this.xrRawInput = { grips, hands };
    return { left: merged.left, right: merged.right };
  }

  /** Play uses explicit UI for pause and exit; keep raw shortcuts in Visual Test only. */
  pollXrButtons(graph, presentation) {
    const buttons = graph.renderer.getXrButtons?.(); if (!buttons) return;
    const session = graph.gameplay.getSnapshot().session, now = performance.now();
    const visualTest = session.purpose === "visual_test";
    const pause = visualTest && Boolean(buttons.left?.secondary || buttons.right?.secondary);
    const menu = visualTest && Boolean(buttons.left?.menu || buttons.right?.menu);
    const resume = Boolean(buttons.left?.primary || buttons.right?.primary);
    if (menu) { presentation.menuSinceMs ??= now; if (now - presentation.menuSinceMs >= 1000 && !presentation.exiting) { presentation.exiting = true; setTimeout(() => void this.exitVr(), 0); } } else presentation.menuSinceMs = null;
    // Thumbstick press on the pause panel: recalibrate (stand upright; Play asks for a fresh T-pose).
    const stick = Boolean(buttons.left?.stick || buttons.right?.stick);
    if (stick && !presentation.stickPressed && session.state === "paused_manual") {
      if (this.sessionInputKind === "xr" && session.purpose === "play") { presentation.recalibrate = true; void this.resume().catch((error) => this.handleError(error)); }
      else presentation.recentred = false;
    }
    presentation.stickPressed = stick;
    if (pause && !presentation.pausePressed && session.state === "paused_manual" && !presentation.exiting) { presentation.exiting = true; setTimeout(() => void (this.hostedVr ? this.endHostedPlay("menu") : this.exitVr()), 0); }
    if (pause && !presentation.pausePressed && (session.state === "playing" || session.state === "countdown") && this.vrEligible()) void this.pause("xr_controller").catch((error) => this.handleError(error));
    if (resume && !presentation.resumePressed && session.state === "paused_manual" && this.vrEligible()) void this.resume().catch((error) => this.handleError(error));
    presentation.pausePressed = pause; presentation.resumePressed = resume;
  }

  /** The in-world HUD: DOM is invisible in immersive VR. */
  syncXrHud(graph) {
    if (typeof graph.renderer.setXrHud !== "function") return;
    const gameplay = graph.gameplay.getSnapshot(), session = gameplay.session, partition = Array.isArray(gameplay.scorePartitions) ? gameplay.scorePartitions[0] : null;
    const score = `Score ${partition?.score ?? 0}`, combo = Number(partition?.combo ?? 0);
    /** @type {{lines:string[],emphasis?:"normal"|"countdown"}|null} */
    let hud = null;
    const continuation = this.hostedCountdownFeedback(graph, session);
    if (this.xrLoadingLabel && !continuation) hud = { lines: ["Loading song", this.xrLoadingLabel] };
    else if (session.purpose === "play" && this.sessionInputKind === "xr" && this.sessionStartRequested) {
      if (this.radioSlot && this.radioCountIdle(gameplay)) hud = null;
      else if (session.state === "calibrating" || session.state === "paused_tracking") hud = { lines: [session.state === "paused_tracking" ? "Controllers lost" : "Get ready", "Hold a T-pose: arms out to the sides"] };
      else if (session.state === "countdown") {
        const result = continuation ? ["Song complete", `Score ${continuation.score}`] : [];
        if (!this.signCountdown) hud = { lines: [String(gameplay.countdown?.value ?? ""), ...result], emphasis: "countdown" };
        else if (result.length) hud = { lines: result };
      }
      else if (session.state === "paused_manual") hud = { lines: ["Paused  " + score, "A / X: resume", "Stick click: recalibrate"] };
      else if (session.state === "completed") hud = { lines: ["Song complete", score] };
      else if (session.state === "playing") hud = { lines: [score, `Combo ${combo} ${comboMultiplierLabel(combo)}`] };
    } else if (session.purpose === "visual_test" && this.sessionStartRequested) hud = session.state === "paused_manual" ? { lines: [`Paused  Test  ${score}`, "A / X: resume", "Stick click: recenter", "B / Y: exit VR"] } : { lines: [`Test  ${score}`] };
    if ((this.hostedVr || this.hostedFlat) && this.hostedXrHudVisible === false) hud = null;
    // xrHudKey holds what the renderer last got; "" (never sent) differs even from null.
    const last = this.xrHudKey;
    const same = last === hud || Boolean(last && hud) && last.emphasis === hud.emphasis && last.lines.length === hud.lines.length &&
      last.lines.every((line, i) => line === hud.lines[i]);
    if (!same) { this.xrHudKey = hud; graph.renderer.setXrHud(hud); }
  }

  /**
   * Camera-free Play can start from live tracking without a measured profile when hosted.
   * Standalone entry, explicit recalibration and standalone sustained tracking
   * loss still require a held pose.
   */
  xrPlayFrame(graph, session, frameNow, audioClock = null) {
    const presentation = this.xrPresentation, mode = this.equipmentModeForSession(session);
    if (!presentation || mode === null || this.equipmentConfigIdentity === null || this.menuOpen) { this.xrEquipment = null; return null; }
    const grips = this.xrInputPoses(graph), head = graph.renderer.getXrViewerPose();
    const modifiers = graph.content.getSnapshot().selectedVariant?.modifierIds ?? [];
    const activeHand = activeWorkoutHand(modifiers), seated = modifiers.includes("seated");
    const sourceIdentity = `xr-play-source:${this.sessionGeneration}`;
    const empty = Object.freeze([]);
    if (presentation.recalibrate) {
      presentation.recalibrate = false; presentation.hostedStart = false; presentation.keptCalibration = false;
      if (presentation.playCalibrationId !== null) { const lost = presentation.playCalibrationId; presentation.playCalibrationId = null; presentation.tposeSinceMs = null; this.xrEquipment = null; return { input: Object.freeze({ sourceIdentity, calibration: Object.freeze({ calibrationId: lost, readiness: "paused_tracking" }), tracking: Object.freeze({ gameplayPaused: true, freshCalibrationRequired: true }), countdownFrozen: false, latestEvidence: null, straightQualifications: empty }) }; } }
    // Next song in the same hosted session (m5ix.20): the previous song's T-pose is the calibration.
    if (presentation.bodyMetricsProfile && (presentation.bodyMetricsHand !== activeHand || presentation.bodyMetricsSeated !== seated)) { presentation.keptCalibration = false; presentation.bodyMetricsProfile = null; }
    const restoredBody = presentation.keptCalibration && presentation.bodyMetricsProfile ? restoreXrBodyMetrics(presentation.bodyMetricsProfile, { head, grips, activeHand }) : null;
    const canRestore = presentation.keptCalibration && (!presentation.bodyMetricsProfile || restoredBody);
    // xrInputPoses already rejects invalid controller/hand poses. Wait for the
    // required live inputs, not a particular arm position, on hosted entry only.
    const tracked = head && (activeHand ? grips[activeHand] : grips.left && grips.right);
    if (presentation.playCalibrationId === null && (presentation.hostedStart ? tracked : canRestore)) {
      presentation.hostedStart = false;
      presentation.estimatedBody = !canRestore;
      if (!canRestore) {
        presentation.body = xrCalibrationFromHead(head);
        presentation.bodyMetricsProfile = null;
        this.hostedVrCalibration = null;
      } else if (restoredBody) presentation.body = restoredBody.calibration;
      presentation.recentred = true;
      presentation.keptCalibration = false; presentation.mode = mode; presentation.calibration = xrModeCalibration(presentation.body, mode); presentation.playCalibrationSeq += 1; presentation.tposeSinceMs = null; presentation.lostSinceMs = null;
      presentation.playCalibrationId = presentation.rejoinCalibrationId ?? `xr-play-calibration:${this.sessionGeneration}:${presentation.playCalibrationSeq}`; presentation.rejoinCalibrationId = null;
      if (canRestore) console.info(`[aerobeat] VR calibration restored from saved proportions; ${mode}`);
      graph.renderer.setXrRig(xrRendererRig(presentation.calibration));
    }
    if (presentation.playCalibrationId === null && !presentation.hostedStart) {
      const tposeBody = xrTposeCalibration(grips, head, { activeHand, seated }), tpose = tposeBody && xrModeCalibration(tposeBody, mode);
      if (!tpose) presentation.tposeSinceMs = null;
      else if (presentation.tposeSinceMs === null) presentation.tposeSinceMs = frameNow;
      else if (frameNow - presentation.tposeSinceMs >= XR_TPOSE_HOLD_MS) {
        presentation.estimatedBody = false;
        console.info(`[aerobeat] VR calibration measured from the current held pose; ${mode}`);
        presentation.body = /** @type {NonNullable<typeof tposeBody>} */ (tposeBody); presentation.mode = mode; presentation.calibration = tpose; presentation.recentred = true; presentation.playCalibrationSeq += 1; presentation.tposeSinceMs = null; presentation.lostSinceMs = null;
        presentation.playCalibrationId = `xr-play-calibration:${this.sessionGeneration}:${presentation.playCalibrationSeq}`;
        presentation.bodyMetricsProfile = null; presentation.replaceBody = false; presentation.spaceReset = false;
        presentation.measuredProfile = captureXrBodyMetrics({ committed: true, calibrationId: presentation.playCalibrationId, calibration: presentation.body, head, grips, activeHand, seated });
        graph.renderer.setXrRig(xrRendererRig(tpose));
      }
    }
    // y3oqh: after the headset was off, left or recentred, the old place no longer means anything. Resume
    // puts the same body where the athlete now stands; never mid-swing, and not while the menu is still up.
    if (presentation.replaceBody && presentation.playCalibrationId !== null && tracked && ["calibrating", "countdown", "paused_tracking"].includes(session.state)) {
      const prepared = this.authoredTransitionsForContent();
      const headingDegrees = prepared ? authoredTransitionStateAt(prepared.timeline, authoredFrameSongMs(session, audioClock)).headingDegrees : 0;
      const profile = presentation.bodyMetricsProfile ?? presentation.measuredProfile ?? null;
      if (profile) presentation.estimatedBody = false; // Measured proportions: the next song keeps this body.
      presentation.body = placeXrBody(profile, presentation.body, { head, grips, activeHand, headingDegrees });
      presentation.mode = mode; presentation.calibration = xrModeCalibration(presentation.body, mode); presentation.replaceBody = false; presentation.spaceReset = false;
      graph.renderer.setXrRig(xrRendererRig(presentation.calibration));
    }
    const timestampMs = Math.max(Number(frameNow), Number(session.timestampMs ?? 0), this.visualTestEvidenceTimestampMs + 0.001);
    const frameCalibration = presentation.frameCalibration = this.authoredXrCalibrationForFrame(mode, authoredFrameSongMs(session, audioClock));
    const frameOptions = { mode, grips, head, activeHand, depth: true, ...this.xrGloveFrameOptions(mode, frameCalibration), calibration: frameCalibration, identity: { frameSequence: this.visualTestEvidenceFrameSequence + 1, timestampMs, sourceIdentity, calibrationId: presentation.playCalibrationId ?? "xr-play-uncalibrated" }, configIdentity: this.equipmentConfigIdentity };
    const frame = xrEquipmentFrame(frameOptions);
    this.xrCapture?.recordXrFrame(frameOptions, frame, this.xrRawInput, audioClock, presentation.body);
    if (presentation.playCalibrationId === null) {
      this.xrEquipment = frame ? { frame, renderPoses: xrRenderEquipmentPoses(frame), scored: false } : null;
      return { input: Object.freeze({ sourceIdentity, calibration: Object.freeze({ calibrationId: null, readiness: "calibration_required" }), tracking: Object.freeze({ gameplayPaused: false, freshCalibrationRequired: true }), countdownFrozen: false, latestEvidence: null, straightQualifications: empty }) };
    }
    if (!frame) {
      // yx7sj: a held song needs no controllers (asleep, headset off, system menu): keep its calibration.
      if (session.state === "paused_manual") {
        presentation.lostSinceMs = null;
        return { input: null };
      }
      if (presentation.lostSinceMs === null) presentation.lostSinceMs = frameNow;
      if (frameNow - presentation.lostSinceMs < XR_LOSS_PAUSE_MS) return { input: null };
      const lostCalibrationId = presentation.playCalibrationId;
      // yx7sj: hosted play waits for the controllers and then counts back in by itself. Standalone asks for a new T-pose.
      if (!this.hostedVr) { presentation.playCalibrationId = null; presentation.lostSinceMs = null; }
      this.xrEquipment = null;
      return { input: Object.freeze({ sourceIdentity, calibration: Object.freeze({ calibrationId: lostCalibrationId, readiness: "paused_tracking" }), tracking: Object.freeze({ gameplayPaused: true, freshCalibrationRequired: true }), countdownFrozen: false, latestEvidence: null, straightQualifications: empty }) };
    }
    presentation.lostSinceMs = null;
    this.visualTestEvidenceTimestampMs = timestampMs; this.visualTestEvidenceFrameSequence += 1;
    this.xrEquipment = { frame, renderPoses: xrRenderEquipmentPoses(frame), scored: true };
    return { input: frame.input };
  }

  stopFrameLoop() {
    if (this.webcamPlayCaptureGeneration != null && !this.bodyCalibration?.running) this.setWebcamCalibrationCaptureEnabled(false);
    this.stopPrivatePlayEquipmentCounts(); this.stopFpsCounter(); const loop = this.frameLoop; this.frameLoop = null; this.frameTimer = 0; loop?.stop();if(typeof this.graph?.renderer?.resetProductionCameraParallax==="function")this.graph.renderer.resetProductionCameraParallax(); }

  /** Quiesce a completed run exactly once without mutating terminal gameplay truth. */
  reconcileTerminalServices(graph = this.graph) {
    if (!graph || !this.isCurrent(this.connectedGeneration, graph) || graph.gameplay.getSnapshot().session.state !== "completed") return this.terminalServiceTail;
    const sessionGeneration = this.sessionGeneration;
    if (this.terminalReconciledSessionGeneration === sessionGeneration) return this.terminalServiceTail;
    this.terminalReconciledSessionGeneration = sessionGeneration;
    const connectionGeneration = this.connectedGeneration; const participant = this.leaseParticipant;
    this.resetTestEquipmentAuthoringState({ render:false });
    this.stopFrameLoop(); this.detachPrivateCameraPresentation(); graph.video.pause(this.videoElement());
    const stationTail = this.radioSlot ? this.audioSyncTail : null;
    this.terminalServiceTail = (async () => {
      if (graph.audio.getStatus().state === "playing") await graph.audio.pause();
      await graph.cv.stop();
      await aeroGameMediaLeaseCoordinator.release(participant);
      if (!this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) return;
      // Lease release invalidated the outgoing station's audio. A native wait
      // can remain pending after a cut; never carry it into the next song.
      if (stationTail && this.audioSyncTail === stationTail) {
        this.audioSyncTail = Promise.resolve();
        this.audioSyncPending = false;
      }
      graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      this.activeCvSource = null; this.syncContentPlayback(); this.syncCameraPresentation(); this.renderPresenters(); this.publish("session_changed");
    })().catch((error) => { if (this.isSessionCurrent(sessionGeneration, connectionGeneration, graph)) this.handleError(error); });
    return this.terminalServiceTail;
  }

  /** Resource quiescence must not invent a workout from the native empty Play state. */
  shouldPauseLifecycleSession(graph = this.graph) {
    if (this.sessionStartRequested || this.pendingSessionAction || this.menuStarting || this.pendingLibrarySelection) return true;
    const session = graph.gameplay.getSnapshot().session;
    if (session.state !== "idle" || session.purpose !== "play" || session.packageId !== null
      || session.chartId !== null || session.rulesetId !== null || session.recipeId !== null) return true;
    const content = graph.content.getSnapshot();
    return content.state !== "idle" || content.packageId !== null;
  }

  async applyVisibility() {
    if (!this.graph) return;
    const generation = this.connectedGeneration; const visibilityGeneration = ++this.visibilityGeneration; const graph = this.graph; const hidden = document.hidden;
    graph.video.setDocumentHidden(hidden);
    await graph.audio.setDocumentHidden(hidden);
    if (!this.isCurrent(generation, graph) || visibilityGeneration !== this.visibilityGeneration) return;
    if (!hidden) this.observeEnvironmentLoad(graph, this.environmentLoadNeedsReconcile);
    if (this.bodyTracking) {
      const tracking = this.bodyTracking;
      if (hidden) {
        tracking.cvReady = false; tracking.cvTask = null;
        if (!tracking.cameraReady) tracking.abort.abort();
        await graph.cv.stop();
      } else {
        if (tracking.cameraReady && this.isBodyTrackingCurrent(tracking)) await graph.video.play(tracking.video);
        if (this.bodyTracking === tracking && this.isCurrent(generation, graph)) void this.prepareBodyTracking();
      }
      // Visibility must not use attachRetainedCamera/startFrameLoop here:
      // those are calibration/gameplay owners, not this informational observer.
      if (!this.isCurrent(generation, graph) || visibilityGeneration !== this.visibilityGeneration) return;
      this.measureContainer(); this.publish("session_changed"); return;
    }
    if (this.recordedTestPlayback) {
      if (hidden) await this.pauseRecordedTest(graph);
      this.renderVisualTestTransport(); this.renderRecordedTestControls(); return;
    }
    if (hidden) {
      // Hiding the tab pauses the session to release gameplay resources cleanly.
      // This is resource management, NOT tab-detection of resume: on return we do
      // NOT auto-resume (no 3-2-1 countdown) — the athlete controls when to resume.
      this.stopPreview();
      this.stopFrameLoop(); await graph.cv.stop();
      if (!this.isCurrent(generation, graph) || visibilityGeneration !== this.visibilityGeneration) return;
      try { if (this.shouldPauseLifecycleSession(graph)) { graph.gameplay.pause(Math.max(performance.now(), graph.gameplay.getSnapshot().session.timestampMs), "document_hidden"); if (graph.gameplay.getSnapshot().session.state === "paused_manual") this.synchronizePausedClock(graph); } } catch { /* unconfigured */ }
    } else if (aeroGameMediaLeaseCoordinator.snapshot().ownerInstanceId === this.instanceId) {
      graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      const visualTest = graph.gameplay.getSnapshot().session.purpose === "visual_test";
      if (!visualTest && graph.video.getRetainedCameraStream()) { this.attachRetainedCamera(); await graph.video.play(this.videoElement()); }
      if (!this.isCurrent(generation, graph) || visibilityGeneration !== this.visibilityGeneration) return;
      if (!visualTest) await this.startCv();
      if (!this.isCurrent(generation, graph) || visibilityGeneration !== this.visibilityGeneration) return;
      // No gameplay resume on visibility return: the session state is whatever the
      // athlete left it in. syncAudioForGameplay restarts audio for a "playing"
      // session and startFrameLoop keeps rendering; a paused session stays paused.
      this.syncAudioForGameplay(); this.startFrameLoop();
    }
    this.syncContentPlayback(); this.measureContainer(); this.publish("session_changed");
  }

  measureContainer() {
    if (!this.isConnected) return;
    const style = getComputedStyle(this); const horizontalPadding = cssPixels(style.paddingLeft) + cssPixels(style.paddingRight); const verticalPadding = cssPixels(style.paddingTop) + cssPixels(style.paddingBottom);
    const width = Math.max(0, this.clientWidth - horizontalPadding); const height = Math.max(0, this.clientHeight - verticalPadding); const dpr = currentDpr();
    this.container = containerSnapshot(width, height, dpr, !document.hidden, document.fullscreenElement === this);
    this.graph?.renderer.resize({ widthCssPx: width, heightCssPx: height, devicePixelRatio: dpr, renderScale: this.desiredGameSetup.renderScale });
    this.hostedFlat?.portraitCamera?.update(!this.xrPresentation && !this.hostedFlat.preparing && !this.hostedPlayEnding);
    this.renderPresenters();
  }

  /**
   * VR Boxing (m5ix.26): no approach bounce. The flat-screen bounce lifts each target up to 0.4 WU (6-15 cm in VR)
   * above the height it is judged at while the athlete aims; in VR targets fly straight in at their judged height.
   * No Hop extends this to other VR and webcam workouts. Only approach bounce changes;
   * sky entry, judging and target timing are untouched. Restore authored motion otherwise.
   * @param {ReturnType<typeof createAeroGameServiceGraph>} graph
   */
  syncXrBoxingPresentationConfig(graph) {
    if (typeof graph?.renderer?.setTestPresentationConfig !== "function") return;
    const vrBoxing = Boolean(this.xrPresentation) && !this.recordedTestPlayback && rendererPresentationForVariant(graph.content.getSnapshot().selectedVariant) === "boxing_collider";
    const authored = this.testPresentationConfig;
    const noHop = vrBoxing || (!this.recordedTestPlayback && this.workoutModifiers?.noHop === true);
    const bounce = noHop ? 0 : authored.bounceHeightWorldUnits;
    let wanted = authored;
    if (bounce !== authored.bounceHeightWorldUnits) {
      if (this.motionSource !== authored || this.motionConfig?.bounceHeightWorldUnits !== bounce) {
        this.motionConfig = createTestPresentationConfig(authored.bounceLeadBeats, bounce, authored.bounceApexFraction,
          authored.bounceRiseEasing, authored.bounceFallEasing, authored.normalSpawnDistanceWorldUnits,
          authored.skyMode, authored.skyPreludeHeightWorldUnits, authored.skyPreludeDurationMs,
          authored.skyPreludeEasing, authored.boxingLaneSeparationWorldUnits);
        this.motionSource = authored;
      }
      wanted = this.motionConfig;
    }
    // Compare with the renderer's own config: other paths (connect, the authoring panel) also set it.
    if (graph.renderer.testPresentationConfig !== wanted) graph.renderer.setTestPresentationConfig(wanted);
  }

  /** Calibrated anchor and live family offsets share the effective run's authored row reach. */
  boxingHeightTuning(graph=this.graph) {
    const setup=this.recordedTestPlayback ? this.recordedTestFrame?.binding.renderSetup ?? this.recordedTestPrepared.bindings[0].renderSetup : this.activeSessionSetup ?? this.desiredGameSetup;
    const rowReach={topRowReachWU:setup.topRowReachWU,bottomRowReachWU:setup.bottomRowReachWU};
    // VR (Play and Test in VR): the headset calibration puts judge Y = 1 at the athlete's shoulders; Boxing
    // targets sit at the upper chest below it (m5ix.26). Judge, renderer and aftermath share this anchor and row pair.
    if(this.xrPresentation&&!this.recordedTestPlayback)return {shoulderWorldY:xrBoxingTargetWorldY(this.xrPresentation.calibration),offsets:this.desiredGameSetup.boxingHeightOffsets,rowReach};
    const captured=this.recordedTestPlayback ? this.recordedTestFrame?.input?.calibratedShoulderWorldY ?? this.recordedTestFrame?.calibrationModel?.calibratedShoulderWorldY : graph?.input.getSnapshot().calibratedShoulderWorldY;
    return {shoulderWorldY:typeof captured==="number"&&Number.isFinite(captured)?captured:1,offsets:(this.recordedTestPlayback ? setup : this.desiredGameSetup)?.boxingHeightOffsets ?? this.desiredGameSetup.boxingHeightOffsets,rowReach};
  }

  /** Upper-body knee actions use committed arm calibration and measured wrists, never legs. */
  syncKneeCalibrationRequirement(graph=this.graph) {
    if (!graph) return;
    const modifiers = graph.content.getSnapshot().selectedVariant?.modifierIds ?? [];
    if (typeof graph.input.setActiveHand === "function") graph.input.setActiveHand(activeWorkoutHand(modifiers));
    if (typeof graph.input.setKneeVisibilityRequired === "function") graph.input.setKneeVisibilityRequired(false);
  }

  applyGameSetup(graph=this.graph,setup=this.desiredGameSetup) {
    if(!graph)return;
    if(typeof graph.renderer.setGameplayVisualExperimentConfig==="function")graph.renderer.setGameplayVisualExperimentConfig(rendererGameplayVisualConfig(setup));
    if(typeof graph.renderer.setVisualScales==="function")graph.renderer.setVisualScales(rendererVisualScales(setup));
    this.lastAppliedScaleId=rendererVisualScalesId(setup);
    this.renderSpawnDistanceWorldUnits=null;
  }

  /** @param {import("./game-setup-coordinator.js").AeroGameSetupSnapshot} setup */
  renderGuidanceModeFrame(setup) {
    // er3m: push the live guidance band mode into the next renderer frame immediately.
    if (this.graph && typeof this.graph.renderer.renderGameplayScene === "function") {
      const frame = this.rendererFrame();
      frame.guidanceBandMode = setup.guidanceBandMode;
      // A guidance-only redraw still needs an explicit absent equipment argument:
      // omitting it makes the renderer stage `undefined.length` during setup sync.
      void this.graph.renderer.renderGameplayScene(frame, null, null, null, null);
    }
  }

  /** Keep the continuous authored glass visible down to a portrait screen's bottom. */
  visualTrackExtensionWorldUnits(configured,presentation) {
    const renderer=this.graph?.renderer,camera=renderer?.cameraEntity?.camera;
    // Renderer applies this camera only after building its scene model. Project
    // against that same pending pose now so the very first portrait frame fills.
    if(camera&&renderer?.debugEnabled)renderer.applyDebugPose();
    else if(camera&&renderer){renderer.activeGameplayCameraMode=presentation;renderer.applyProductionCameraPose();}
    const widthCssPx=Number(renderer?.widthCssPx),heightCssPx=Number(renderer?.heightCssPx);
    if (this.hostedFlat && !this.xrPresentation && heightCssPx > widthCssPx) {
      // Meet the near platform rim instead of extending glass across the athlete.
      const mode = presentation === "flow" ? "flow" : "boxing";
      // A tuned portrait camera (camTune) may move in Z; its applied pose is the renderer's.
      const cameraZ = renderer.gameplayCameraPoses?.[mode]?.position?.z ?? this.cameraPoses[mode].position.z;
      return Math.max(0, cameraZ - 1.30 / flatLaneCalibrations[mode].cellMetres);
    }
    const cameraZ=Number(renderer?.cameraEntity?.getPosition()?.z),nearClip=Number(camera?.nearClip);
    if(!camera||!Number.isFinite(widthCssPx)||!Number.isFinite(heightCssPx)||widthCssPx<=0||heightCssPx<=0||!Number.isFinite(cameraZ)||!Number.isFinite(nearClip))return configured;
    return effectivePortraitTrackExtensionWorldUnits(configured,{widthCssPx,heightCssPx,cameraZ,nearClip,projectNearEdgeY:(z)=>camera.worldToScreen({x:0,y:gameplayWorldGrid.floorY-.08,z}).y});
  }

  rendererFrame(prospectiveSongMs = null) {
    const contentService=this.graph.content,baseContent = contentService.getSnapshot(); const gameplay = this.graph.gameplay.getSnapshot(); const session = gameplay.session;
    const nowMs = Number(prospectiveSongMs ?? session.timelinePositionMs ?? 0), authored = this.authoredTransitionsForContent();
    const prepared = this.preparedKneeForContent(baseContent);
    const content = authored ? authoredContentAt(authored, nowMs) : prepared?.bound ?? prepared?.canonical ?? baseContent;
    this.syncAuthoredTransitionPresentation(authored);
    const selected = content.selectedVariant; const runSetup=this.activeSessionSetup??this.desiredGameSetup;const setup={...runSetup,boxingHeightOffsets:this.desiredGameSetup.boxingHeightOffsets,obstaclesEnabled:this.desiredGameSetup.obstaclesEnabled,guidanceBandMode:this.desiredGameSetup.guidanceBandMode,showGameplayGrid:this.desiredGameSetup.showGameplayGrid,noteScalePercent:this.desiredGameSetup.noteScalePercent,obstacleScalePercent:this.desiredGameSetup.obstacleScalePercent,bombScalePercent:selected?.rulesetId===gameplayRulesetIds.flow?runSetup.bombScalePercent:this.desiredGameSetup.bombScalePercent,markerScalePercent:this.desiredGameSetup.markerScalePercent,noseMarkerVisible:this.desiredGameSetup.noseMarkerVisible,noseMarkerScale:this.desiredGameSetup.noseMarkerScale,trackExtensionWorldUnits:this.desiredGameSetup.trackExtensionWorldUnits};
    if (this.recordedTestPlayback) Object.assign(setup, this.recordedTestFrame?.binding.renderSetup ?? this.recordedTestPrepared.bindings[0].renderSetup);
    const presentation = rendererPresentationForVariant(selected),heightTuning=this.boxingHeightTuning(this.graph),timingWindowMs=selected?.rulesetId===gameplayRulesetIds.flow||presentation==="boxing_collider"?setup.timingWindowMs:prototypeJudgementDefaults.timingWindowAfterMs;
    const trackExtensionWorldUnits=this.visualTrackExtensionWorldUnits(setup.trackExtensionWorldUnits,presentation);
    const spawnChoice = session.purpose === 'play' && !this.recordedTestPlayback ? this.workoutModifiers?.earlySpawn : 'off';
    const earlySpawn = spawnChoice === 'half' || spawnChoice === 'full';
    // The sign sits at the lane's far end, at the same real distance in VR and on desktop.
    // Leave one unit for icon depth where the sky approach joins the lane.
    const laneFar = this.graph.renderer?.currentLaneFarWorldUnits?.() ?? null;
    const normalDistance = selectedNormalSpawnDistanceWorldUnits(/** @type {Record<PropertyKey,unknown>} */(contentService),content,setup);
    const spawnDistanceWorldUnits = earlySpawn
      ? earlySpawnDistance(spawnChoice, normalDistance ?? this.testPresentationConfig.normalSpawnDistanceWorldUnits, laneFar ?? 72 - trackExtensionWorldUnits)
      : normalDistance;
    const renderProjection=/** @type {Record<PropertyKey,unknown>} */(contentService)[INTERNAL_CONTENT_RENDER_PROJECTION];
    const projected=authored?authoredRenderEventsAt(authored,nowMs):prepared?content.resolvedEvents:typeof renderProjection==="function"?renderProjection.call(contentService):null;
    const events = Array.isArray(projected)?projected:Array.isArray(content.resolvedEvents) ? content.resolvedEvents : [];
    const skyMode = this.testPresentationConfig.skyMode;
    const nextCutMs = earlySpawn && authored ? nextRenderCutMs(authored.timeline, nowMs, Boolean(this.xrPresentation)) : Infinity;
    if (events !== this.renderEventSource || this.renderPresentationConfig !== this.testPresentationConfig || this.renderEventIndex?.skyMode !== skyMode || !Object.is(this.renderSpawnDistanceWorldUnits,spawnDistanceWorldUnits)) {
      this.renderEventSource = events; this.renderPresentationConfig = this.testPresentationConfig; this.renderSpawnDistanceWorldUnits=spawnDistanceWorldUnits;
      const timingProjection=/** @type {Record<PropertyKey,unknown>} */(contentService)[INTERNAL_CONTENT_TIMING_MAPPER];
      const mapBeatToTimelineMs=typeof timingProjection==="function"?timingProjection.call(contentService,content.generation):null;
      this.renderEventIndex = createSessionTargetIndex(events, { mapBeatToTimelineMs:typeof mapBeatToTimelineMs==="function"?mapBeatToTimelineMs:undefined, songDurationMs:typeof content.song?.durationSec==="number"?content.song.durationSec*1000:undefined, bounceLeadBeats:this.testPresentationConfig.bounceLeadBeats, normalSpawnLeadMs:spawnDistanceWorldUnits===null?null:spawnDistanceWorldUnits/canonicalWorldUnitsPerMs, skyMode, skyPreludeDurationMs:this.testPresentationConfig.skyPreludeDurationMs });
      if (this.renderEventIndex.timingMapperUnavailableCount > 0) this.setTestPresentationStatus("Trajectory timing unavailable; straight approach retained.", true);
      else if (this.renderEventIndex.timingMismatchCount > 0) this.setTestPresentationStatus("Trajectory timing mismatch; straight approach retained.", true);
      else if (this.renderEventIndex.leadLimited) this.setTestPresentationStatus("Lead limited to 10 s for this tempo.");
    }
    const targets = projectSessionTargets(events, gameplay, nowMs, this.renderEventIndex, timingWindowMs, this.testAutomaticFeedbackEnabled, (presentation==="flow"?setup.flowColliderVolume:setup.boxingColliderVolume).colliderDepthBackward).filter((target)=>target.beatCenterMs < nextCutMs && (setup.obstaclesEnabled||target.kind!=="obstacle")).map((target)=>{if(presentation!=="boxing_collider")return target;const family=target.kind==="knee"?"knee":target.kind==="guard"?"guard":target.kind==="punch"?target.family:null;return family&&Object.hasOwn(heightTuning.offsets,family)?{...target,heightWorldY:boxingTargetHeightWorldY(target.cell??target.cells?.[0],family,heightTuning)}:target;});
    // a21gi: the final old-lane note(s) before each left/right lane turn draw as the ">>" chevron with follow-through orbs.
    // lcf: marks come from the whole authored chart (cached per prepared content), never from this frame's visible targets.
    const laneChangeTargets = authored ? applyLaneChangeFinals(targets, laneChangeMarksFor(authored), Boolean(this.workoutModifiers?.oneHanded)) : targets;
    // p5pr: hit-success aftermath FIFO (assembly-owned) — only resolved HIT
    // outcomes produce entries; misses/obstacles/bombs never appear.
    // 0.0.55 W2: pass the deterministic render event index so Test-mode committed
    // hits persist across frames (the ephemeral `targets` cull at the 350 ms
    // feedback window would otherwise lose them); Play mode ignores it.
    // 0.0.59 B15: pass the run's configured row-reach fractions so the punch
    // aftermath spawn resolves its Y through the SAME shared contract the
    // renderer uses for the note (boxingColliderRowY) — the corpse then spawns
    // at the note's rendered position at any reach setting, not a re-derived
    // legacy grid row. Absent for non-boxing_collider presentations (the
    // defaults apply; flow notes ignore reach entirely).
    const isBoxingColliderForAftermath = presentation === "boxing_collider";
    // Gameplay alone owns accepted swept 3D Flow contact. Pass only its private
    // per-event scalar lookup; public snapshots and current wrist samples cannot
    // reconstruct the first crossing after a hit or history eviction.
    const internalSlice = this.graph.gameplay[Symbol.for("aerobeat.web-gameplay.internal-flow-slice")];
    const acceptedFlowSliceT = typeof internalSlice === "function" ? (eventId) => internalSlice.call(this.graph.gameplay, eventId) : null;
    const aftermath = projectAftermathEntries(events, gameplay, nowMs, targets, this.renderEventIndex, isBoxingColliderForAftermath ? Object.freeze({ topRowReachWU: Number(setup.topRowReachWU), bottomRowReachWU: Number(setup.bottomRowReachWU) }) : null, acceptedFlowSliceT, this.testAutomaticFeedbackEnabled, isBoxingColliderForAftermath ? heightTuning : null, presentation === "flow" && this.sessionInputKind === "xr" ? xrFlowRowY : null);
    // dntq: bounded hazard-contact events (assembly-owned) — obstacle head-collision
    // contact outcomes (Flow + Boxing) plus Flow bomb touch; avoided/miss produce nothing.
    const hazardContacts = setup.obstaclesEnabled ? projectHazardContactEvents(gameplay, nowMs) : projectHazardContactEvents({...gameplay,obstacleOutcomes:[],hazardOutcomes:(gameplay.hazardOutcomes??[]).filter((outcome)=>outcome.kind==="bomb")}, nowMs);
    // 0.0.54 W1-B/W2-C: state-driven hazard-contact presentation — copied from the
    // gameplay session snapshot (flow_colliders_v1 + play purpose only). Absent or
    // invalid state omits the field entirely so the renderer's absent-tolerant
    // defaults apply; the five tuning parameters always ride live per-frame from
    // the (locked) run setup.
    let hazardContactActive = normalizedHazardContactState(gameplay.hazardContact);
    // 0.0.56 W5 (B8), 0.0.61 L-B (3gb2) correction: `gameplay.hazardContact` is
    // populated for BOTH flow_colliders_v1 and boxing_collider_v1 —
    // `processObstacleBoundaries` sets/releases `hazardContactSinceMs` for both
    // rulesets (and the boxing mirror in `finalizeObstacles` releases it at
    // interval end), so the snapshot already carries the real episode
    // boundaries: `{active:true, sinceMs:<entry>, releasedAtMs:null}` while the
    // nose is inside, and after exit `{active:false, sinceMs:<entry RETAINED>,
    // releasedAtMs:<exit tick>}`. 0.0.61 L-B3 (3gb2): the entry sinceMs is
    // retained on release because the renderer's contract
    // (aerobeat-web-renderer `gameplay-scene-model.js`,
    // `isValidHazardContactActive`) requires it — "sinceMs stays present so the
    // release-moment pulse phase remains recomputable statelessly from
    // (sinceMs, releasedAtMs, params)"; a null sinceMs zeroes the released-phase
    // intensity (`hazardWallContactReleasedIntensity`) and snap-offs the
    // vignette at exit. Fully idle (never touched / after pause-destroy-reset)
    // is `{active:false, sinceMs:null, releasedAtMs:null}`. The original W5
    // override existed because boxing collisions were
    // first assumed to be reachable only through `obstacleOutcomes`
    // (`projectHazardContactEvents`); it derived `{active:true, releasedAtMs:
    // null}` from the newest retained contact event, holding the vignette
    // ACTIVE up to ~950 ms after the athlete had already exited (until the
    // 950 ms retention expired) — the post-exit re-fire misfire. That derived
    // shape is therefore no longer necessary: it would only ever fire when the
    // snapshot says there was no contact (sinceMs/releasedAtMs both null), so
    // it would just re-assert active with no release boundary. The legitimate
    // purpose is fully preserved by the snapshot path: while genuinely in
    // contact the vignette is on, and after exit the renderer's released-phase
    // decay (400 ms) carries it to 0 — no re-derived active state outlives the
    // release.
    // 0.0.55 W1 follow-up: the W1 null-tolerance fix made the normalizer return
    // non-null for the fully-idle shape {active:false, sinceMs:null, releasedAtMs:null},
    // which the renderer's isValidHazardContactActive validator rejects (it requires
    // releasedAtMs to be non-null for an inactive state), so every frame — including
    // idle ones — threw "Frame hazard contact active state is invalid". Only emit the
    // field when there is meaningful collision state: active, or recently released
    // (releasedAtMs is a number). Omit the field entirely when fully idle.
    const hazardContactEmit = setup.obstaclesEnabled && hazardContactActive !== null && !(hazardContactActive.active === false && hazardContactActive.sinceMs === null && hazardContactActive.releasedAtMs === null);
    const hazardVignetteParams = Object.freeze({ intensity: Number(setup.hazardVignetteIntensity), pulseHz: Number(setup.hazardVignettePulseHz), pulseDepth: Number(setup.hazardVignettePulseDepth), rampMs: Number(setup.hazardVignetteRampMs), decayMs: Number(setup.hazardVignetteDecayMs) });
    // z2tx: rowReach emission only for the boxing_collider presentation; other
    // presentations omit the field so the renderer defaults to legacy {1,1}.
    const isBoxingCollider = presentation === "boxing_collider";
    // Visual Test has no CV source or calibrated nose. Its renderer uses the
    // selected fixed mode pose (or the Test-only debug pose), never nose parallax.
    const cameraActive=setup.noseCameraParallaxEnabled&&session.purpose==="play"&&session.state==="playing"&&gameplay.safety?.ready===true&&!this.menuOpen&&this.lifecycle==="connected"&&!document.hidden&&this.activeCvSource!==null&&this.lastCameraIdentity!=="";
    const cameraDeflection=session.purpose==="visual_test"?null:sanitizedNoseCameraDeflection(/** @type {Record<PropertyKey,unknown>} */(this.graph.input),performance.now(),cameraActive);this.lastNoseCameraDeflection=cameraDeflection;const normalSpawnLeadMs=spawnDistanceWorldUnits===null?0:spawnDistanceWorldUnits/canonicalWorldUnitsPerMs;
    // The whole authored beat is the quarter-note unit. The content service's
    // validated tempo mapper accounts for tempo changes and stops; never infer
    // beat rows from sparse note arrivals. Retain past timestamps until their
    // band has scrolled all the way through the glass's near extension.
    // Beat lines reach the lane's far end; Boxing's lane is longer than the renderer's 72-unit default.
    const beatGuidance=guidanceBeatTimestamps(this.renderEventIndex,Math.max(0,nowMs-trackExtensionWorldUnits/canonicalWorldUnitsPerMs),Math.max(72,trackExtensionWorldUnits+(laneFar??0))/canonicalWorldUnitsPerMs);
    // Native publishes its real future state/geometry and authored phases before
    // acquisition. Contact is already lead-adjusted: never infer time from progress.
    const kneeLook = (this.kneeStrikeTuning ?? defaultKneeStrikeTuning).look;
    const kneeHandSequences = !this.menuOpen && !document.hidden ? (gameplay.kneeHandSequences ?? []).filter(({phases}) => phases.contactMs < nextCutMs).map(({eventId,endpointSide,phases,trails,view}) => Object.freeze({eventId,beatCenterMs:phases.contactMs,endpointSide,phases,...kneeSpawnTiming(phases.contactMs,{spawnDistanceWorldUnits,flyInMs:skyMode==="prelude"?this.testPresentationConfig.skyPreludeDurationMs:0},kneeLook,canonicalWorldUnitsPerMs),ghostStartMs:phases.prepareStartMs,trails,view})).sort((a,b)=>a.beatCenterMs-b.beatCenterMs).slice(0,16) : [];
    const kneeEnabled = kneeHandSequences.length > 0;
    // A headset recentre makes straight ahead zero: the menu goes there at once, the playfield on Resume.
    this.hostedHudYaw = this.hostedVr && this.xrPresentation && !this.xrPresentation.spaceReset
      ? (this.xrPresentation.body?.facingYawRad ?? 0) * 180 / Math.PI + (authored ? this.hudLaneYawDegrees(authored.timeline, nowMs) : 0) : 0;
    return {
      // A knee word without its strike (paused, hidden, or past the 16 cap) has nothing to draw against.
      presentation, nowMs, targets: laneChangeTargets.filter((target)=>target.kind!=="knee"||kneeHandSequences.some(({eventId})=>eventId===target.id)),
      ...(gameplay.live || gameplay.warmup ? liveFrameFields(gameplay) : {}),
      ...(earlySpawn ? { earlySpawnDistanceWorldUnits: spawnDistanceWorldUnits } : {}),
      webcamBoxing: presentation === "boxing_collider" && session.purpose === "play" && this.sessionInputKind === "camera" && !this.recordedTestPlayback,
      ghostNotes: (this.workoutModifiers ?? defaultWorkoutModifiers).ghostNotes === true,
      ...(authored && this.xrPresentation ? authoredXrLaneFrames(authored.timeline, nowMs, this.xrPresentation.calibration) : {}),
      kneeEnabled, kneeHandSequences, kneePresentation: Object.freeze({ sizeScale: kneeLook.sizeScale, speedScale: kneeLook.speedScale, flyInHeightWorldUnits: kneeLook.flyInHeightWorldUnits, guideCurve: kneeLook.guideCurve ?? defaultKneeStrikeTuning.look.guideCurve }),
      timingWindowBeforeMs: timingWindowMs,
      timingWindowAfterMs: timingWindowMs,
      colliderSettings:{...(presentation==="flow"?setup.flowColliderVolume:setup.boxingColliderVolume),visibleWristObstacleRadius:setup.visibleWristObstacleRadius,wristBombColliderScale:setup.wristBombColliderScale},
      visibleWristObstacleRadius:setup.visibleWristObstacleRadius,
      showGameplayGrid:setup.showGameplayGrid,
      noseMarkerVisible:setup.noseMarkerVisible,
      noseMarkerScale:setup.noseMarkerScale,
      trackExtensionWorldUnits,
      guidanceBandMode:"song_beat_grid",
      guidanceBeatTimestampsMs:beatGuidance,
      // p5pr/dntq: always emit the bounded lists so the renderer validates them
      // explicitly; an empty array is the idle state.
      aftermath,
      hazardContacts,
      // r9y3j: VR bomb touches explode where the bomb was (pooled renderer bursts).
      ...(this.sessionInputKind==="xr"&&presentation==="flow"?{bombExplosions:projectBombExplosions(gameplay,events,nowMs)}:{}),
      ...(hazardContactEmit ? { hazardContactActive } : {}),
      hazardVignetteParams,
      // W3-D: 0.0.53 debug visibility toggles + collider tuning inputs; the
      // renderer consumes these optional fields for the debug overlays.
      visibleToleranceRange:Boolean(setup.visibleToleranceRange),
      visibleColliderRadius:Boolean(setup.visibleColliderRadius),
      colliderRadius:Number(setup.colliderRadius),
      directionToleranceDegrees:Number(setup.directionToleranceDegrees),
      // z2tx: row-reach WU fractions for the boxing_collider presentation only.
      ...(isBoxingCollider?{rowReach:Object.freeze({topRowReachWU:Number(setup.topRowReachWU),bottomRowReachWU:Number(setup.bottomRowReachWU)})}:{}),
      // 5ovqk: VR Flow notes and grid at the judge's Beat Saber row heights (the VR judge uses the same rows).
      ...(presentation==="flow"&&this.sessionInputKind==="xr"?{flowRowY:xrFlowRowY}:{}),
      cameraDeflection,
      countdown: null, overlay: "none", calibrationDim: 0
    };
  }

  /**
   * Predict each glove's pose from the displayed beats and wrist recovery.
   * The game clock drives easing independently of the song timeline.
   *
   * @param {ReturnType<typeof createAeroGameServiceGraph>} graph
   * @param {{nowMs:number,targets:ReadonlyArray<unknown>}} frame - The exact frame that will be rendered.
   * @param {unknown} poseInput - Same input snapshot used for glove placement.
   * @returns {{left: Readonly<{x:number,y:number,z:number,w:number}>, right: Readonly<{x:number,y:number,z:number,w:number}>}} Per-hand eased state quaternions.
   */
  computeBoxingStateRotations(graph, frame, poseInput) {
    return this.gloveRotationTracker.tick(this.equipmentConfig.boxing, frame, graph.gameplay.getSnapshot(), this.sessionGeneration, poseInput);
  }

  /** Resolve one complete v4 neutral-center Flow quaternion target per hand. */
  computeFlowQuaternionTargets(graph, inputOverride = null, visualTest = false) {
    const snapshot = graph.gameplay.getSnapshot();
    const config = this.equipmentConfig.flow.saber;
    const anchors = Array.isArray(inputOverride?.anchors) ? inputOverride.anchors : (Array.isArray(snapshot?.anchors) ? snapshot.anchors : []);
    // A recalibration remaps the grid, so a stale shoulder pivot is meaningless:
    // reset the per-hand last-known cache when the calibration generation changes.
    const calibrationId = inputOverride?.calibration?.calibrationId ?? snapshot?.calibration?.calibrationId ?? null;
    if (this.lastKnownShoulderCalibrationId !== calibrationId) {
      this.lastKnownShoulderCalibrationId = calibrationId;
      this.lastKnownShoulderPivot = { left: null, right: null };
    }
    const result = { left: null, right: null };
    for (const hand of ["left", "right"]) {
      const role = `${hand}_wrist`;
      const anchor = anchors.find((entry) => entry?.anchor === role && entry.valid === true && Number.isFinite(entry.x) && Number.isFinite(entry.y));
      const position = anchor ? { x:Number(anchor.x), y:Number(anchor.y) } : { x:hand === "left" ? 0 : 1, y:.5 };
      let center;
      if (visualTest) {
        // Pointer Test keeps its neutral pivot. Recorded input has a body and
        // its scorer uses the recorded configuration/shoulders independently.
        center = { x: 0.5, y: 0.5 };
        if (this.recordedTestPlayback) center = this.recordedTestFrame?.pivots[hand] ?? center;
      } else {
        const shoulder = anchors.find((entry) => entry?.anchor === `${hand}_shoulder` && entry.valid === true && Number.isFinite(entry.x) && Number.isFinite(entry.y));
        if (shoulder) {
          center = { x: Number(shoulder.x), y: Number(shoulder.y) };
          this.lastKnownShoulderPivot[hand] = center;
        } else {
          // Shoulder lost: hold the last known position, else fall back to center.
          center = this.lastKnownShoulderPivot[hand] ?? { x: 0.5, y: 0.5 };
        }
      }
      const target = squareRadialSaberTarget(position.x, 1-position.y, config.zones, config.blendRadius, { x: center.x, y: 1-center.y }, equipmentEulerDegreesToQuaternion(this.equipmentConfig.flow.perHand[hand].rotationEulerDeg));
      result[hand] = Object.freeze({ orientation:target.orientation, position:Object.freeze(position) });
    }
    return result;
  }

  equipmentModeForSession(session) {
    const rulesetId = session?.rulesetId;
    return typeof rulesetId === "string" && flowGameplayRulesetIds.includes(rulesetId) ? "flow" : typeof rulesetId === "string" && boxingGameplayRulesetIds.includes(rulesetId) ? "boxing" : null;
  }

  resolveEquipmentPoses(graph, session, equipmentInput, frame) {
    if (this.recordedTestPlayback && session?.purpose === "visual_test") return this.recordedTestFrame?.equipmentPoses ?? Object.freeze([]);
    if (this.xrPresentation && (session?.purpose === "visual_test" || this.sessionInputKind === "xr")) return this.xrEquipment && this.xrEquipment.scored !== false ? this.xrEquipment.frame.equipmentPoses : Object.freeze([]);
    const equipmentMode = this.equipmentModeForSession(session);
    if (equipmentMode === null || this.equipmentConfigIdentity === null) return Object.freeze([]);
    const visualTest = session?.purpose === "visual_test";
    const poseInput = visualTest && equipmentInput?.preview ? equipmentInput.preview : equipmentInput;
    this.splineProjectionVisualTest = visualTest;
    const boxingStateOrientations = equipmentMode === "boxing" ? this.computeBoxingStateRotations(graph, typeof frame === "function" ? frame() : frame, poseInput) : null;
    const flowQuaternionTargets = equipmentMode === "flow" ? this.computeFlowQuaternionTargets(graph, poseInput, visualTest) : null;
    const records = gameplayEquipmentRecords(this.menuOpen, session, poseInput, equipmentMode, boxingStateOrientations, flowQuaternionTargets, this.equipmentConfig, this.equipmentConfigIdentity);
    const activeHand = activeWorkoutHand(graph.content.getSnapshot().selectedVariant?.modifierIds ?? []);
    return activeHand === null ? records : Object.freeze(records.filter((pose) => pose.role === `${activeHand}_wrist`));
  }

  /** Test-only input cadence; zero leaves the native update rate unchanged. */
  setTestWebcamFps(value) {
    if (!this.testEquipmentAuthoringSnapshot().enabled) return false;
    try { this.testWebcamFps = normalizeTestWebcamFps(value); }
    catch {
      const control = this.shadowRoot?.querySelector("[data-test-webcam-fps]");
      if (control instanceof HTMLInputElement) control.value = String(this.testWebcamFps);
      return false;
    }
    this.testWebcamSampler.reset();
    this.renderEquipmentConfigControls();
    return true;
  }

  visualTestProductionFrame(session, audioClock, frameNow) {
    const active = session?.purpose === "visual_test" && session?.state === "playing" && audioClock?.playing === true && this.testEquipmentVisible === true && this.testEquipmentMouseHand !== "off" && this.equipmentConfigIdentity !== null && this.lifecycle === "connected" && !document.hidden && !this.menuOpen;
    if (!active) { this.testWebcamSampler.reset(); return null; }
    const sampleKey = `${this.sessionGeneration}:${this.visualTestInteractionEpoch}:${this.testWebcamFps}`;
    const sampled = this.testWebcamSampler.sample(frameNow, this.testWebcamFps, sampleKey, () => {
      if (this.visualTestInteractionActivationMs === null) this.visualTestInteractionActivationMs = Number.isFinite(audioClock.positionMs) ? Number(audioClock.positionMs) : Number(audioClock.positionSeconds) * 1000;
      const timestampMs = Math.max(Number(frameNow), Number(session.timestampMs ?? 0), this.visualTestEvidenceTimestampMs + 0.001);
      this.visualTestEvidenceTimestampMs = timestampMs;
      this.visualTestEvidenceFrameSequence += 1;
      const sourceIdentity = `visual-test-source:${this.sessionGeneration}:${this.visualTestInteractionEpoch}`;
      const calibrationId = `visual-test-calibration:${this.sessionGeneration}:${this.visualTestInteractionEpoch}`;
      const input = visualTestProductionInput(this.testEquipmentMouseHand, this.testEquipmentPointerPosition, { frameSequence:this.visualTestEvidenceFrameSequence, timestampMs, sourceIdentity, calibrationId });
      const interaction = Object.freeze({ schema:"aerobeat/visual_test_interaction", version:1, mode:"production_judgement", epoch:this.visualTestInteractionEpoch, activationTimelineMs:this.visualTestInteractionActivationMs });
      const preview = testEquipmentInput(this.testEquipmentMouseHand, this.testEquipmentPointerPosition);
      return Object.freeze({ timestampMs, input, interaction, preview });
    });
    this.sampledTestEquipmentPreview = sampled.preview;
    return sampled;
  }

  renderGameplay(graph = this.graph, equipmentOverride = null) {
    // Hosted attach precedes incoming selection. Never restage the outgoing field during that wait.
    if (!graph || (this.hostedVr ?? this.hostedFlat)?.preparing) return null;
    // Desktop plays on VR's lane: the same metres per cell, length and sign place for this mode.
    const laneMode = this.hostedFlat && !this.xrPresentation ? this.equipmentModeForSession(graph.gameplay.getSnapshot().session) : null;
    if (laneMode) graph.renderer.setHostedFlatLane?.(flatLaneCalibrations[laneMode]);
    // Notes/walls/markers remain live visual tuning. Flow bomb size now defines
    // physical core reach, so its mesh and collision size share the run binding.
    const activeBombSetup = this.activeSessionSetup && graph.gameplay.getSnapshot().session.rulesetId === gameplayRulesetIds.flow;
    const visualSetup = this.recordedTestPlayback ? this.recordedTestFrame?.binding.renderSetup ?? this.recordedTestPrepared.bindings[0].renderSetup : activeBombSetup ? { ...this.desiredGameSetup, bombScalePercent: this.activeSessionSetup.bombScalePercent } : this.desiredGameSetup;
    const liveScalesId=rendererVisualScalesId(visualSetup);
    if(liveScalesId!==this.lastAppliedScaleId&&typeof graph.renderer.setVisualScales==="function"){graph.renderer.setVisualScales(rendererVisualScales(visualSetup));this.lastAppliedScaleId=liveScalesId;}
    // Equipment (Flow saber beam / Boxing glove) replaces the wrist markers;
    // only the tracked nose is staged as a cursor when its Game Setup toggle is
    // enabled. Obstacle nose detection remains gameplay-side and untouched.
    // Flow orientation comes from the v4 cadence-independent square-radial
    // quaternion field, so one frozen pose is both beam and analytic hit volume.
    const snapshot = graph.gameplay.getSnapshot();
    const session = snapshot.session;
    if (this.xrPresentation && this.sessionInputKind === "xr" && session.purpose !== "visual_test" && this.authoredTransitionsForContent()) {
      const previousFrameKey = this.authoredEquipmentFrameKey;
      const renderSession = this.authoredSessionAt(session, session.timelinePositionMs);
      if (this.frameTimer === 0 || previousFrameKey !== this.authoredEquipmentFrameKey) {
        // Transport renders rebuild real grips in the committed lane without scoring.
        this.xrPlayFrame(graph, renderSession, performance.now(), null);
        equipmentOverride = null;
      }
    }
    // Reveal the platform below the hit plane without changing the calibrated lane.
    const portrait = laneMode && graph.renderer.heightCssPx > graph.renderer.widthCssPx;
    const camera = this.hostedFlat?.portraitCamera;
    camera?.update(portrait, laneMode);
    for (const mode of ["flow", "boxing"]) {
      const pose = this.cameraPoses[mode];
      const variant = camera?.variant(mode);
      // The renderer applies its stored pose every frame. Skip only while it still holds this one: detaching clears it.
      const sent = (this.sentCameraPoses ??= {})[mode], held = graph.renderer.gameplayCameraPoses?.[mode];
      if (!variant && held && sent?.pose === pose && sent.held === held) continue;
      graph.renderer.setGameplayCameraPose(mode, variant?.y !== undefined ? {
        ...pose, position: { x: .05, y: variant.y, z: variant.z ?? 5 },
        rotationEulerDegrees: { xPitch: variant.pitch, yYaw: 0, zRoll: 0 }
      } : variant ? {
        ...pose, rotationEulerDegrees: { ...pose.rotationEulerDegrees,
          xPitch: Math.max(gameplayCameraPoseBounds.rotationEulerDegrees.xPitch[0], pose.rotationEulerDegrees.xPitch - (mode === "flow" ? 16 : 11)) }
      } : pose);
      this.sentCameraPoses[mode] = variant ? null : { pose, held: graph.renderer.gameplayCameraPoses?.[mode] };
    }
    const frame = this.rendererFrame();
    this.syncXrBoxingPresentationConfig(graph);
    // Both Play and Test use the same scored-hit aftermath frame and the same
    // independently persisted per-mode fade controls.
    frame.aftermathFadeByMode = { flow:visualSetup.flowCorpseFade, boxing:visualSetup.boxingCorpseFade };
    const visualTest = session?.purpose === "visual_test";
    const fallbackInput = this.recordedTestPlayback ? this.recordedTestFrame?.input : visualTest ? (session?.state === "playing" && this.testWebcamFps > 0 && this.sampledTestEquipmentPreview ? this.sampledTestEquipmentPreview : testEquipmentInput(this.testEquipmentMouseHand, this.testEquipmentPointerPosition)) : graph.input.getSnapshot();
    const xrPlaySession = !visualTest && this.sessionInputKind === "xr";
    const xrRender = (visualTest || xrPlaySession) && this.xrPresentation && this.xrEquipment?.renderPoses.length > 0 ? this.xrEquipment.renderPoses : null;
    const resolved = xrRender ?? equipmentOverride ?? this.resolveEquipmentPoses(graph, session, fallbackInput, frame);
    const equipment = visualTest && !this.testEquipmentVisible ? Object.freeze([]) : resolved;
    this.currentEquipmentPoses = resolved;
    // Do not make measured wrist bomb visualization depend on equipment meshes.
    // The frame owns the centers even when Visual Test hides the model layer.
    const measuredInput = visualTest ? fallbackInput : xrPlaySession ? (this.xrEquipment?.frame?.input ?? null) : graph.input.getSnapshot();
    // Debug Flow volume consumes the exact visible equipment poses, never a
    // separate wrist-only box or a synthetic hand position on tracking loss.
    if (frame.presentation === "flow") frame.equipmentColliderPoses = equipment.filter((pose) => pose.mode === "flow");
    frame.equipmentColliderAnchors = equipmentColliderAnchors(resolved, measuredInput, frame.presentation === "flow" ? "flow" : "boxing", visualTest);
    const input = this.recordedTestPlayback ? this.recordedTestFrame?.input : graph.input.getSnapshot();
    const nose = Array.isArray(input?.anchors) ? input.anchors.find((anchor) => anchor?.anchor === "nose") : null;
    const validNose = nose?.valid === true && Number.isFinite(nose.x) && nose.x >= 0 && nose.x <= 1 && Number.isFinite(nose.y) && nose.y >= 0 && nose.y <= 1 && Number.isFinite(nose.confidence) && nose.confidence >= 0.5;
    const cursors = visualSetup.noseMarkerVisible && validNose ? Object.freeze([Object.freeze({ role: "nose", x: nose.x, y: nose.y, confidence: nose.confidence })]) : Object.freeze([]);
    const cursorOptions = { grid: GAMEPLAY_CURSOR_GRID, minConfidence: 0.5, sizeCssPx: 32, noseMarkerVisible: visualSetup.noseMarkerVisible, noseMarkerScale: visualSetup.noseMarkerScale };
    // Submit an empty target layer while the hosted VR menu covers the frozen song.
    // Keep the original projection for equipment resolution and resume.
    const menuVisible = this.hostedVr && xrPlaySession && ['paused_manual', 'paused_tracking', 'completed', 'stopped'].includes(session.state);
    const lanePlay = laneMode && session.purpose === "play";
    this.signCountdown = lanePlay || (xrPlaySession && this.xrPresentation) ? playCountdown(snapshot, this.signCountdown) : null;
    const displayFrame = menuVisible ? { ...frame, targets: [], kneeHandSequences: [], aftermath: [] }
      : this.signCountdown || (xrPlaySession && this.xrSongVideo)
        ? { ...frame, signCountdown: this.signCountdown, songVideo: this.xrSongVideo } : frame;
    const result = graph.renderer.renderGameplayFrameWithCursorsAndEquipment(displayFrame, cursors, cursorOptions, equipment, { grid: GAMEPLAY_CURSOR_GRID });
    // eixjv: light rate-limited rumble on both hands while the two Flow sabers overlap.
    if (this.xrPresentation && frame.presentation === "flow" && typeof graph.renderer.saberClashActive === "function") this.xrClashPulseMs = pulseXrSaberClash(graph.renderer, !menuVisible && graph.renderer.saberClashActive(), performance.now(), this.xrClashPulseMs ?? -Infinity);
    // os91s: head inside a wall muffles music + SFX (webcam and VR); VR also rumbles lightly.
    this.xrWallPulseMs = syncHazardHeadFeedback(graph.hazardMuffle, graph.renderer, snapshot, (this.activeSessionSetup ?? this.desiredGameSetup)?.obstaclesEnabled === true, xrPlaySession && Boolean(this.xrPresentation), menuVisible, performance.now(), this.xrWallPulseMs ?? -Infinity);
    if (this.xrPresentation && this.hostedVr?.app?.xr?.type === "immersive-ar") {
      // Use the submitted lane, never the approaching turn's preview or HUD yaw.
      this.xrPresentation.arLane = menuVisible ? null : displayFrame.gameplayLaneFrame ?? authoredXrLaneState(this.xrPresentation.calibration, 0).lane;
    }
    return result;
  }

  /** @param {ReturnType<typeof createAeroGameServiceGraph>} [graph] */
  visualTestDurationMs(graph = this.graph) {
    if (!graph) return 0;
    const seconds = Number(graph.audio.getStatus().durationSeconds);
    return Number.isFinite(seconds) && seconds >= 0 ? Math.min(MAXIMUM_VISUAL_TEST_DURATION_MS, Math.round(seconds * 1000)) : 0;
  }

  visualTestTransportSnapshot() {
    const graph = this.graph;
    if (!graph) return Object.freeze({ active:false, playing:false, currentMs:0, durationMs:0, musicVolume:0.5, soundVolume:0.5 });
    const session = graph.gameplay.getSnapshot().session; const durationMs = this.visualTestDurationMs(graph); const mix = graph.audio.getMixSnapshot();
    const active = this.sessionStartRequested && ((this.activeSessionAction === "test" && session.purpose === "visual_test") || (this.activeSessionAction === "start" && session.purpose === "play"));
    const timelineMs = Number(session.timelinePositionMs);
    const currentMs = active && Number.isFinite(timelineMs) ? Math.min(durationMs, Math.max(0, Math.round(timelineMs))) : 0;
    const playing = active && (this.recordedTestPlayback ? this.recordedTestPlayback.getSnapshot().playing : session.state === "playing" && graph.audio.getStatus().state === "playing" && this.frameTimer !== 0);
    return Object.freeze({ active, playing, currentMs, durationMs, musicVolume:mix.musicVolume, soundVolume:mix.sfxVolume });
  }

  // The DOM is invisible while presenting XR; the XR end handler renders it once.
  renderVisualTestTransport() { if (this.xrPresentation?.presenting) return; setPresenter(this, "aero-visual-test-transport", this.visualTestTransportSnapshot()); this.syncBottomUiOpacity(); }

  debugCameraSnapshot() {
    const session = this.graph?.gameplay.getSnapshot().session;
    const visualTest = Boolean(this.graph && this.sessionStartRequested && this.activeSessionAction === "test" && session?.purpose === "visual_test");
    const visible = visualTest;
    const enabled = visible && !this.menuOpen && this.lifecycle === "connected" && !document.hidden && ["playing","paused_manual","completed"].includes(String(session?.state??""));
    return Object.freeze({ visible, enabled });
  }

  syncDebugCameraPresentation() {
    if (!this.graph) return;
    const snapshot = this.debugCameraSnapshot();
    const renderer = this.graph.renderer;
    const before = typeof renderer.describe === "function" ? renderer.describe() : null;
    if (before?.debugCameraEnabled === true && !snapshot.enabled) { this.releaseDebugCameraControls(); this.debugCameraPosePickerRequest = null; this.environmentPickerRequest = null; this.cameraPoseInput().value = ""; this.environmentConfigInput().value = ""; this.setDebugCameraPoseStatus(""); }
    if (typeof renderer.setDebugCameraEnabled === "function") renderer.setDebugCameraEnabled(snapshot.enabled);
    // Enabling the debug camera resets its mouse-input policy. Keep canvas
    // capture/keys with Mouse hand Off, independently of the on-screen buttons.
    if (typeof renderer.setDebugCameraAuthoringInputEnabled === "function") renderer.setDebugCameraAuthoringInputEnabled(this.testEquipmentMouseHand === "off");
    // The renderer initializes the debug camera to the production pose of its
    // last rendered presentation (this.activeGameplayCameraMode). On a fresh
    // page load that field is null, so a mode switch (e.g. Flow -> Boxing)
    // leaves the debug camera on the Flow default. Re-apply the active
    // mode's pose at the enable edge so Test mode starts at the correct
    // position/rotation before the first frame renders.
    if (snapshot.enabled && before?.debugCameraEnabled !== true && typeof renderer.setGameplayCameraPose === "function") renderer.setGameplayCameraPose(this.cameraControlMode(), this.cameraPoses[this.cameraControlMode()]);
    if (snapshot.enabled && typeof renderer.setDebugCameraSpeedMode === "function") renderer.setDebugCameraSpeedMode(this.debugCameraSpeedMode);
    const panel = this.shadowRoot?.querySelector("[data-role='debug-camera-controls']");
    if (panel instanceof HTMLElement) { panel.hidden = !snapshot.visible; panel.setAttribute("aria-hidden", snapshot.visible ? "false" : "true"); }
    const bounceEnabled = this.testPresentationAuthoringSnapshot().enabled;
    if (this.testPresentationAuthoringEnabled && !bounceEnabled) this.invalidateTestPresentationPicker();
    this.testPresentationAuthoringEnabled = bounceEnabled;
    // These inputs all live inside the Visual Test authoring panel. Ordinary
    // Play must still retire camera/picker ownership and synchronize metadata,
    // but need not rewrite hidden authoring inputs on every content publication.
    // Every visible pass refreshes from current state, including the opening edge.
    if (!(panel instanceof HTMLElement) || !panel.hidden) {
      this.renderEnvironmentControls(); this.renderTestPresentationControls(); this.renderEquipmentConfigControls();
    }
    this.syncDebugCameraControlState(snapshot);
  }

  /** @param {{visible:boolean,enabled:boolean}} [snapshot] */
  syncDebugCameraControlState(snapshot = this.debugCameraSnapshot()) {
    // Everything written here is inside the debug panel: write it once as hidden, then rest.
    if (!snapshot.visible && this.debugCameraUiSignature === "hidden") return;
    const renderer = this.graph?.renderer;
    const raw = renderer && typeof renderer.describe === "function" ? renderer.describe() : {};
    const captureMode = DEBUG_CAMERA_CAPTURE_MODES.includes(raw.debugCaptureMode) ? raw.debugCaptureMode : "none";
    const speedMode = DEBUG_CAMERA_SPEED_MODES.includes(raw.debugCameraSpeedMode) ? raw.debugCameraSpeedMode : this.debugCameraSpeedMode;
    const activeIntentCount = Number.isInteger(raw.debugActiveIntentCount) ? Math.min(DEBUG_CAMERA_MOVEMENT_INTENTS.length, Math.max(0, raw.debugActiveIntentCount)) : 0;
    const boostActive = raw.debugCameraBoostActive === true;
    const cameraControlEnabled = snapshot.enabled;
    this.debugCameraSpeedMode = speedMode;
    const pressedIntents = new Set(this.debugCameraControlPointers.values());
    const signature = JSON.stringify([snapshot.visible, snapshot.enabled, cameraControlEnabled, captureMode, speedMode, boostActive, activeIntentCount, this.environmentLoadState, [...pressedIntents].sort()]);
    if (signature === this.debugCameraUiSignature) return;
    this.debugCameraUiSignature = snapshot.visible ? signature : "hidden";
    const panel = this.shadowRoot?.querySelector("[data-role='debug-camera-controls']");
    if (panel instanceof HTMLElement) { panel.dataset.captureMode = captureMode; panel.dataset.speedMode = speedMode; panel.dataset.activeIntentCount = String(activeIntentCount); }
    for (const button of this.shadowRoot?.querySelectorAll("button[data-debug-camera-intent]") ?? []) {
      if (!(button instanceof HTMLButtonElement)) continue;
      const pressed = pressedIntents.has(button.dataset.debugCameraIntent ?? "");
      button.disabled = !cameraControlEnabled; button.setAttribute("aria-pressed", pressed ? "true" : "false"); button.dataset.active = pressed ? "true" : "false";
    }
    const speed = this.shadowRoot?.querySelector("button[data-action='debug-camera-speed']");
    if (speed instanceof HTMLButtonElement) {
      const boost = speedMode === "boost"; speed.disabled = !cameraControlEnabled; speed.setAttribute("aria-pressed", boost ? "true" : "false"); speed.setAttribute("aria-label", `Camera movement speed ${boost ? "Boost" : "Normal"}. Activate ${boost ? "Normal" : "Boost"}.`);
      const symbol = speed.querySelector("[data-role='debug-camera-speed-symbol']"); if (symbol instanceof HTMLElement) symbol.textContent = boost ? "B" : "N";
    }
    const reset = this.shadowRoot?.querySelector("button[data-action='debug-camera-reset']");
    if (reset instanceof HTMLButtonElement) reset.disabled = !cameraControlEnabled;
    const loadPose = this.shadowRoot?.querySelector("button[data-action='debug-camera-load']");
    if (loadPose instanceof HTMLButtonElement) loadPose.disabled = !cameraControlEnabled;
    const exportPose = this.shadowRoot?.querySelector("button[data-action='debug-camera-export']");
    if (exportPose instanceof HTMLButtonElement) exportPose.disabled = !cameraControlEnabled;
    for (const action of ["environment-config-load", "environment-config-save"]) { const button = this.shadowRoot?.querySelector(`button[data-action='${action}']`); if (button instanceof HTMLButtonElement) button.disabled = !snapshot.enabled; }
    const retryEnvironment = this.shadowRoot?.querySelector("button[data-action='environment-asset-retry']");
    if (retryEnvironment instanceof HTMLButtonElement) retryEnvironment.disabled = !snapshot.enabled || this.environmentLoadState !== "error";
    const state = this.shadowRoot?.querySelector("[data-role='debug-camera-state']");
    if (state instanceof HTMLOutputElement) {
      const captured = captureMode !== "none"; const effectiveSpeed = boostActive ? "Boost" : "Normal";
      state.textContent = `${captured ? "●" : "○"} · ${effectiveSpeed}`;
      state.setAttribute("aria-label", `Camera look ${captured ? `captured by ${captureMode}` : "not captured"}; movement speed ${effectiveSpeed}; ${activeIntentCount} active movement ${activeIntentCount === 1 ? "intent" : "intents"}.`);
    }
  }

  /** @param {Event} event */
  handleDebugCameraPointerDown(event) {
    if (!(event instanceof PointerEvent) || !this.graph || !this.debugCameraAuthoringControlEnabled()) return;
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    const button = path.find((entry) => entry instanceof HTMLButtonElement && entry.dataset.debugCameraIntent);
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    const intent = button.dataset.debugCameraIntent ?? "";
    if (!DEBUG_CAMERA_MOVEMENT_INTENTS.includes(intent) || typeof this.graph.renderer.setDebugCameraMovementIntent !== "function") return;
    event.preventDefault(); event.stopPropagation();
    this.releaseDebugCameraPointer(event.pointerId);
    this.debugCameraControlPointers.set(event.pointerId, intent);
    try { button.setPointerCapture(event.pointerId); } catch { /* synthetic events and detached controls cannot capture */ }
    this.graph.renderer.setDebugCameraMovementIntent(intent, true);
    this.debugCameraUiSignature = ""; this.syncDebugCameraControlState();
  }

  /** @param {Event} event */
  handleDebugCameraPointerRelease(event) {
    if (!(event instanceof PointerEvent) || !this.debugCameraControlPointers.has(event.pointerId)) return;
    event.preventDefault(); event.stopPropagation();
    this.releaseDebugCameraPointer(event.pointerId);
  }

  /** @param {number} pointerId */
  releaseDebugCameraPointer(pointerId) {
    const intent = this.debugCameraControlPointers.get(pointerId); if (!intent) return;
    this.debugCameraControlPointers.delete(pointerId);
    if (![...this.debugCameraControlPointers.values()].includes(intent) && typeof this.graph?.renderer.setDebugCameraMovementIntent === "function") this.graph.renderer.setDebugCameraMovementIntent(intent, false);
    this.debugCameraUiSignature = ""; this.syncDebugCameraControlState();
  }

  releaseDebugCameraControls() {
    const intents = new Set(this.debugCameraControlPointers.values()); this.debugCameraControlPointers.clear();
    if (typeof this.graph?.renderer.setDebugCameraMovementIntent === "function") for (const intent of intents) this.graph.renderer.setDebugCameraMovementIntent(intent, false);
    this.debugCameraUiSignature = ""; this.syncDebugCameraControlState();
  }

  debugCameraAuthoringControlEnabled() { return this.debugCameraSnapshot().enabled; }

  toggleDebugCameraSpeed() {
    if (!this.graph || !this.debugCameraAuthoringControlEnabled() || typeof this.graph.renderer.setDebugCameraSpeedMode !== "function") return;
    this.debugCameraSpeedMode = this.debugCameraSpeedMode === "boost" ? "normal" : "boost";
    this.graph.renderer.setDebugCameraSpeedMode(this.debugCameraSpeedMode);
    this.debugCameraUiSignature = ""; this.syncDebugCameraControlState();
  }

  resetDebugCamera() {
    if (!this.graph || !this.debugCameraAuthoringControlEnabled() || typeof this.graph.renderer.resetDebugCamera !== "function") return;
    this.releaseDebugCameraControls(); this.graph.renderer.resetDebugCamera();
    this.publish("session_changed");
  }

  exportDebugCameraPose() {
    if (!this.graph || !this.debugCameraAuthoringControlEnabled() || typeof this.graph.renderer.exportDebugCameraPoseArtifact !== "function") return;
    this.releaseDebugCameraControls();
    if (typeof this.graph.renderer.releaseDebugCameraAuthoringInput === "function") this.graph.renderer.releaseDebugCameraAuthoringInput();
    const artifact = this.graph.renderer.exportDebugCameraPoseArtifact();
    const blob = new Blob([new Uint8Array(artifact.bytes)], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.hidden = true; anchor.download = artifact.filename; anchor.href = url; this.shadowRoot?.append(anchor);
    try { anchor.click(); } finally { anchor.remove(); URL.revokeObjectURL(url); }
  }

  openDebugCameraPosePicker() {
    const graph = this.graph; const snapshot = this.debugCameraSnapshot();
    if (!graph || !snapshot.enabled || !this.debugCameraAuthoringControlEnabled() || typeof graph.renderer.loadDebugCameraPose !== "function") return;
    const input = this.cameraPoseInput(); input.value = "";
    this.debugCameraPosePickerRequest = Object.freeze({ connectionGeneration:this.connectedGeneration, sessionGeneration:this.sessionGeneration, graph });
    this.setDebugCameraPoseStatus(""); input.click();
  }

  /** @param {Event} event */
  async handleDebugCameraPoseFile(event) {
    const input = event.currentTarget; if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0] ?? null; const request = this.debugCameraPosePickerRequest;
    input.value = ""; this.debugCameraPosePickerRequest = null;
    if (!file || !request || !this.isDebugCameraPoseRequestCurrent(request)) return;
    try {
      if (file.size > MAXIMUM_CAMERA_POSE_FILE_BYTES) throw cameraPoseFileError("Camera pose file exceeds 16 KiB.");
      const bytes = await file.arrayBuffer();
      if (bytes.byteLength > MAXIMUM_CAMERA_POSE_FILE_BYTES) throw cameraPoseFileError("Camera pose file exceeds 16 KiB.");
      const text = new TextDecoder("utf-8", { fatal:true }).decode(bytes);
      let value; try { value = JSON.parse(text); } catch { throw cameraPoseFileError("Camera pose file is invalid."); }
      if (!this.isDebugCameraPoseRequestCurrent(request)) return;
      this.releaseDebugCameraControls();
      await request.graph.renderer.loadDebugCameraPose(value);
      if (!this.isDebugCameraPoseRequestCurrent(request)) return;
      this.setDebugCameraPoseStatus("Camera pose loaded."); this.debugCameraUiSignature = ""; this.syncDebugCameraControlState();
    } catch (error) {
      if (this.isDebugCameraPoseRequestCurrent(request)) this.setDebugCameraPoseStatus(errorMessage(error) === "Camera pose file exceeds 16 KiB." ? "Camera pose file exceeds 16 KiB." : "Camera pose file is invalid.", true);
    }
  }

  isDebugCameraPoseRequestCurrent(request) {
    return request?.connectionGeneration === this.connectedGeneration && request?.sessionGeneration === this.sessionGeneration && request?.graph === this.graph && this.debugCameraAuthoringControlEnabled();
  }

  setDebugCameraPoseStatus(message, error = false) {
    const output = this.shadowRoot?.querySelector("[data-role='debug-camera-pose-status']");
    if (!(output instanceof HTMLOutputElement)) return;
    output.textContent = String(message).slice(0, 96); output.dataset.error = error ? "true" : "false";
  }

  recordedTestInput() { return this.shadowRoot.querySelector("[data-role='recording-file']"); }

  recordedTestCanLoad() {
    return Boolean(this.graph && this.lifecycle === "connected" && !document.hidden && !this.menuOpen && this.sessionStartRequested && this.activeSessionAction === "test" && this.graph.gameplay.getSnapshot().session.purpose === "visual_test");
  }

  openRecordedTestPicker(event) {
    if (!event?.isTrusted || !this.recordedTestCanLoad()) return;
    this.recordedTestPickerRequest = { graph: this.graph, connection: this.connectedGeneration, session: this.sessionGeneration };
    this.recordedTestInput().value = "";
    this.recordedTestInput().click();
  }

  async handleRecordedTestFile(event) {
    const element = event.currentTarget, file = element.files?.[0], request = this.recordedTestPickerRequest;
    element.value = ""; this.recordedTestPickerRequest = null;
    if (!event.isTrusted || !file || !request || !this.recordedTestCanLoad()) return;
    this.recordedTestLoadAbort?.abort();
    const controller = new AbortController(); this.recordedTestLoadAbort = controller;
    const current = () => !controller.signal.aborted && request.graph === this.graph && request.connection === this.connectedGeneration && request.session === this.sessionGeneration && this.recordedTestCanLoad();
    let capture = null, adopted = false;
    this.recordedTestStatus = "Loading recording locally…"; this.renderRecordedTestControls();
    try {
      if (!current()) return;
      capture = await parsePlayMovementFile(file, { signal: controller.signal });
      if (!current()) return;
      const prepared = await prepareRecordedTest(capture, this.graph.content.getSnapshot(), { signal: controller.signal });
      if (!current()) return;
      const previous = this.recordedTestPrepared;
      this.recordedTestPlayback?.dispose(); this.recordedTestPlayback = null;
      if (previous?.capture !== capture) await previous?.capture.dispose?.();
      this.recordedTestPrepared = prepared; adopted = true; this.recordedTestStatus = "";
      this.recordedTestLoadAbort = null;
      await this.startSession("visual_test", { requireDownloaded: false });
    } catch (error) {
      if (this.graph === request.graph && !controller.signal.aborted) this.recordedTestStatus = String(error?.message ?? error).slice(0, 220);
    } finally {
      if (!adopted) await capture?.dispose?.();
      if (this.recordedTestLoadAbort === controller) this.recordedTestLoadAbort = null;
      this.renderRecordedTestControls();
    }
  }

  async clearRecordedTest(restart = true) {
    this.recordedTestLoadAbort?.abort(); this.recordedTestLoadAbort = null;
    const prepared = this.recordedTestPrepared;
    this.recordedTestPlayback?.dispose();
    this.recordedTestPrepared = null; this.recordedTestPlayback = null; this.recordedTestAdvancePending = null; this.recordedTestFrame = null; this.recordedTestBoundBinding = null; this.recordedTestPickerRequest = null; this.recordedTestStatus = "";
    this.scoringFrameEquipmentProjector = null; this.activeSessionSetup = null;
    try { await prepared?.capture.dispose?.(); }
    catch (error) { this.recordedTestStatus = `Local recording cleanup failed: ${String(error?.message ?? error)}`.slice(0, 220); }
    if (restart && this.recordedTestCanLoad()) await this.startSession("visual_test", { requireDownloaded: false });
    this.renderRecordedTestControls();
  }

  beginRecordedTestPlayback(graph) {
    const prepared = this.recordedTestPrepared;
    assertRecordedContentMatches(prepared.capture, graph.content.getSnapshot());
    this.recordedTestFrame = null; this.recordedTestBoundBinding = null;
    this.recordedTestPlayback?.dispose();
    const playback = createRecordedTestPlayback(prepared, {
      gameplay: graph.gameplay, durationSeconds: graph.audio.getStatus().durationSeconds,
      leaseSnapshot: () => this.leaseSnapshotForGameplay(),
      onFrame: frame => {
        if (this.recordedTestPlayback !== playback || this.graph !== graph) return;
        this.recordedTestFrame = frame;
        this.currentEquipmentPoses = frame.equipmentPoses ?? Object.freeze([]);
        this.scoringFrameEquipmentProjector = createFrameSplineEquipmentProjector(frame.binding.equipment, frame.pivots);
        if (this.recordedTestBoundBinding !== frame.binding) {
          this.recordedTestBoundBinding = frame.binding; this.activeSessionSetup = frame.binding.setup;
          this.applyGameSetup(graph, frame.binding.setup);
        }
      }
    });
    this.recordedTestPlayback = playback; this.recordedTestAdvancePending = null;
    playback.start(performance.now());
  }

  async runRecordedTestFrame(graph, now) {
    const playback = this.recordedTestPlayback, generation = this.sessionGeneration;
    if (this.recordedTestAdvancePending === playback) return;
    this.recordedTestAdvancePending = playback;
    const current = () => this.graph === graph && this.recordedTestPlayback === playback && this.sessionGeneration === generation;
    try {
      assertRecordedContentMatches(this.recordedTestPrepared.capture, graph.content.getSnapshot());
      await playback.advance(now, 32);
      if (!current()) return;
      this.syncRecordedTestAudio(graph, playback);
      this.syncContentPlayback(); this.renderGameplay(graph, this.recordedTestFrame?.equipmentPoses ?? Object.freeze([]));
      this.renderVisualTestTransport(); this.renderRecordedTestControls(); this.renderRuntimePresentation();
      this.displayFrameCount += 1; this.cadenceLatestFrameAtMs = now;
      const state = playback.getSnapshot();
      if (!state.playing && !state.rebuilding) this.stopFrameLoop();
      if (state.complete && graph.gameplay.getSnapshot().session.state === "completed") void this.reconcileTerminalServices(graph);
    } catch (error) {
      if (current()) { playback.pause(now); this.stopFrameLoop(); this.recordedTestStatus = String(error?.message ?? error).slice(0, 220); this.renderRecordedTestControls(); }
    } finally {
      if (current()) this.scoringFrameEquipmentProjector = null;
      if (this.recordedTestAdvancePending === playback) this.recordedTestAdvancePending = null;
    }
  }

  syncRecordedTestAudio(graph, playback) {
    if (this.recordedTestAudioPending || !this.recordedTestFrame) return;
    const status = playback.getSnapshot(), clock = this.recordedTestFrame.clock;
    const current = graph.audio.getClockSnapshot();
    const playing = status.playing && clock.playing && !status.rebuilding && !document.hidden && !this.menuOpen;
    if (playing === current.playing && Math.abs(current.positionSeconds - clock.positionSeconds) < .25) return;
    this.recordedTestAudioPending = true;
    void (async () => {
      if (current.playing) await graph.audio.pause();
      if (this.recordedTestPlayback !== playback || this.graph !== graph) return;
      if (Math.abs(graph.audio.getClockSnapshot().positionSeconds - clock.positionSeconds) >= .25) await graph.audio.seek(clock.positionSeconds);
      if (this.recordedTestPlayback !== playback || this.graph !== graph) return;
      if (playing && playback.getSnapshot().playing && !this.menuOpen && !document.hidden) await graph.audio.play();
    })().catch(error => { if (this.recordedTestPlayback === playback) this.handleError(error); }).finally(() => { this.recordedTestAudioPending = false; });
  }

  async pauseRecordedTest(graph = this.graph) {
    this.recordedTestPlayback?.pause(performance.now()); this.stopFrameLoop();
    await graph.audio.pause(); this.renderVisualTestTransport(); this.renderRecordedTestControls(); this.publish("session_changed");
  }

  async resumeRecordedTest(graph = this.graph) {
    const playback = this.recordedTestPlayback;
    if (!playback || document.hidden) return;
    if (playback.getSnapshot().complete) { await this.startSession("visual_test", { requireDownloaded: false, transportAlreadySerialized: true }); return; }
    const lease = await aeroGameMediaLeaseCoordinator.requestActionResources(this.leaseParticipant, Object.freeze(["audio"]));
    if (this.recordedTestPlayback !== playback || this.graph !== graph) return;
    if (lease.ownerInstanceId !== this.instanceId || !lease.resources.includes("audio")) throw new Error("Recording: Test audio lease is unavailable.");
    graph.gameplay.setLeaseSnapshot(lease);
    const session = graph.gameplay.getSnapshot().session;
    if (session.state === "paused_manual" && session.pauseReason !== "audio_clock_not_playing") playback.rebuild(playback.getSnapshot().index, performance.now());
    else playback.resume(performance.now());
    this.startFrameLoop(); this.renderVisualTestTransport(); this.publish("session_changed");
  }

  renderRecordedTestControls() {
    const button = this.shadowRoot?.querySelector("[data-role='recording-load']"), output = this.shadowRoot?.querySelector("[data-role='recording-status']");
    if (button) { button.disabled = !this.recordedTestCanLoad(); button.textContent = this.recordedTestPrepared || this.recordedTestLoadAbort ? "Clear Recording" : "Load Recording"; }
    if (output) {
      const status = this.recordedTestPlayback?.getSnapshot();
      let comparison = "";
      if (status?.complete) {
        const expected = this.recordedTestPrepared.capture.judgements, actual = this.graph.gameplay.getJudgements();
        const matches = expected.length === actual.length && expected.every((entry, i) => {
          const value = actual[i];
          return entry.eventId === value.eventId && entry.result === value.result && entry.tier === value.tier && entry.committedTimelinePositionMs === value.committedTimelinePositionMs && JSON.stringify(entry.diagnostics ?? []) === JSON.stringify(value.diagnostics ?? []) && (entry.timingOffsetMs === value.timingOffsetMs || typeof entry.timingOffsetMs === "number" && Math.abs(entry.timingOffsetMs - value.timingOffsetMs) < 1e-6);
        });
        comparison = matches ? " · results match" : " · results differ";
      }
      output.value = this.recordedTestStatus || (this.recordedTestPrepared ? `Recorded input · settings locked${status ? ` · ${status.index}/${status.total} ticks${status.rebuilding ? " · rebuilding" : ""}` : ""}${comparison}` : "");
    }
  }

  testPresentationAuthoringSnapshot() {
    const session=this.graph?.gameplay.getSnapshot().session;
    const visible=Boolean(this.graph&&this.sessionStartRequested&&this.activeSessionAction==="test"&&session?.purpose==="visual_test");
    const enabled=visible&&!this.recordedTestPrepared&&this.lifecycle==="connected"&&!document.hidden&&!this.menuOpen&&["playing","paused_manual","completed"].includes(String(session?.state??""));
    return Object.freeze({visible,enabled});
  }

  applyTestPresentationControls() {
    if(!this.graph||!this.testPresentationAuthoringSnapshot().enabled)return;
    const value=(name)=>{const input=this.shadowRoot?.querySelector(`[data-test-presentation-field='${name}']`);return input instanceof HTMLInputElement?Number(input.value):input instanceof HTMLSelectElement?input.value:undefined;};
    try{const config=createTestPresentationConfig(value("bounceLeadBeats"),value("bounceHeightWorldUnits"),Number(value("bounceApexPercent"))/100,value("bounceRiseEasing"),value("bounceFallEasing"),value("normalSpawnDistanceWorldUnits"),value("skyMode"),value("skyPreludeHeightWorldUnits"),value("skyPreludeDurationMs"),value("skyPreludeEasing"),value("boxingLaneSeparationWorldUnits"));this.commitTestPresentationConfig(config,"Test presentation updated.");}catch{/* invalid intermediate text leaves prior config unchanged */}
  }

  commitTestPresentationConfig(config,status){const normalized=normalizeTestPresentationConfig(config);if(!this.graph||!this.testPresentationAuthoringSnapshot().enabled)return false;this.graph.renderer.setTestPresentationConfig(normalized);this.testPresentationConfig=normalized;this.renderPresentationConfig=null;this.testPresentationStatus=status;this.renderTestPresentationControls();return true;}
  resetTestPresentation(){if(this.commitTestPresentationConfig(defaultTestPresentationConfig,"Test presentation reset."))this.renderGameplay();}
  exportTestPresentation(event){if(!event?.isTrusted||!this.testPresentationAuthoringSnapshot().enabled)return;const text=serializeTestPresentationConfig(this.testPresentationConfig),blob=new Blob([text],{type:testPresentationConfigArtifactMimeType}),url=URL.createObjectURL(blob),anchor=document.createElement("a");anchor.hidden=true;anchor.download=testPresentationConfigArtifactFilename;anchor.href=url;this.shadowRoot?.append(anchor);try{anchor.click();this.testPresentationStatus="Test presentation saved.";}finally{anchor.remove();URL.revokeObjectURL(url);this.renderTestPresentationStatus();}}
  invalidateTestPresentationPicker(){this.testPresentationPickerGeneration+=1;this.testPresentationPickerToken=null;this.testPresentationPickerRequest=null;this.testPresentationInput().value="";}
  openTestPresentationPicker(event){if(!event?.isTrusted||!this.graph||!this.testPresentationAuthoringSnapshot().enabled)return;this.invalidateTestPresentationPicker();const token=Object.freeze({}),request=Object.freeze({generation:this.testPresentationPickerGeneration,token,connectionGeneration:this.connectedGeneration,sessionGeneration:this.sessionGeneration,graph:this.graph,purpose:"visual_test",lifecycle:"connected"});this.testPresentationPickerToken=token;this.testPresentationPickerRequest=request;this.testPresentationStatus="";this.renderTestPresentationStatus();this.testPresentationInput().click();}
  async handleTestPresentationFile(event){const input=event.currentTarget;if(!(input instanceof HTMLInputElement))return;const request=this.testPresentationPickerRequest,file=input.files?.[0]??null;input.value="";if(!event.isTrusted){this.invalidateTestPresentationPicker();return;}if(!file||!request||!this.isTestPresentationRequestCurrent(request)){this.invalidateTestPresentationPicker();return;}try{if(file.size>maximumTestPresentationConfigBytes)throw new Error("invalid");const bytes=await file.arrayBuffer();if(!this.isTestPresentationRequestCurrent(request)||bytes.byteLength>maximumTestPresentationConfigBytes)throw new Error("invalid");const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);if(!this.isTestPresentationRequestCurrent(request))return;const config=parseTestPresentationConfig(text);if(!this.isTestPresentationRequestCurrent(request))return;normalizeTestPresentationConfig(config);if(!this.isTestPresentationRequestCurrent(request))return;this.commitTestPresentationConfig(config,"Test presentation loaded.");}catch{if(this.isTestPresentationRequestCurrent(request))this.setTestPresentationStatus("Test presentation is invalid.",true);}finally{if(this.testPresentationPickerRequest===request)this.invalidateTestPresentationPicker();}}
  isTestPresentationRequestCurrent(request){const state=this.testPresentationAuthoringSnapshot();return request!==null&&request===this.testPresentationPickerRequest&&request.generation===this.testPresentationPickerGeneration&&request.token===this.testPresentationPickerToken&&request.connectionGeneration===this.connectedGeneration&&request.sessionGeneration===this.sessionGeneration&&request.graph===this.graph&&request.purpose==="visual_test"&&request.lifecycle===this.lifecycle&&state.enabled;}
  setTestPresentationStatus(message,error=false){this.testPresentationStatus=String(message).slice(0,96);this.renderTestPresentationStatus(error);}
  renderTestPresentationStatus(error=false){const output=this.shadowRoot?.querySelector("[data-role='test-presentation-status']");if(output instanceof HTMLOutputElement){output.value=this.testPresentationStatus;output.dataset.error=error?"true":"false";}}
  renderTestPresentationControls(){const config=this.testPresentationConfig,values={bounceLeadBeats:config.bounceLeadBeats,bounceHeightWorldUnits:config.bounceHeightWorldUnits,bounceApexPercent:config.bounceApexFraction*100,bounceRiseEasing:config.bounceRiseEasing,bounceFallEasing:config.bounceFallEasing,normalSpawnDistanceWorldUnits:config.normalSpawnDistanceWorldUnits,skyMode:config.skyMode,skyPreludeHeightWorldUnits:config.skyPreludeHeightWorldUnits,skyPreludeDurationMs:config.skyPreludeDurationMs,skyPreludeEasing:config.skyPreludeEasing,boxingLaneSeparationWorldUnits:config.boxingLaneSeparationWorldUnits};for(const [name,value]of Object.entries(values)){const input=this.shadowRoot?.querySelector(`[data-test-presentation-field='${name}']`);if(input instanceof HTMLInputElement||input instanceof HTMLSelectElement)input.value=String(value);}const {enabled}=this.testPresentationAuthoringSnapshot();for(const control of this.shadowRoot?.querySelectorAll("[data-test-presentation-field],button[data-test-presentation-action]")??[])if(control instanceof HTMLInputElement||control instanceof HTMLSelectElement||control instanceof HTMLButtonElement)control.disabled=!enabled;this.renderTestPresentationStatus();}

  handleEnvironmentContextRestored(event) {
    const graph = this.graph; const connectionGeneration = this.connectedGeneration; const canvas = this.canvasElement();
    if (!graph || event.target !== canvas) return;
    queueMicrotask(() => {
      if (!this.isCurrent(connectionGeneration, graph) || this.canvasElement() !== canvas) return;
      if (document.hidden) { this.environmentLoadNeedsReconcile = true; return; }
      this.observeEnvironmentLoad(graph);
    });
  }

  resetEnvironmentLoadObservation() {
    this.environmentLoadGeneration += 1;
    this.environmentObservedLoadPromise = null;
    this.environmentObservedLoadId = null;
    this.environmentLoadNeedsReconcile = false;
  }

  observeEnvironmentLoad(graph = this.graph, force = false) {
    if (!graph || graph !== this.graph || this.lifecycle !== "connected") return false;
    const id = this.selectedEnvironmentId; const pending = graph.renderer.environmentLoadPromise;
    if (!force && !this.environmentLoadNeedsReconcile && pending === this.environmentObservedLoadPromise && id === this.environmentObservedLoadId) return false;
    return this.trackEnvironmentLoad(id, pending, force);
  }

  trackEnvironmentLoad(id, pending = this.graph?.renderer.environmentLoadPromise, force = false) {
    if (!this.graph || id !== this.selectedEnvironmentId) return false;
    if (!force && !this.environmentLoadNeedsReconcile && pending === this.environmentObservedLoadPromise && id === this.environmentObservedLoadId) return false;
    const graph = this.graph; const connectionGeneration = this.connectedGeneration; const sessionGeneration = this.sessionGeneration; const generation = ++this.environmentLoadGeneration;
    this.environmentObservedLoadPromise = pending; this.environmentObservedLoadId = id; this.environmentLoadNeedsReconcile = false;
    this.environmentLoadState = "loading"; this.environmentStatus = "Environment loading."; this.debugCameraUiSignature = ""; this.renderEnvironmentStatus(); this.syncDebugCameraControlState();
    void Promise.resolve(pending).then(() => this.settleEnvironmentLoad(graph, connectionGeneration, sessionGeneration, generation, id, pending), () => this.settleEnvironmentLoad(graph, connectionGeneration, sessionGeneration, generation, id, pending));
    return true;
  }

  settleEnvironmentLoad(graph, connectionGeneration, sessionGeneration, generation, id, pending) {
    if (this.graph !== graph || this.lifecycle !== "connected" || this.connectedGeneration !== connectionGeneration || this.environmentLoadGeneration !== generation || this.selectedEnvironmentId !== id || this.environmentObservedLoadPromise !== pending || this.environmentObservedLoadId !== id) return;
    if (document.hidden || this.sessionGeneration !== sessionGeneration) { this.environmentLoadNeedsReconcile = true; return; }
    const environment = graph.renderer.describe().environment;
    if (environment?.id !== id || !["ready", "error"].includes(environment.state)) return;
    this.environmentLoadNeedsReconcile = false;
    this.environmentLoadState = environment.state;
    this.environmentStatus = environment.state === "ready" ? "" : "Environment unavailable. Retry.";
    this.debugCameraUiSignature = ""; this.renderEnvironmentControls(false); this.syncDebugCameraControlState();
  }

  selectEnvironment(id) {
    const entry = this.environmentEntry(id); if (!this.graph || !entry || id === this.selectedEnvironmentId) return;
    this.environmentPickerRequest = null; this.environmentConfigInput().value = ""; this.selectedEnvironmentId = id;
    const config = this.environmentConfig(id);
    this.graph.renderer.setEnvironmentTransform(config.transform);
    this.graph.renderer.setEnvironmentAsset(entry.descriptor); this.trackEnvironmentLoad(id);
    this.renderEnvironmentControls();
  }

  applyEnvironmentControls() {
    if (!this.graph) return;
    const number = (name) => { const input = this.shadowRoot?.querySelector(`[data-environment-field='${name}']`); return input instanceof HTMLInputElement ? Number(input.value) : Number.NaN; };
    try {
      const transform = normalizeEnvironmentTransform({ position:{ x:number("position-x"), y:number("position-y"), z:number("position-z") }, rotationDegrees:{ xPitch:number("pitch"), yYaw:number("yaw"), zRoll:number("roll") }, scale:number("scale") });
      const entry = this.environmentEntry(); if (!entry) return;
      const config = normalizeEnvironmentConfig({ schema:"aerobeat/environment_asset_config", version:1, id:entry.descriptor.id, projection:"equirectangular", transform }, entry.descriptor.id);
      this.graph.renderer.setEnvironmentTransform(config.transform); this.environmentConfigs.set(entry.descriptor.id, config); this.environmentStatus = ""; this.renderEnvironmentControls();
    } catch { this.environmentStatus = "Environment transform is invalid."; this.renderEnvironmentStatus(true); }
  }

  renderEnvironmentControls(updateInputs = true) {
    const entry = this.environmentEntry(); if (!entry) return;
    const select = this.shadowRoot?.querySelector("select[data-action='environment-asset-select']"); if (select instanceof HTMLSelectElement) select.value = entry.descriptor.id;
    const collapse = this.shadowRoot?.querySelector("button[data-action='debug-controls-collapse']"); const body = this.shadowRoot?.querySelector("[data-role='visual-test-authoring-body']");
    if (collapse instanceof HTMLButtonElement) { collapse.setAttribute("aria-expanded", this.environmentControlsCollapsed ? "false" : "true"); collapse.setAttribute("aria-label", `${this.environmentControlsCollapsed ? "Expand" : "Collapse"} Visual Test controls`); collapse.textContent = this.environmentControlsCollapsed ? "›" : "⌄"; }
    if (body instanceof HTMLElement) body.hidden = this.environmentControlsCollapsed;
    if (updateInputs) {
      const transform = this.environmentConfig().transform; const values = { "position-x":transform.position.x, "position-y":transform.position.y, "position-z":transform.position.z, pitch:transform.rotationDegrees.xPitch, yaw:transform.rotationDegrees.yYaw, roll:transform.rotationDegrees.zRoll, scale:transform.scale };
      for (const [name, value] of Object.entries(values)) { const input = this.shadowRoot?.querySelector(`[data-environment-field='${name}']`); if (input instanceof HTMLInputElement) input.value = String(value); const output = this.shadowRoot?.querySelector(`[data-environment-output='${name}']`); if (output instanceof HTMLOutputElement) output.value = String(value); }
    }
    const background = this.shadowRoot?.querySelector("[data-role='environment-background-mode']"); if (background instanceof HTMLOutputElement) background.value = `Background: ${this.cameraCompositeMode === "camera" ? "Camera" : "Aero"}`;
    this.renderEnvironmentStatus();
  }

  renderEnvironmentStatus(error = false) {
    const output = this.shadowRoot?.querySelector("[data-role='environment-config-status']"); if (!(output instanceof HTMLOutputElement)) return;
    const hidden = this.cameraCompositeMode === "camera" ? "Environment hidden by Camera background." : ""; output.value = String(hidden || this.environmentStatus).slice(0, 128); output.dataset.error = !hidden && (error || this.environmentLoadState === "error") ? "true" : "false";
  }

  toggleEnvironmentControls() { this.environmentControlsCollapsed = !this.environmentControlsCollapsed; if (this.environmentControlsCollapsed) this.releaseDebugCameraControls(); this.renderEnvironmentControls(false); }

  retryEnvironmentAsset() {
    const entry = this.environmentEntry(); if (!this.graph || !entry || this.environmentLoadState !== "error") return;
    this.graph.renderer.setEnvironmentTransform(this.environmentConfig().transform); this.graph.renderer.setEnvironmentAsset(null); this.graph.renderer.setEnvironmentAsset(entry.descriptor); this.trackEnvironmentLoad(entry.descriptor.id);
  }

  exportEnvironmentConfig(event) {
    if (!event?.isTrusted || !this.debugCameraSnapshot().enabled) return;
    const artifact = serializeEnvironmentConfig(this.environmentConfig()); const blob = new Blob([artifact.bytes], { type:artifact.mimeType }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.hidden = true; anchor.download = artifact.filename; anchor.href = url; this.shadowRoot?.append(anchor); try { anchor.click(); this.environmentStatus = "Environment config saved."; } finally { anchor.remove(); URL.revokeObjectURL(url); this.renderEnvironmentStatus(); }
  }

  openEnvironmentConfigPicker(event) {
    if (!event?.isTrusted) return;
    const graph = this.graph; const entry = this.environmentEntry(); if (!graph || !entry || !this.debugCameraSnapshot().enabled) return;
    const input = this.environmentConfigInput(); input.value = ""; this.environmentPickerRequest = Object.freeze({ connectionGeneration:this.connectedGeneration, sessionGeneration:this.sessionGeneration, graph, selectedId:entry.descriptor.id }); this.environmentStatus = ""; this.renderEnvironmentStatus(); input.click();
  }

  /** @param {Event} event */
  async handleEnvironmentConfigFile(event) {
    const input = event.currentTarget; if (!(input instanceof HTMLInputElement)) return;
    if (!event.isTrusted) { input.value = ""; this.environmentPickerRequest = null; return; }
    const file = input.files?.[0] ?? null; const request = this.environmentPickerRequest; input.value = ""; this.environmentPickerRequest = null;
    if (!file || !request || !this.isEnvironmentPickerRequestCurrent(request)) return;
    try {
      if (file.size > maximumEnvironmentConfigBytes) throw new Error("large"); const bytes = await file.arrayBuffer(); if (bytes.byteLength > maximumEnvironmentConfigBytes) throw new Error("large");
      const value = JSON.parse(new TextDecoder("utf-8", { fatal:true }).decode(bytes)); const config = normalizeEnvironmentConfig(value, request.selectedId); if (!this.isEnvironmentPickerRequestCurrent(request)) return;
      request.graph.renderer.setEnvironmentTransform(config.transform); if (!this.isEnvironmentPickerRequestCurrent(request)) return;
      this.environmentConfigs.set(request.selectedId, config); this.environmentStatus = "Environment config loaded."; this.renderEnvironmentControls();
    } catch { if (this.isEnvironmentPickerRequestCurrent(request)) { this.environmentStatus = "Environment config is invalid."; this.renderEnvironmentStatus(true); } }
  }

  isEnvironmentPickerRequestCurrent(request) { return request?.connectionGeneration === this.connectedGeneration && request?.sessionGeneration === this.sessionGeneration && request?.graph === this.graph && request?.selectedId === this.selectedEnvironmentId && this.debugCameraSnapshot().enabled && !document.hidden; }

  /** @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>|null} graph */
  isPlayTransportCurrent(connectionGeneration, sessionGeneration, graph) {
    return Boolean(graph && this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) && this.sessionStartRequested && this.activeSessionAction === "start" && graph.gameplay.getSnapshot().session.purpose === "play");
  }

  /** @param {number} connectionGeneration @param {number} sessionGeneration @param {ReturnType<typeof createAeroGameServiceGraph>|null} graph */
  isVisualTestTransportCurrent(connectionGeneration, sessionGeneration, graph) {
    return Boolean(graph && this.isSessionCurrent(sessionGeneration, connectionGeneration, graph) && this.sessionStartRequested && this.activeSessionAction === "test" && graph.gameplay.getSnapshot().session.purpose === "visual_test" && (this.visualTestTransportArmedOrdinal === -1 || this.visualTestTransportArmedOrdinal >= this.sessionActionIntentOrdinal));
  }

  renderPresenters() {
    if (!this.graph) return;
    // Nobody sees the flat page while VR prepares the next playlist song: draw it once at the end (aq9l7).
    if (this.hostedVr?.preparing && this.hostedVr.afterCompletedSong && this.hostedVr.app?.xr?.active) {
      this.presentersHeld = true;
      this.syncKneeCalibrationRequirement(this.graph); this.renderRuntimePresentation();
      return;
    }
    this.presentersHeld = false;
    const versionLabel=this.shadowRoot?.querySelector("[data-role='app-version']");if(versionLabel instanceof HTMLElement&&versionLabel.textContent!==appMetadata.packageVersion)versionLabel.textContent=appMetadata.packageVersion;
    this.renderInteractionShell(); this.renderGameSetupControls(); this.renderCameraPoseControls(); this.renderColliderVolumeControls(); this.syncCameraPresentation(); this.syncDebugCameraPresentation();
    const content = this.graph.content.getSnapshot();
    const gameplay = this.graph.gameplay.getSnapshot();
    this.syncAbDownloadButton(gameplay);
    this.syncKneeCalibrationRequirement(this.graph);
    const input = this.graph.input.getSnapshot();
    const session = gameplay.session;
    setPresenter(this, "aero-calibration-badge", input.calibration);
    setPresenter(this, "aero-tracking-pause", { active: false });
    setPresenter(this, "aero-resume-countdown", { active: false });
    const selectorVariant = content.selectedVariant ?? (!content.packageId ? { rulesetId: this.lastGameplayRulesetId } : null);
    const selectorSnapshot = profilePresenterSnapshot(this.graph.profiles.getSnapshot(), selectorVariant, session.state);
    const gameplaySelector=this.shadowRoot?.querySelector("aero-prototype-selector[scope='gameplay']");if(gameplaySelector instanceof HTMLElement){const modifiers=content.selectedVariant?.modifierIds??[];gameplaySelector.setAttribute("obstacle-mode",modifiers.includes("no_obstacles")||modifiers.includes("obstacle_visual_only")?"no_obstacles":"default");}
    setPresenter(this, "aero-prototype-selector[scope='gameplay']", selectorSnapshot);
    setPresenter(this, "aero-content-import-progress", { ...this.importProgressSnapshot(), bulkReimport: this.bulkReimport });
    setPresenter(this, "aero-content-library", { ...this.libraryView, selectedPackageId: this.libraryView.selectedPackageId, preview: this.previewView, bulkReimport: this.bulkReimport });
    setPresenter(this, "aero-beatsaver-browser", { ...this.beatSaverView, preview: this.previewView });
    setPresenter(this, "aero-background-environment", content.background ?? { kind: "css-fallback" });
    setPresenter(this, "aero-fullscreen-button", this.fullscreenSnapshot());
    setPresenter(this, "aero-session-actions", this.sessionActionsSnapshot());
    const hudPartition=Array.isArray(gameplay.scorePartitions)?gameplay.scorePartitions[0]:null;
    setPresenter(this,"aero-flow-hud",{score:hudPartition?.score??0,combo:hudPartition?.combo??0,multiplier:comboMultiplierLabel(hudPartition?.combo??0)});
    this.renderVisualTestTransport();
    this.presenterCommitCount += 12;
    this.runtimeUiSignature = ""; this.renderRuntimePresentation();
  }

  renderRuntimePresentation() {
    if (!this.graph) return;
    this.syncVrButton();
    this.syncCameraPresentation();
    const content = this.graph.content.getSnapshot(); const gameplay = this.graph.gameplay.getSnapshot(); const input = this.graph.input.getSnapshot(); const session = gameplay.session;
    const hudPartition=Array.isArray(gameplay.scorePartitions)?gameplay.scorePartitions[0]:null;
    const hudScore=hudPartition?.score??0,hudCombo=hudPartition?.combo??0,hudMult=comboMultiplierLabel(hudCombo);
    const publicFriendGame = typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true;
    const pendingMessage = publicFriendGame ? this.publicFriendPendingMessage() : "";
    const runtimeMessage = runtimeStatus(content, session, input);
    const promptable = this.sessionStartRequested && !(this.radioSlot && this.radioCountIdle(gameplay));
    // The shared webcam shell owns calibration, including the gap between song owners.
    const hostedWebcam = Boolean(this.hostedFlat || this.hasAttribute?.("data-integration-hosted"));
    const measuredHand = this.bodyCalibration?.activeHand ?? this.bodyCalibration?.workoutHand;
    const workoutHand = this.workoutModifiers?.oneHanded;
    const missingArm = this.hostedFlat && this.sessionInputKind === "camera" && measuredHand && measuredHand !== workoutHand;
    const cueMessage = transientCue(this.menuOpen, promptable, session, gameplay, input, hostedWebcam, missingArm ? workoutHand ?? null : undefined);
    const action = actionableRuntimeMessage(this.lastError, this.capabilities().limitations);
    const modelDownloadProgress = publicFriendGame ? this.foregroundModelDownloadProgress() : null;
    const modelDownloadPercent = modelDownloadProgress ? Math.floor(100 * modelDownloadProgress.receivedBytes / modelDownloadProgress.totalBytes) : null;
    // Measured visibility may flip without changing the cue or other presenter
    // text; keep this read-only Play checklist independent of that signature.
    renderPlayCalibrationChecklist(this.shadowRoot, this.menuOpen, promptable && !hostedWebcam, session, gameplay, input, this.desiredGameSetup);
    const signature = JSON.stringify([runtimeMessage, pendingMessage, modelDownloadPercent, modelDownloadProgress?.modelVerified === true && this.publicModelDownloadAlmostReady === true, cueMessage, action, this.musicPrerequisite, ...(this.xrPresentation ? [] : [hudScore, hudCombo, hudMult])]);
    if (signature === this.runtimeUiSignature) return;
    this.runtimeUiSignature = signature; this.runtimeUiCommitCount += 1;
    // Hidden in VR; leaving VR changes the signature, so the page catches up then.
    if (!this.xrPresentation) setPresenter(this,"aero-flow-hud",{score:hudScore,combo:hudCombo,multiplier:hudMult});
    if (publicFriendGame) setPresenter(this, "aero-session-actions", this.sessionActionsSnapshot(modelDownloadProgress));
    const status = this.shadowRoot?.querySelector("[data-role='status']");
    if (status && status.textContent !== runtimeMessage) status.textContent = runtimeMessage;
    const cue = this.shadowRoot?.querySelector("[data-role='transient-cue']");
    if (cue instanceof HTMLElement) { if (cue.textContent !== cueMessage) cue.textContent = cueMessage; cue.hidden = cueMessage === ""; }
    const infoAction = this.shadowRoot?.querySelector("[data-role='info-action']");
    if (infoAction instanceof HTMLElement) { if (infoAction.textContent !== action) infoAction.textContent = action; infoAction.hidden = action === ""; }
    const prerequisite = this.shadowRoot?.querySelector("[data-role='music-prerequisite']");
    if (prerequisite instanceof HTMLElement) { if (prerequisite.textContent !== this.musicPrerequisite) prerequisite.textContent = this.musicPrerequisite; prerequisite.hidden = this.musicPrerequisite === ""; }
  }

  renderInteractionShell() {
    const button = this.menuButtonElement(); const drawer = this.drawerElement();
    const backdrop = this.shadowRoot?.querySelector("[data-role='menu-backdrop']");
    if (button) { button.setAttribute("aria-expanded", this.menuOpen ? "true" : "false"); button.setAttribute("aria-label", this.menuOpen ? "Close configuration menu" : "Open configuration menu"); button.dataset.menuState = this.menuOpen ? "open" : "closed"; }
    for (const input of this.shadowRoot?.querySelectorAll("input[data-action='environment-select']") ?? []) if (input instanceof HTMLInputElement) input.checked = input.value === this.environmentMode;
    if (drawer) { drawer.hidden = !this.menuOpen; drawer.setAttribute("aria-hidden", this.menuOpen ? "false" : "true"); }
    if (backdrop instanceof HTMLElement) backdrop.hidden = !this.menuOpen;
    for (const presenter of this.shadowRoot?.querySelectorAll("[data-role='drawer'] aero-prototype-selector,[data-role='drawer'] aero-beatsaver-browser,[data-role='drawer'] aero-content-import-progress,[data-role='drawer'] aero-content-library,[data-role='drawer'] aero-capabilities-panel,[data-role='drawer'] aero-error-panel,[data-role='drawer'] aero-fullscreen-button") ?? []) presenter.toggleAttribute("compact", this.menuOpen);
    setPresenter(this, "aero-session-actions", this.sessionActionsSnapshot());
  }

  selectBrowsedMap(mapId) {
    this.stopPreview();
    const map = this.browsedMaps.get(boundedIdentifier(mapId, "BeatSaver map ID").toUpperCase());
    if (!map) throw new Error("Selected BeatSaver map is unavailable");
    const versions = playableVersions(map); const version = versions[0];
    if (!version) throw new Error("Selected BeatSaver map has no playable Standard difficulty");
    const summary = mapSummary(map); const difficulties = standardDifficulties(version);
    this.beatSaverView = Object.freeze({ ...this.beatSaverView, selectedMap: summary, versions: summary.versions, selectedVersionHash: version.hash, difficulties, selectedDifficulty: difficulties[0] });
    this.renderPresenters(); return summary;
  }

  selectBrowsedVersion(versionHash) {
    this.stopPreview();
    const mapId = this.beatSaverView.selectedMap?.mapId; const map = typeof mapId === "string" ? this.browsedMaps.get(mapId.toUpperCase()) : null;
    if (!map) throw new Error("Select a BeatSaver map first");
    const version = playableVersions(map).find((entry) => entry.hash === versionHash);
    if (!version) throw new Error("Selected BeatSaver version has no playable Standard difficulty");
    const difficulties = standardDifficulties(version);
    this.beatSaverView = Object.freeze({ ...this.beatSaverView, selectedVersionHash: version.hash, difficulties, selectedDifficulty: difficulties[0] }); this.renderPresenters();
  }

  async selectLibraryPackage(target, selectionGeneration, owner, allowSamePackageRetention = false) {
    this.assertConnected(); const generation = this.connectedGeneration; const graph = this.graph;
    const ownsSelection = () => this.isLifecycleIntentOwner(owner) && selectionGeneration === this.librarySelectionGeneration;
    if (!ownsSelection()) return null;
    const before = graph.content.getSnapshot(),retainEquivalent=allowSamePackageRetention===true&&before.packageId===target.packageId;
    // 0.0.56 W4 (B6): the active Flow/Boxing mode is product state, not package
    // state — swapping songs must preserve it instead of falling back to Flow.
    const retainedRulesetId = retainEquivalent&&rulesetIds.includes(before.selectedVariant?.rulesetId) ? before.selectedVariant.rulesetId : boxingGameplayRulesetIds.includes(this.lastGameplayRulesetId) ? this.lastGameplayRulesetId : gameplayRulesetIds.flow;
    const retainedRecipeId = retainEquivalent&&conversionRecipeIds.includes(before.selectedVariant?.recipeId) ? before.selectedVariant.recipeId : this.lastBoxingRecipeId;
    if (retainEquivalent&&conversionRecipeIds.includes(retainedRecipeId)) this.lastBoxingRecipeId = retainedRecipeId;
    const modifierIds = retainEquivalent?stringList(before.selectedVariant?.modifierIds ?? [], 16):[];
    // 0.0.56 W4 (B6): if the retained mode cannot be re-resolved on the new
    // package (e.g. an import predating boxing_collider_v1 authoring), surface
    // the bounded reimport reason instead of silently resetting to Flow.
    this.pendingRetainedModeFallback = boxingGameplayRulesetIds.includes(retainedRulesetId) ? Object.freeze({ rulesetId: retainedRulesetId, recipeId: retainedRecipeId, owner }) : null;
    const memoryFamily = this.memorySongFamilies?.get(target.collectionId);
    const memoryEntry = memoryFamily?.graph === graph && memoryFamily.generation === generation
      ? memoryFamily.entries.find((entry) => entry.packageId === target.packageId) : null;
    let loaded;
    try {
      if (memoryEntry) memoryFamily.signal?.throwIfAborted();
      const candidate = preparedNextFamilies.get(this);
      const entry = candidate?.entries.find((value) => value.handle.key === target.packageKey && value.handle.packageId === target.packageId);
      const prepared = entry && candidate.collectionId === target.collectionId ? await freshNextFamily(this, entry.handle) : null;
      if (!ownsSelection()) return null;
      loaded = memoryEntry ? { package: memoryEntry.wrapper.package } : prepared ? entry.loaded : await graph.authoring.loadPackage({ key: target.packageKey, packageId: target.packageId });
    }
    catch (error) {
      if (!ownsSelection()) return null;
      if (reimportReason(error)) return this.clearStaleLibrarySelection(selectionGeneration, error, owner);
      throw error;
    }
    if (!ownsSelection()) return null;
    if (memoryEntry) this.pendingMemorySongFamily = memoryFamily;
    try {
      await this.performSelectContent(contentSource(memoryEntry
        ? { kind: "direct", package: memoryEntry.wrapper }
        : { kind: "persistence", handle: loaded.handle }), owner, memoryEntry ? null : loaded, memoryEntry ? memoryFamily.signal : undefined, memoryEntry ? memoryFamily : null);
      if (ownsSelection()) {
        const prior = this.activeMemorySongFamily;
        this.activeMemorySongFamily = memoryEntry ? memoryFamily : null;
        if (prior && prior !== this.activeMemorySongFamily && this.memorySongFamilies?.get(prior.collectionId) !== prior) this.releaseMemorySongFamily(prior);
      }
    } catch (error) {
      if (!ownsSelection()) return null;
      if (reimportReason(error)) return this.clearStaleLibrarySelection(selectionGeneration, error, owner);
      throw error;
    } finally {
      if (memoryEntry && this.pendingMemorySongFamily === memoryFamily) this.pendingMemorySongFamily = null;
      if (memoryEntry && memoryFamily.releaseWhenUnused) this.releaseMemorySongFamily(memoryFamily);
    }
    if (!ownsSelection()) return null;
    const prepared = memoryEntry ? null : await freshNextFamily(this, loaded.handle);
    if (!ownsSelection()) return null;
    const canReprocess = ["beatsaver", "local"].includes(this.libraryView.collections.find((entry) => entry.collectionId === target.collectionId)?.sourceProvider);
    if (canReprocess && prepared?.activatedPackageId !== target.packageId && typeof graph.authoring.reprocessBoxing === "function" && typeof graph.content.replaceBoxingPackage === "function") {
      try {
        const musicalKnees = await storedKneeAnalysis(loaded.package, { signal: this.activeAbort.signal });
        if (!ownsSelection()) return null;
        const replacement = await graph.authoring.reprocessBoxing({ key: target.packageKey, packageId: target.packageId }, this.boxingReprocessSettings(), musicalKnees ? { musicalKnees } : {});
        if (!ownsSelection()) return null;
        await graph.content.replaceBoxingPackage(replacement);
      } catch (error) { if (error?.code !== "source_cache_unavailable") throw error; }
    }
    if (!ownsSelection()) return null;
    const content = graph.content.getSnapshot();
    // B1.4: retain the active mode across a song change. For Boxing, prefer the
    // exact last recipe, but fall back to ANY boxing variant on the new package
    // (a different recipe must not silently reset the mode to Flow).
    const equivalent = flowGameplayRulesetIds.includes(retainedRulesetId)
      ? content.variants.find((variant) => variant.rulesetId === retainedRulesetId && (variant.recipeId===null||variant.recipeId===undefined))
      : isBoxingColliderRulesetId(retainedRulesetId)
        ? preferredBoxingColliderVariant(content.variants, false)
        : content.variants.find((variant) => variant.rulesetId === retainedRulesetId && variant.recipeId === retainedRecipeId)
          ?? content.variants.find((variant) => variant.rulesetId === retainedRulesetId);
    const fallback = content.variants.find((variant) => variant.rulesetId === gameplayRulesetIds.flow) ?? content.variants[0];
    const selected = equivalent ?? fallback;
    if (selected?.variantId && (content.selectedVariant?.variantId !== selected.variantId || modifierIds.length > 0)) await this.performSelectVariant(selected.variantId, modifierIds, owner);
    if (!ownsSelection()) return null;
    if (selected?.variantId) this.lastGameplayRulesetId = graph.content.getSnapshot().selectedVariant?.rulesetId ?? gameplayRulesetIds.flow;
    if (this.pendingRetainedModeFallback) {
      const pending = this.pendingRetainedModeFallback; this.pendingRetainedModeFallback = null;
      const targetVariant = isBoxingColliderRulesetId(pending.rulesetId)
        ? preferredBoxingColliderVariant(content.variants, false)
        : exactGameplayVariant(content.variants, pending.rulesetId, pending.recipeId);
      if (!targetVariant?.variantId) {
        const reason = Object.freeze({ code: "boxing_collider_reimport_required", message: BOXING_REIMPORT_MESSAGES.boxing_collider_reimport_required });
        this.lastError = reason;
        if (this.lifecycle === "connected") this.emitGameEvent("error", reason);
        this.renderPresenters();
      }
    }
    if (flowReimportReason(this.lastError) || (this.lastError?.code === "boxing_collider_reimport_required" && preferredBoxingColliderVariant(content.variants, false))) {
      this.lastError = null; this.renderPresenters();
    }
    return Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
  }

  async clearStaleLibrarySelection(selectionGeneration, error, owner = null) {
    if (selectionGeneration !== this.librarySelectionGeneration || (owner && !this.isLifecycleIntentOwner(owner))) return null;
    const generation = this.connectedGeneration;
    this.librarySelectionGeneration += 1;
    this.desiredLibrarySelection = null;
    this.stopPreview({ render: false });
    this.libraryView = Object.freeze({ ...this.libraryView, selectedCollectionId: null, selectedPackageId: null });
    const reason=reimportReason(error)??Object.freeze({code:"flow_obstacle_reimport_required",message:FLOW_REIMPORT_MESSAGES.flow_obstacle_reimport_required});
    this.lastError = reason;
    this.emitGameEvent("error", this.lastError);
    await this.refreshLibrary(generation, { autoSelect: false });
    if (this.isCurrent(generation) && (!owner || this.isLifecycleIntentOwner(owner))) this.renderPresenters();
    return null;
  }

  requestLibrarySelection(collectionIdValue, packageIdValue) {
    this.assertConnected(); this.invalidatePendingSessionStart();
    const target = librarySelectionTarget(this.libraryView.collections, collectionIdValue, packageIdValue);
    if (!target) return Promise.reject(new Error("Downloaded difficulty is unavailable"));
    const selectionGeneration = ++this.librarySelectionGeneration;
    this.desiredLibrarySelection = Object.freeze({ collectionId: target.collectionId, packageId: target.packageId, generation: selectionGeneration });
    const activatedCollections = activateLibraryCollection(this.libraryView.collections, target.collectionId, target.packageId);
    this.libraryView = Object.freeze({ ...this.libraryView, selectedCollectionId: target.collectionId, selectedPackageId: target.packageId, collections: activatedCollections, songs: publicLibrarySongs(activatedCollections) });
    this.stopPreview(); this.renderPresenters();
    const selection = this.enqueueLifecycleIntent("library-select", (owner) => this.selectLibraryPackage(target, selectionGeneration, owner, true));
    this.librarySelectionTail = selection.catch(() => null);
    this.pendingLibrarySelection = selection;
    selection.catch((error) => { if (selectionGeneration === this.librarySelectionGeneration) this.handleError(error); }).finally(() => { if (this.pendingLibrarySelection === selection) { this.pendingLibrarySelection = null; this.renderPresenters(); } });
    return selection;
  }

  ensureLibraryListed() {
    if (!this.graph || this.libraryView.storage) return;
    if (this.libraryListing) return this.libraryListing;
    const graph = this.graph, generation = this.connectedGeneration, view = this.libraryView;
    const listing = readLibrarySnapshot(this, generation, graph).then((snapshot) => {
      if (!snapshot || this.libraryView !== view || !this.isCurrent(generation, graph)) return;
      applyLibrarySnapshot(this, snapshot, generation, graph, { preserveSelection: true }, false);
      this.publish("library_changed");
    }).catch((error) => {
      if (this.isCurrent(generation, graph)) this.handleError(error);
    }).finally(() => {
      if (this.libraryListing === listing) this.libraryListing = null;
    });
    this.libraryListing = listing;
    return listing;
  }

  async refreshLibrary(generation = this.connectedGeneration, preferences = {}) {
    const graph = this.graph; if (!graph) return;
    const autoSelect = dataValue(preferences, "autoSelect") !== false;
    const signal = dataValue(preferences, "signal");
    signal?.throwIfAborted();
    const preparedSelection = dataValue(preferences, "preparedSelection");
    const memoryFamily = this.memorySongFamilies?.get(dataValue(preparedSelection, "collectionId"));
    if (!autoSelect && memoryFamily?.graph === graph && memoryFamily.generation === generation
      && memoryFamily.entries.some((entry) => entry.packageId === dataValue(preparedSelection, "packageId"))) {
      memoryFamily.signal?.throwIfAborted();
      if (!this.isCurrent(generation, graph)) return;
      memoryFamily.published = true;
      // These are in-memory choices, not fabricated persistence handles/package keys.
      const collections = Object.freeze([...this.libraryView.collections.filter((entry) => entry.collectionId !== memoryFamily.collectionId), memoryFamily.collection]);
      this.libraryView = Object.freeze({ ...this.libraryView, collections, songs: publicLibrarySongs(collections), selectedCollectionId: null, selectedPackageId: null });
      this.renderPresenters();
      return;
    }
    const prepared = await freshNextFamily(this);
    if (!this.isCurrent(generation, graph)) return;
    let snapshot = null;
    if (prepared?.librarySnapshot && dataValue(preferences, "preparedSelection") === prepared.selection && !autoSelect
      && prepared.graph === graph && prepared.generation === generation && !prepared.signal.aborted
      && prepared.libraryView === this.libraryView && prepared.librarySelectionGeneration === this.librarySelectionGeneration
      && prepared.authoringSnapshot === graph.authoring.getSnapshot?.() && prepared.settings === JSON.stringify(this.boxingReprocessSettings())) {
      snapshot = prepared.librarySnapshot;
      prepared.librarySnapshot = null; // Consume only this run's completed, fully checked read.
    }
    snapshot ??= !autoSelect && Object.hasOwn(preferences, "preparedSelection")
      ? await readIncomingLibrarySnapshot(this, generation, graph, preparedSelection, signal)
      : await readLibrarySnapshot(this, generation, graph);
    signal?.throwIfAborted();
    if (!snapshot) return;
    return applyLibrarySnapshot(this, snapshot, generation, graph, preferences, autoSelect);
  }

  async exportLibraryPackage(target) {
    this.assertConnected(); const generation = this.connectedGeneration; const graph = this.graph;
    const exported = await graph.authoring.exportPackage({ key: target.packageKey, packageId: target.packageId });
    if (!this.isCurrent(generation, graph)) return null;
    const url = URL.createObjectURL(new Blob([exported.bytes], { type: exported.mediaType }));
    try { const anchor = document.createElement("a"); anchor.href = url; anchor.download = exported.fileName; anchor.hidden = true; this.shadowRoot?.append(anchor); anchor.click(); anchor.remove(); }
    finally { URL.revokeObjectURL(url); }
    return Object.freeze({ fileName: exported.fileName, byteLength: exported.byteLength });
  }

  async toggleBeatSaverPreview(mapIdValue, versionHashValue) {
    this.assertConnected();
    const mapId = boundedIdentifier(mapIdValue, "BeatSaver map ID"); const versionHash = boundedIdentifier(versionHashValue, "BeatSaver version hash");
    const target = Object.freeze({ mapId, versionHash, packageId: "" });
    if (activePreview(this.previewView, target)) { this.stopPreview(); return; }
    const selectedMapId = this.beatSaverView.selectedMap?.mapId;
    if (selectedMapId !== mapId || this.beatSaverView.selectedVersionHash !== versionHash) throw new Error("Select this song version before previewing it");
    const map = this.browsedMaps.get(mapId.toUpperCase()); const version = playableVersions(map).find((entry) => entry.hash === versionHash);
    const rawUrl = version?.previewUrl;
    if (typeof rawUrl !== "string" || rawUrl.length > 2048) throw new Error("Preview is unavailable for this song");
    let url; try { url = new URL(rawUrl); } catch { throw new Error("Preview is unavailable for this song"); }
    if (url.protocol !== "https:") throw new Error("Preview is unavailable for this song");
    const privateBeatSaverAccess = typeof __AEROBEAT_PRIVATE_BEATSAVER_ACCESS__ !== "undefined" && __AEROBEAT_PRIVATE_BEATSAVER_ACCESS__ === true;
    const publicFriendGame = typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true;
    if (privateBeatSaverAccess || publicFriendGame) url = requirePrivateBeatSaverUrl(url, "preview");
    await this.startPreview(url.href, target, 0);
  }

  async toggleLibraryPreview(packageIdValue) {
    this.assertConnected();
    const packageId = boundedString(packageIdValue, "");
    const collectionId = this.libraryView.selectedCollectionId;
    const selectionTarget = librarySelectionTarget(this.libraryView.collections, collectionId, packageId);
    if (!selectionTarget || this.libraryView.selectedPackageId !== packageId) throw new Error("Select this downloaded song before previewing it");
    const target = Object.freeze({ mapId: "", versionHash: "", packageId });
    if (activePreview(this.previewView, target)) { this.stopPreview(); return; }
    const desired = this.desiredLibrarySelection;
    if (!desired || desired.collectionId !== selectionTarget.collectionId || desired.packageId !== packageId || this.graph.content.getSnapshot().packageId !== packageId) await this.requestLibrarySelection(selectionTarget.collectionId, packageId);
    const exactGeneration = this.librarySelectionGeneration;
    if (this.pendingLibrarySelection) await this.pendingLibrarySelection;
    if (exactGeneration !== this.librarySelectionGeneration || this.desiredLibrarySelection?.packageId !== packageId || this.graph.content.getSnapshot().packageId !== packageId) return;
    this.stopPreview({ render: false });
    const token = this.previewGeneration;
    this.setPreviewView("loading", target, "");
    try {
      const content = this.graph.content.getSnapshot(); const audio = content.song?.audio;
      if (!audio || typeof audio.filePath !== "string") throw new Error("Downloaded song is still loading");
      const bytes = this.graph.content.readAsset(audio.filePath); const mimeType = previewMimeType(audio.filePath);
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      if (token !== this.previewGeneration || exactGeneration !== this.librarySelectionGeneration) { URL.revokeObjectURL(objectUrl); return; }
      this.previewObjectUrl = objectUrl;
      await this.playPreview(objectUrl, target, token, 10_000);
    } catch (error) { if (token === this.previewGeneration) this.failPreview(token, target, error); }
  }

  async startPreview(sourceUrl, target, maximumMs) {
    this.stopPreview({ render: false });
    const token = this.previewGeneration;
    this.setPreviewView("loading", target, "");
    try { await this.playPreview(sourceUrl, target, token, maximumMs); }
    catch (error) { if (token === this.previewGeneration) this.failPreview(token, target, error); }
  }

  async playPreview(sourceUrl, target, token, maximumMs) {
    const audio = this.previewAudioElement();
    const playing = () => { if (token === this.previewGeneration) this.setPreviewView("playing", target, ""); };
    const ended = () => { if (token === this.previewGeneration) this.finishPreview(token, target, "ended"); };
    const failed = () => { if (token === this.previewGeneration) this.failPreview(token, target, new Error("Preview playback failed")); };
    this.previewListeners = Object.freeze({ playing, ended, failed });
    audio.addEventListener("playing", playing); audio.addEventListener("ended", ended); audio.addEventListener("error", failed);
    audio.preload = "auto"; audio.src = sourceUrl; audio.currentTime = 0; audio.load();
    await Promise.resolve(audio.play());
    if (token !== this.previewGeneration) return;
    if (this.previewView.state === "loading") this.setPreviewView("playing", target, "");
    if (maximumMs > 0) this.previewTimer = globalThis.setTimeout(() => { if (token === this.previewGeneration) this.finishPreview(token, target, "ended"); }, maximumMs);
  }

  finishPreview(token, target, state) {
    if (token !== this.previewGeneration) return;
    this.cleanupPreviewMedia();
    this.previewGeneration += 1;
    this.previewView = previewView(state, target, "");
    this.renderPresenters();
  }

  failPreview(token, target, _error) {
    if (token !== this.previewGeneration) return;
    this.cleanupPreviewMedia();
    this.previewGeneration += 1;
    this.previewView = previewView("error", target, "Preview unavailable. Try again.");
    this.renderPresenters();
  }

  stopPreview(options = {}) {
    this.previewGeneration += 1;
    this.cleanupPreviewMedia();
    this.previewView = emptyPreviewView();
    if (options.render !== false && this.lifecycle === "connected") this.renderPresenters();
  }

  cleanupPreviewMedia() {
    if (this.previewTimer) globalThis.clearTimeout(this.previewTimer); this.previewTimer = 0;
    const audio = this.shadowRoot?.querySelector("audio[data-role='preview']");
    if (audio instanceof HTMLAudioElement) {
      const listeners = this.previewListeners;
      if (listeners) { audio.removeEventListener("playing", listeners.playing); audio.removeEventListener("ended", listeners.ended); audio.removeEventListener("error", listeners.failed); }
      try { audio.pause(); } catch { /* best-effort private preview cleanup */ }
      audio.removeAttribute("src");
      try { audio.load(); } catch { /* detached media may reject load */ }
    }
    this.previewListeners = null;
    const objectUrl = this.previewObjectUrl; this.previewObjectUrl = null;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }

  setPreviewView(state, target, errorMessage) { this.previewView = previewView(state, target, errorMessage); this.renderPresenters(); }
  previewAudioElement() { const value = this.shadowRoot?.querySelector("audio[data-role='preview']"); if (!(value instanceof HTMLAudioElement)) throw new Error("Preview audio surface missing"); return value; }

  async handleLocalZip(event) {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || !input.files?.[0]) return;
    const file = input.files[0]; input.value = "";
    const options = { sourceId: file.name.replace(/\.zip$/iu, "").slice(0, 256) || "local" };
    try { await this.importLocalZip(file, options); } catch (error) { this.handleError(error); }
  }

  async handleInteractionClick(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    const action = path.find((entry) => entry instanceof HTMLElement && entry.dataset?.action)?.dataset?.action;
    if (action === "menu-toggle") this.setMenuOpen(!this.menuOpen);
    else if (action === "menu-close" || action === "menu-backdrop") this.setMenuOpen(false);
    else if (action === "debug-camera-reset") this.resetDebugCamera();
    else if (action === "debug-camera-load" && event.isTrusted) this.openDebugCameraPosePicker();
    else if (action === "debug-camera-export" && event.isTrusted) this.exportDebugCameraPose();
    else if (action === "debug-camera-speed") this.toggleDebugCameraSpeed();
    else if (action === "debug-controls-collapse") this.toggleEnvironmentControls();
    else if (action === "environment-config-load" && event.isTrusted) this.openEnvironmentConfigPicker(event);
    else if (action === "environment-config-save" && event.isTrusted) this.exportEnvironmentConfig(event);
    else if (action === "environment-asset-retry") this.retryEnvironmentAsset();
    else if (action === "recording-load" && event.isTrusted) { if (this.recordedTestPrepared || this.recordedTestLoadAbort) void this.clearRecordedTest(); else this.openRecordedTestPicker(event); }
    else if (action === "test-presentation-reset") this.resetTestPresentation();
    else if (action === "test-presentation-load" && event.isTrusted) this.openTestPresentationPicker(event);
    else if (action === "test-presentation-save" && event.isTrusted) this.exportTestPresentation(event);
    else if (action === "equipment-config-reset") this.resetEquipmentConfig();
    else if (action === "equipment-config-export" && event.isTrusted) this.exportEquipmentConfig(event);
    else if (action === "environment-select") { const input = path.find((entry) => entry instanceof HTMLInputElement && entry.dataset.action === "environment-select"); if (input instanceof HTMLInputElement && input.checked) this.setEnvironmentMode(input.value); }
    else if (action === "ui-scale-select") { const select = path.find((entry) => entry instanceof HTMLSelectElement && entry.dataset.action === "ui-scale-select"); if (select instanceof HTMLSelectElement) this.setUiScale(Number(select.value)); }
    else if (action === "render-quality-select") { const select = path.find((entry) => entry instanceof HTMLSelectElement && entry.dataset.action === "render-quality-select"); if (select instanceof HTMLSelectElement) { try { setGameSetupSnapshot({ ...getGameSetupSnapshot(), renderScale: Number(select.value) }); } catch { /* invalid value */ } } }
    else if (action === "camera-pose-reset") this.resetCameraPose(this.cameraControlMode());
     else if (action === "download-data") this.downloadAbJudgementCapture();
  }

  handleInteractionInput(event) {
    const target = event.target;
    if((target instanceof HTMLInputElement||target instanceof HTMLSelectElement)&&target.dataset.gameSetupField){if(target instanceof HTMLInputElement&&target.type==="number"&&event.type==="input"){this.gameSetupDrafts.set(target.dataset.gameSetupField,{value:target.value,error:""});this.renderGameSetupError(target.dataset.gameSetupField,"");}else if(event.type==="change")this.applyGameSetupControl(target);}
    else if(target instanceof HTMLInputElement&&target.dataset.colliderVolumeField&&event.type==="change")this.applyColliderVolumeControl(target);
    else if(target instanceof HTMLInputElement&&target.dataset.kneeColliderVolumeField&&event.type==="change")this.applyKneeColliderVolumeControl(target);
    else if (target instanceof HTMLSelectElement && target.dataset.action === "environment-asset-select" && event.type === "change") this.selectEnvironment(target.value);
    else if (target instanceof HTMLInputElement && target.dataset.cameraPoseField && event.type === "change") {
      const mode = this.cameraControlMode(); const field = target.dataset.cameraPoseField;
      const pose = this.cameraPoses[mode];
      if (!["y", "z", "xPitch", "yYaw"].includes(field) || !target.validity.valid || !Number.isFinite(target.valueAsNumber)) { this.renderCameraPoseControls(); return; }
      const values = { y: pose.position.y, z: pose.position.z, xPitch: pose.rotationEulerDegrees.xPitch, yYaw: pose.rotationEulerDegrees.yYaw };
      values[field] = target.valueAsNumber;
      try { this.setCameraPose(mode, values); } catch { target.value = String(field === "y" || field === "z" ? pose.position[field] : pose.rotationEulerDegrees[field]); }
    }
    else if (target instanceof HTMLInputElement && target.dataset.environmentField) this.applyEnvironmentControls();
    else if ((target instanceof HTMLInputElement || target instanceof HTMLSelectElement) && target.dataset.testPresentationField) this.applyTestPresentationControls();
    else if (target instanceof HTMLInputElement && target.dataset.equipmentPreviewToggle === "true") this.setTestEquipmentVisible(target.checked);
    else if (target instanceof HTMLInputElement && target.dataset.testAutomaticFeedbackToggle === "true") this.setTestAutomaticFeedbackEnabled(target.checked);
    else if (target instanceof HTMLInputElement && target.dataset.testWebcamFps === "true" && event.type === "change") this.setTestWebcamFps(target.valueAsNumber);
    else if (target instanceof HTMLInputElement && target.dataset.equipmentMouseHand && target.checked) this.setTestEquipmentMouseHand(target.value);
    else if ((target instanceof HTMLInputElement || target instanceof HTMLSelectElement) && target.dataset.equipmentConfigField) this.applyEquipmentConfigControl(target);
    else if (target instanceof HTMLInputElement && target.dataset.kneePadRotation && event.type === "change") this.applyKneePadRotationControl(target);
  }

  handleInteractionBlur(event){const target=event.target;if(!(target instanceof HTMLInputElement)||target.type!=="number"||!target.dataset.gameSetupField||!this.gameSetupDrafts.has(target.dataset.gameSetupField))return;if(target.validity.valid&&Number.isFinite(target.valueAsNumber))this.applyGameSetupControl(target);else{this.gameSetupDrafts.delete(target.dataset.gameSetupField);this.renderGameSetupControls();this.renderGameSetupError(target.dataset.gameSetupField,"Enter a value within the allowed range and step.");}}

  handleInteractionKeydown(event) {
    if (!(event instanceof KeyboardEvent)) return;
    const target=event.target;if(event.key==="Enter"&&target instanceof HTMLInputElement&&target.type==="number"&&target.dataset.gameSetupField){event.preventDefault();this.applyGameSetupControl(target);return;}
    if (event.key === "Escape" && this.menuOpen) { event.preventDefault(); this.setMenuOpen(false); return; }
    if (event.key !== "Tab" || !this.menuOpen) return;
    const drawer = this.shadowRoot?.querySelector("[data-role='drawer']"); const menuButton = this.menuButtonElement();
    if (!(drawer instanceof HTMLElement) || !menuButton) return;
    const focusable = [menuButton, ...deepFocusable(drawer)];
    const first = focusable[0]; const last = focusable[focusable.length - 1]; const active = deepActiveElement(this.shadowRoot);
    if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  }

  setMenuOpen(open, options = {}) {
    if (!this.graph || this.menuOpen === open) return;
    const graph = this.graph; const session = graph.gameplay.getSnapshot().session; const visualTest = session.purpose === "visual_test"; const transitionGeneration = ++this.menuTransitionGeneration;
    if (open) {
      this.invalidateTestPresentationPicker(); this.testPresentationAuthoringEnabled=false;
      this.menuFocusRestore = this.menuButtonElement();
      this.menuOpen = true; this.menuPauseArmed = false;
      if (session.state === "completed" || session.state === "stopped") {
        this.menuDisposition = "terminal";
        this.menuPauseTail = this.reconcileTerminalServices(graph);
      } else {
        this.menuDisposition = "active-paused";
        this.detachPrivateCameraPresentation();
        const now = Math.max(performance.now(), Number(session.timestampMs ?? 0));
        try { graph.gameplay.pause(now, "configuration_menu"); } catch { /* unconfigured */ }
        this.menuPauseTail = Promise.allSettled([graph.audio.pause(), graph.cv.stop()]).then(() => {
          if (!this.isCurrent(this.connectedGeneration, graph)) return;
          try { this.synchronizePausedClock(graph); } catch { /* unconfigured */ }
          if (this.menuOpen && this.menuTransitionGeneration === transitionGeneration && this.menuDisposition === "active-paused") { this.menuPauseArmed = true; this.renderPresenters(); }
        });
      }
    } else {
      this.stopPreview();
      const disposition = this.menuDisposition; const pauseTail = this.menuPauseTail;
      this.menuOpen = false; this.menuPauseArmed = false; this.menuDisposition = "none";
      if (options.freshSession !== true && disposition === "active-paused") void pauseTail.then(() => {
        if (!this.isCurrent(this.connectedGeneration, graph) || this.menuOpen || this.menuTransitionGeneration !== transitionGeneration) return;
        this.menuPauseArmed = true;
        if (visualTest && (this.pendingSessionAction !== "" || this.menuStarting)) { /* auto-resume guard: a newly queued/starting action owns the next controlled fresh restart, so do not resume the outgoing Test transport here */ }
        else if (visualTest) { if (this.recordedTestPlayback || graph.gameplay.getSnapshot().session.state === "paused_manual") void this.resumeVisualTestFromMenu(graph).finally(() => { if (this.graph === graph) this.menuPauseArmed = false; }); }
        else { this.menuPauseArmed = false; if (this.sessionStartRequested && this.activeSessionAction === "start") void this.recoverPlayCamera().catch((error) => { if (this.isCurrent(this.connectedGeneration, graph)) { this.menuOpen = true; this.menuDisposition = "active-paused"; this.handleError(error); } }); }
      });
    }
    this.renderPresenters(); this.publish("session_changed");
    queueMicrotask(() => requestAnimationFrame(() => {
      if (!this.isConnected) return;
      if (this.menuOpen) this.menuButtonElement()?.focus();
      else (this.menuFocusRestore?.isConnected ? this.menuFocusRestore : this.menuButtonElement())?.focus();
    }));
  }

  async resumeVisualTestFromMenu(graph) {
    if (this.recordedTestPlayback) { await this.resumeRecordedTest(graph); return; }
    const generation = this.connectedGeneration;
    try {
      graph.gameplay.setLeaseSnapshot(aeroGameMediaLeaseCoordinator.snapshot());
      graph.gameplay.resume(Math.max(performance.now(), Number(graph.gameplay.getSnapshot().session.timestampMs ?? 0)));
      if (!this.isCurrent(generation, graph) || this.menuOpen) return;
      this.syncAudioForGameplay(); this.startFrameLoop(); this.syncContentPlayback(); this.publish("session_changed");
    } catch (error) { if (this.isCurrent(generation, graph)) this.handleError(error); }
  }

  async startFromMenu(purpose) {
    if (!this.graph) return;
    const graph = this.graph; const generation = this.connectedGeneration;
    try {
      if (!this.downloadedPlayable() && !this.pendingLibrarySelection) {
        this.musicPrerequisite = "Download Music first.";
        this.menuOpen = true; this.renderPresenters(); this.focusMusicSection();
        return;
      }
      const result = this.startSession(purpose, { requireDownloaded: true }); const actionIntentOrdinal = this.sessionActionIntentOrdinal;
      await result;
      const expectedAction = purpose === "visual_test" ? "test" : "start";
      if (!this.isCurrent(generation, graph) || this.sessionActionIntentOrdinal !== actionIntentOrdinal || !this.sessionStartRequested || this.activeSessionAction !== expectedAction) return;
      this.setMenuOpen(false, { freshSession: true });
    } catch (error) { if (this.isCurrent(generation, graph)) { this.handleError(error); this.menuOpen = true; this.renderPresenters(); } }
  }

  async ensurePlayableMusicSelection() {
    if (!this.graph) return false;
    let content = this.graph.content.getSnapshot();
    if (playableContent(content)) { this.configureGameplayFromContent(false); return true; }
    const firstVariant = content.state === "ready" && content.packageId ? content.variants?.[0] : null;
    if (firstVariant?.variantId) {
      await this.selectVariant(firstVariant.variantId);
      content = this.graph?.content.getSnapshot();
      if (playableContent(content)) { this.configureGameplayFromContent(false); return true; }
    }
    return false;
  }

  selectedDownloadedContentPlayable() {
    if (!this.graph) return false;
    const packageId = this.libraryView.selectedPackageId;
    const target = librarySelectionTarget(this.libraryView.collections, this.libraryView.selectedCollectionId, packageId);
    return Boolean(target && packageId && this.graph.content.getSnapshot().packageId === packageId && playableContent(this.graph.content.getSnapshot()));
  }

  downloadedPlayable() { return !this.pendingLibrarySelection && this.selectedDownloadedContentPlayable(); }

  publicFriendPendingMessage() {
    return this.menuOpen && this.menuStarting && !this.lastError
      ? publicFriendPendingStatus(this.pendingSessionAction, this.pendingSessionActionOrdinal, this.sessionActionIntentOrdinal, this.lifecycleIntentActiveGeneration, this.lifecycleIntentGeneration)
      : "";
  }
  /** Poll only the current public foreground CV load; never restart gameplay's stopped display loop. */
  watchPublicModelDownload(owner, sessionGeneration, actionGeneration, ordinal) {
    if (typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ === "undefined" || __AEROBEAT_PUBLIC_FRIEND_GAME__ !== true) return () => {};
    const current = () => this.isActionIntentOwner(owner, sessionGeneration, actionGeneration) &&
      this.pendingSessionActionOrdinal === this.sessionActionIntentOrdinal &&
      ((this.pendingSessionAction === "start" && this.sessionActionIntentOrdinal === ordinal) ||
        (this.pendingSessionAction === "test" && this.sessionActionIntentOrdinal > ordinal &&
          this.publicFriendPendingMessage().startsWith("Test queued"))) &&
      this.menuOpen && this.menuStarting && !this.lastError &&
      this.graph?.cv.getStatus().lifecycleState === "loading";
    if (!current()) return () => {};
    this.publicModelDownloadAlmostReady = false;
    let lastPercent = null;
    let modelFullSince = null;
    const timer = globalThis.setInterval(() => {
      if (!current()) { this.publicModelDownloadAlmostReady = false; globalThis.clearInterval(timer); return; }
      const progress = this.foregroundModelDownloadProgress();
      const percent = progress ? Math.floor(100 * progress.receivedBytes / progress.totalBytes) : null;
      if (percent === 100 && modelFullSince === null) modelFullSince = globalThis.performance.now();
      if (percent !== 100) modelFullSince = null;
      const almostReady = progress?.modelVerified === true && percent === 100 && modelFullSince !== null &&
        globalThis.performance.now() - modelFullSince >= 300;
      if (percent !== lastPercent || almostReady !== this.publicModelDownloadAlmostReady) {
        lastPercent = percent;
        this.publicModelDownloadAlmostReady = almostReady;
        this.renderRuntimePresentation();
      }
    }, 100);
    return () => { this.publicModelDownloadAlmostReady = false; globalThis.clearInterval(timer); };
  }
  foregroundModelDownloadProgress() {
    if (typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ === "undefined" || __AEROBEAT_PUBLIC_FRIEND_GAME__ !== true ||
        !this.menuOpen || !this.menuStarting || this.lastError || !this.graph ||
        this.pendingSessionActionOrdinal === 0 || this.pendingSessionActionOrdinal !== this.sessionActionIntentOrdinal ||
        (this.pendingSessionAction !== "start" && this.pendingSessionAction !== "test") ||
        this.lifecycleIntentActiveGeneration === 0 || this.lifecycleIntentActiveGeneration > this.lifecycleIntentGeneration ||
        this.graph.cv.getStatus().lifecycleState !== "loading") return null;
    const progress = this.graph.cv.getModelDownloadProgress?.();
    return progress?.verified === true && Number.isSafeInteger(progress.receivedBytes) && progress.receivedBytes >= 0 &&
      Number.isSafeInteger(progress.totalBytes) && progress.totalBytes > 0 && progress.receivedBytes <= progress.totalBytes
      ? Object.freeze({ receivedBytes: Math.min(progress.receivedBytes, mediaPipeDefaultModelSizeBytes),
          totalBytes: mediaPipeDefaultModelSizeBytes,
          ...(progress.modelVerified === true && progress.receivedBytes >= mediaPipeDefaultModelSizeBytes ? { modelVerified: true } : {}) }) : null;
  }
  sessionActionsSnapshot(modelDownloadProgress = this.foregroundModelDownloadProgress()) {
    const actions = { downloadedPlayable: this.downloadedPlayable(), activeAction: this.activeSessionAction, pendingAction: this.pendingSessionAction };
    const download = modelDownloadProgress && this.publicModelDownloadAlmostReady === true && modelDownloadProgress.modelVerified === true &&
      modelDownloadProgress.receivedBytes === modelDownloadProgress.totalBytes
      ? Object.freeze({ ...modelDownloadProgress, almostReady: true }) : modelDownloadProgress;
    return Object.freeze(typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true
      ? { ...actions, pendingStatus: this.publicFriendPendingMessage(), ...(download ? { modelDownloadProgress: download } : {}) } : actions);
  }
  invalidatePendingSessionStart() { if (!this.pendingSessionAction && !this.menuStarting) return false; this.sessionActionGeneration += 1; this.sessionGeneration += 1; this.sessionStartRequested = false; this.activeSessionAction = ""; this.pendingSessionActionOrdinal = 0; this.pendingSessionAction = ""; this.menuStarting = false; this.stopFrameLoop(); this.renderPresenters(); return true; }
  isSessionCurrent(sessionGeneration, connectionGeneration, graph) { return this.sessionGeneration === sessionGeneration && this.isCurrent(connectionGeneration, graph); }

  focusMusicSection() {
    queueMicrotask(() => requestAnimationFrame(() => {
      const section = this.shadowRoot?.querySelector("[data-section='music']");
      if (section instanceof HTMLElement) section.focus();
    }));
  }

  installGameSetupControls() {
    const content=this.drawerElement()?.querySelector(".drawer-content");if(!(content instanceof HTMLElement))return;const section=document.createElement("section");section.className="drawer-section";section.dataset.section="game-setup";section.tabIndex=-1;const heading=document.createElement("h2");heading.textContent="Game Setup";section.append(heading);
    for(const [field,text] of [["obstaclesEnabled","Obstacles"],["showGameplayGrid","Show 4 × 3 grid"],["noseMarkerVisible","Nose marker"],["visibleToleranceRange","Visible tolerance range"],["visibleColliderRadius","Visible collider radius"],["visibleWristObstacleRadius","Visible wrist obstacle radius"]]){const label=document.createElement("label");label.className="environment-option";const input=document.createElement("input");input.type="checkbox";input.dataset.gameSetupField=field;if(field==="showGameplayGrid")input.dataset.action="show-gameplay-grid";const span=document.createElement("span");span.textContent=text;label.append(input,span);section.append(label);}
    // Fixed Nose parallax is always on for eligible measured Play at X/Y=1.1;
    // neither axis nor the enable flag has a Game Setup control.
    // W3-C: Spawn override, bomb/marker scales, and the Guidance bands select
    // remain hidden from the drawer. Guidance bands are locked to the
    // "target_arrivals" renderer input.
    // T11+T12 (0.0.75): Collider timing window, Collider radius, Direction
    // tolerance, and all five Hazard vignette options are hidden (the values
    // feel good; colliders now drive hit detection so the timing window is
    // moot). The fields stay in the snapshot, data-intact.
    const spacingLabel=document.createElement("label");spacingLabel.className="game-setup-number-row";
    const spacingText=document.createElement("span");spacingText.textContent="Guard spacing";
    const spacingInput=document.createElement("input");spacingInput.type="number";spacingInput.min="0";spacingInput.max="2";spacingInput.step="any";spacingInput.dataset.gameSetupField="guardSpacing";spacingInput.setAttribute("aria-describedby","game-setup-guardSpacing-error");
    const spacingError=document.createElement("small");spacingError.id="game-setup-guardSpacing-error";spacingError.dataset.gameSetupError="guardSpacing";spacingError.setAttribute("aria-live","polite");
    spacingLabel.append(spacingText,spacingInput,spacingError);section.append(spacingLabel);
    const handGapLabel=document.createElement("label");handGapLabel.className="game-setup-number-row";
    const handGapText=document.createElement("span");handGapText.textContent="Minimum gap between same-hand beats (ms)";
    const handGapInput=document.createElement("input");handGapInput.type="number";handGapInput.min="0";handGapInput.max="2000";handGapInput.step="1";handGapInput.dataset.gameSetupField="sameHandPunchMinGapMs";
    handGapLabel.append(handGapText,handGapInput);section.append(handGapLabel);
    for(const [field,title] of [["repeatedPunchSwitchChancePercent","Repeated punch: switch hand (%)"],["repeatedGuardReplaceChancePercent","Repeated guards: replace with punch (%)"]]){const label=document.createElement("label");label.className="game-setup-number-row";const text=document.createElement("span");text.textContent=title;const input=document.createElement("input");input.type="number";input.min="0";input.max="100";input.step="1";input.dataset.gameSetupField=field;label.append(text,input);section.append(label);}
    const kneeToggleLabel=document.createElement("label");kneeToggleLabel.className="environment-option";const kneeToggleInput=document.createElement("input");kneeToggleInput.type="checkbox";kneeToggleInput.dataset.gameSetupField="kneeStrikesEnabled";const kneeToggleText=document.createElement("span");kneeToggleText.textContent="Knee strikes";kneeToggleLabel.append(kneeToggleInput,kneeToggleText);section.append(kneeToggleLabel);
    const kneeChanceLabel=document.createElement("label");kneeChanceLabel.className="game-setup-number-row";const kneeChanceText=document.createElement("span");kneeChanceText.textContent="Knee strike chance (%)";const kneeChanceInput=document.createElement("input");kneeChanceInput.type="number";kneeChanceInput.min="0";kneeChanceInput.max="100";kneeChanceInput.step="1";kneeChanceInput.dataset.gameSetupField="kneeStrikeChancePercent";kneeChanceLabel.append(kneeChanceText,kneeChanceInput);section.append(kneeChanceLabel);
    const heightGroup=document.createElement("fieldset");heightGroup.className="gameplay-camera-controls";heightGroup.dataset.role="boxing-height-offset-group";const heightLegend=document.createElement("legend");heightLegend.textContent="Boxing heights from calibrated shoulders (world units)";heightGroup.append(heightLegend);
    for(const [family,title] of [["straight","Straight Punch"],["hook","Hook"],["uppercut","Uppercut"],["guard","Guard"],["knee","Knee Strike"]]){const label=document.createElement("label");label.className="game-setup-number-row";const text=document.createElement("span");text.textContent=`${title} height offset (WU)`;const input=document.createElement("input");input.type="number";input.min="-4";input.max="4";input.step="0.05";input.dataset.gameSetupField=`boxingHeightOffset:${family}`;label.append(text,input);heightGroup.append(label);}section.append(heightGroup);
    for(const [field,title,max] of [["wristBombColliderScale","Wrist Bomb Collider Scale",2]]){const label=document.createElement("label");label.className="game-setup-number-row";const text=document.createElement("span");text.textContent=title;const input=document.createElement("input");input.type="number";input.min="0";input.max=String(max);input.step="any";input.dataset.gameSetupField=field;input.setAttribute("aria-describedby",`game-setup-${field}-error`);const error=document.createElement("small");error.id=`game-setup-${field}-error`;error.dataset.gameSetupError=field;error.setAttribute("aria-live","polite");label.append(text,input,error);section.append(label);}
    // 0.0.90 (htsg): Note appearance distance toggle + custom distance input.
    const spawnToggleLabel=document.createElement("label");spawnToggleLabel.className="environment-option";
    const spawnToggleInput=document.createElement("input");spawnToggleInput.type="checkbox";spawnToggleInput.dataset.gameSetupField="spawnDistanceOverrideEnabled";
    const spawnToggleText=document.createElement("span");spawnToggleText.textContent="Note appearance: custom distance";
    spawnToggleLabel.append(spawnToggleInput,spawnToggleText);section.append(spawnToggleLabel);
    const spawnDistLabel=document.createElement("label");spawnDistLabel.className="game-setup-number-row";
    const spawnDistText=document.createElement("span");spawnDistText.textContent="Appearance distance (world units)";
    const spawnDistInput=document.createElement("input");spawnDistInput.type="number";spawnDistInput.min="3";spawnDistInput.max="72";spawnDistInput.step="any";spawnDistInput.dataset.gameSetupField="spawnDistanceOverrideWorldUnits";spawnDistInput.setAttribute("aria-describedby","game-setup-spawnDistanceOverrideWorldUnits-error");
    const spawnDistMs=document.createElement("span");spawnDistMs.className="game-setup-ms-equivalent";spawnDistMs.dataset.role="spawn-distance-ms";
    const spawnDistError=document.createElement("small");spawnDistError.id="game-setup-spawnDistanceOverrideWorldUnits-error";spawnDistError.dataset.gameSetupError="spawnDistanceOverrideWorldUnits";spawnDistError.setAttribute("aria-live","polite");
    spawnDistLabel.append(spawnDistText,spawnDistInput,spawnDistMs,spawnDistError);section.append(spawnDistLabel);
    content.prepend(section);
    const colliderGroup=document.createElement("fieldset");colliderGroup.className="gameplay-camera-controls";const colliderLegend=document.createElement("legend");colliderLegend.dataset.role="collider-volume-mode";colliderGroup.append(colliderLegend);
    const visibleLabel=document.createElement("label");visibleLabel.className="environment-option";const visibleInput=document.createElement("input");visibleInput.type="checkbox";visibleInput.dataset.colliderVolumeField="colliderVisible";const visibleText=document.createElement("span");visibleText.textContent="Show collider volume";visibleLabel.append(visibleInput,visibleText);colliderGroup.append(visibleLabel);
    for(const [field,title] of [["colliderScale","Collider scale"],["colliderDepthForward","Depth + (forward)"],["colliderDepthBackward","Depth − (backward)"]]){const label=document.createElement("label");label.className="game-setup-number-row";const text=document.createElement("span");text.textContent=title;const input=document.createElement("input");input.type="number";input.min="0";input.step="any";input.dataset.colliderVolumeField=field;label.append(text,input);colliderGroup.append(label);}
    const rearDirectionLabel=document.createElement("label");rearDirectionLabel.className="environment-option";const rearDirectionInput=document.createElement("input");rearDirectionInput.type="checkbox";rearDirectionInput.dataset.colliderVolumeField="colliderDepthBackwardAthleteFacing";rearDirectionInput.title="Uses the Depth − amount. Takes effect on the next Play/Test run.";const rearDirectionText=document.createElement("span");rearDirectionText.textContent="Keep depth− aimed toward athlete";rearDirectionLabel.append(rearDirectionInput,rearDirectionText);colliderGroup.append(rearDirectionLabel);
    section.append(colliderGroup);
    const kneeColliderGroup=document.createElement("fieldset");kneeColliderGroup.className="gameplay-camera-controls";kneeColliderGroup.dataset.role="knee-collider-volume-group";const kneeColliderLegend=document.createElement("legend");kneeColliderLegend.textContent="Boxing knee pad collider";kneeColliderGroup.append(kneeColliderLegend);
    const kneeVisibleLabel=document.createElement("label");kneeVisibleLabel.className="environment-option";const kneeVisibleInput=document.createElement("input");kneeVisibleInput.type="checkbox";kneeVisibleInput.dataset.kneeColliderVolumeField="colliderVisible";const kneeVisibleText=document.createElement("span");kneeVisibleText.textContent="Show collider volume";kneeVisibleLabel.append(kneeVisibleInput,kneeVisibleText);kneeColliderGroup.append(kneeVisibleLabel);
    for(const [field,title] of [["colliderScale","Collider scale"],["colliderDepthForward","Depth + (forward)"],["colliderDepthBackward","Depth − (backward)"]]){const label=document.createElement("label");label.className="game-setup-number-row";const text=document.createElement("span");text.textContent=title;const input=document.createElement("input");input.type="number";input.min="0";input.step="any";input.dataset.kneeColliderVolumeField=field;label.append(text,input);kneeColliderGroup.append(label);}
    section.append(kneeColliderGroup);
    // B2.4: populate the UI scale preset select and reflect the persisted value.
    const scaleSelect=this.shadowRoot?.querySelector("select[data-action='ui-scale-select']");
    if(scaleSelect instanceof HTMLSelectElement){for(const preset of AeroGame.uiScalePresets){const option=document.createElement("option");option.value=String(preset.value);option.textContent=`${preset.label} (${Math.round(preset.value*100)}%)`;scaleSelect.append(option);}scaleSelect.value=String(this.uiScale);}
    const qualitySelect=this.shadowRoot?.querySelector("select[data-action='render-quality-select']");
    if(qualitySelect instanceof HTMLSelectElement){qualitySelect.value=String(this.desiredGameSetup.renderScale);}
    const cameraGroup = document.createElement("fieldset"); cameraGroup.className = "gameplay-camera-controls"; cameraGroup.style.display = "none"; // camera settings locked in — hidden
    const legend = document.createElement("legend"); legend.dataset.role = "camera-pose-mode"; cameraGroup.append(legend);
    for (const [field, title, limits] of [
      ["y", "Height (Y)", gameplayCameraPoseBounds.position.y], ["z", "Depth (Z)", gameplayCameraPoseBounds.position.z],
      ["xPitch", "Pitch (degrees)", gameplayCameraPoseBounds.rotationEulerDegrees.xPitch],
      ["yYaw", "Yaw (degrees)", gameplayCameraPoseBounds.rotationEulerDegrees.yYawInput]
    ]) {
      const label = document.createElement("label"); label.className = "game-setup-number-row";
      const span = document.createElement("span"); span.textContent = title;
      const input = document.createElement("input"); input.type = "number"; input.min = String(limits[0]); input.max = String(limits[1]); input.step = "any"; input.dataset.cameraPoseField = field;
      label.append(span, input); cameraGroup.append(label);
    }
    const reset = document.createElement("button"); reset.type = "button"; reset.dataset.action = "camera-pose-reset"; reset.textContent = "Reset to default"; reset.className = "start-action"; reset.style.cssText = "min-block-size:44px;border:1px solid rgba(255,255,255,.34);border-radius:10px;background:#0d2a3b;color:#fff;font:700 15px system-ui;cursor:pointer;margin-top:6px"; cameraGroup.append(reset);
    // T13 (0.0.75): Camera settings sit ABOVE the Collider settings (Derrick's playtest request).
    section.insertBefore(cameraGroup, colliderGroup);
    this.renderCameraPoseControls();this.renderColliderVolumeControls();
  }
  renderColliderVolumeControls(){const mode=this.cameraControlMode(),volume=(mode==="flow"?this.desiredGameSetup.flowColliderVolume:this.desiredGameSetup.boxingColliderVolume);const legend=this.shadowRoot?.querySelector("[data-role='collider-volume-mode']");if(legend instanceof HTMLElement)legend.textContent=`${mode==="flow"?"Flow saber":"Boxing glove"} collider`;for(const input of this.shadowRoot?.querySelectorAll("[data-collider-volume-field]")??[]){if(!(input instanceof HTMLInputElement))continue;const field=input.dataset.colliderVolumeField;if(!field)continue;if(input.type!=="checkbox"){input.min="0";input.removeAttribute("max");}if(this.shadowRoot?.activeElement===input)continue;if(input.type==="checkbox")input.checked=volume[field]===true;else input.value=String(volume[field]);}
    const kneeGroup=this.shadowRoot?.querySelector("[data-role='knee-collider-volume-group']");if(kneeGroup instanceof HTMLElement)kneeGroup.style.display=mode==="boxing"?"":"none";
    const kneeVolume=this.desiredGameSetup.kneeColliderVolume;for(const input of this.shadowRoot?.querySelectorAll("[data-knee-collider-volume-field]")??[]){if(!(input instanceof HTMLInputElement))continue;const field=input.dataset.kneeColliderVolumeField;if(!field)continue;if(this.shadowRoot?.activeElement===input)continue;if(input.type==="checkbox")input.checked=kneeVolume.colliderVisible;else input.value=String(kneeVolume[field]);}}
  applyColliderVolumeControl(input){const field=input.dataset.colliderVolumeField;if(!["colliderVisible","colliderScale","colliderDepthForward","colliderDepthBackward","colliderDepthBackwardAthleteFacing"].includes(field))return;const mode=this.cameraControlMode(),key=mode==="flow"?"flowColliderVolume":"boxingColliderVolume",current=getGameSetupSnapshot();const value=input.type==="checkbox"?input.checked:input.validity.valid&&Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;if(value===null){this.renderColliderVolumeControls();return;}try{setGameSetupSnapshot({...current,[key]:{...current[key],[field]:value}});this.renderColliderVolumeControls();}catch{this.renderColliderVolumeControls();}}
  applyKneeColliderVolumeControl(input){const field=input.dataset.kneeColliderVolumeField;if(!["colliderVisible","colliderScale","colliderDepthForward","colliderDepthBackward"].includes(field))return;const current=getGameSetupSnapshot();const value=input.type==="checkbox"?input.checked:input.validity.valid&&Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;if(value===null){this.renderColliderVolumeControls();return;}try{setGameSetupSnapshot({...current,kneeColliderVolume:{...current.kneeColliderVolume,[field]:value}});this.renderColliderVolumeControls();}catch{this.renderColliderVolumeControls();}}
  applyGameSetupControl(input){const current=getGameSetupSnapshot(),field=input.dataset.gameSetupField;if(!field)return;let next=current;if(input instanceof HTMLInputElement&&input.type==="number"){if(!input.validity.valid||!Number.isFinite(input.valueAsNumber)){this.renderGameSetupError(field,"Enter a value within the allowed range and step.");return;}const value=input.valueAsNumber;if(field.startsWith("boxingHeightOffset:")&&["straight","hook","uppercut","guard","knee"].includes(field.split(":")[1]))next={...current,boxingHeightOffsets:{...current.boxingHeightOffsets,[field.split(":")[1]]:value}};else if(field==="spawnDistanceOverrideWorldUnits")next={...current,spawnDistanceOverride:{...current.spawnDistanceOverride,normalSpawnDistanceWorldUnits:value}};else if(["timingWindowMs","colliderRadius","directionToleranceDegrees","noteScalePercent","obstacleScalePercent","bombScalePercent","markerScalePercent","hazardVignetteIntensity","hazardVignettePulseHz","hazardVignettePulseDepth","hazardVignetteRampMs","hazardVignetteDecayMs","guardSpacing","sameHandPunchMinGapMs","repeatedPunchSwitchChancePercent","repeatedGuardReplaceChancePercent","kneeStrikeChancePercent","noseMarkerScale","trackExtensionWorldUnits","wristBombColliderScale"].includes(field))next={...current,[field]:value};else return;}else if(input instanceof HTMLSelectElement&&field==="guidanceBandMode")next={...current,guidanceBandMode:input.value};else if(input instanceof HTMLSelectElement&&field==="renderScale")next={...current,renderScale:Number(input.value)};else if(input instanceof HTMLInputElement&&["obstaclesEnabled","kneeStrikesEnabled","showGameplayGrid","visibleToleranceRange","visibleColliderRadius","uppercutOppositeLane","anyOppositeLane","noseMarkerVisible","visibleWristObstacleRadius"].includes(field))next={...current,[field]:input.checked};else if(input instanceof HTMLInputElement&&field==="spawnDistanceOverrideEnabled")next={...current,spawnDistanceOverride:{...current.spawnDistanceOverride,enabled:input.checked}};else return;try{setGameSetupSnapshot(next);this.gameSetupDrafts.delete(field);if(field==="guidanceBandMode")this.renderGuidanceModeFrame(next);this.renderGameSetupError(field,"");}catch{this.gameSetupDrafts.delete(field);this.renderGameSetupControls();this.renderGameSetupError(field,"Enter a value within the allowed range and step.");}}
  renderGameSetupError(field,message){const value=this.shadowRoot?.querySelector(`[data-game-setup-error='${field}']`);if(value instanceof HTMLElement)value.textContent=message;}
  renderGameSetupControls() { const setup=this.desiredGameSetup;const heights=this.shadowRoot?.querySelector('[data-role="boxing-height-offset-group"]');if(heights instanceof HTMLElement){const selected=this.graph?.content.getSnapshot().selectedVariant?.rulesetId??this.lastGameplayRulesetId;heights.hidden=!boxingGameplayRulesetIds.includes(selected);}for(const control of this.shadowRoot?.querySelectorAll("[data-game-setup-field]")??[]){if(!(control instanceof HTMLInputElement||control instanceof HTMLSelectElement))continue;const field=control.dataset.gameSetupField;if(!field)continue;if(control instanceof HTMLSelectElement){control.value=field==="renderScale"?String(setup.renderScale):setup.guidanceBandMode;continue;}if(control.type==="number"){if(this.shadowRoot?.activeElement===control&&this.gameSetupDrafts.has(field))continue;if(field.startsWith("boxingHeightOffset:")&&["straight","hook","uppercut","guard","knee"].includes(field.split(":")[1]))control.value=String(setup.boxingHeightOffsets[field.split(":")[1]]);else if(field==="spawnDistanceOverrideWorldUnits"){control.value=String(setup.spawnDistanceOverride.normalSpawnDistanceWorldUnits);control.disabled=!setup.spawnDistanceOverride.enabled;control.title=control.disabled?"Enable Override spawn distance to edit this value.":"";const msLabel=this.shadowRoot?.querySelector("[data-role=\"spawn-distance-ms\"]");if(msLabel instanceof HTMLElement)msLabel.textContent=`≈ ${Math.round(setup.spawnDistanceOverride.normalSpawnDistanceWorldUnits/0.006)} ms`;}else if(["timingWindowMs","colliderRadius","directionToleranceDegrees","noteScalePercent","obstacleScalePercent","bombScalePercent","markerScalePercent","hazardVignetteIntensity","hazardVignettePulseHz","hazardVignettePulseDepth","hazardVignetteRampMs","hazardVignetteDecayMs","guardSpacing","sameHandPunchMinGapMs","repeatedPunchSwitchChancePercent","repeatedGuardReplaceChancePercent","kneeStrikeChancePercent","noseMarkerScale","trackExtensionWorldUnits","wristBombColliderScale"].includes(field))control.value=String(setup[field]);continue;}if(field==="spawnDistanceOverrideEnabled")control.checked=setup.spawnDistanceOverride.enabled;else if(field in setup&&typeof setup[field]==="boolean")control.checked=setup[field];} }
  drawerElement() { const value = this.shadowRoot?.querySelector("[data-role='drawer']"); return value instanceof HTMLElement ? value : null; }
  /** Keep the A/B download button in step with whether a finished run has judgements.
   * Called every frame, so it only touches the DOM when the displayed state changes. */
  syncAbDownloadButton(gameplay) {
    const button = this.abDownloadButton?.isConnected ? this.abDownloadButton : this.abDownloadButton = this.shadowRoot?.querySelector("[data-role='download-data']"); if (!(button instanceof HTMLButtonElement)) return;
    const xrCapture = this.xrCaptureForDownload(gameplay);
    if (xrCapture) {
      // Capture Data (m5ix.17): a VR run downloads its motion capture, also from the pause panel.
      const count = gameplay.judgements.length, key = `xr|${count}|${Boolean(this.abDownloadPending)}`;
      if (this.abDownloadButtonKey === key) return; this.abDownloadButtonKey = key;
      button.textContent = `Download Data (${count} notes)`; button.disabled = Boolean(this.abDownloadPending);
      button.title = "Download this VR run's motion capture (head, controllers, hands, judgements) for offline replay";
      return;
    }
    const state = abCaptureReadiness(gameplay), recording = this.playMovementRecorder?.getStatus();
    const key = `${state.ready}|${state.count}|${state.reason}|${Boolean(this.abDownloadPending)}|${recording?.status}|${recording?.reason}`;
    if (this.abDownloadButtonKey === key) return; this.abDownloadButtonKey = key;
    const label = state.count > 0 ? `Download Data (${state.count} notes)` : "Download Data";
    if (button.textContent !== label) button.textContent = label;
    button.disabled = !state.ready || Boolean(this.abDownloadPending);
    button.title = this.abDownloadPending ? "Preparing local recording download" : recording?.status === "capture_error" ? `Movement recording failed (${recording.reason}); judgement report is still available` : state.ready ? "Download the judgement record and local movement for this run" : `No data to download yet: ${state.reason}`;
  }
  /** The VR capture of the current run when it has judgements and is not in motion, else null. */
  xrCaptureForDownload(gameplay) {
    const recorder = this.xrCapture ?? this.lastXrCapture ?? null, state = gameplay?.session?.state;
    return recorder && this.xrCaptureSessionGeneration === this.sessionGeneration && gameplay.judgements.length > 0 && state !== "playing" && state !== "countdown" ? recorder : null;
  }
  /** Capture the finished run and download it as JSON. Reads snapshots only. */
  async downloadAbJudgementCapture() {
    const graph = this.graph; if (!graph || this.abDownloadPending) return;
    if (this.xrCaptureForDownload(graph.gameplay.getSnapshot())) { this.abDownloadPending = true; this.abDownloadButtonKey = ""; try { await this.downloadXrCapture(); } finally { this.abDownloadPending = false; this.abDownloadButtonKey = ""; } return; }
    const generation = this.sessionGeneration, gameplay = graph.gameplay.getSnapshot();
    const recorder = gameplay.session.purpose === "play" && this.playMovementRecordingSessionGeneration === generation ? this.playMovementRecorder : null;
    const capture = buildAbJudgementCapture({ build: { version: appMetadata.packageVersion, buildStamp: appMetadata.buildStamp }, gameplay, content: graph.content.getSnapshot(), colliderSettings: this.activeSessionSetup ?? getGameSetupSnapshot() });
    if (capture.summary.totalJudgements === 0) return;
    this.abDownloadPending = true; this.abDownloadButtonKey = ""; this.syncAbDownloadButton(gameplay);
    try {
      let blob, extension = "json";
      if (recorder) {
        try { blob = (await recorder.exportFile(capture)).file; extension = "jsonl.gz"; }
        catch (error) {
          // Storage failure must not lose the complete judgement report.
          blob = new Blob([JSON.stringify({ ...capture, movement: null, recordingError: { ...recorder.getStatus(), message: String(error?.message ?? error) } })], { type: "application/json" });
        }
      } else blob = new Blob([JSON.stringify(capture)], { type: "application/json" });
      if (this.graph !== graph || this.sessionGeneration !== generation) return;
      const url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = abCaptureFilename(capture, extension); link.rel = "noopener";
      this.shadowRoot?.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally { this.abDownloadPending = false; this.abDownloadButtonKey = ""; if (this.graph === graph) this.syncAbDownloadButton(graph.gameplay.getSnapshot()); }
  }
  menuButtonElement() { const value = this.shadowRoot?.querySelector("[data-role='menu-button']"); return value instanceof HTMLButtonElement ? value : null; }

  handleUiIntent(event) {
    const detail = event instanceof CustomEvent ? event.detail : null;
    if (!detail || typeof detail.type !== "string") return;
    if (detail.type === "session-start") void this.startFromMenu("play");
    else if (detail.type === "session-test") void this.startFromMenu("visual_test");
    else if (detail.type === "visual-test-music-volume" || detail.type === "visual-test-sound-volume") {
      const volume = readVisualTestVolumeIntent(detail.payload); if (volume === null) return;
      const current = getAudioMixSnapshot();
      setAudioMixSnapshot(detail.type === "visual-test-music-volume" ? { musicVolume:volume, sfxVolume:current.sfxVolume } : { musicVolume:current.musicVolume, sfxVolume:volume });
    }
    else if (detail.type === "fullscreen-request") void this.enterFullscreen().catch((error) => this.handleError(error));
    else if (detail.type === "fullscreen-exit") void this.exitFullscreen().catch((error) => this.handleError(error));
    else if (detail.type === "beatsaver-search") void this.browseBeatSaver({ text: dataValue(detail.payload, "query") ?? "" }).catch((error) => this.handleError(error));
    else if (detail.type === "beatsaver-latest") void this.browseLatestBeatSaver().catch((error) => this.handleError(error));
    else if (detail.type === "beatsaver-select-map") { try { this.selectBrowsedMap(dataValue(detail.payload, "mapId")); } catch (error) { this.handleError(error); } }
    else if (detail.type === "beatsaver-version-select") { try { this.selectBrowsedVersion(dataValue(detail.payload, "versionHash")); } catch (error) { this.handleError(error); } }
    else if (detail.type === "beatsaver-preview-toggle") void this.toggleBeatSaverPreview(dataValue(detail.payload, "mapId"), dataValue(detail.payload, "versionHash")).catch((error) => this.handleError(error));
    else if (detail.type === "beatsaver-import") void this.importBeatSaverById(dataValue(detail.payload, "mapId"), dataValue(detail.payload, "versionHash"), { sourceId: dataValue(detail.payload, "mapId") }).catch((error) => this.handleError(error));
    else if (detail.type === "local-zip-request") { this.stopPreview(); this.localZipInput().click(); }
    else if (detail.type === "content-import-cancel") this.cancelImport();
    else if (detail.type === "library-select") { const collectionId = dataValue(detail.payload, "collectionId"); const collection = this.libraryView.collections.find((entry) => entry.collectionId === collectionId); if (collection) void this.requestLibrarySelection(collection.collectionId, collection.activePackageId); }
    else if (detail.type === "library-preview-toggle") void this.toggleLibraryPreview(dataValue(detail.payload, "packageId")).catch((error) => this.handleError(error));
    else if (detail.type === "library-export") { const target = libraryPackageTarget(this.libraryView.collections, dataValue(detail.payload, "packageId")); if (target) void this.exportLibraryPackage(target).catch((error) => this.handleError(error)); }
    else if (detail.type === "library-delete") void this.deleteLibraryCollection(dataValue(detail.payload, "collectionId")).catch((error) => this.handleError(error));
    // 0.0.87 (Derrick): bulk library actions from the Downloaded songs panel.
    else if (detail.type === "library-delete-all") void this.deleteAllLibraryCollections().catch((error) => this.handleError(error));
    else if (detail.type === "library-reimport") void this.reimportSelectedLibraryCollection(dataValue(detail.payload, "collectionId")).catch((error) => this.handleError(error));
    else if (detail.type === "library-reimport-all") void this.reimportAllLibraryCollections().catch((error) => this.handleError(error));
    else if (detail.type === "gameplay-mode-select") {
      try { const rulesetId = readGameplayRulesetIntent(detail.payload); void this.selectGameplayAxes(rulesetId).catch((error) => this.handleError(error)); }
      catch (error) { this.handleError(error); }
    }
    else if (detail.type === "flow-obstacle-mode-select") {
      const mode=dataValue(detail.payload,"mode");const selected=this.graph.content.getSnapshot().selectedVariant;if(flowGameplayRulesetIds.includes(selected?.rulesetId)&&["default","no_obstacles"].includes(String(mode)))void this.selectVariant(selected.provenance?.baseVariantId??selected.variantId,mode==="default"?[]:[String(mode)]).catch((error)=>this.handleError(error));else if(String(mode)==="obstacle_visual_only")this.handleError(Object.freeze({code:"obstacle_mode_retired",message:"Visual Only obstacles are no longer available."}));
    }
    else if (detail.type === "boxing-conversion-select") {
      try {
        const recipeId = readBoxingRecipeIntent(detail.payload); this.lastBoxingRecipeId = recipeId;
        const selectedRuleset = this.graph.content.getSnapshot().selectedVariant?.rulesetId;
        if (boxingGameplayRulesetIds.includes(selectedRuleset)) void this.selectGameplayAxes(selectedRuleset, recipeId).catch((error) => this.handleError(error));
      } catch (error) { this.handleError(error); }
    }
    else if (detail.type === "prototype-profile-select") { try { this.selectProfileFromIntent(detail.payload); } catch (error) { this.handleError(error); } }
    else if (detail.type === "tuning-import-request") this.emitGameEvent("profile_bundle_import_requested", {});
    else if (detail.type === "tuning-export") { try { const bundle = this.exportPrototypeProfiles(); this.emitGameEvent("profile_bundle_exported", { bundleVersion: bundle.bundleVersion, bundleHash: bundle.bundleHash, profileCount: bundle.profiles.length }); } catch (error) { this.handleError(error); } }
    else if (detail.type === "tuning-reset") { try { this.resetPrototypeProfiles(); } catch (error) { this.handleError(error); } }
    else if (detail.type === "visual-test-pause") this.enqueueVisualTestPause();
    else if (detail.type === "visual-test-play") this.enqueueVisualTestPlay();
    else if (detail.type === "visual-test-seek") this.enqueueVisualTestSeek(dataValue(detail.payload, "milliseconds"));
    // 0.0.86 (Derrick): the transport's fullscreen and calibration icons replace
    // the two buttons that used to live in the pause menu.
    else if (detail.type === "visual-test-fullscreen") { if (typeof this.requestFullscreen === "function") this.requestFullscreen().catch((error) => this.handleError(error)); }
    else if (detail.type === "visual-test-calibrate") {
      if (this.isPlayTransportCurrent(this.connectedGeneration, this.sessionGeneration, this.graph)
        && !["completed", "stopped"].includes(this.graph.gameplay.getSnapshot().session.state)) {
        void this.forceCalibrate().catch((error) => this.handleError(error));
      } else { try { this.reset(); } catch (error) { this.handleError(error); } }
    }
    // Legacy presenter intent is currently hidden by the product HUD, but any
    // active Play UI calibration request must share the same non-destructive path.
    // The explicit host reset_calibration command above deliberately stays reset().
    else if (detail.type === "calibration-reset") {
      if (this.isPlayTransportCurrent(this.connectedGeneration, this.sessionGeneration, this.graph)
        && !["completed", "stopped"].includes(this.graph.gameplay.getSnapshot().session.state)) {
        void this.forceCalibrate().catch((error) => this.handleError(error));
      } else { try { this.reset(); } catch (error) { this.handleError(error); } }
    }
  }

  selectProfileFromIntent(payload) {
    const profileId = dataValue(payload, "profileId"); const profileVersion = dataValue(payload, "profileVersion"); const contentHash = dataValue(payload, "contentHash"); const profileClass = dataValue(payload, "profileClass");
    if (![profileId, profileVersion, contentHash, profileClass].every((value) => typeof value === "string")) throw new TypeError("Profile selection intent is invalid");
    const profile = this.graph.profiles.getSnapshot().profiles.find((entry) => entry.profileId === profileId);
    if (!profile || profile.profileVersion !== profileVersion || profile.contentHash !== contentHash || profile.class !== profileClass) throw new TypeError("Profile selection intent does not match the host registry");
    return this.selectPrototypeProfile(profileId);
  }

  publish(type) { this.renderPresenters(); this.emitGameEvent(type, { snapshot: this.snapshotForType(type) }); }

  emitGameEvent(type, payload) {
    const event = Object.freeze({ schema: "aerobeat/game_event", version: 1, eventId: `${this.instanceId}-${++this.eventSequence}`, type, timestampMs: Math.max(0, performance.now()), payload: safeData(payload, 0, GAME_EVENT_ARRAY_LIMIT) });
    this.dispatchEvent(new CustomEvent(GAME_EVENT_NAME, { bubbles: true, composed: true, detail: event }));
    this.bridge?.sendEvent(event);
    return event;
  }

  snapshotForType(type) {
    const snapshot = this.getSnapshot();
    if (type === "content_changed") return contentEventTelemetry(snapshot.services?.content ?? null);
    if (type === "import_changed") return this.graph ? this.importProgressSnapshot() : null;
    if (type === "calibration_changed" || type === "tracking_changed") return snapshot.services?.input ?? null;
    if (type === "session_changed" || type === "score_changed") return snapshot.services?.gameplay ?? null;
    if (type === "profiles_changed") return snapshot.services?.profiles ?? null;
    if (type === "fullscreen_changed") return snapshot.fullscreen;
    return snapshot;
  }

  handleError(error) {
    const frozen = Object.freeze({ code: errorCode(error, "assembly_error"), message: errorMessage(error) });
    // 0.0.56 W4 (B7): the run-locked collider settings are internal invariants
    // (reach/guard are not user-exposed in the menu), so the lock rejection is a
    // no-op for the user — it must never reach lastError/info-action/error events.
    if (frozen.code === "boxing_collider_settings_locked") return;
    this.lastError = frozen;
    if (this.lifecycle === "connected") this.emitGameEvent("error", frozen);
    this.renderPresenters();
  }

  leaseSnapshotForGameplay() { return aeroGameMediaLeaseCoordinator.snapshot(); }

  /** Opt-in child-local Play aggregate; only fresh processed input and resolved equipment shape count. */
  startPrivatePlayEquipmentCounts() {
    const session = this.graph?.gameplay.getSnapshot().session;
    if (this.lifecycle !== "connected" || document.hidden || this.frameTimer === 0 || session?.purpose !== "play" || session.state !== "playing") return false;
    this.privatePlayEquipmentCounters = { graph:this.graph, sessionGeneration:this.sessionGeneration, freshProcessed:0, freshValidPair:0, freshHeldPair:0 };
    return true;
  }

  /** Scalar read only: no input, pose, frame, calibration or session identity escapes. */
  privatePlayEquipmentSnapshot() {
    const counts = this.privatePlayEquipmentCounters;
    if (!counts || counts.graph !== this.graph || counts.sessionGeneration !== this.sessionGeneration) return null;
    return Object.freeze({ freshProcessed:counts.freshProcessed, freshValidPair:counts.freshValidPair, freshHeldPair:counts.freshHeldPair });
  }

  stopPrivatePlayEquipmentCounts() { this.privatePlayEquipmentCounters = null; }

  /** Test/profile-only local seam; never included in public snapshots, events, or iframe messages. */
  resetPrivatePerformanceWindow(label) { this.privatePerformance.reset(label, performance.now()); }

  /** Test/profile-only aggregate read; contains no poses, pixels, device IDs, or geometry. */
  privatePerformanceSnapshot() { return this.privatePerformance.snapshot(performance.now()); }

  cadenceSnapshot() {
    const elapsedMs = this.displayFrameCount > 1 && this.cadenceLatestFrameAtMs > this.cadenceStartedAtMs ? this.cadenceLatestFrameAtMs - this.cadenceStartedAtMs : 0;
    const displayRateFps = elapsedMs > 0 ? Math.round(((this.displayFrameCount - 1) * 10000) / elapsedMs) / 10 : null;
    return Object.freeze({ schema: "aerobeat/runtime_cadence", version: 1, active: this.frameTimer !== 0, displayFrameCount: this.displayFrameCount, displayRateFps, freshPoseConsumptionCount: this.freshPoseConsumptionCount, inputAdvanceCount: this.inputAdvanceCount, presenterCommitCount: this.presenterCommitCount, runtimeUiCommitCount: this.runtimeUiCommitCount });
  }

  capabilities() {
    const playcanvas = Boolean(this.graph?.renderer.getCapabilities().playcanvas);
    const camera = Boolean(navigator.mediaDevices?.getUserMedia);
    const fullscreen = typeof this.requestFullscreen === "function";
    const limitations = [];
    if (!camera) limitations.push("camera_unavailable"); if (!fullscreen) limitations.push("fullscreen_unavailable"); if (!playcanvas) limitations.push("playcanvas_unavailable");
    return Object.freeze({ schema: "aerobeat/game_capabilities", version: 1, secureContext: globalThis.isSecureContext, camera, fullscreen, autoplay: true, playcanvas, indexedDb: typeof indexedDB !== "undefined", worker: typeof Worker !== "undefined", directBeatSaverCors: true, localZipImport: typeof Blob !== "undefined", limitations: Object.freeze(limitations) });
  }

  fullscreenSnapshot() { return Object.freeze({ schema: "aerobeat/fullscreen_snapshot", version: 1, supported: typeof this.requestFullscreen === "function", active: document.fullscreenElement === this, requestPending: this.fullscreenPending, errorCode: this.fullscreenError }); }

  /** Hold cooperative content work synchronously on the trusted menu XR entry stack. */
  holdContentForXrEntry() { return this.rootXrGate.hold(); }

  teardown(finalState) {
    this.hostedFlat?.portraitCamera?.dispose();
    this.hostedFlat?.pointer?.dispose();
    this.hostedFlat?.disposeFloorJoin?.();
    this.hostedFlat = null;
    this.libraryObserver?.disconnect(); this.libraryObserver = null; this.libraryListing = null;
    this.rootXrGate.releaseAll();
    for (const family of new Set([...(this.memorySongFamilies?.values() ?? []), this.activeMemorySongFamily, this.pendingMemorySongFamily])) this.releaseMemorySongFamily(family, true);
    this.memorySongFamilies?.clear(); this.activeMemorySongFamily = null; this.pendingMemorySongFamily = null; this.expectedNextMemorySongFamily = null;
    void this.cancelBodyTracking().catch(() => {});
    if (this.bodyCalibration?.running) void this.cancelBodyCalibration().catch(() => {});
    this.hostedXrHudVisible = true;
    this.graph?.renderer?.setFeedbackTextVisible?.(true);
    this.removeAttribute?.("data-hosted-native-hud-hidden");
    this.hostedCompletion = null; this.hostedContinuationFeedback = null;
    this.importAcquisitionSnapshot = null;
    if (this.lifecycle !== "connected") { this.lifecycle = finalState; return; }
    this.adaptiveRun = null; this.adaptivePrepared = null; this.adaptiveContentDirty = false; this.hideAthleteDevOverlay();
    this.stopPreview({ render: false });
    this.resetTestEquipmentAuthoringState({ render:false });
    this.connectedGeneration += 1; this.visibilityGeneration += 1; this.sessionActionGeneration += 1; this.sessionGeneration += 1; this.pendingSessionActionOrdinal = 0; this.pendingSessionAction = ""; this.visualTestTransportArmedOrdinal = -1; this.menuStarting = false; this.audioSyncTail = Promise.resolve(); this.audioSyncPending = false; this.lifecycleIntentGeneration += 1; this.lifecycleIntentActiveGeneration = 0; this.lifecycleIntentTail = Promise.resolve(null); this.librarySelectionGeneration += 1; this.pendingLibrarySelection = null; this.resetEnvironmentLoadObservation(); this.renderEventSource = null; this.renderEventIndex = null; this.renderPresentationConfig = null; this.renderSpawnDistanceWorldUnits = null; this.testPresentationConfig = defaultTestPresentationConfig; this.testPresentationStatus = ""; this.invalidateTestPresentationPicker(); this.testPresentationAuthoringEnabled = false; this.equipmentConfig = validateEquipmentConfig(equipmentConfigDefaults); this.equipmentConfigDraft = this.equipmentConfig; this.equipmentConfigStatus = ""; this.kneePadRotationTuning = DEFAULT_KNEE_PAD_ROTATIONS; this.testEquipmentVisible = false; this.desiredTransportSeekMs = null; this.transportSeekQueued = false; this.transportIntentTail = Promise.resolve(); this.endPlayMovementRecording("stopped", true); this.playMovementRecorder = null; this.playMovementRecordingSessionGeneration = -1; this.playMovementCameraSurface = null; this.activeGameplayConfiguration = null; this.preparedKneeContent = null; this.lifecycle = finalState; this.activeAbort.abort(); this.detachPrivateCameraPresentation(); this.stopFrameLoop();
    this.resizeObserver?.disconnect(); this.resizeObserver = null;
    document.removeEventListener("visibilitychange", this.boundVisibility); document.removeEventListener("fullscreenchange", this.boundFullscreen); globalThis.removeEventListener("resize", this.boundFullscreen); document.removeEventListener("pointermove", this.boundBottomUiPointer); document.removeEventListener("pointerdown", this.boundBottomUiPointerDown); for(const type of ["pointerup","pointercancel"]) document.removeEventListener(type, this.boundBottomUiPointerRelease); document.removeEventListener("touchend", this.boundBottomUiPointerRelease); document.removeEventListener("touchcancel", this.boundBottomUiPointerRelease);
    this.canvasElement().removeEventListener("webglcontextrestored", this.boundEnvironmentContextRestored);
    this.canvasElement().removeEventListener("pointerdown", this.boundTestEquipmentPointerDown);
    this.canvasElement().removeEventListener("pointermove", this.boundTestEquipmentPointerMove);
    for (const type of ["pointerup", "pointercancel"]) document.removeEventListener(type, this.boundTestEquipmentPointerRelease);
    this.shadowRoot?.removeEventListener(aeroUiIntentEventName, this.boundUiIntent); this.shadowRoot?.removeEventListener("click", this.boundInteractionClick); this.shadowRoot?.removeEventListener("input", this.boundInteractionInput); this.shadowRoot?.removeEventListener("change", this.boundInteractionInput); this.shadowRoot?.removeEventListener("focusout", this.boundInteractionBlur); this.shadowRoot?.removeEventListener("keydown", this.boundInteractionKeydown); this.shadowRoot?.removeEventListener("pointerdown", this.boundDebugCameraPointerDown); for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) this.shadowRoot?.removeEventListener(type, this.boundDebugCameraPointerRelease); this.shadowRoot?.removeEventListener("pointerleave", this.boundDebugCameraPointerRelease, true); this.fpsCounterElement()?.removeEventListener("click", this.boundFpsCounterClick); this.stopFpsCounter(); this.localZipInput().removeEventListener("change", this.boundLocalZip); this.cameraPoseInput().removeEventListener("change", this.boundCameraPoseFile); this.environmentConfigInput().removeEventListener("change", this.boundEnvironmentConfigFile); this.testPresentationInput().removeEventListener("change", this.boundTestPresentationFile); this.recordedTestInput().removeEventListener("change", this.boundRecordedTestFile); void this.clearRecordedTest(false); this.recordedTestPrepared = null; this.recordedTestPlayback = null; this.recordedTestFrame = null; this.recordedTestPickerRequest = null; this.debugCameraPosePickerRequest = null; this.environmentPickerRequest = null; this.cameraPoseInput().value = ""; this.environmentConfigInput().value = ""; this.testPresentationInput().value = "";
    this.releaseDebugCameraControls();
    for (const stop of this.unsubscribe.splice(0)) { try { stop(); } catch { /* isolated */ } }
    if (finalState === "destroyed") this.emitGameEvent("destroyed", { instanceId: this.instanceId });
    this.bridge?.destroy(); this.bridge = null;
    this.unregisterLease?.(); this.unregisterLease = null;
    const graph = this.graph; this.graph = null;
    if (graph) {
      try { graph.content.destroy(); } catch { /* idempotent */ } try { graph.authoring.destroy(); } catch { /* idempotent */ }
      try { graph.input.destroy(); } catch { /* idempotent */ } try { graph.profiles.destroy(); } catch { /* idempotent */ } try { graph.gameplay.destroy(); } catch { /* idempotent */ }
      try { graph.renderer.setDebugCameraEnabled(false); } catch { /* idempotent */ } try { graph.renderer.destroy(); } catch { /* idempotent */ } try { graph.video.destroy(); } catch { /* idempotent */ }
      void graph.cv.dispose().catch(() => {}); void graph.audio.destroy().catch(() => {});
    }
    this.activeCvSource = null; this.lastCameraIdentity = ""; this.leaseParticipant = null; this.cameraCompositeMode = null; this.videoElement().dataset.previewVisible = "false";
  }

  assertConnected() { if (this.lifecycle !== "connected" || !this.graph) throw new Error("aero-game is not connected"); }
  isCurrent(generation, graph = this.graph) { return this.lifecycle === "connected" && this.graph === graph && this.connectedGeneration === generation; }
  canvasElement() { const value = this.shadowRoot?.querySelector("canvas[data-role='renderer']"); if (!(value instanceof HTMLCanvasElement)) throw new Error("Renderer surface missing"); return value; }
  /** Cached between frames; looked up again once the element is replaced or detached. */
  videoElement() {
    const cached = this.mediaElement;
    if (cached?.isConnected && cached.getRootNode() === this.shadowRoot) return cached;
    const value = this.shadowRoot?.querySelector("video[data-role='media']");
    if (!(value instanceof HTMLVideoElement)) throw new Error("Media surface missing");
    return this.mediaElement = value;
  }
  localZipInput() { return this.localZipPicker; }
  cameraPoseInput() { return this.cameraPosePicker; }
  environmentConfigInput() { return this.environmentConfigPicker; }
  testPresentationInput() { return this.testPresentationPicker; }
  /** @returns {HTMLOutputElement} */
  equipmentConfigStatusOutput() { const el = this.shadowRoot?.querySelector("[data-role='equipment-config-status']"); if (!(el instanceof HTMLOutputElement)) throw new Error("Equipment config status missing"); return el; }

  testEquipmentAuthoringSnapshot() {
    const session = this.graph?.gameplay.getSnapshot().session;
    const visible = Boolean(this.graph && this.sessionStartRequested && this.activeSessionAction === "test" && session?.purpose === "visual_test");
    const enabled = visible && !this.recordedTestPrepared && this.lifecycle === "connected" && !document.hidden && !this.menuOpen && ["playing", "paused_manual"].includes(String(session?.state ?? ""));
    return Object.freeze({ visible, enabled });
  }

  resetTestEquipmentAuthoringState(options = {}) {
    this.releaseDebugCameraControls();
    this.invalidateVisualTestInteraction();
    this.testWebcamFps = 0;
    this.testWebcamSampler = createTestWebcamSampler();
    this.testAutomaticFeedbackEnabled = true;
    if (this.recordedTestPrepared) this.testAutomaticFeedbackEnabled = false;
    this.testEquipmentMouseHand = "right";
    this.testEquipmentPointerPosition = null;
    if (typeof this.graph?.renderer.setDebugCameraAuthoringInputEnabled === "function") this.graph.renderer.setDebugCameraAuthoringInputEnabled(false);
    this.debugCameraUiSignature = "";
    if (options.render !== false) { this.renderEquipmentConfigControls(false); this.syncDebugCameraControlState(); this.renderGameplay(); }
  }

  setTestAutomaticFeedbackEnabled(enabled) {
    if (!this.testEquipmentAuthoringSnapshot().enabled) return false;
    const next = enabled === true;
    if (next !== this.testAutomaticFeedbackEnabled) this.invalidateVisualTestInteraction();
    this.testAutomaticFeedbackEnabled = next;
    this.renderEquipmentConfigControls(false);
    this.renderGameplay();
    return true;
  }

  setTestEquipmentMouseHand(value) {
    if (!this.testEquipmentAuthoringSnapshot().enabled || !testEquipmentMouseHands.includes(String(value))) return false;
    const hand = String(value);
    this.releaseDebugCameraControls();
    if (hand !== this.testEquipmentMouseHand) this.invalidateVisualTestInteraction();
    this.testEquipmentMouseHand = hand;
    if (hand === "off") this.testEquipmentPointerPosition = null;
    if (typeof this.graph?.renderer.setDebugCameraAuthoringInputEnabled === "function") this.graph.renderer.setDebugCameraAuthoringInputEnabled(hand === "off");
    this.debugCameraUiSignature = "";
    this.renderEquipmentConfigControls(false);
    this.syncDebugCameraControlState();
    this.renderGameplay();
    return true;
  }

  handleTestEquipmentPointerDown(event) {
    if (!(event instanceof PointerEvent) || event.pointerType !== "touch" || event.currentTarget !== this.canvasElement() || this.testEquipmentTouchPointerId !== null) return false;
    if (!this.testEquipmentVisible || this.testEquipmentMouseHand === "off" || !this.testEquipmentAuthoringSnapshot().enabled) return false;
    this.testEquipmentTouchPointerId = event.pointerId;
    // A stationary tap is an input sample, not merely the start of a drag.
    this.projectTestEquipmentPointer(event);
    return true;
  }

  handleTestEquipmentPointerMove(event) {
    if (!(event instanceof PointerEvent) || event.currentTarget !== this.canvasElement()) return false;
    if (event.pointerType !== "mouse" && (event.pointerType !== "touch" || event.pointerId !== this.testEquipmentTouchPointerId)) return false;
    if (!this.testEquipmentVisible || this.testEquipmentMouseHand === "off" || !this.testEquipmentAuthoringSnapshot().enabled) return false;
    return this.projectTestEquipmentPointer(event);
  }

  handleTestEquipmentPointerRelease(event) {
    if (!(event instanceof PointerEvent) || event.pointerId !== this.testEquipmentTouchPointerId || event.pointerType !== "touch") return false;
    this.testEquipmentTouchPointerId = null;
    // Retain the last valid anchor, matching mouse leave and invalid projection.
    return true;
  }

  projectTestEquipmentPointer(event) {
    const point = this.graph?.renderer.projectDebugEquipmentAnchor(event.clientX, event.clientY) ?? null;
    if (point === null || !Object.isFrozen(point)) return false;
    this.testEquipmentPointerPosition = point;
    this.renderGameplay();
    return true;
  }

  /** Initialize and refresh idle dimming even when no mouse movement occurs on touch devices. */
  syncBottomUiOpacity() {
    const transport=this.transportElement();if(!transport)return;
    const forceFull=this.menuOpen||this.sessionPaused()||this.bottomUiTouchActive||this.bottomUiNearBottom;
    transport.style.setProperty("--aero-bottom-ui-opacity",forceFull?"1":"0.3");
    transport.classList.toggle("bottom-ui-visible",!this.menuOpen&&!this.sessionPaused()&&(this.bottomUiTouchActive||this.bottomUiNearBottom));
  }

  /** Mouse proximity is measured against this embedded game, never the window edge. */
  handleBottomUiPointer(event) {
    if(!(event instanceof PointerEvent)||(event.pointerType!=="mouse"&&event.pointerType!=="pen"))return;
    const rect=this.getBoundingClientRect();
    this.bottomUiNearBottom=event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.bottom-140&&event.clientY<=rect.bottom;
    this.syncBottomUiOpacity();
  }

  /** Touch starts only on transport controls should make the bottom bar opaque. */
  handleBottomUiPointerDown(event) {
    if(event.pointerType!=="touch"&&event.pointerType!=="pen")return;
    this.bottomUiNearBottom=false;
    this.bottomUiTouchActive=Boolean(this.transportElement()&&this.pointerInside(this.transportElement(),event));
    this.syncBottomUiOpacity();
  }

  /** A released/cancelled touch must always restore the idle state. */
  handleBottomUiPointerRelease(event) {
    if(event instanceof PointerEvent&&event.pointerType!=="touch"&&event.pointerType!=="pen")return;
    this.bottomUiTouchActive=false;
    this.syncBottomUiOpacity();
  }

  /** @returns {HTMLElement | null} */
  transportElement() { const value = this.shadowRoot?.querySelector("[data-role='visual-test-transport']"); return value instanceof HTMLElement ? value : null; }

  /** True when gameplay is in a manual/tracking pause (user needs full controls). */
  sessionPaused() { const state = this.graph?.gameplay.getSnapshot().session.state; return state === "paused_manual" || state === "paused_tracking"; }

  /** True when a pointer event targets the transport's subtree (shadow-aware). */
  pointerInside(transport, event) { return event.composedPath().includes(transport); }

  setTestEquipmentVisible(visible) {
    if (!this.testPresentationAuthoringSnapshot().enabled) return false;
    const next = visible === true;
    if (next !== this.testEquipmentVisible) this.invalidateVisualTestInteraction();
    this.testEquipmentVisible = next;
    this.renderEquipmentConfigControls(false);
    this.renderGameplay();
    return true;
  }

  async commitEquipmentConfig(candidate, successMessage) {
    const generation = ++this.equipmentConfigIdentityGeneration;
    this.equipmentConfigStatus = "Computing equipment identity…"; this.renderEquipmentConfigStatus();
    try {
      const identity = await this.equipmentIdentityFor(candidate);
      if (generation !== this.equipmentConfigIdentityGeneration || this.lifecycle !== "connected") return false;
      const session = this.graph?.gameplay.getSnapshot().session;
      const reseedVisualTest = Boolean(this.graph && this.sessionStartRequested && this.activeSessionAction === "test" && session?.purpose === "visual_test");
      this.gloveRotationTracker.configure(candidate.boxing);
      this.equipmentConfig = candidate; this.equipmentConfigIdentity = identity;
      this.invalidateVisualTestInteraction(); this.gloveRotationTracker.reset();
      if (reseedVisualTest) this.configureGameplayFromContent(false, "visual_test");
      this.equipmentConfigStatus = successMessage; this.renderEquipmentConfigControls(); this.renderGameplay();
      return true;
    } catch (error) {
      if (generation === this.equipmentConfigIdentityGeneration) {
        if (this.equipmentConfigDraft === candidate) this.equipmentConfigDraft = this.equipmentConfig;
        this.equipmentConfigStatus = error instanceof Error ? error.message : String(error); this.renderEquipmentConfigStatus(true);
      }
      return false;
    }
  }

  queueEquipmentConfigCommit(candidate, successMessage) {
    if (canonicalEquipmentConfigJson(candidate) === canonicalEquipmentConfigJson(this.equipmentConfigDraft)) return false;
    this.equipmentConfigDraft = candidate;
    const connectionGeneration = this.connectedGeneration; const graph = this.graph;
    const operation = async () => {
      if (!graph || !this.isCurrent(connectionGeneration, graph)) return false;
      return this.commitEquipmentConfig(candidate, successMessage);
    };
    this.equipmentConfigCommitTail = this.equipmentConfigCommitTail.then(operation, operation);
    return true;
  }

  applyKneePadRotationControl(control) {
    if (!this.testPresentationAuthoringSnapshot().enabled) return false;
    const [state,axis] = (control.dataset.kneePadRotation ?? "").split(".");
    if (!["lowered","raised"].includes(state) || !["x","y","z"].includes(axis) || !control.validity.valid || !Number.isFinite(control.valueAsNumber) || Math.abs(control.valueAsNumber) > 360) { this.renderEquipmentConfigControls(); return false; }
    this.kneePadRotationTuning = Object.freeze({...this.kneePadRotationTuning,[state]:Object.freeze({...this.kneePadRotationTuning[state],[axis]:control.valueAsNumber})});
    this.renderGameplay();
    return true;
  }

  applyEquipmentConfigControl(control) {
    if (!this.testPresentationAuthoringSnapshot().enabled) return false;
    const path = control.dataset.equipmentConfigField;
    if (!path || !EQUIPMENT_CONTROL_PATHS.has(path)) return false;
    try {
      let value;
      if (control instanceof HTMLSelectElement) value = control.value;
      else if (control instanceof HTMLInputElement && control.type === "number") {
        if (!control.validity.valid || !Number.isFinite(control.valueAsNumber)) throw new Error("Enter a finite number.");
        else value = control.valueAsNumber;
      } else return false;
      const candidate = equipmentConfigCandidate(this.equipmentConfigDraft, path, value);
      return this.queueEquipmentConfigCommit(candidate, "Equipment config updated.");
    } catch (error) {
      this.equipmentConfigStatus = error instanceof Error ? error.message : String(error);
      this.renderEquipmentConfigStatus(true);
      return false;
    }
  }

  resetEquipmentConfig() {
    if (!this.testPresentationAuthoringSnapshot().enabled) return false;
    return this.queueEquipmentConfigCommit(validateEquipmentConfig(equipmentConfigDefaults), "Reset to build defaults.");
  }

  exportEquipmentConfig(event) {
    if (!event?.isTrusted || !this.testPresentationAuthoringSnapshot().enabled) return false;
    const text = serializeEquipmentConfigYaml(this.equipmentConfig);
    const blob = new Blob([text], { type: "text/yaml" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.hidden = true; anchor.download = "aerobeat-equipment-config.yaml"; anchor.href = url; this.shadowRoot?.append(anchor);
    try { anchor.click(); this.equipmentConfigStatus = "Equipment config exported."; } finally { anchor.remove(); URL.revokeObjectURL(url); this.renderEquipmentConfigStatus(); }
    return true;
  }

  renderEquipmentConfigStatus(error = false) {
    const output = this.shadowRoot?.querySelector("[data-role='equipment-config-status']");
    if (output instanceof HTMLOutputElement) { output.value = this.equipmentConfigStatus; output.dataset.error = error ? "true" : "false"; }
  }

  renderEquipmentConfigControls(updateInputs = true) {
    const { visible, enabled } = this.testPresentationAuthoringSnapshot();
    if (updateInputs) for (const control of this.shadowRoot?.querySelectorAll("[data-equipment-config-field]") ?? []) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement)) continue;
      const value = equipmentConfigValue(this.equipmentConfig, control.dataset.equipmentConfigField ?? "");
      control.value = value === null ? "" : String(value);
    }
    if (updateInputs) for (const control of this.shadowRoot?.querySelectorAll("[data-knee-pad-rotation]") ?? []) {
      if (!(control instanceof HTMLInputElement)) continue;
      const [state,axis]=(control.dataset.kneePadRotation ?? "").split(".");
      if (this.shadowRoot?.activeElement !== control && this.kneePadRotationTuning[state] && Object.hasOwn(this.kneePadRotationTuning[state],axis)) control.value=String(this.kneePadRotationTuning[state][axis]);
    }
    const kneeGroup=this.shadowRoot?.querySelector("[data-role='knee-pad-rotation-group']");if(kneeGroup instanceof HTMLElement)kneeGroup.hidden=this.cameraControlMode()!=="boxing";
    const toggle = this.shadowRoot?.querySelector("[data-equipment-preview-toggle='true']");
    if (toggle instanceof HTMLInputElement) toggle.checked = visible && this.testEquipmentVisible;
    const automatic = this.shadowRoot?.querySelector("[data-test-automatic-feedback-toggle='true']");
    if (automatic instanceof HTMLInputElement) automatic.checked = this.recordedTestPrepared ? false : this.testAutomaticFeedbackEnabled;
    for (const control of this.shadowRoot?.querySelectorAll("[data-equipment-mouse-hand]") ?? []) if (control instanceof HTMLInputElement) control.checked = control.value === this.testEquipmentMouseHand;
    for (const control of this.shadowRoot?.querySelectorAll("[data-equipment-config-field], [data-knee-pad-rotation], [data-equipment-preview-toggle], button[data-equipment-config-action]") ?? []) {
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLButtonElement) control.disabled = !enabled;
    }
    const webcamFps = this.shadowRoot?.querySelector("[data-test-webcam-fps]");
    if (webcamFps instanceof HTMLInputElement && this.shadowRoot?.activeElement !== webcamFps) webcamFps.value = String(this.testWebcamFps);
    const authoringEnabled = this.testEquipmentAuthoringSnapshot().enabled;
    for (const control of this.shadowRoot?.querySelectorAll("[data-test-webcam-fps], [data-test-automatic-feedback-toggle], [data-equipment-mouse-hand]") ?? []) if (control instanceof HTMLInputElement) control.disabled = !authoringEnabled;
    this.renderEquipmentConfigStatus();
    this.renderRecordedTestControls();
  }

}

function environmentAssetOptions() { return environmentAssetCatalog.map((entry) => { const label = environmentArtifactComparisonIds.includes(entry.descriptor.id) ? `${entry.label} — comparison with source artifacts` : entry.label; return `<option value="${entry.descriptor.id}"${entry.descriptor.id === defaultEnvironmentAssetId ? " selected" : ""}>${label}</option>`; }).join(""); }

/** Define the public root without an aerobeat-app alias. */
export function defineAeroGame() { if (!customElements.get(elementNames.game)) customElements.define(elementNames.game, AeroGame); }
defineAeroGame();

function playCalibrationChecklistTemplate() {
  const row = (key, name, kind) => `<li class="checklist-row" data-${kind}="${key}" data-state="waiting"><span class="checklist-icon" aria-hidden="true">·</span><span class="checklist-name">${name}</span><span class="checklist-value">Waiting</span></li>`;
  return `<section data-role="play-calibration-checklist" class="play-calibration-checklist" aria-label="Read-only live calibration checklist" hidden><header><div class="checklist-eyebrow" data-checklist-mode></div><h2 data-role="play-calibration-checklist-title">Calibration checklist</h2><p data-checklist-subtitle hidden></p></header><ul class="checklist-rows">${playChecklistLandmarks().map(([key, name]) => row(key, name, "checklist-landmark")).join("")}</ul><div class="checklist-divider"></div><ul class="checklist-rows">${row("arms-level", "Arms level", "checklist-pose")}${row("elbows-straight", "Elbows straight", "checklist-pose")}<li class="checklist-row" data-checklist-hold data-state="waiting"><span class="checklist-icon" aria-hidden="true">·</span><span class="checklist-name">Hold T-pose for 2 seconds</span><span class="checklist-value">Waiting</span></li></ul><div class="checklist-progress" data-checklist-progress role="img" aria-label="Hold progress 0 / 2 sec"><span></span></div><div class="checklist-foot"><span data-checklist-detail></span><span data-checklist-elapsed>0 / 2 sec</span></div></section>`;
}

function template() { return `<style>
:host{box-sizing:border-box;display:block;inline-size:100%;block-size:100%;min-inline-size:0;min-block-size:0;overflow:hidden;contain:layout paint style;color:var(--aero-color-ink,#eaf9ff);background:#06141f;font-family:var(--aero-font-family,system-ui,sans-serif)}
*,*::before,*::after{box-sizing:border-box}[hidden]{display:none!important}.game{position:relative;inline-size:100%;block-size:100%;overflow:hidden}.environment,.media,.renderer{position:absolute;inset:0;inline-size:100%;block-size:100%}.environment{z-index:0}.media{z-index:1;object-fit:cover;transform:scaleX(-1);opacity:0;visibility:hidden}.media[data-preview-visible="true"]{opacity:1;visibility:visible}.renderer{z-index:2}.hud{position:absolute;z-index:10;inset:0;pointer-events:none}.hud>*{pointer-events:auto}.status{position:absolute;z-index:24;inset-inline-start:max(8px,env(safe-area-inset-left));inset-block-end:max(8px,env(safe-area-inset-bottom));max-inline-size:calc(100% - 72px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(0,0,0,.72);border-radius:999px;padding:7px 11px;font:700 12px system-ui}.menu-button{min-inline-size:44px;min-block-size:44px;border:1px solid rgba(255,255,255,.34);border-radius:12px;background:rgba(3,19,31,.92);color:inherit;font:700 16px system-ui;touch-action:manipulation}.start-action{display:block}.menu-button{position:absolute;z-index:60;inset-inline-end:max(8px,env(safe-area-inset-right));inset-block-start:max(8px,env(safe-area-inset-top));inline-size:48px;block-size:48px;background:#03131f;color:#fff;font-size:0}.menu-icon{display:block;inline-size:24px;block-size:20px;position:absolute;inset:0;margin:auto}.menu-icon::before,.menu-icon::after,.menu-icon-line{background:#fff;border-radius:999px;content:"";display:block;inline-size:24px;block-size:4px;position:absolute;inset-inline-start:0;transform-origin:center}.menu-icon::before{inset-block-start:0}.menu-icon-line{inset-block-start:8px}.menu-icon::after{inset-block-start:16px}.menu-button[data-menu-state="open"] .menu-icon::before{inset-block-start:8px;transform:rotate(45deg)}.menu-button[data-menu-state="open"] .menu-icon::after{inset-block-start:8px;transform:rotate(-45deg)}.menu-button[data-menu-state="open"] .menu-icon-line{opacity:0}.backdrop{position:absolute;z-index:30;inset:0;border:0;background:rgba(0,8,15,.58)}.drawer{position:absolute;z-index:50;inset-block:0;inset-inline-end:0;inline-size:min(420px,calc(100% - 24px));overflow:auto;overscroll-behavior:contain;background:transparent;padding:max(68px,calc(env(safe-area-inset-top) + 60px)) max(12px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) 12px}.drawer-surface{--aero-color-ink:#08202c;--aero-color-focus:#00677f;background:#f3f8fa;border:1px solid #9bb8c5;border-radius:16px;box-shadow:-12px 0 32px rgba(0,0,0,.42);color:#08202c;display:grid;gap:10px;padding:14px}.drawer-version-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px}.drawer-version{margin:0;color:#5b7c8c;font:600 11px system-ui}.drawer-version-action{flex:0 0 auto;border:1px solid #3d6b80;border-radius:6px;background:#123141;color:#bfe6f2;font:700 11px/1 system-ui;padding:6px 9px;cursor:pointer}.drawer-version-action:hover:not(:disabled){background:#1a4356;color:#e6faff}.drawer-version-action:disabled{opacity:.45;cursor:default}.start-action{inline-size:100%;margin:0}.drawer-content{display:grid;gap:8px}.drawer-content>*{min-inline-size:0}@media(min-width:800px){.drawer{inline-size:min(400px,42%)}.menu-button{inset-inline-end:12px;inset-block-start:12px}}
.drawer-section{display:grid;gap:8px;border-block-start:1px solid rgba(8,32,44,.22);padding-block-start:12px}.drawer-section:first-child{border-block-start:0;padding-block-start:0}.drawer-section>h2{margin:0;font:800 18px system-ui}.environment-choice{border:0;display:grid;gap:4px;margin:0;min-inline-size:0;padding:0}.environment-choice legend{font:700 13px system-ui;padding:0}.environment-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.environment-option{align-items:center;border:1px solid rgba(8,32,44,.28);border-radius:10px;display:flex;font:700 14px system-ui;gap:8px;min-block-size:42px;padding:6px 9px}.environment-option:has(input:checked){background:#d5f3fb;border-color:#00677f}.environment-option input[type=checkbox]{accent-color:#00677f;block-size:20px;inline-size:20px;margin:0}.game-setup-select-row,.game-setup-number-row{display:grid;gap:5px;font:700 14px system-ui;min-inline-size:0}.game-setup-select-row select,.game-setup-number-row input[type=number]{appearance:auto;block-size:44px;inline-size:min(100%,12ch);min-inline-size:8ch;border:1px solid rgba(8,32,44,.4);border-radius:8px;background:#fff;color:#06141f;font:600 16px system-ui;padding-inline:8px}.game-setup-select-row select{inline-size:100%}.game-setup-select-row :focus-visible,.game-setup-number-row :focus-visible{outline:3px solid var(--aero-color-focus,#72dcff);outline-offset:2px}.game-setup-number-row small{min-block-size:1.2em;color:#8b1b1b;font:600 12px system-ui}.drawer-section:focus{outline:2px solid var(--aero-color-focus,#72dcff);outline-offset:3px}.drawer-action{margin:0;padding:9px 11px;border-radius:10px;background:#fff0cf;color:#4a3000;font-weight:700}.hud-presenter{display:none!important}.flow-hud{display:flex!important;position:absolute;inset-inline-start:12px;inset-block-start:12px;pointer-events:none;z-index:24}.vr-button{position:absolute;z-index:30;inset-inline-end:16px;inset-block-end:96px;padding:12px 20px;font:600 16px system-ui,sans-serif;color:#0B4566;background:rgba(255,255,255,.92);border:2px solid #0B4566;border-radius:24px;cursor:pointer}.vr-button[hidden]{display:none}.vr-play-button{position:static;display:block;inline-size:100%;margin-block-start:8px}.athlete-dev-overlay{position:absolute;z-index:23;inset-inline-end:max(8px,env(safe-area-inset-right));inset-block-start:max(64px,calc(env(safe-area-inset-top) + 64px));max-inline-size:min(560px,calc(100% - 16px));pointer-events:none;user-select:none;-webkit-user-select:none;white-space:pre;overflow:hidden;background:rgba(4,8,14,.62);border:1px solid rgba(160,240,255,.45);border-radius:6px;padding:6px 9px;font:500 11px/1.35 ui-monospace,"DejaVu Sans Mono",Menlo,Consolas,monospace;color:#e8f6ff}.fps-counter{position:absolute;z-index:23;inset-inline-start:280px;inset-block-start:12px;pointer-events:none;background:rgba(3,19,31,.72);border:1px solid rgba(255,255,255,.24);border-radius:6px;padding:3px 8px;font:700 12px/1.4 system-ui;color:#d9f8ff;opacity:.92;user-select:none;-webkit-user-select:none}.transient-cue{position:absolute;z-index:25;inset-inline:0;inset-block-start:18%;margin:auto;inline-size:max-content;max-inline-size:calc(100% - 32px);background:#03131f;border:1px solid rgba(255,255,255,.34);border-radius:12px;color:#fff;font:900 clamp(24px,8vw,52px)/1 system-ui;padding:8px 10px;text-align:center;text-shadow:0 2px 8px #000}.status{position:absolute!important;block-size:1px!important;inline-size:1px!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;overflow:hidden!important;white-space:nowrap!important;margin:-1px!important;padding:0!important;border:0!important;background:transparent!important}.debug-camera-controls{position:absolute;z-index:26;inset-inline-start:max(8px,env(safe-area-inset-left));inset-block-start:max(8px,env(safe-area-inset-top));inline-size:min(420px,70vw,calc(100% - max(72px,calc(env(safe-area-inset-right) + 64px))));max-inline-size:calc(100% - max(72px,calc(env(safe-area-inset-right) + 64px)));display:grid;gap:4px;border:1px solid rgba(255,255,255,.34);border-radius:12px;background:rgba(3,19,31,.88);padding:6px;color:#fff;pointer-events:auto}.debug-camera-grid{display:grid;grid-template-columns:repeat(4,minmax(44px,1fr));gap:4px}.debug-camera-actions{display:grid;grid-template-columns:repeat(3,minmax(44px,1fr));gap:4px}.debug-camera-grid button,.debug-camera-actions button{display:grid;place-items:center;min-inline-size:44px;min-block-size:44px;border:1px solid rgba(255,255,255,.34);border-radius:9px;background:#0d2a3b;color:#fff;font:900 16px/1 system-ui;touch-action:none;user-select:none;-webkit-user-select:none}.debug-camera-grid button:focus-visible,.debug-camera-actions button:focus-visible{outline:3px solid var(--aero-color-focus,#72dcff);outline-offset:1px}.debug-camera-grid button[aria-pressed="true"],.debug-camera-grid button[data-active="true"]{background:#08728a;border-color:#9ff1ff}.debug-camera-grid button:disabled,.debug-camera-actions button:disabled{opacity:.46}.debug-camera-controls output{display:block;min-block-size:20px;text-align:center;color:#d9f8ff;font:800 12px/20px system-ui;white-space:nowrap}.debug-camera-controls[data-capture-mode="pointer"] output,.debug-camera-controls[data-capture-mode="fallback"] output,.debug-camera-controls[data-capture-mode="touch"] output{color:#9ff1ff}@media(max-height:300px){.debug-camera-controls{padding:4px}.debug-camera-grid{gap:2px}.debug-camera-grid button{min-block-size:44px}}
.debug-controls-collapse{min-inline-size:44px;min-block-size:44px;justify-self:start;font-size:24px}.visual-test-authoring-body{display:grid;gap:8px;max-block-size:min(58vh,620px);overflow:auto;overscroll-behavior:contain;padding-inline-end:2px}.environment-authoring,.environment-fields,.test-presentation-authoring{display:grid;gap:6px}.environment-authoring,.test-presentation-authoring{border-block-start:1px solid rgba(255,255,255,.25);padding-block-start:8px}.test-presentation-authoring{min-inline-size:0;margin:0}.test-presentation-authoring p,.test-presentation-authoring small{margin:0;font:600 11px system-ui}.test-presentation-authoring label{font:700 12px system-ui}.environment-authoring select,.environment-authoring button,.environment-authoring input[type=number],.test-presentation-authoring select,.test-presentation-authoring button,.test-presentation-authoring input,.equipment-authoring select,.equipment-authoring input[type=number],.equipment-authoring button{min-block-size:44px;touch-action:manipulation}.environment-authoring select,.environment-authoring input[type=number],.test-presentation-authoring select,.test-presentation-authoring input,.equipment-authoring select,.equipment-authoring input[type=number]{inline-size:100%;font:inherit}.equipment-authoring{min-inline-size:0;margin:0;border-block-start:1px solid rgba(255,255,255,.25);padding-block-start:8px;display:grid;gap:8px}.equipment-authoring>legend,.equipment-authoring>p{margin:0;font:600 11px system-ui}.equipment-preview-toggle{display:flex;align-items:center;gap:8px;min-block-size:44px;font:700 12px system-ui}.equipment-preview-toggle input{inline-size:20px;block-size:20px;margin:0}.equipment-mouse-hand{min-inline-size:0;margin:0;padding:7px;border:1px solid rgba(255,255,255,.25);border-radius:7px}.equipment-mouse-hand legend{font:800 12px system-ui;padding:0 4px}.equipment-mouse-hand>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.equipment-mouse-hand label{display:flex;align-items:center;gap:5px;min-block-size:44px;font:700 12px system-ui}.equipment-mouse-hand input{inline-size:20px;block-size:20px;margin:0}.equipment-control-group{min-inline-size:0;margin:0;padding:7px;border:1px solid rgba(255,255,255,.25);border-radius:7px}.equipment-control-group legend{font:800 12px system-ui;padding:0 4px}.equipment-fields{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(92px,.75fr);gap:6px 8px;align-items:center}.equipment-fields label{font:700 11px system-ui}.equipment-fields input,.equipment-fields select{min-inline-size:0;padding-inline:6px;background:#fff;color:#06141f;border:1px solid rgba(8,32,44,.4);border-radius:6px}.equipment-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.equipment-actions button{inline-size:100%;padding-inline:6px;font:700 12px system-ui;white-space:nowrap}.equipment-authoring output{font:700 11px system-ui;overflow-wrap:anywhere}.environment-fields{grid-template-columns:minmax(62px,1fr) minmax(64px,1fr) minmax(0,auto);align-items:center}.environment-fields label{font:700 12px system-ui;min-inline-size:0}.environment-fields input{min-inline-size:0}.environment-fields input[type=range]{min-block-size:44px;touch-action:manipulation}.environment-value{align-items:center;display:inline-flex;justify-self:end;max-inline-size:100%;min-inline-size:0;white-space:nowrap}.environment-value output{overflow-wrap:normal}.environment-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.environment-authoring output{font:700 11px system-ui;overflow-wrap:anywhere}.environment-authoring [data-error=true],.test-presentation-authoring [data-error=true]{color:#ffb4b4}.debug-camera-controls :focus-visible{outline:3px solid var(--aero-color-focus,#72dcff);outline-offset:2px}
/* B2.4: DOM-only UI scale — scales menus/panels/HUD for the glasses-off
   distance test. Applied to the DOM UI layers only, never the .renderer 3D
   canvas. --aero-ui-scale is set on :host by the assembly (persisted). */
.hud,.drawer,.menu-button,.status,.transient-cue,.debug-camera-controls,.backdrop,.hud-presenter{zoom:var(--aero-ui-scale,1)}
.flow-hud.play-calibration-hidden,:host([data-integration-hosted]) .flow-hud,:host([data-hosted-native-hud-hidden]) .flow-hud{display:none!important}.play-calibration-checklist{font-family:system-ui,sans-serif;position:absolute;z-index:24;left:50%;top:calc(18% + clamp(78px,10vw,90px) + 12px);transform:translateX(-50%);width:min(92vw,420px);max-height:calc(100% - 18% - clamp(78px,10vw,90px) - 27px);overflow:auto;overscroll-behavior:contain;pointer-events:none;border:1px solid #ffffff57;border-radius:12px;background:#03131fee;box-shadow:0 16px 48px #0008;padding:12px 14px 13px;color:#eaf9ff}.play-calibration-checklist header{padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid #ffffff38}.checklist-eyebrow{font:800 10px/1.3 system-ui;text-transform:uppercase;letter-spacing:.12em;color:#87e2f0}.play-calibration-checklist h2{font:800 17px/1.15 system-ui;margin:3px 0}.play-calibration-checklist p{font:600 11px/1.35 system-ui;color:#bbd8df;margin:2px 0 0}.checklist-rows{list-style:none;padding:0;margin:0;display:grid;gap:3px}.checklist-row{display:grid;grid-template-columns:16px minmax(0,1fr) auto;align-items:center;gap:8px;min-height:24px;font:650 12px/1.2 system-ui}.checklist-icon{width:16px;height:16px;border:1.5px solid #86dbd1;border-radius:4px;display:grid;place-items:center;color:#081d27;background:#82ddc2;font:900 12px/1 system-ui}.checklist-value{color:#9af0d0;font:800 11px/1 system-ui}.checklist-row[data-state=missing] .checklist-icon{background:#432724;border-color:#ffb390;color:#ffcaac}.checklist-row[data-state=missing] .checklist-value{color:#ffbf9e}.checklist-row[data-state=waiting] .checklist-icon{background:#1b3541;border-color:#87b0bf;color:#a4d8e5}.checklist-row[data-state=waiting] .checklist-value{color:#b4d0dd}.checklist-row[data-state=holding] .checklist-icon{background:#31512d;border-color:#c7ed78;color:#eaffbb}.checklist-row[data-state=holding] .checklist-value{color:#dbf39a}.checklist-row[data-state=done] .checklist-icon{background:#b9f4c3;color:#082b25}.checklist-row[data-state=done] .checklist-value{color:#d5ffda}.checklist-divider{border-top:1px solid #ffffff38;margin:7px 0}.checklist-progress{height:4px;border-radius:4px;background:#375160;margin:7px 0 0;overflow:hidden}.checklist-progress>span{display:block;height:100%;background:#d7f88f;width:var(--progress,0%)}.checklist-foot{display:flex;justify-content:space-between;gap:8px;margin-top:6px;color:#c4dfe3;font:700 10px/1.3 system-ui}.hud:has(.play-calibration-checklist:not([hidden])) .transient-cue::before{content:'PLAY CALIBRATION';display:block;font:700 11px/1.25 system-ui;letter-spacing:.08em;color:#a2d8e5;text-shadow:none;margin:0 0 5px}@media(max-height:480px){.hud:has(.play-calibration-checklist:not([hidden])) .transient-cue{top:9%;left:25%;right:auto;margin:0;transform:translateX(-50%);font-size:clamp(22px,4vw,30px)}.play-calibration-checklist{top:calc(9% + 56px);left:auto;right:10px;transform:none;width:min(57vw,440px);max-height:calc(91% - 56px - 8px);padding:3px 11px 6px}.play-calibration-checklist header{padding-bottom:3px;margin-bottom:3px}.checklist-row{min-height:16px;gap:6px}.checklist-rows{gap:0}.checklist-divider{margin:3px 0}.checklist-progress{margin-top:3px}.checklist-foot{margin-top:2px}.play-calibration-checklist h2{font-size:14px}.play-calibration-checklist p{font-size:10px}}\n</style><div class="game"><aero-background-environment class="environment"></aero-background-environment><video data-role="media" class="media"></video><audio data-role="preview" preload="none" hidden></audio><canvas data-role="renderer" class="renderer" style="touch-action:none"></canvas><div class="hud"><aero-calibration-badge class="hud-presenter" aria-hidden="true"></aero-calibration-badge><aero-tracking-pause class="hud-presenter" aria-hidden="true"></aero-tracking-pause><aero-resume-countdown class="hud-presenter" aria-hidden="true"></aero-resume-countdown><aero-flow-hud class="hud-presenter flow-hud" aria-hidden="true"></aero-flow-hud><div data-role="transient-cue" class="transient-cue" role="status" aria-live="polite" hidden></div>${playCalibrationChecklistTemplate()}<div data-role="fps-counter" class="fps-counter" aria-label="Frames per second counter; click to hide">-- fps</div></div><aero-visual-test-transport data-role="visual-test-transport"></aero-visual-test-transport><aside data-role="debug-camera-controls" class="debug-camera-controls" role="group" aria-label="Visual Test authoring controls" aria-describedby="debug-camera-state environment-config-status test-presentation-status equipment-config-status" aria-hidden="true" hidden><button class="debug-controls-collapse" data-action="debug-controls-collapse" type="button" aria-controls="visual-test-authoring-body" aria-expanded="true" aria-label="Collapse Visual Test controls">⌄</button><div id="visual-test-authoring-body" data-role="visual-test-authoring-body" class="visual-test-authoring-body"><div class="debug-camera-grid" role="group" aria-label="Camera movement"><button data-action="debug-camera-move" data-debug-camera-intent="forward" type="button" aria-label="Move camera forward" aria-keyshortcuts="W" aria-pressed="false"><span aria-hidden="true">F</span></button><button data-action="debug-camera-move" data-debug-camera-intent="back" type="button" aria-label="Move camera back" aria-keyshortcuts="S" aria-pressed="false"><span aria-hidden="true">B</span></button><button data-action="debug-camera-move" data-debug-camera-intent="up" type="button" aria-label="Move camera up" aria-keyshortcuts="E" aria-pressed="false"><span aria-hidden="true">U</span></button><button data-action="debug-camera-speed" type="button" aria-label="Camera movement speed Normal. Activate Boost." aria-pressed="false"><span data-role="debug-camera-speed-symbol" aria-hidden="true">N</span></button><button data-action="debug-camera-move" data-debug-camera-intent="left" type="button" aria-label="Move camera left" aria-keyshortcuts="A" aria-pressed="false"><span aria-hidden="true">L</span></button><button data-action="debug-camera-move" data-debug-camera-intent="right" type="button" aria-label="Move camera right" aria-keyshortcuts="D" aria-pressed="false"><span aria-hidden="true">R</span></button><button data-action="debug-camera-move" data-debug-camera-intent="down" type="button" aria-label="Move camera down" aria-keyshortcuts="Q" aria-pressed="false"><span aria-hidden="true">D</span></button></div><div class="debug-camera-actions" role="group" aria-label="Camera pose actions"><button data-action="debug-camera-reset" type="button" aria-label="Reset camera"><span aria-hidden="true">↺ Reset</span></button><button data-action="debug-camera-load" type="button" aria-label="Load camera pose"><span aria-hidden="true">Load</span></button><button data-action="debug-camera-export" type="button" aria-label="Export camera pose"><span aria-hidden="true">Export</span></button></div><output id="debug-camera-state" data-role="debug-camera-state" aria-live="polite" aria-label="Camera look not captured; movement speed Normal; 0 active movement intents.">○ · Normal</output><output data-role="debug-camera-pose-status" aria-live="polite"></output><section class="environment-authoring" aria-label="Environment alignment"><label for="environment-asset-select">Environment</label><select id="environment-asset-select" data-action="environment-asset-select">${environmentAssetOptions()}</select><output data-role="environment-background-mode">Background: Aero</output><div class="environment-fields"><label for="environment-position-x">Position X</label><input id="environment-position-x" data-environment-field="position-x" type="number" min="-30" max="30" step="any" aria-describedby="environment-position-x-value"><span id="environment-position-x-value" class="environment-value"><output for="environment-position-x" data-environment-output="position-x"></output></span><label for="environment-position-y">Position Y</label><input id="environment-position-y" data-environment-field="position-y" type="number" min="-30" max="30" step="any" aria-describedby="environment-position-y-value"><span id="environment-position-y-value" class="environment-value"><output for="environment-position-y" data-environment-output="position-y"></output></span><label for="environment-position-z">Position Z</label><input id="environment-position-z" data-environment-field="position-z" type="number" min="-30" max="30" step="any" aria-describedby="environment-position-z-value"><span id="environment-position-z-value" class="environment-value"><output for="environment-position-z" data-environment-output="position-z"></output></span><label for="environment-pitch">Pitch</label><input id="environment-pitch" data-environment-field="pitch" type="range" min="-180" max="180" step="any" aria-describedby="environment-pitch-value"><span id="environment-pitch-value" class="environment-value"><output for="environment-pitch" data-environment-output="pitch"></output><span aria-label=" degrees">°</span></span><label for="environment-yaw">Yaw</label><input id="environment-yaw" data-environment-field="yaw" type="range" min="-180" max="180" step="any" aria-describedby="environment-yaw-value"><span id="environment-yaw-value" class="environment-value"><output for="environment-yaw" data-environment-output="yaw"></output><span aria-label=" degrees">°</span></span><label for="environment-roll">Roll</label><input id="environment-roll" data-environment-field="roll" type="range" min="-180" max="180" step="any" aria-describedby="environment-roll-value"><span id="environment-roll-value" class="environment-value"><output for="environment-roll" data-environment-output="roll"></output><span aria-label=" degrees">°</span></span><label for="environment-scale">Sphere radius scale</label><input id="environment-scale" data-environment-field="scale" type="range" min="0.25" max="4" step="any" aria-describedby="environment-scale-value"><span id="environment-scale-value" class="environment-value"><output for="environment-scale" data-environment-output="scale"></output></span></div><div class="environment-actions"><button data-action="environment-config-load" type="button">Load config</button><button data-action="environment-config-save" type="button">Save config</button><button data-action="environment-asset-retry" type="button">Retry</button></div><output data-role="environment-config-status" id="environment-config-status" role="status" aria-live="polite"></output></section><fieldset class="test-presentation-authoring"><legend>Beats</legend><p id="test-presentation-help">Presentation-only. Values apply on the next frame.</p><label for="test-presentation-lead">Lead (beats)</label><input id="test-presentation-lead" data-test-presentation-field="bounceLeadBeats" type="number" min="0.25" max="8" step="any" value="4" aria-describedby="test-presentation-lead-help"><small id="test-presentation-lead-help">0.25 to 8 beats</small><label for="test-presentation-height">Height (world units)</label><input id="test-presentation-height" data-test-presentation-field="bounceHeightWorldUnits" type="number" min="0" max="1.5" step="any" value="0.9" aria-describedby="test-presentation-height-help"><small id="test-presentation-height-help">0 to 1.5 world units</small><label for="test-presentation-apex">Apex (%)</label><input id="test-presentation-apex" data-test-presentation-field="bounceApexPercent" type="number" min="15" max="85" step="any" value="40" aria-describedby="test-presentation-apex-help"><small id="test-presentation-apex-help">15% to 85%</small><label for="test-presentation-rise">Rise easing</label><select id="test-presentation-rise" data-test-presentation-field="bounceRiseEasing"><option>linear</option><option>in_quad</option><option selected>out_quad</option><option>in_out_sine</option></select><label for="test-presentation-fall">Fall easing</label><select id="test-presentation-fall" data-test-presentation-field="bounceFallEasing"><option>linear</option><option selected>in_quad</option><option>out_quad</option><option>in_out_sine</option></select><label>Normal spawn distance <input data-test-presentation-field="normalSpawnDistanceWorldUnits" type="number" min="3" max="72" step="any"></label><label>Sky mode <select data-test-presentation-field="skyMode"><option value="off">Off</option><option value="prelude">Prelude</option></select></label><label>Sky prelude height <input data-test-presentation-field="skyPreludeHeightWorldUnits" type="number" min="0" max="50" step="any"></label><label>Sky prelude duration ms <input data-test-presentation-field="skyPreludeDurationMs" type="number" min="100" max="10000" step="any"></label><label>Sky prelude easing <select data-test-presentation-field="skyPreludeEasing"><option value="linear">Linear</option><option value="in_quad">In quad</option><option value="out_quad">Out quad</option><option value="in_out_sine">In/out sine</option></select></label><label>Boxing lane separation <input data-test-presentation-field="boxingLaneSeparationWorldUnits" type="number" min="1.7" max="4" step="any"></label><div class="environment-actions"><button data-action="test-presentation-reset" data-test-presentation-action type="button">Reset beats</button><button data-action="test-presentation-load" data-test-presentation-action type="button">Load beats JSON</button><button data-action="test-presentation-save" data-test-presentation-action type="button">Save beats JSON</button></div><output data-role="test-presentation-status" id="test-presentation-status" role="status" aria-live="polite"></output></fieldset><fieldset class="equipment-authoring"><legend>Equipment config</legend><p id="equipment-config-help">Tune private Test equipment live. Export deterministic YAML to bake finalized defaults.</p><label class="equipment-preview-toggle"><input type="checkbox" data-equipment-preview-toggle="true" disabled>Show hand equipment in Test</label><label class="equipment-preview-toggle"><input type="checkbox" data-test-automatic-feedback-toggle="true" checked disabled>Automatic GREAT/MISS feedback</label><label>Simulated webcam FPS (0 = native)<input type="number" min="0" max="60" step="any" value="0"
 data-test-webcam-fps="true" aria-label="Simulated webcam FPS" disabled></label><fieldset class="equipment-mouse-hand"><legend>Mouse or touch-controlled hand</legend><div><label><input type="radio" name="equipment-mouse-hand" value="off" data-equipment-mouse-hand="off" checked disabled>Off</label><label><input type="radio" name="equipment-mouse-hand" value="left" data-equipment-mouse-hand="left" disabled>Left</label><label><input type="radio" name="equipment-mouse-hand" value="right" data-equipment-mouse-hand="right" disabled>Right</label></div></fieldset><div class="equipment-actions"><button data-role="recording-load" data-action="recording-load" type="button" disabled>Load Recording</button><input data-role="recording-file" type="file" accept="application/json,application/gzip,.json,.jsonl.gz,.gz" hidden></div><output data-role="recording-status" role="status" aria-live="polite"></output>${equipmentControlMarkup()}<div class="equipment-actions"><button data-action="equipment-config-reset" data-equipment-config-action disabled type="button">Reset</button><button data-action="equipment-config-export" data-equipment-config-action disabled type="button">Export YAML</button></div><output data-role="equipment-config-status" id="equipment-config-status" role="status" aria-live="polite"></output></fieldset></div></aside><span data-role="status" class="status" aria-live="polite">Connecting…</span><button data-role="menu-button" data-action="menu-toggle" data-menu-state="closed" class="menu-button" type="button" aria-label="Open configuration menu" aria-controls="aero-game-drawer" aria-expanded="false"><span class="menu-icon" aria-hidden="true"><span class="menu-icon-line"></span></span></button><button data-role="menu-backdrop" data-action="menu-backdrop" class="backdrop" type="button" aria-label="Close configuration menu" hidden></button><section id="aero-game-drawer" data-role="drawer" class="drawer" role="dialog" aria-modal="true" aria-label="Game configuration" tabindex="-1" hidden><div data-role="drawer-surface" class="drawer-surface"><div class="drawer-version-row"><p class="drawer-version" data-role="app-version"></p><button data-role="download-data" data-action="download-data" class="drawer-version-action" type="button" disabled aria-label="Download the judgement record for the finished run">Download Data</button></div><aero-session-actions class="start-action"></aero-session-actions><div class="drawer-content"><section class="drawer-section" data-section="gameplay" aria-labelledby="drawer-gameplay-heading"><h2 id="drawer-gameplay-heading">Gameplay</h2><aero-prototype-selector compact scope="gameplay"></aero-prototype-selector></section><section class="drawer-section" data-section="visuals" aria-labelledby="drawer-visuals-heading"><h2 id="drawer-visuals-heading">Visuals</h2><fieldset class="environment-choice"><legend>Environment</legend><div class="environment-options" role="radiogroup" aria-label="Environment"><label class="environment-option"><input data-action="environment-select" type="radio" name="environment" value="aero" checked> <span>Aero</span></label><label class="environment-option"><input data-action="environment-select" type="radio" name="environment" value="camera"> <span>Camera</span></label></div></fieldset></section><section class="drawer-section" data-section="display" aria-labelledby="drawer-display-heading"><h2 id="drawer-display-heading">Display</h2><div class="game-setup-select-row"><label for="ui-scale-select">UI scale (menus &amp; HUD only)</label><select id="ui-scale-select" data-action="ui-scale-select" aria-label="UI scale preset"></select></div><div class="game-setup-select-row"><label for="render-quality-select">Gameplay render quality</label><select id="render-quality-select" data-action="render-quality-select" data-game-setup-field="renderScale" aria-label="Gameplay render quality"><option value="1">Full (1.0)</option><option value="0.75">High (0.75)</option><option value="0.5">Medium (0.5)</option><option value="0.25">Low (0.25)</option></select></div></section><section class="drawer-section" data-section="music" aria-labelledby="drawer-music-heading" tabindex="-1"><h2 id="drawer-music-heading">Music</h2><p data-role="music-prerequisite" class="drawer-action" role="alert" hidden></p><aero-beatsaver-browser compact></aero-beatsaver-browser><aero-content-import-progress compact></aero-content-import-progress><aero-content-library compact></aero-content-library></section><section class="drawer-section" data-section="info" aria-labelledby="drawer-info-heading"><h2 id="drawer-info-heading">Info</h2><p data-role="info-action" class="drawer-action" role="alert" hidden></p></section></div></div></section></div>`; }

/** @param {AeroGame} host @param {string} selector @param {unknown} snapshot */
function setPresenter(host, selector, snapshot) { const element = host.shadowRoot?.querySelector(selector); if (element && typeof element.setSnapshot === "function") element.setSnapshot(snapshot && typeof snapshot === "object" ? snapshot : {}); }
function containerSnapshot(widthCssPx, heightCssPx, devicePixelRatio, visible, fullscreen) { return Object.freeze({ schema: "aerobeat/container_snapshot", version: 1, widthCssPx, heightCssPx, devicePixelRatio, visible, fullscreen }); }
function referrerOrigin() { try { return document.referrer ? new URL(document.referrer).origin : ""; } catch { return ""; } }
function dataValue(record, key) { if (!record || typeof record !== "object") return undefined; const descriptor = Object.getOwnPropertyDescriptor(record, key); return descriptor && "value" in descriptor && descriptor.enumerable ? descriptor.value : undefined; }
function readVisualTestVolumeIntent(value) { if (!value || typeof value !== "object" || Array.isArray(value)) return null; const prototype = Object.getPrototypeOf(value); if (prototype !== Object.prototype && prototype !== null) return null; const keys = Reflect.ownKeys(value); if (keys.length !== 1 || keys[0] !== "volume") return null; const descriptor = Object.getOwnPropertyDescriptor(value, "volume"); if (!descriptor || !descriptor.enumerable || !("value" in descriptor) || typeof descriptor.value !== "number" || !Number.isFinite(descriptor.value) || descriptor.value < 0 || descriptor.value > 1) return null; return snapVisualTestVolume(descriptor.value); }
function contentSource(value) { if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) throw new TypeError("Content source must be a plain record"); const keys = Reflect.ownKeys(value); if (keys.some((key) => typeof key !== "string" || !["kind", "package", "url", "handle"].includes(key))) throw new TypeError("Content source contains unknown fields"); const kind = dataValue(value, "kind"); if (kind === "direct") return Object.freeze({ kind, package: dataValue(value, "package") }); if (kind === "external") return Object.freeze({ kind, url: boundedString(dataValue(value, "url"), "") }); if (kind === "persistence") return Object.freeze({ kind, handle: safeData(dataValue(value, "handle"), 0, 32) }); throw new TypeError("Unsupported content source kind"); }
function boundedString(value, fallback) { return typeof value === "string" && value.length > 0 && value.length <= 1024 ? value : fallback; }
function boundedIdentifier(value, label) { if (typeof value !== "string" || !/^[0-9a-zA-Z_-]{1,256}$/u.test(value)) throw new TypeError(`${label} is invalid`); return value; }
function boundedProfileIdentifier(value) { if (typeof value !== "string" || value.length < 1 || value.length > 256) throw new TypeError("Prototype profile ID is invalid"); return value; }
function stringList(value, maximum) { if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length > maximum) throw new TypeError("Expected bounded string array"); const keys = Reflect.ownKeys(value); if (keys.length !== value.length + 1 || keys.some((key) => key !== "length" && (typeof key !== "string" || !/^(?:0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length))) throw new TypeError("String arrays cannot contain extra fields"); return Object.freeze(Array.from({ length: value.length }, (_, index) => { const descriptor = Object.getOwnPropertyDescriptor(value, String(index)); if (!descriptor || !("value" in descriptor) || !descriptor.enumerable || typeof descriptor.value !== "string" || descriptor.value.length > 256) throw new TypeError("Invalid string entry"); return descriptor.value; })); }
function cameraPoseFileError(message) { return new Error(message); }
function errorCode(error, fallback) { const code = ownDataValue(error, "code"); return typeof code === "string" && code.length <= 128 ? code : fallback; }
function errorMessage(error) { const message = ownDataValue(error, "message"); return typeof message === "string" ? message.slice(0, 2048) : "AeroBeat operation failed"; }
function ownDataValue(record, key) { if (!record || typeof record !== "object") return undefined; const descriptor = Object.getOwnPropertyDescriptor(record, key); return descriptor && "value" in descriptor ? descriptor.value : undefined; }
function inputTelemetry(snapshot) { const calibration=snapshot?.calibration??{};const tracking=snapshot?.tracking??{};return Object.freeze({schema:snapshot?.schema,version:snapshot?.version,readiness:calibration.readiness??null,gameplayPaused:tracking.gameplayPaused===true,freshCalibrationRequired:tracking.freshCalibrationRequired===true,countdownFrozen:snapshot?.countdownFrozen===true,anchorsFrozen:tracking.anchorsFrozen===true,degradedAnchors:Object.freeze(Array.isArray(tracking.degradedAnchors)?tracking.degradedAnchors:[])}); }
function contentTelemetry(snapshot) { const result = {}; for (const key of Object.keys(snapshot)) if (key !== "resolvedEvents") result[key] = snapshot[key]; result.resolvedEventCount = Array.isArray(snapshot.resolvedEvents) ? snapshot.resolvedEvents.length : 0; return Object.freeze(result); }
function contentEventTelemetry(snapshot) {
  const playback = snapshot?.playback;
  const judged = playback?.judgedEventIds, active = playback?.activeEventIds;
  if (!Array.isArray(judged) || !Array.isArray(active) || (judged.length <= GAME_EVENT_ARRAY_LIMIT && active.length <= GAME_EVENT_ARRAY_LIMIT)) return snapshot;
  // The full public snapshot retains the run's IDs (up to its own 2048-item
  // contract). A content_changed event has a separate 96-item array limit:
  // publish a bounded ID prefix with exact counts instead of rejecting a
  // paused mode switch after the 97th scored beat. Scoring data is untouched.
  return Object.freeze({ ...snapshot, playback: Object.freeze({ ...playback,
    judgedEventIds: Object.freeze(judged.slice(0, GAME_EVENT_ARRAY_LIMIT)), activeEventIds: Object.freeze(active.slice(0, GAME_EVENT_ARRAY_LIMIT)),
    judgedEventCount: judged.length, activeEventCount: active.length
  }) });
}
function gameplayTelemetry(snapshot) { const selectedVariant=publicGameplayVariant(snapshot.selectedVariant),modifiers=Array.isArray(selectedVariant?.modifierIds)?selectedVariant.modifierIds:[];const accessibilityMode=modifiers.includes("no_obstacles")||modifiers.includes("obstacle_visual_only")?"no_obstacles":"default";const outcomes=Array.isArray(snapshot.obstacleOutcomes)?snapshot.obstacleOutcomes:[];const count=(result)=>Math.min(maximumObstaclesPerChart,outcomes.filter((entry)=>ownDataValue(entry,"result")===result).length);const obstacleCounts=Object.freeze({contact:count("contact"),avoided:count("avoided"),unevaluatedTracking:count("unevaluated_tracking")}),flowCollidersSummary=selectedVariant?.rulesetId===gameplayRulesetIds.flow?publicFlowCollidersSummary(snapshot):null;return Object.freeze({ schema: snapshot.schema, version: snapshot.version, serviceId: snapshot.serviceId, generation: snapshot.generation, session: telemetryFields(snapshot.session,["schema","version","sessionId","state","purpose","timestampMs","timelinePositionMs","packageId","chartId","rulesetId","recipeId","ranked","pauseReason"]), countdown: telemetryFields(snapshot.countdown,["schema","version","state","reason","value","timestampMs","gameplayTimeFrozen"]), safety: telemetryFields(snapshot.safety,["ready","freshCalibrationRequired"]), lease: snapshot.lease, selectedVariant, profileIdentity: snapshot.profileIdentity, activeEventCount: Math.min(flowCollidersPublicCountMaximum,Array.isArray(snapshot.activeEventIds)?snapshot.activeEventIds.length:0), judgedEventCount: Math.min(flowCollidersPublicCountMaximum,Array.isArray(snapshot.judgedEventIds)?snapshot.judgedEventIds.length:0), latestJudgement:publicSemanticJudgement(Array.isArray(snapshot.judgements)?snapshot.judgements.at(-1):null), latestShadowJudgement:publicSemanticJudgement(Array.isArray(snapshot.shadowJudgements)?snapshot.shadowJudgements.at(-1):null), scorePartitions: Array.isArray(snapshot.scorePartitions)?Object.freeze(snapshot.scorePartitions.map(publicScorePartition)):Object.freeze([]), obstacleCounts, ...(flowCollidersSummary?{flowCollidersSummary}:{}), accessibilityMode, error: snapshot.error }); }
function telemetryFields(record,keys){const result={};for(const key of keys){const value=ownDataValue(record,key);if(value!==undefined)result[key]=value;}return Object.freeze(result);}
function publicContentHash(value){return telemetryFields(value,["schema","version","algorithm","value"]);}
function publicGameplayVariant(value){if(!value||typeof value!=="object")return null;const base=telemetryFields(value,["variantId","chartId","mode","rulesetId","recipeId","modifierIds","ranked","localOnly"]);return Object.freeze({...base,mapHash:publicContentHash(ownDataValue(value,"mapHash")),scoreIdentityHash:publicContentHash(ownDataValue(value,"scoreIdentityHash")),provenance:telemetryFields(ownDataValue(value,"provenance"),["schema","version","kind","baseVariantId","requestedModifierIds","effectiveModifierIds"])});}
function publicScorePartition(value){const base=telemetryFields(value,["partitionId","variantId","chartId","rulesetId","recipeId","modifierIds","profileId","profileVersion","profileHash","profileClass","regenerationRequired","scoringSettingsIdentity","ranked","localOnly","hits","misses","ignored","obstacleContacts","bombContacts","score","maxCombo","combo"]),flowColliderSettingsIdentity=boundedOpaqueIdentity(ownDataValue(value,"flowColliderSettingsIdentity"));return Object.freeze({...base,...(flowColliderSettingsIdentity===null?{}:{flowColliderSettingsIdentity}),mapHash:publicContentHash(ownDataValue(value,"mapHash")),scoreIdentityHash:publicContentHash(ownDataValue(value,"scoreIdentityHash")),scoringSettings:telemetryFields(ownDataValue(value,"scoringSettings"),["comboBonusPerHit","hitPoints","missPenalty"])}); }
function publicSemanticJudgement(value){if(!value||typeof value!=="object")return null;const result=ownDataValue(value,"result"),diagnostics=ownDataValue(value,"diagnostics"),allowed=new Set(judgementDiagnosticCodes);if(!["hit","miss","ignored"].includes(String(result)))return null;return Object.freeze({result,diagnostics:Object.freeze(Array.isArray(diagnostics)?diagnostics.filter((entry)=>allowed.has(entry)).slice(0,16):[])});}
function boundedOpaqueIdentity(value){return typeof value==="string"&&/^[0-9a-zA-Z:_-]{1,256}$/u.test(value)?value:null;}
function comboMultiplierLabel(combo){const c=Number(combo)||0;return c>=8?"x8":c>=4?"x4":c>=2?"x2":"x1";}
function publicFlowCollidersSummary(snapshot){const judgements=Array.isArray(snapshot.judgements)?snapshot.judgements.filter((entry)=>ownDataValue(entry,"shadow")!==true):[],hazards=Array.isArray(snapshot.hazardOutcomes)?snapshot.hazardOutcomes:[],cap=(value)=>Math.min(flowCollidersPublicCountMaximum,Math.max(0,value));const hazardCounts=(kind)=>Object.freeze({contact:cap(hazards.filter((entry)=>ownDataValue(entry,"kind")===kind&&ownDataValue(entry,"result")==="contact").length),avoided:cap(hazards.filter((entry)=>ownDataValue(entry,"kind")===kind&&ownDataValue(entry,"result")==="avoided").length),unevaluatedTracking:cap(hazards.filter((entry)=>ownDataValue(entry,"kind")===kind&&ownDataValue(entry,"result")==="unevaluated_tracking").length)});const latest=publicSemanticJudgement(judgements.at(-1));return Object.freeze({schema:"aerobeat/flow_colliders_public_summary",version:1,mode:"flow",rulesetId:gameplayRulesetIds.flow,latestJudgement:latest&&latest.result!=="ignored"?latest:null,notes:Object.freeze({hit:cap(judgements.filter((entry)=>ownDataValue(entry,"result")==="hit").length),miss:cap(judgements.filter((entry)=>ownDataValue(entry,"result")==="miss").length)}),bombs:hazardCounts("bomb"),walls:hazardCounts("wall")});}
function emptyBeatSaverView() { return Object.freeze({ state: "idle", query: "", results: Object.freeze([]), selectedMap: null, versions: Object.freeze([]), difficulties: Object.freeze([]), selectedVersionHash: "", selectedDifficulty: "", errorMessage: "" }); }
function emptyPreviewView() { return previewView("idle", { mapId: "", versionHash: "", packageId: "" }, ""); }
function previewView(state, target, errorMessage) { const safeState = ["idle", "loading", "playing", "ended", "error"].includes(state) ? state : "idle"; return Object.freeze({ state: safeState, mapId: boundedString(target?.mapId, "").slice(0, 256), versionHash: boundedString(target?.versionHash, "").slice(0, 256), packageId: boundedString(target?.packageId, "").slice(0, 1024), errorMessage: boundedString(errorMessage, "").slice(0, 256) }); }
function activePreview(view, target) { return (view.state === "loading" || view.state === "playing") && view.mapId === target.mapId && view.versionHash === target.versionHash && view.packageId === target.packageId; }
function previewMimeType(path) { const extension = String(path).split(".").at(-1)?.toLowerCase() ?? ""; return Object.freeze({ egg: "audio/ogg", ogg: "audio/ogg", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac", flac: "audio/flac", webm: "audio/webm" })[extension] ?? "application/octet-stream"; }
/** Hosted play (m5ix.24): how long a start waits for an imported or selected song to become playable. */
const HOSTED_SELECTION_SETTLE_MS = 20_000;
/** 51lp1: longest the initial hosted count may show "1" while the parked world's program
 * warm finishes. "1" normally lasts 1 s, so this adds at most 2.3 s to Start. */
const HOSTED_WARM_JOIN_MAX_MS = 3_300;
/** The library selection an import produced ({collection, defaultPackage}), or null (superseded import). @param {unknown} result */
function importedSelectionTarget(result) { const collectionId = /** @type {{collection?:{collectionId?:unknown}}|null} */ (result)?.collection?.collectionId; return typeof collectionId === "string" && collectionId ? Object.freeze({ collectionId }) : null; }
function playableContent(content) { return content?.state === "ready" && typeof content.packageId === "string" && content.packageId.length > 0 && typeof content.selectedVariant?.variantId === "string" && content.selectedVariant.variantId.length > 0; }
// A later Test waits for the active lifecycle owner; do not call it preparing
// while Play still acquires camera and pose assets.
function publicFriendPendingStatus(action, ordinal, latestOrdinal, activeGeneration, latestGeneration) {
  if (ordinal === 0 || ordinal !== latestOrdinal) return "";
  if (action === "start") return "Preparing Play: starting camera and loading pose assets…";
  if (action === "test") return activeGeneration !== 0 && activeGeneration < latestGeneration
    ? "Test queued after Play initialization…"
    : "Preparing Test…";
  return "";
}
function runtimeStatus(content, session, input) {
  if (!playableContent(content)) return "Choose a song in Music.";
  if (session.state === "playing") return session.purpose === "visual_test" ? "Visual Test in progress." : "Workout in progress.";
  if (session.state === "countdown") return "Get ready.";
  if (session.state === "paused_tracking") return "Recalibrate to continue.";
  if (input.calibration?.state === "holding") return "Hold the T-pose.";
  if (session.state === "calibrating") return "T-pose calibration ready.";
  return "Ready to calibrate.";
}
function playChecklistLandmarks() { return [
  ["nose", "Nose"], ["left_wrist", "Left Wrist"], ["right_wrist", "Right Wrist"],
  ["left_shoulder", "Left Shoulder"], ["right_shoulder", "Right Shoulder"],
  ["left_elbow", "Left Elbow"], ["right_elbow", "Right Elbow"],
  ["left_knee", "Left Knee"], ["right_knee", "Right Knee"]
]; }

/** Stable, read-only DOM: no click targets or retained landmark achievements. */
function renderPlayCalibrationChecklist(root, menuOpen, sessionStartRequested, session, gameplay, input, setup) {
  const card = root?.querySelector("[data-role='play-calibration-checklist']");
  if (!(card instanceof HTMLElement)) return;
  const calibration = input.calibration;
  const freshRecovery = session.state === "paused_tracking" && input.tracking?.freshCalibrationRequired === true && calibration?.invalidationReason != null && calibration.invalidationReason !== "tracking_lost";
  const active = !menuOpen && sessionStartRequested && session.purpose === "play" &&
    (session.state === "calibrating" || freshRecovery) && !Number.isFinite(gameplay.countdown?.value);
  card.hidden = !active;
  const transport = root?.querySelector("[data-role='visual-test-transport']");
  if (transport instanceof HTMLElement) transport.hidden = active;
  const scoreHud = root?.querySelector("aero-flow-hud");
  if (scoreHud instanceof HTMLElement) scoreHud.classList.toggle("play-calibration-hidden", active);
  if (!active) return;
  const checklist = input.calibrationChecklist;
  const knees = checklist?.kneesRequired === true;
  const boxing = isBoxingColliderRulesetId(session.rulesetId);
  const eyebrow = boxing ? (knees ? `BOXING · KNEE STRIKES ON · ${setup.kneeStrikeChancePercent}% CHANCE` : "BOXING · KNEE STRIKES OFF") : "FLOW · KNEES NOT REQUIRED";
  const duration = Number.isFinite(calibration?.holdDurationMs) && calibration.holdDurationMs > 0 ? calibration.holdDurationMs : 2000;
  const progress = Math.min(duration, Math.max(0, Number(calibration?.holdProgressMs) || 0));
  const holding = checklist?.qualified === true && progress > 0;
  const missing = playChecklistLandmarks().slice(0, knees ? 9 : 7).find(([key]) => checklist?.visible?.[key] !== true)?.[1];
  const subtitle = !knees ? "Upper-body landmarks only." : holding ? "All required landmarks visible in this frame." : "";
  const detail = missing ? `${missing[0]}${missing.slice(1).toLowerCase()} lost · hold resets` : !knees ? (boxing ? "Knee rows omitted while knee strikes are off" : "Knee rows omitted in Flow") : "Keep arms level and elbows straight";
  const elapsed = `${Math.floor(progress / 100) / 10} / 2 sec`;
  const text = (selector, value) => { const element = card.querySelector(selector); if (element && element.textContent !== value) element.textContent = value; return element; };
  text("[data-checklist-mode]", eyebrow);
  const caption = text("[data-checklist-subtitle]", subtitle); if (caption) caption.hidden = !subtitle;
  text("[data-checklist-detail]", detail);
  text("[data-checklist-elapsed]", elapsed);
  const row = (element, value, status) => {
    element.dataset.state = status;
    const icon = element.querySelector(".checklist-icon"); if (icon) icon.textContent = status === "missing" ? "!" : status === "waiting" ? "·" : "✓";
    const output = element.querySelector(".checklist-value"); if (output && output.textContent !== value) output.textContent = value;
    element.setAttribute("aria-label", `${element.querySelector(".checklist-name")?.textContent}: ${value}`);
  };
  for (const [key] of playChecklistLandmarks()) {
    const element = card.querySelector(`[data-checklist-landmark='${key}']`);
    if (!element) continue;
    element.hidden = key.endsWith("_knee") && !knees;
    if (!element.hidden) row(element, checklist?.visible?.[key] === true ? "Seen" : "Missing", checklist?.visible?.[key] === true ? "seen" : "missing");
  }
  for (const [key, valid] of [["arms-level", checklist?.armsLevel], ["elbows-straight", checklist?.elbowsStraight]]) {
    const element = card.querySelector(`[data-checklist-pose='${key}']`);
    if (element) row(element, valid === true ? "Ready" : "Waiting", valid === true ? "seen" : "waiting");
  }
  const hold = card.querySelector("[data-checklist-hold]");
  if (hold) row(hold, holding ? "Holding" : "Waiting", holding ? "holding" : "waiting");
  const bar = card.querySelector("[data-checklist-progress]");
  if (bar) { bar.style.setProperty("--progress", `${Math.round(progress / duration * 100)}%`); bar.setAttribute("aria-label", `Hold progress ${elapsed}`); }
}

function transientCue(menuOpen, sessionStartRequested, session, gameplay, input, hostedFlat, requiredHand) {
  if (menuOpen || !sessionStartRequested || session.purpose === "visual_test") return "";
  if (hostedFlat && session.state === "calibrating" && input.tracking?.freshCalibrationRequired && requiredHand !== undefined) {
    return requiredHand ? `Extend your ${requiredHand} arm sideways.` : "Hold a T-pose with both arms out.";
  }
  // The shared webcam panel already presents the gameplay clock.
  if (Number.isFinite(gameplay.countdown?.value)) return hostedFlat ? "" : String(gameplay.countdown.value);
  if (session.state === "paused_tracking") {
    // Gameplay's shared safety pause covers both accidental loss and deliberate
    // fresh calibration; only the measured input reset reason distinguishes them.
    const calibration = input.calibration;
    if (!hostedFlat && input.tracking?.freshCalibrationRequired === true && calibration?.invalidationReason != null && calibration.invalidationReason !== "tracking_lost") {
      if (calibration.state === "cooldown") return "Release";
      return Number.isFinite(calibration.holdProgressMs) && calibration.holdProgressMs > 0 ? "Hold T-pose" : "T-pose";
    }
    return hostedFlat ? "" : "Tracking lost";
  }
  if (input.calibration?.state === "cooldown") return hostedFlat ? "" : "Release";
  if (hostedFlat || session.state !== "calibrating") return "";
  if (input.calibration?.state === "holding") return "Hold T-pose";
  return "T-pose";
}
/**
 * 0.0.54 W1-B/W2-C: normalize the gameplay session snapshot's hazardContact
 * presentation state. Absent or any invalid field returns null so the frame
 * field is omitted entirely (renderer absent-tolerant defaults); a valid exact
 * record is copied frozen. 0.0.55 W1: the gameplay snapshot emits `null` (not
 * `undefined`) for absent sinceMs/releasedAtMs, so both `null` and `undefined`
 * are accepted as "absent" — without this the frame field was always omitted
 * and the during-collision state-driven vignette never fired.
 *
 * 0.0.61 L-B3 (3gb2): the released state RETAINS the episode's entry sinceMs.
 * The renderer's contract is authoritative (aerobeat-web-renderer
 * `gameplay-scene-model.js`, `isValidHazardContactActive`): "Released:
 * releasedAtMs required (most recent exit); sinceMs stays present so the
 * release-moment pulse phase remains recomputable statelessly from
 * (sinceMs, releasedAtMs, params)". One shape end-to-end:
 *   during episode: {active:true,  sinceMs:<entry>,        releasedAtMs:null}
 *   after release:  {active:false, sinceMs:<entry RETAINED>, releasedAtMs:<exit tick>}
 *   fully idle:     {active:false, sinceMs:null,           releasedAtMs:null}
 * An inactive state carrying a finite sinceMs ≥ 0 together with a finite
 * releasedAtMs ≥ 0 (releasedAtMs ≥ sinceMs) is therefore admitted and passed
 * through frozen; sinceMs without a releasedAtMs is not a valid released state.
 *
 * @param {unknown} value
 */
function normalizedHazardContactState(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const read = (key) => { const descriptor = Object.getOwnPropertyDescriptor(value, key); return descriptor && "value" in descriptor ? descriptor.value : undefined; };
  const active = read("active"); const sinceMs = read("sinceMs"); const releasedAtMs = read("releasedAtMs");
  if (typeof active !== "boolean") return null;
  const absent = (v) => v === null || v === undefined;
  const nonNegativeFiniteMs = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (active && !(nonNegativeFiniteMs(sinceMs) && absent(releasedAtMs))) return null;
  if (!active && !(absent(sinceMs) || nonNegativeFiniteMs(sinceMs))) return null;
  if (!active && !(absent(releasedAtMs) || nonNegativeFiniteMs(releasedAtMs))) return null;
  // Released without a release instant, or release before entry: not a valid episode state.
  if (!active && nonNegativeFiniteMs(sinceMs) && absent(releasedAtMs)) return null;
  if (!active && nonNegativeFiniteMs(sinceMs) && nonNegativeFiniteMs(releasedAtMs) && releasedAtMs < sinceMs) return null;
  return Object.freeze({ active, sinceMs: nonNegativeFiniteMs(sinceMs) ? sinceMs : null, releasedAtMs: nonNegativeFiniteMs(releasedAtMs) ? releasedAtMs : null });
}

function actionableRuntimeMessage(error, limitations) {
  // T15 (0.0.75): the equipment-pose wrist warning is an internal runtime
  // guard (surfaced by the tracking freeze), not a user-actionable warning —
  // never show it in the pause-menu Info action.
  if (error?.code === "equipment_poses_invalid") return "";
  if (error?.message) return boundedString(error.message, "AeroBeat needs attention.");
  if (limitations.includes("camera_unavailable")) return "Camera access is unavailable in this browser.";
  if (limitations.includes("playcanvas_unavailable")) return "PlayCanvas rendering is unavailable; try a current browser.";
  if (limitations.includes("fullscreen_unavailable")) return "Fullscreen is unavailable here.";
  return "";
}
/** Content playback/events/assets are runtime truth, not drawer-presenter data. @param {unknown} snapshot */
function contentPresenterDataSignature(snapshot) {
  return JSON.stringify([dataValue(snapshot, "state"), dataValue(snapshot, "generation"), dataValue(snapshot, "packageId"), dataValue(snapshot, "selectedVariant"), dataValue(snapshot, "background")]);
}
function mapSummary(map) { const versions = playableVersions(map); return Object.freeze({ mapId: map.mapId, name: map.mapName || map.songName, songAuthorName: map.songAuthorName, levelAuthorName: map.levelAuthorName, versionCount: versions.length, versions: Object.freeze(versions.slice(0, 8).map((version, index) => Object.freeze({ versionHash: version.hash, label: String(index + 1) }))), difficulties: Object.freeze([...new Set(versions.flatMap(standardDifficulties))]) }); }
/** Decorate remote song titles after the shared UI presenter renders, without altering its selection controls. */
// Difficulties BeatSaver reports with zero notes (e.g. 49ae Easy) are not offered: nothing to play.
function standardDifficulties(version) { return Object.freeze((version?.difficulties ?? []).filter((entry) => entry.characteristic === "Standard" && !(typeof entry.notes === "number" && entry.notes <= 0)).map((entry) => entry.difficulty).filter((entry, index, all) => all.indexOf(entry) === index)); }
function playableVersions(map) { return Object.freeze((map?.versions ?? []).filter((version) => standardDifficulties(version).length > 0)); }
function productLibraryPackages(packages) {
  const byId = new Map();
  for (const summary of packages) { const id = typeof summary?.packageId === "string" ? summary.packageId : ""; if (!id) continue; const prior = byId.get(id); if (!prior || Number(summary.createdAtMs ?? 0) >= Number(prior.createdAtMs ?? 0)) byId.set(id, summary); }
  return Object.freeze([...byId.values()].sort((left, right) => Number(right.createdAtMs ?? 0) - Number(left.createdAtMs ?? 0) || String(left.songName ?? "").localeCompare(String(right.songName ?? "")) || String(left.difficulty ?? "").localeCompare(String(right.difficulty ?? "")) || String(left.packageId ?? "").localeCompare(String(right.packageId ?? ""))));
}
function legacyLibraryCollections(packages) { return Object.freeze(packages.map((entry) => Object.freeze({ collectionId: `legacy:${boundedString(entry?.key, boundedString(entry?.packageId, ""))}`, songName: boundedString(entry?.songName, "Downloaded song"), packages: Object.freeze([Object.freeze({ packageKey: boundedString(entry?.key, ""), packageId: boundedString(entry?.packageId, ""), difficultyId: boundedString(entry?.difficulty, "Downloaded"), difficultyLabel: boundedString(entry?.difficulty, "Downloaded") })]) }))); }
function productLibraryCollections(collections, selectedCollectionId, selectedPackageId) {
  const normalized = [];
  for (const collection of Array.isArray(collections) ? collections : []) {
    const collectionId = boundedString(collection?.collectionId, ""); const songName = boundedString(collection?.songName, "Downloaded song");
    const difficulties = [];
    for (const entry of Array.isArray(collection?.packages) ? collection.packages : []) {
      const packageKey = boundedString(entry?.packageKey, ""), packageId = boundedString(entry?.packageId, ""), difficultyId = boundedString(entry?.difficultyId, ""), label = boundedString(entry?.difficultyLabel, difficultyId);
      if (packageKey && packageId && difficultyId && label) difficulties.push(Object.freeze({ packageKey, packageId, difficultyId, label }));
    }
    if (!collectionId || difficulties.length === 0) continue;
    const retained = collectionId === selectedCollectionId && difficulties.some((entry) => entry.packageId === selectedPackageId) ? selectedPackageId : difficulties[0].packageId;
    normalized.push(Object.freeze({ collectionId, songName, sourceProvider: boundedString(collection?.sourceProvider, ""), activePackageId: retained, difficulties: Object.freeze(difficulties) }));
  }
  return Object.freeze(normalized);
}
function publicLibrarySongs(collections) { return Object.freeze(collections.map((collection) => Object.freeze({ collectionId: collection.collectionId, songName: collection.songName, activePackageId: collection.activePackageId, difficulties: Object.freeze(collection.difficulties.map((entry) => Object.freeze({ difficultyId: entry.difficultyId, label: entry.label, packageId: entry.packageId }))) }))); }
function librarySelectionTarget(collections, collectionIdValue, packageIdValue) {
  const collectionId = boundedString(collectionIdValue, ""), packageId = boundedString(packageIdValue, "");
  const collection = collections.find((entry) => entry.collectionId === collectionId);
  const difficulty = collection?.difficulties.find((entry) => entry.packageId === packageId);
  return collection && difficulty ? Object.freeze({ collectionId, packageId, packageKey: difficulty.packageKey, difficultyId: difficulty.difficultyId }) : null;
}
/** enm7: the board facts of one played song, or null unless mode, served level and chart source are all known. */
function songBoardFacts(facts, gameplay, collections) {
  const packageId = gameplay?.chartSwaps?.at(-1)?.toPackageId ?? gameplay?.session?.packageId;
  const difficulty = difficultyLevels[libraryPackageTarget(collections, packageId)?.difficultyId] - 1;
  return ['flow', 'boxing'].includes(facts.mode) && ['aerobeat', 'beatsaver'].includes(facts.provider) && Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= 5
    ? Object.freeze({ mode: facts.mode, difficulty, provider: facts.provider }) : null;
}
function libraryPackageTarget(collections, packageIdValue) {
  const packageId = boundedString(packageIdValue, "");
  for (const collection of collections) { const difficulty = collection.difficulties.find((entry) => entry.packageId === packageId); if (difficulty) return Object.freeze({ collectionId: collection.collectionId, packageId, packageKey: difficulty.packageKey, difficultyId: difficulty.difficultyId }); }
  return null;
}
function activateLibraryCollection(collections, collectionId, packageId) { return Object.freeze(collections.map((collection) => collection.collectionId === collectionId && collection.difficulties.some((entry) => entry.packageId === packageId) ? Object.freeze({ ...collection, activePackageId: packageId }) : collection)); }
function currentDpr() { return Number.isFinite(globalThis.devicePixelRatio) && globalThis.devicePixelRatio > 0 ? globalThis.devicePixelRatio : 1; }
function cameraPerformanceFormat(graph,video){let settings={};try{const track=graph.video.getRetainedCameraStream?.()?.getVideoTracks?.()[0];settings=track?.getSettings?.()??{};}catch{/* unavailable camera settings remain null */}const width=Number(settings.width??video.videoWidth),height=Number(settings.height??video.videoHeight),frameRate=Number(settings.frameRate);return Object.freeze({width:Number.isFinite(width)&&width>0?width:null,height:Number.isFinite(height)&&height>0?height:null,frameRate:Number.isFinite(frameRate)&&frameRate>0?frameRate:null});}
function audioClockAlignedWithGameplay(session, clock) { return clock?.playing === false && Number(clock.positionSeconds) * 1000 === Number(session?.timelinePositionMs ?? 0); }
function cssPixels(value) { const parsed = Number.parseFloat(value); return Number.isFinite(parsed) ? parsed : 0; }
function profileSessionState(gameplay) { const countdown = dataValue(gameplay, "countdown"); const session = dataValue(gameplay, "session"); if (dataValue(countdown, "value") !== null && dataValue(countdown, "value") !== undefined) return "countdown"; return typeof dataValue(session, "state") === "string" ? dataValue(session, "state") : "idle"; }
function profilePresentationId(variant) { return selectedGameplayProfileId(variant); }
function flowReimportReason(error) { const code=ownDataValue(error,"code");if(!Object.hasOwn(FLOW_REIMPORT_MESSAGES,String(code)))return null;return Object.freeze({code,message:FLOW_REIMPORT_MESSAGES[code]}); }
/** 0.0.54 W2-E: one bounded reimport reason lookup over both message tables. */
function reimportReason(error) { return flowReimportReason(error) ?? ((()=>{ const code=ownDataValue(error,"code");if(!Object.hasOwn(BOXING_REIMPORT_MESSAGES,String(code)))return null;return Object.freeze({code,message:BOXING_REIMPORT_MESSAGES[code]}); })()); }
function tuningIdentity(profile, regenerationRequired) { return Object.freeze({ schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: profile.profileId, profileVersion: profile.profileVersion, contentHash: profile.contentHash, class: profile.class, regenerationRequired }); }
function profileTelemetry(snapshot) { return Object.freeze({ schema: snapshot.schema, version: snapshot.version, generation: snapshot.generation, destroyed: snapshot.destroyed, bundleVersion: snapshot.bundleVersion, profileCount: snapshot.profiles.length, active: Object.freeze({ visual: snapshot.active.visual.identity, scoring: snapshot.active.scoring.identity, converter: snapshot.active.converter.identity }), appliedConverterHash: snapshot.appliedConverterHash, pendingConverterHash: snapshot.pendingConverterHash, regenerationRequired: snapshot.regenerationRequired, experimental: true }); }
function rendererTelemetry(snapshot) { return Object.freeze({ serviceId: dataValue(snapshot, "serviceId"), engine: dataValue(snapshot, "engine"), state: dataValue(snapshot, "state"), supported: dataValue(snapshot, "supported"), attached: dataValue(snapshot, "attached"), contextLost: dataValue(snapshot, "contextLost"), widthCssPx: dataValue(snapshot, "widthCssPx"), heightCssPx: dataValue(snapshot, "heightCssPx"), devicePixelRatio: dataValue(snapshot, "devicePixelRatio"), manualRendering: dataValue(snapshot, "manualRendering") === true, debugCameraEnabled: dataValue(snapshot, "debugCameraEnabled") === true, pointerLockActive: dataValue(snapshot, "pointerLockActive") === true, visualProfileIdentity: dataValue(snapshot, "visualProfileIdentity"), visualScalesId: boundedString(dataValue(snapshot,"visualScalesId"),"")||null, iconAtlasReady: dataValue(snapshot, "iconAtlasReady") === true, iconAtlasError: boundedString(dataValue(snapshot, "iconAtlasError"), "") || null, tuningRequiresRegeneration: false, experimental: true, errorMessage: dataValue(snapshot, "errorMessage") }); }
function profilePresenterSnapshot(snapshot, selectedVariant, sessionState) {
  const classes = ["live_visual", "between_run_ruleset", "converter_regeneration"].map((profileClass) => {
    const key = profileClass === "live_visual" ? "visual" : profileClass === "between_run_ruleset" ? "scoring" : "converter";
    const active = snapshot.active[key];
    const profiles = Object.freeze(snapshot.profiles.filter((profile) => profile.class === profileClass).map((profile) => tuningIdentity(profile, profileClass === "converter_regeneration" && profile.contentHash !== snapshot.appliedConverterHash)));
    if (profileClass !== "converter_regeneration") return Object.freeze({ class: profileClass, active: active.identity, profiles, experimental: true });
    return Object.freeze({ class: profileClass, active: active.identity, profiles, experimental: true, selectedContentHash: active.identity.contentHash, appliedContentHash: snapshot.appliedConverterHash, pendingContentHash: snapshot.pendingConverterHash, regenerationRequired: snapshot.regenerationRequired });
  });
  return Object.freeze({ selectedProfileId: selectedVariant ? profilePresentationId(selectedVariant) : "flow", sessionState: String(sessionState ?? "idle"), profileClasses: Object.freeze(classes) });
}
function packageFromEnvelope(envelope) { const value = dataValue(envelope, "package"); return value && typeof value === "object" ? value : null; }
function converterProfileFromPackage(packageValue) { const source = dataValue(packageValue, "source"); const profile = dataValue(source, "converterProfile"); return profile && typeof profile === "object" ? profile : null; }
function packageCarriesConverterProfile(packageValue, profile) {
  try {
    const expected = canonicalPrototypeProfileJson(profile); const source = dataValue(packageValue, "source"); const trace = dataValue(packageValue, "conversionTrace");
    if (canonicalPrototypeProfileJson(dataValue(source, "converterProfile")) !== expected || canonicalPrototypeProfileJson(dataValue(trace, "converterProfile")) !== expected) return false;
    const boxing = dataValue(trace, "boxing"); const flow = dataValue(trace, "flow"); const charts = dataValue(packageValue, "charts");
    // New packages carry no-knee/knee (+ 0.1.1 VR) Boxer charts; historical single-Boxer and
    // four-Boxer packages remain readable, but mixed profile shapes fail closed.
    if (!Array.isArray(boxing) || ![1, 2, 3, 4].includes(boxing.length) || boxing.some((entry) => canonicalPrototypeProfileJson(dataValue(entry, "converterProfile")) !== expected)) return false;
    if (!Array.isArray(flow) || flow.some((entry) => dataValue(entry, "converterProfile") !== undefined)) return false;
    const boxingCharts = Array.isArray(charts) ? charts.filter((chart) => dataValue(chart, "mode") === "boxing") : [];
    if (boxingCharts.length !== boxing.length || !boxingCharts.every((chart) => canonicalPrototypeProfileJson(dataValue(dataValue(chart, "prototype"), "converterProfile")) === expected)) return false;
    return (boxing.length !== 2 && boxing.length !== 3) || (dataValue(dataValue(boxingCharts[0], "prototype"), "rulesetId") === "boxing_collider_v1" && dataValue(dataValue(boxingCharts[1], "prototype"), "rulesetId") === "boxing_collider_knee_v1" && (boxing.length === 2 || dataValue(dataValue(boxingCharts[2], "prototype"), "rulesetId") === "boxing_collider_vr_v1") && boxing.every((entry, index) => dataValue(entry, "chartId") === dataValue(boxingCharts[index], "chartId")));
  } catch { return false; }
}
/** Return keyboard-focusable controls in composed tree order, including open presenter roots. @param {Element | ShadowRoot} root @returns {HTMLElement[]} */
function deepFocusable(root) {
  const controls = [];
  for (const element of root.querySelectorAll("*")) {
    if (!(element instanceof HTMLElement) || element.hidden) continue;
    if (element.matches("button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")) controls.push(element);
    if (element.shadowRoot) controls.push(...deepFocusable(element.shadowRoot));
  }
  return controls;
}
/** Resolve the innermost focused element across open shadow roots. @param {ShadowRoot | null} root @returns {Element | null} */
function deepActiveElement(root) { let active = root?.activeElement ?? null; while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement; return active; }
/** Descriptor-safe bounded clone for public snapshots/commands. */
function safeData(value, depth, maximumItems) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") { if (!Number.isFinite(value)) throw new TypeError("Non-finite public data"); return Object.is(value, -0) ? 0 : value; }
  if (depth >= 12) throw new TypeError("Public data exceeds depth limit");
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype || value.length > maximumItems) throw new TypeError("Invalid public array");
    const keys = Reflect.ownKeys(value); if (keys.length !== value.length + 1 || keys.some((key) => key !== "length" && (typeof key !== "string" || !/^(?:0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length))) throw new TypeError("Public arrays cannot contain extra fields");
    return Object.freeze(Array.from({ length: value.length }, (_, index) => { const descriptor = Object.getOwnPropertyDescriptor(value, String(index)); if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) throw new TypeError("Sparse or accessor array"); return safeData(descriptor.value, depth + 1, maximumItems); }));
  }
  if (!value || typeof value !== "object" || (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) { const prototype = value && typeof value === "object" ? Object.getPrototypeOf(value) : null; const constructor = prototype ? Object.getOwnPropertyDescriptor(prototype, "constructor") : null; const name = constructor && "value" in constructor && typeof constructor.value?.name === "string" ? constructor.value.name : typeof value; throw new TypeError(`Public data must be plain serializable data (${name})`); }
  const keys = Reflect.ownKeys(value); if (keys.length > maximumItems || keys.some((key) => typeof key !== "string")) throw new TypeError("Public record exceeds limits");
  const result = {};
  for (const key of keys) { if (key.length > 256) throw new TypeError("Public key exceeds limit"); const descriptor = Object.getOwnPropertyDescriptor(value, key); if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) throw new TypeError("Public accessors are forbidden"); if (descriptor.value !== undefined) Object.defineProperty(result, key, { value: safeData(descriptor.value, depth + 1, maximumItems), enumerable: true, writable: true, configurable: true }); }
  return Object.freeze(result);
}
