// @ts-check
// Webcam wrists for the menu: the real AeroBeat pose pipeline drives hands.js.
//
//   camera (getUserMedia, the game's defaultLiveCameraConstraints)
//     -> createLockedVideoFrameSource (production-cv-service.js, mirrored, the game's source)
//     -> createLockedProductionCvService (the same 15 fps CPU-WASM worker service the game runs)
//        with the MediaPipe worker pose adapter (@aerobeat/web-vendor-mediapipe) and the locked
//        production thresholds (production-cv-profile.js)
//     -> latest NormalizedPoseFrame: left_wrist / right_wrist, normalised camera coordinates
//     -> mirrored cover-fit onto the menu canvas (markerCoverPosition, the CV marker page's mapping)
//     -> hands.setWrists([left, right]): two independent 56 px wrist discs on the same target rules
//        (either wrist hovers, both on one target arm it, it selects after 520 ms).
//
// No CV code lives here: this module only wires existing AeroBeat services to the menu.
// It is kept out of index.js so menus that do not use a camera need no CV imports.
import { createMediaPipeWorkerPoseAdapter, mediaPipeDelegates, mediaPipeLiveSourceId, mediaPipeDefaultModelSha256, mediaPipeDefaultModelSizeBytes } from "@aerobeat/web-vendor-mediapipe";
import { defaultLiveCameraConstraints } from "@aerobeat/web-video";
import { createLockedProductionCvService, createLockedVideoFrameSource } from "../production-cv-service.js";
import { lockedProductionCvProfile } from "../production-cv-profile.js";
import { markerCoverPosition } from "../phone-cv-marker-window.js";

/** A wrist counts only at or above this landmark confidence (the CV marker page's rule). */
export const WRIST_MIN_CONFIDENCE = 0.5;
/** A pose older than this (ms) no longer drives the wrists: they disappear instead of freezing. */
export const WRIST_STALE_MS = 500;

/**
 * Maps one pose frame onto the canvas: athlete's left wrist first. Mirrored like a mirror, so the
 * athlete's left hand is on the screen's left. A wrist below the confidence bar is null.
 * @param {{landmarks?: ReadonlyArray<{name: string, x: number, y: number, confidence: number}>} | undefined} pose
 * @param {{videoWidth: number, videoHeight: number, width: number, height: number}} size camera frame and canvas CSS size
 * @returns {[{x:number,y:number}|null, {x:number,y:number}|null]}
 */
export function wristsOnCanvas(pose, { videoWidth, videoHeight, width, height }) {
  /** @param {string} name */
  const one = (name) => {
    const lm = pose?.landmarks?.find((l) => l.name === name);
    if (!lm || !(lm.confidence >= WRIST_MIN_CONFIDENCE)) return null;
    return markerCoverPosition(lm, videoWidth, videoHeight, width, height);
  };
  return [one("left_wrist"), one("right_wrist")];
}

/**
 * Self-hosted MediaPipe files (the page's own origin; the worker refuses other origins).
 * @typedef {{modelUrl: string, wasmRootUrl: string, tasksVisionScriptUrl: string, workerUrl?: string}} WebcamCvAssets
 */

/**
 * Quiet camera devices keep their real CV/video pipeline, but it is not menu input.
 * Keep ownership with empty wrists (not null, which falls back to resting mouse dwell).
 * Direct mouse/touch clicks and explicit XR rays remain handled by hands.js.
 * @param {{setWrists: Function}} hands
 * @param {[{x:number,y:number}|null, {x:number,y:number}|null]} wrists
 * @param {boolean} enabled
 */
export function setWebcamMenuWrists(hands, wrists, enabled) {
  hands.setWrists(enabled ? wrists : [null, null]);
}

/**
 * Starts the camera and the production CV service and drives `menu.hands` with the athlete's wrists.
 * Call from a user gesture (camera permission). Resolves once poses are being estimated.
 * @param {{
 *   menu: {app: import("playcanvas").AppBase, hands: {setWrists: (w: [{x:number,y:number}|null, {x:number,y:number}|null] | null) => void, setPointer?: (x: number|null, y: number|null) => void}, onDestroy: (fn: () => void) => void},
 *   video: HTMLVideoElement,
 *   assets: WebcamCvAssets,
 *   onStatus?: (text: string) => void,
 *   menuInputEnabled?: () => boolean
 * }} options
 */
export async function startWebcamWrists({ menu, video, assets, onStatus = () => {}, menuInputEnabled = () => true }) {
  const canvas = /** @type {HTMLCanvasElement} */ (menu.app.graphicsDevice.canvas);
  onStatus("Asking for the camera…");
  const stream = await navigator.mediaDevices.getUserMedia(defaultLiveCameraConstraints());
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  onStatus("Loading body tracking…");
  const adapter = createMediaPipeWorkerPoseAdapter({
    sourceId: mediaPipeLiveSourceId, mirrored: true, delegate: mediaPipeDelegates.cpuWasm,
    modelUrl: assets.modelUrl, modelSha256: mediaPipeDefaultModelSha256, modelSizeBytes: mediaPipeDefaultModelSizeBytes,
    wasmRootUrl: assets.wasmRootUrl, tasksVisionScriptUrl: assets.tasksVisionScriptUrl,
    ...(assets.workerUrl ? { workerUrl: new URL(assets.workerUrl) } : {}),
    minPoseDetectionConfidence: lockedProductionCvProfile.minPoseDetectionConfidence,
    minPosePresenceConfidence: lockedProductionCvProfile.minPosePresenceConfidence,
    minTrackingConfidence: lockedProductionCvProfile.minTrackingConfidence
  });
  const cv = createLockedProductionCvService({ poseAdapter: adapter, submissionCadenceTargetFps: lockedProductionCvProfile.submissionCadenceTargetFps });
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    menu.app.off("update", drive);
    menu.hands.setWrists(null);
    void cv.dispose();
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
  /** @type {[{x:number,y:number}|null, {x:number,y:number}|null]} */
  let wrists = [null, null];
  let lastPoseCount = -1, lastPoseAt = 0;
  function drive() {
    if (stopped || !cv.running) return;
    const status = cv.getStatus();
    const now = performance.now();
    if (status.poseFrameCount !== lastPoseCount) {
      lastPoseCount = status.poseFrameCount;
      lastPoseAt = now;
      wrists = wristsOnCanvas(cv.getLatestPoseFrame(), {
        videoWidth: video.videoWidth, videoHeight: video.videoHeight, width: canvas.clientWidth, height: canvas.clientHeight
      });
    }
    setWebcamMenuWrists(menu.hands, now - lastPoseAt > WRIST_STALE_MS ? [null, null] : wrists, menuInputEnabled());
  }
  try {
    await cv.start(createLockedVideoFrameSource(video, { sourceId: mediaPipeLiveSourceId, mirrored: true }));
  } catch (error) { stop(); throw error; }
  menu.hands.setWrists([null, null]);   // the camera now owns the wrists (clicks and taps still select)
  menu.app.on("update", drive);
  menu.onDestroy(stop);
  onStatus("Camera on: raise both wrists onto a target and hold");
  return {
    cv,
    /** Latest wrists on the canvas (CSS px), athlete's left first; null when unseen. */
    get wrists() { return wrists; },
    stop
  };
}

/**
 * A "Use camera" DOM button and a small mirrored camera preview in the top-left corner. The click
 * is the user gesture the camera prompt needs. Removed by `menu.destroy()`.
 * @param {Parameters<typeof startWebcamWrists>[0]["menu"]} menu
 * @param {WebcamCvAssets} assets
 * @param {HTMLElement} [parent]
 */
export function mountCameraButton(menu, assets, parent = document.body) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "aerobeat-camera-button";
  Object.assign(button.style, {
    position: "fixed", left: "16px", bottom: "16px", zIndex: "10", padding: "12px 20px",
    font: "600 16px system-ui, sans-serif", color: "#0B4566", background: "rgba(255,255,255,0.9)",
    border: "2px solid #0B4566", borderRadius: "24px", cursor: "pointer"
  });
  button.textContent = "Use camera";
  const video = document.createElement("video");
  video.className = "aerobeat-camera-preview";
  Object.assign(video.style, {
    position: "fixed", left: "16px", top: "16px", zIndex: "10", width: "192px", maxWidth: "28vw",
    transform: "scaleX(-1)", borderRadius: "12px", border: "2px solid rgba(255,255,255,0.9)",
    boxShadow: "0 2px 10px rgba(0,0,0,0.25)", background: "#0B4566", pointerEvents: "none"
  });
  video.hidden = true;
  const label = document.createElement("div");
  label.className = "aerobeat-camera-status";
  Object.assign(label.style, {
    position: "fixed", left: "16px", bottom: "72px", zIndex: "10", padding: "6px 12px", maxWidth: "60vw",
    font: "500 14px system-ui, sans-serif", color: "#0B4566", background: "rgba(255,255,255,0.85)", borderRadius: "12px"
  });
  label.hidden = true;
  const status = (/** @type {string} */ text) => { label.textContent = text; label.hidden = !text; };
  /** @type {Awaited<ReturnType<typeof startWebcamWrists>> | null} */
  let session = null;
  let busy = false;
  let visible = true, menuInputEnabled = true;
  const controller = {
    // Clear the old tracked dwell before the next native hands update; never stop CV/media.
    setMenuInputEnabled(enabled) {
      if (menuInputEnabled === enabled) return;
      menuInputEnabled = enabled;
      menu.hands.setPointer?.(null, null);
      menu.hands.setWrists([null, null]);
    },
    get session() { return session; },
    get video() { return video; },
    get busy() { return busy; },
    // The production world-space setup presents this same capture/controller.
    // Hide only the legacy DOM widgets, never stop or replace the media/CV pipe.
    setVisible(show) {
      if (visible === show) return;
      visible = show;
      for (const node of [button, video, label]) node.style.display = show ? "" : "none";
    },
    status: ""
  };
  button.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (busy) return;
    busy = true;
    try {
      if (session) {
        session.stop(); session = null; video.hidden = true; button.textContent = "Use camera"; status("");
      } else {
        video.hidden = false;
        session = await startWebcamWrists({ menu, video, assets, menuInputEnabled: () => menuInputEnabled,
          onStatus: (t) => { controller.status = t; status(t); } });
        button.textContent = "Stop camera";
      }
    } catch (error) {
      video.hidden = true;
      const text = `Camera unavailable: ${error instanceof Error ? error.message : String(error)}`;
      controller.status = text; status(text);
    } finally { busy = false; }
  });
  parent.append(video, label, button);
  menu.onDestroy(() => { session?.stop(); button.remove(); video.remove(); label.remove(); });
  return controller;
}
