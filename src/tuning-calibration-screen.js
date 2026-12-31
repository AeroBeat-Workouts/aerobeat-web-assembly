// @ts-check
// The game's own calibration screens (Webcam setup / headset Calibrate) for the standalone tuning pages.
// Same screens as the menu's setup: live camera picture, T-pose prompt and the filling progress ring.
// The page owns the request (game.requestBodyCalibration); this only shows it and offers Back / Retry.
import { createKit } from "@aerobeat/web-ui/menu-kit";
import { createRound5Host } from "./integration/round5-host.js";
import { renderOnboardingV2, ONBOARDING_V2_ROUTES, headsetPosePrompt } from "./integration/onboarding-v2.js";

/**
 * @param {{menu:any, pc:any, game:any}} options
 */
export function createTuningCalibrationScreen({ menu, pc, game }) {
  const host = createRound5Host({ menu, pc, makeSharedKit: createKit, sharedRoutes: [...ONBOARDING_V2_ROUTES] });
  /** @type {{kind:"xr"|"webcam", error:string, actions:{back:()=>void, retry:()=>void}}|null} */
  let shown = null;
  let last = 0;
  function view() {
    if (!shown) return {};
    const calibration = game.getBodyCalibrationSnapshot(), done = calibration.status === "measured" && Boolean(calibration.measuredProfile);
    if (shown.kind === "xr") {
      return { xrMode: menu.xr?.mode ?? "vr", xrActive: Boolean(menu.xr?.active), busy: false, autoReturn: false, returning: false,
        status: done ? "Calibration complete." : headsetPosePrompt(null), error: shown.error, progress: calibration.progress ?? null, continueEnabled: done };
    }
    if (shown.error) return { step: "blocked", error: shown.error, autoReturn: false, returning: false };
    const feed = game.getBodyTrackingSnapshot().feed;
    // Until the camera picture arrives (permission, model download) the screen says it is preparing.
    if (!feed) return { step: "tracking", autoReturn: false, returning: false, progress: null,
      tracking: { state: "loading", label: "Preparing Webcam...", guidance: null, error: null, feed: null, retry: null } };
    return { step: "framing", frame: feed, progress: calibration.progress ?? null, status: "", error: null, busy: false,
      autoReturn: false, returning: false, continueEnabled: done };
  }
  const route = () => (shown?.kind === "xr" ? "setup-vr" : "setup-webcam");
  function render() {
    if (!shown) return;
    const actions = shown.actions;
    host.show(route(), (kit) => renderOnboardingV2(kit, route(), view(), {
      back: () => actions.back(), retry: () => actions.retry(), enterVr: () => {}, continue: () => {}, allowCamera: () => {}, selectHand: () => {}
    }));
  }
  menu.app.on("update", () => {
    if (!shown || !host.active) return;
    const now = performance.now();
    if (now - last < 66) return;
    last = now; host.update(view());
  });
  return {
    get shown() { return shown?.kind ?? null; },
    /** @param {"xr"|"webcam"} kind @param {{back:()=>void, retry:()=>void}} actions */
    show(kind, actions) { shown = { kind, error: "", actions }; render(); },
    /** A failed camera or headset request: the screen shows the problem with Back and Retry. @param {string} error */
    fail(error) { if (!shown) return; shown.error = error; render(); },
    hide() { shown = null; host.suspend(); }
  };
}

/** The setup screen's short reasons for a failed camera request. @param {unknown} error */
export function cameraFailure(error) {
  const name = /** @type {any} */ (error)?.name;
  return name === "NotAllowedError" || name === "SecurityError" ? "Camera is blocked" : name === "NotFoundError" || name === "NotReadableError" || name === "OverconstrainedError" ? "Camera unavailable" : "Tracking couldn't load";
}
