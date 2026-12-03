// @ts-check

/** Honest copy for the camera-arming UI; permission persistence is browser-owned. */
export const CAMERA_PERMISSION_GUIDANCE = "Allow camera access when your browser asks. To remember permission, use your browser's site settings if available; AeroBeat cannot force Always allow. Video is silent and uploaded privately only for the workout you explicitly record.";

const MIME_TYPES = ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm", "video/mp4"];

/**
 * One silent camera recording, armed only from an explicit user gesture.
 * Create one controller per camera (at most two in the owning session).
 * The host enforces sign-in/Pro, private session authorization and playlist wiring.
 * Call arm({userGesture:true, stream}) from the camera button, start() at playlist
 * start, pause()/resume() with the playlist, stop(reason) at end, dispose() on exit.
 * A supplied stream is borrowed: its tracks are NEVER stopped. Only video tracks
 * enter MediaRecorder, even if the supplied stream also contains microphone audio.
 *
 * upload receives ordered container fragments, NOT independently playable clips.
 * Store/concatenate them in sequence without transcoding each fragment. It must
 * honor signal cancellation; finalize runs only after the stop event and every
 * upload. No complete-video Blob is constructed. Bounds include the in-flight
 * upload. Failure resolves done with status 'failed', never rejects into gameplay.
 * Timestamp fields are monotonic elapsed wall time (including pauses), not exact
 * media timestamps. pause/resume return false when unavailable; host must disclose
 * that limitation. No automatic retries, rearming, logging or camera activation.
 *
 * @param {object} options Injected private upload transport and browser dependencies.
 * @param {(chunk: {blob: Blob, index: number, elapsedMs: number, mimeType: string, signal: AbortSignal}) => Promise<void>} options.upload
 * @param {(result: {reason: string, chunks: number, elapsedMs: number, mimeType: string, signal: AbortSignal}) => Promise<void>} options.finalize
 * @param {typeof MediaRecorder} [options.MediaRecorderClass]
 * @param {(constraints: MediaStreamConstraints) => Promise<MediaStream>} [options.getUserMedia]
 * @param {(tracks: MediaStreamTrack[]) => MediaStream} [options.createVideoStream]
 * @param {() => number} [options.now]
 * @param {number} [options.maxPendingBytes]
 * @param {number} [options.maxPendingChunks]
 * @param {number} [options.timesliceMs]
 * @param {number} [options.stopTimeoutMs]
 * @returns {object} Single-use recorder controller; done/stop resolve terminal status.
 */
export function createWorkoutVideoRecorder({
  upload, finalize,
  MediaRecorderClass = globalThis.MediaRecorder,
  getUserMedia = (constraints) => navigator.mediaDevices.getUserMedia(constraints),
  createVideoStream = (tracks) => new MediaStream(tracks),
  now = () => performance.now(),
  maxPendingBytes = 8 * 1024 * 1024, maxPendingChunks = 8,
  timesliceMs = 1000, stopTimeoutMs = 5000
}) {
  if (typeof upload !== "function" || typeof finalize !== "function"
    || ![maxPendingBytes, maxPendingChunks, timesliceMs, stopTimeoutMs].every((n) => Number.isFinite(n) && n > 0)) {
    throw new TypeError("Invalid video recorder options");
  }
  let state = "idle";
  let active = true;
  let owned = false;
  /** @type {MediaStream | null} */
  let source = null;
  /** @type {MediaRecorder | null} */
  let recorder = null;
  /** @type {Array<() => void>} */
  const unlisten = [];
  const abort = new AbortController();
  let mimeType = "";
  let startedAt = 0;
  let clockRunning = false;
  let stopHandled = false;
  let elapsedMs = 0;
  let index = 0;
  let pendingBytes = 0;
  let pendingChunks = 0;
  let uploads = Promise.resolve();
  let reason = "complete";
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let stopTimer;
  /** @type {(result: {status: string, reason: string, chunks: number, elapsedMs: number, mimeType: string}) => void} */
  let resolveDone;
  const done = new Promise((resolve) => { resolveDone = resolve; });

  const timestamp = () => {
    if (clockRunning) {
      elapsedMs = Math.max(elapsedMs, now() - startedAt, 0);
    }
    return elapsedMs;
  };
  const releaseTracks = () => {
    if (owned && source) {
      for (const track of source.getTracks()) {
        try { track.stop(); } catch { /* Continue releasing the other owned tracks. */ }
      }
      owned = false;
    }
  };
  /** @param {string} status @param {string} terminalReason */
  const finish = (status, terminalReason) => {
    if (!active) return;
    timestamp();
    clockRunning = false;
    active = false;
    state = status;
    clearTimeout(stopTimer);
    for (const remove of unlisten) remove();
    abort.abort();
    // Remove handlers first: stop() may dispatch events synchronously in adapters.
    if (recorder && recorder.state !== "inactive") {
      try { recorder.stop(); } catch { /* Terminal result still settles. */ }
    }
    releaseTracks();
    source = null;
    recorder = null;
    resolveDone({ status, reason: terminalReason, chunks: index, elapsedMs, mimeType });
  };
  /** @param {EventTarget} target @param {string} type @param {EventListener} listener */
  const listen = (target, type, listener) => {
    target.addEventListener(type, listener);
    unlisten.push(() => target.removeEventListener(type, listener));
  };

  /** @param {BlobEvent} event */
  const acceptChunk = (event) => {
    if (!active || !["recording", "paused", "stopping"].includes(state) || !event.data?.size) return;
    const blob = event.data;
    if (pendingBytes + blob.size > maxPendingBytes || pendingChunks + 1 > maxPendingChunks) {
      finish("failed", "upload_backpressure");
      return;
    }
    const chunk = { blob, index: index++, elapsedMs: timestamp(), mimeType, signal: abort.signal };
    pendingBytes += blob.size;
    pendingChunks++;
    uploads = uploads.then(async () => {
      if (!active) return;
      try {
        await upload(chunk);
      } catch {
        finish("failed", "upload_failed");
      } finally {
        pendingBytes -= blob.size;
        pendingChunks--;
      }
    });
  };

  const handleStopped = async () => {
    if (!active || stopHandled) return;
    stopHandled = true;
    timestamp();
    clockRunning = false;
    if (state !== "stopping") {
      finish("failed", "encoder_stopped");
      return;
    }
    clearTimeout(stopTimer);
    releaseTracks();
    await uploads;
    if (!active) return;
    try {
      await finalize({ reason, chunks: index, elapsedMs: timestamp(), mimeType, signal: abort.signal });
      if (active) finish("complete", reason);
    } catch {
      finish("failed", "finalize_failed");
    }
  };

  return {
    get state() { return state; },
    get mimeType() { return mimeType; },
    done,
    /**
     * Must be invoked directly from the host's explicit camera-arming gesture.
     * userGesture is a host assertion, not a substitute for browser permission.
     * Late permission results after dispose are released, never activated.
     * @param {{userGesture: boolean, stream?: MediaStream, deviceId?: string}} consent
     * @returns {Promise<void>}
     */
    async arm({ userGesture, stream, deviceId }) {
      if (!userGesture) throw new Error("Explicit camera gesture required");
      if (state !== "idle" || !active) throw new Error("Recorder is single-use");
      state = "arming";
      try {
        if (!MediaRecorderClass || typeof MediaRecorderClass.isTypeSupported !== "function") throw new Error("MediaRecorder unavailable");
        mimeType = MIME_TYPES.find((type) => MediaRecorderClass.isTypeSupported(type)) || "";
        if (!mimeType) throw new Error("No supported video recording format");
        owned = !stream;
        const acquired = stream || await getUserMedia({ audio: false, video: deviceId ? { deviceId: { exact: deviceId } } : true });
        source = acquired;
        if (!active) { releaseTracks(); source = null; return; }
        const tracks = acquired.getVideoTracks();
        if (!tracks.length || tracks.some((track) => track.readyState === "ended")) throw new Error("Camera unavailable");
        recorder = new MediaRecorderClass(createVideoStream(tracks), { mimeType });
        mimeType = recorder.mimeType || mimeType;
        listen(recorder, "dataavailable", /** @type {EventListener} */ (acceptChunk));
        listen(recorder, "stop", () => { void handleStopped(); });
        listen(recorder, "error", () => finish("failed", "encoder_error"));
        for (const track of tracks) listen(track, "ended", () => finish("failed", "device_lost"));
        state = "armed";
      } catch (error) {
        if (active) finish("failed", "camera_arm_failed");
        throw error;
      }
    },
    /** @returns {boolean} Whether recording started; never requests camera access. */
    start() {
      if (state === "recording") return true;
      if (!active || state !== "armed" || !recorder) return false;
      startedAt = now();
      clockRunning = true;
      state = "recording";
      try { recorder.start(timesliceMs); return active; }
      catch { finish("failed", "encoder_start_failed"); return false; }
    },
    /** @returns {boolean} Whether pause is supported and applied. */
    pause() {
      if (state === "paused") return true;
      if (!active || state !== "recording" || typeof recorder?.pause !== "function") return false;
      try { recorder.pause(); state = "paused"; return true; }
      catch { finish("failed", "encoder_pause_failed"); return false; }
    },
    /** @returns {boolean} Whether resume is supported and applied. */
    resume() {
      if (state === "recording") return true;
      if (!active || state !== "paused" || typeof recorder?.resume !== "function") return false;
      try { recorder.resume(); state = "recording"; return true; }
      catch { finish("failed", "encoder_resume_failed"); return false; }
    },
    /** @param {string} [stopReason] complete, early_end, or host-defined reason. */
    stop(stopReason = "complete") {
      if (!active || state === "stopping") return done;
      reason = stopReason;
      if (state !== "recording" && state !== "paused") {
        finish("cancelled", stopReason);
        return done;
      }
      state = "stopping";
      stopTimer = setTimeout(() => finish("failed", "encoder_stop_timeout"), stopTimeoutMs);
      try { recorder?.stop(); }
      catch { finish("failed", "encoder_stop_failed"); }
      return done;
    },
    /** Cancel transport and ignore stale events/results; borrowed tracks survive. */
    dispose() { finish("cancelled", "disposed"); return done; }
  };
}
