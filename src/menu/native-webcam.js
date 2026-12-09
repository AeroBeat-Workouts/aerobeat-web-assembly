// @ts-check
// Borrow the game's already-running webcam CV. Menu coordinates never enter input/calibration.
import { wristsOnShoulderCanvas } from './shoulder-pointer.js';

export const MENU_POSE_STALE_MS = 500;

/**
 * @param {{app: {on: Function, off: Function, graphicsDevice: {canvas: {clientWidth: number, clientHeight: number}}}, hands: {setWrists: Function}, onDestroy: Function}} menu
 * @param {{graph?: {cv?: {running: boolean, getLatestPoseFrame: Function}}, videoElement: Function}} game
 * @param {() => boolean} enabled Host owns menu visibility, input choice and XR/gameplay exclusion.
 */
export function bindNativeWebcamWrists(menu, game, enabled) {
  let owned = false, disposed = false, previousCv = null, previousSource = null, previousMirror = null, previousTimestamp = -Infinity;
  function drive() {
    if (disposed) return;
    if (!enabled()) {
      if (owned) menu.hands.setWrists(null);
      owned = false;
      previousCv = null; previousSource = null; previousMirror = null; previousTimestamp = -Infinity;
      return;
    }
    owned = true;
    const cv = game.graph?.cv;
    const pose = cv?.running ? cv.getLatestPoseFrame() : null;
    const now = performance.now();
    const video = game.videoElement();
    const fresh = pose && Number.isFinite(pose.timestampMs) && now >= pose.timestampMs && now - pose.timestampMs <= MENU_POSE_STALE_MS;
    const changed = fresh && previousCv !== null && (previousCv !== cv || previousSource !== pose.sourceId ||
      previousMirror !== pose.mirrored || pose.timestampMs < previousTimestamp);
    if (fresh) {
      previousCv = cv; previousSource = pose.sourceId; previousMirror = pose.mirrored; previousTimestamp = pose.timestampMs;
    }
    const canvas = menu.app.graphicsDevice.canvas;
    // Publish an empty frame across source changes so a new camera cannot inherit a pending hold.
    menu.hands.setWrists(fresh && !changed && video ? wristsOnShoulderCanvas(pose, {
      videoWidth: video.videoWidth, videoHeight: video.videoHeight,
      width: canvas.clientWidth, height: canvas.clientHeight
    }) : [null, null], fresh ? pose.timestampMs : undefined);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    menu.app.off('update', drive);
    if (owned) menu.hands.setWrists(null);
    owned = false;
  }
  menu.app.on('update', drive);
  menu.onDestroy(dispose);
  return dispose;
}
