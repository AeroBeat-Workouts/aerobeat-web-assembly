// @ts-check

import { createAeroWebAudioService } from "@aerobeat/web-audio";
import { createAeroContentRuntime } from "@aerobeat/web-content";
import { createAeroWebContentAuthoringService } from "@aerobeat/web-content-authoring";
import { createAeroGameplaySessionCoordinator, createAeroPrototypeProfileRegistry } from "@aerobeat/web-gameplay";
import { createAeroBodyGridService } from "@aerobeat/web-input";
import { createAeroPlayCanvasRenderer } from "@aerobeat/web-renderer";
import { createAeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { createBrowserVideoMediaFacade } from "@aerobeat/web-video";
import { cvExperiment } from './cv-edge.js';
import { createLockedProductionCvService } from "./production-cv-service.js";
import { createPrivateGameplayCvService } from "./private-gameplay-cv.js";
import { tapGameplayCoordinator } from "./xr-capture.js";
import { webcamFlowSaberGripSlide } from "./gameplay-equipment-records.js";
import { createMuffledAudioContext } from "./hazard-muffle.js";
import { createPrivateBeatSaverFetch } from "./private-beatsaver-access.js";
import { lockedProductionCvProfile } from "./production-cv-profile.js";
export { lockedProductionCvProfile };

/**
 * Exact production adapter factory; exported only for screenshot-free acceptance
 * inspection. tm4m: the three threshold values are read straight from the locked
 * declared production CV profile (detection 0.4 / presence 0.5 / tracking 0.3)
 * so the wiring can never drift from the declared values.
 */
export function createLockedProductionPoseAdapter() {
  return import("@aerobeat/web-vendor-mediapipe").then(({ createMediaPipeWorkerPoseAdapter, mediaPipeDelegates, mediaPipeLiveSourceId, mediaPipeDefaultModelSha256, mediaPipeDefaultModelSizeBytes }) => {
  const publicFriendGame = typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true;
  // The menu integration build (relative base, e.g. /review/integration/) ships MediaPipe under its
  // own assets/mediapipe/ and its CSP allows only 'self' scripts: resolve them against the page base.
  const pageMediaPipe = typeof __AEROBEAT_PAGE_MEDIAPIPE__ !== "undefined" && __AEROBEAT_PAGE_MEDIAPIPE__ === true;
  let localAssets = {};
  if (pageMediaPipe) {
    const at = (/** @type {string} */ path) => new URL(`assets/mediapipe/${path}`, globalThis.document?.baseURI ?? globalThis.location?.href).href;
    localAssets = { modelUrl: at("pose_landmarker_lite.task"), modelSha256: mediaPipeDefaultModelSha256, modelSizeBytes: mediaPipeDefaultModelSizeBytes, bufferModelDownload: true, wasmRootUrl: at("wasm"), tasksVisionScriptUrl: at("vision_bundle.js") };
  } else if (publicFriendGame) {
    const origin = globalThis.location?.origin;
    let validOrigin = false;
    try { validOrigin = typeof origin === "string" && /^https?:\/\//u.test(origin) && new URL(origin).origin === origin; }
    catch { /* invalid or opaque browser origin */ }
    if (!validOrigin) throw new Error("Public friend game requires a browser origin for local MediaPipe assets");
    localAssets = {
      modelUrl: new URL("/assets/mediapipe/pose_landmarker_lite.task", origin).href,
      modelSha256: mediaPipeDefaultModelSha256,
      modelSizeBytes: mediaPipeDefaultModelSizeBytes,
      bufferModelDownload: true,
      wasmRootUrl: new URL("/assets/mediapipe/wasm", origin).href,
      tasksVisionScriptUrl: new URL("/assets/mediapipe/vision_bundle.js", origin).href
    };
  }
  return createMediaPipeWorkerPoseAdapter({
    sourceId: mediaPipeLiveSourceId,
    mirrored: true,
    delegate: mediaPipeDelegates.cpuWasm,
    ...localAssets,
    minPoseDetectionConfidence: lockedProductionCvProfile.minPoseDetectionConfidence,
    minPosePresenceConfidence: lockedProductionCvProfile.minPosePresenceConfidence,
    minTrackingConfidence: lockedProductionCvProfile.minTrackingConfidence
  });
  });
}

/** @typedef {ReturnType<typeof createAeroGameServiceGraph>} AeroGameServiceGraph */

/** Create a complete, isolated service graph for one connected game instance. */
export function createAeroGameServiceGraph(options = {}) {
  const instanceId = typeof options.instanceId === "string" ? options.instanceId : "aero-game";
  const authoring = createAeroWebContentAuthoringService({ useBrowserWorker: true, useIndexedDb: true });
  // Set by the integration page (preparation-worker.js); otherwise the package loads its own worker file.
  const preparationWorkerFactory = /** @type {Record<symbol, unknown>} */ (/** @type {unknown} */ (globalThis))[Symbol.for("aerobeat.web-assembly.preparation-worker")];
  const content = createAeroContentRuntime({ ...(typeof preparationWorkerFactory === "function" ? { preparationWorkerFactory } : {}), ...(typeof options.beforeContentWork === "function" ? { beforeContentWork: options.beforeContentWork } : {}), persistenceResolver: {
    loadPackage: (handle) => authoring.loadPackage(handle),
    readAsset: (handle, path) => authoring.readAsset(handle, path),
    exportPackage: (handle, exportOptions) => authoring.exportPackage(handle, exportOptions)
  }});
  const candidate = typeof __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ !== "undefined" && __AEROBEAT_PRIVATE_GAMEPLAY_CV_MODE__ === "gpu-after-result";
  const privateBeatSaverAccess = typeof __AEROBEAT_PRIVATE_BEATSAVER_ACCESS__ !== "undefined" && __AEROBEAT_PRIVATE_BEATSAVER_ACCESS__ === true;
  const publicFriendGame = typeof __AEROBEAT_PUBLIC_FRIEND_GAME__ !== "undefined" && __AEROBEAT_PUBLIC_FRIEND_GAME__ === true;
  const video = createBrowserVideoMediaFacade();
  // The current song's native media element, so radio can see its audio actually end.
  let songMedia = null;
  // os91s/gkgix: Music and SFX buses meet in one hazard muffle (built once, here) before the speakers.
  const { context: muffledAudioContext, muffle: hazardMuffle } = createMuffledAudioContext();
  // Set by the integration page (audio-hash.js); otherwise the package hashes on this thread.
  const hashBytes = /** @type {any} */ (globalThis)[Symbol.for("aerobeat.web-assembly.audio-hash")];
  const audio = createAeroWebAudioService({ initialLeaseActive: false, ...(hashBytes && { hashBytes }), audioContextFactory: () => muffledAudioContext,
    mediaElementFactory: () => typeof Audio === "undefined" ? undefined : songMedia = new Audio() });
  // Only the separately built candidate diagnostic page can force a real fresh
  // CPU Worker for browser QA. The ordinary game page and phone run cannot.
  const qaGpuInitFailure = candidate && typeof globalThis.location?.pathname === "string" &&
    globalThis.location.pathname.endsWith("/phone-play-cv-test.html") &&
    new URLSearchParams(globalThis.location.search).get("preview") === "1" &&
    new URLSearchParams(globalThis.location.search).get("forceGpuInitFail") === "1";
  const cv = candidate
    ? createPrivateGameplayCvService({ qaGpuInitFailure })
    : createLockedProductionCvService({
        ...(cvExperiment.enabled ? { cvEdge: cvExperiment.edge } : {}),
        ...(cvExperiment.dispatch ? { cvDispatch: cvExperiment.dispatch } : {}),
        createPoseAdapter: () => createLockedProductionPoseAdapter(),
        submissionCadenceTargetFps: 15
      });
  return Object.freeze({
    instanceId,
    vendor: privateBeatSaverAccess || publicFriendGame
      ? createAeroBeatSaverVendorService({ fetch: createPrivateBeatSaverFetch(globalThis.fetch.bind(globalThis)) })
      : createAeroBeatSaverVendorService(),
    authoring,
    content,
    video,
    cv,
    input: createAeroBodyGridService({ calibrationIdPrefix: `${instanceId}-calibration` }),
    audio,
    // Ask during the actual button gesture, before station lookup or lease work.
    // Audio.play still owns playback and reports whether the browser allowed it.
    wakeStationAudio() {
      if (muffledAudioContext?.state === "suspended") void muffledAudioContext.resume().catch(() => {});
    },
    songMedia: () => songMedia,
    hazardMuffle,
    profiles: createAeroPrototypeProfileRegistry(),
    // Tapped so Capture Data can record every judge call (src/xr-capture.js); no behaviour change.
    gameplay: tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ instanceId, flowSaberGripSlide: webcamFlowSaberGripSlide, ...(typeof options.reprojectEquipmentPose === "function" ? { reprojectEquipmentPose: options.reprojectEquipmentPose } : {}) })),
    renderer: createAeroPlayCanvasRenderer()
  });
}
