// @ts-check

/** Stable, user-facing copy shared by webcam and XR recording screens. */
export const WORKOUT_RECORDING_COPY = Object.freeze({
  title: "Form Tips + Record Workout · Pro",
  slots: "3 recording slots · Oldest automatically replaced",
  consent: "Up to 60 minutes of silent video, stored privately on AeroBeat for automated form tips.",
  permission: "Choose Always allow if your browser offers it. Permission is browser-controlled.",
  estimates: "Movement estimates, not a medical assessment."
});

/** Plain text only: API observations never become markup or executable drawing code. */
function text(value, fallback = "") {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 160) : fallback;
}

/**
 * Screen content is independent of input: the existing parts kit supplies touch,
 * pointer, wrist and XR targets in the same theme world. The host retains routing,
 * camera permission, video playback and account/API ownership.
 * @param {object} options
 * @param {{add: Function, remove: Function, draw: {T: Function, wrapLines: Function}, tokens: {palette: Record<string,string>, soft: string}}} options.kit
 * @param {(action: string, data?: unknown) => void} options.onAction
 */
export function createWorkoutRecordingPanel({ kit, onAction }) {
  const parts = new Map();
  let used = new Set();
  let snapshot = {};
  let shown = false;
  let disposed = false;
  const clear = () => { for (const part of parts.values()) kit.remove(part); parts.clear(); };
  const add = (definition) => {
    used.add(definition.name);
    const current = parts.get(definition.name);
    if (current) { current.set(definition); return current; }
    const part = kit.add({ ...definition, key: definition.name }); parts.set(definition.name, part); return part;
  };
  const prune = () => { for (const [name, part] of parts) if (!used.has(name)) { kit.remove(part); parts.delete(name); } };
  const button = (name, label, x, y, action, data, disabled = false) => add({
    name: `recording-${name}`, kind: "pill", x, y, w: 350, h: 76, label,
    // The quiet panel overlaps Stop: keep its text plane in front, even when reused from setup.
    depth: name === "stop-camera" ? 1.65 : undefined,
    disabled, onSelect: () => {
      if (disposed || !shown || disabled || !used.has(`recording-${name}`)) return;
      // A pending old target cannot start or leave a newly armed camera-only screen.
      if (snapshot.cameraOnly && (action === "play" || (snapshot.cameraOnlyScreen
        && (action !== "stop-camera" || !snapshot.cameraArmed || ["saving", "uploading"].includes(snapshot.state))))) return;
      if (action === "camera-role" && (snapshot.busy || snapshot.cameraArmed)) return;
      onAction(action, data);
    }
  });
  function render() {
    if (!shown || disposed) return;
    used = new Set();
    const state = snapshot;
    const isFeedback = state.screen === "feedback";
    const recording = state.state === "recording" || state.state === "paused";
    const status = text(state.status, "Enable recording mode on each camera device, then play.");
    if (state.cameraOnlyScreen) {
      const role = state.cameraRole === "side" ? "Side" : "Front";
      const cameraStatus = { ready: "Ready · Start the workout on your player.", scheduled: "Recording starts soon.",
        recording: "REC · Recording", paused: "REC paused", saving: "Saving video…", uploading: "Saving video…" }[state.state] ?? status;
      add({ name: "recording-content", kind: "panel", x: 800, y: 470, w: 1480, h: 850,
        draw(g) {
          const { T, wrapLines } = kit.draw;
          T(g, `${role} camera only`, 36, 72, { size: 38, max: 650 });
          let y = 170;
          for (const line of [cameraStatus, "This camera does not play or control the workout.", ["saving", "uploading"].includes(state.state)
             ? "Keep this page open until the player ends the workout and your video is saved." : "Use the button to stop only this camera."]) {
            for (const wrapped of wrapLines(g, line, 650, { size: 25, weight: 400 })) {
              T(g, wrapped, 36, y, { size: 25, weight: 400, max: 650 }); y += 38;
            }
            y += 24;
          }
        }
      });
      button("stop-camera", recording ? "End camera recording" : "Stop camera", 800, 840, "stop-camera", undefined,
        !state.cameraArmed || state.busy || ["saving", "uploading"].includes(state.state));
      prune();
      return;
    }
    const slots = Array.isArray(state.slots) ? state.slots.slice(0, 3) : [];
    const cameras = Array.isArray(state.cameras) ? state.cameras.slice(0, 2) : [];
    const lines = [
      WORKOUT_RECORDING_COPY.slots,
      `${slots.length} of 3 slots used${state.replacesLabel ? ` · Next replaces ${text(state.replacesLabel)}` : ""}`
    ];
    const cameraLines = cameras.map((camera) => `${text(camera.role, "Camera")}: ${text(camera.status, "Not ready")}`);
    if (isFeedback) {
      lines.push(status, ...cameraLines, WORKOUT_RECORDING_COPY.estimates);
      if (state.state === "processing" || state.state === "uploading") lines.push("You can leave and return while your workout is processed.");
      const observations = Array.isArray(state.observations) ? state.observations : [];
      for (const observation of observations.slice(0, 3)) {
        lines.push(text(observation.text, "Not enough tracking for this measure."));
      }
      if (!observations.length && state.state === "ready") lines.push("Not enough usable tracking for form tips.");
      if (state.comparison) lines.push(text(state.comparison));
    } else {
      // Required consent/permission copy precedes optional status and setup details.
      lines.push(WORKOUT_RECORDING_COPY.consent, WORKOUT_RECORDING_COPY.permission,
        'Same camera setup as previous workout.', status, ...cameraLines);
      if (!state.pro) lines.push("Sign in with Pro to record. Existing recordings remain available to view or delete.");
      else if (!cameras.some((camera) => camera.status === "ready")) lines.push("At least one ready webcam is required, including for VR play.");
    }
    add({ name: "recording-content", kind: "panel", x: 800, y: 440, w: 1120, h: 600,
      draw(g, width) {
        const { T, wrapLines } = kit.draw;
        T(g, isFeedback ? "Workout feedback" : WORKOUT_RECORDING_COPY.title, 36, 58, { size: 32, max: width - 72 });
        const textWidth = state.mediaVisible ? 520 : width - 72;
        let y = 104;
        for (const line of lines) {
          for (const wrapped of wrapLines(g, line, textWidth, { size: 23, weight: 400 }).slice(0, 2)) {
            if (y > 566) break;
            T(g, wrapped, 36, y, { size: 23, weight: 400, max: textWidth });
            y += 31;
          }
          y += 10;
        }
      }
    });
    button("back", "Back", 390, 880, "back", undefined);
    if (recording) {
      button("end", "End workout", 800, 790, "end", undefined);
      prune();
      return;
    }
    if (isFeedback) {
      if (state.playback) button("video-pause", state.playbackPaused ? "Resume video" : "Pause video", 390, 790, "pause-playback", undefined);
      button("refresh", "Refresh feedback", 800, 790, "refresh", state.recordingId);
      button("front", "Play front video", 800, 880, "playback", { id: state.recordingId, view: "front" }, !state.frontAvailable);
      button("side", "Play side video", 1210, 880, "playback", { id: state.recordingId, view: "side" }, !state.sideAvailable);
      button("delete", "Delete workout", 1210, 790, "delete", state.recordingId, !state.recordingId);
    } else {
      button("same-setup", `Same setup: ${state.sameSetup ? 'On' : 'Off'}`, 390, 790, "same-setup", undefined, !state.pro || state.busy || !state.canCompareSetup);
      button("enable", "Enable recording mode", 800, 790, "enable-camera", { role: state.cameraRole ?? "front" }, !state.pro || state.busy || state.cameraArmed);
      const modes = {
        "play-front": { label: "Play here + Front camera", next: "front-only" },
        "front-only": { label: "Front camera only", next: "side-only" },
        "side-only": { label: "Side camera only", next: "play-front" }
      };
      const cameraMode = state.cameraMode === undefined ? "play-front" : state.cameraMode;
      const mode = Object.hasOwn(modes, cameraMode) ? modes[cameraMode] : null;
      button("role", mode?.label ?? "Camera mode unavailable", 1210, 790, "camera-role", mode?.next, state.busy || state.cameraArmed || !mode);
      if (!state.cameraOnly) button("play", "Play", 800, 880, "play", undefined, !state.pro || state.busy || !cameras.some((camera) => camera.status === "ready"));
      button("stop-camera", "Stop camera", 1210, 880, "stop-camera", undefined, !state.cameraArmed);
      slots.forEach((slot, index) => button(`slot-${index}`, text(slot.label, `Workout ${index + 1}`), 390 + index * 410, 680, "feedback", slot.id));
    }
    prune();
  }
  return Object.freeze({
    /** Host snapshots contain presentation data only, never tokens or video bytes. */
    show(state) { if (disposed) return; shown = true; snapshot = { ...state }; render(); },
    update(state) { if (disposed) return; snapshot = { ...snapshot, ...state }; if (shown) render(); },
    hide() { shown = false; clear(); },
    dispose() { disposed = true; shown = false; clear(); }
  });
}
