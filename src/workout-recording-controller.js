// @ts-check
import { createWorkoutVideoRecorder } from "./workout-video-recorder.js";

/**
 * The ONE command-response adapter. Backend/client integration should change this
 * boundary, not scatter aliases through the controller. Expected JSON:
 * {sessionId, deviceId?, state, version, serverTimeMs, startAtMs?, stopAtMs?, reason?,
 * cameras?: [{deviceId, role:'front'|'side', ready:boolean}]}.
 * Raw API startAtMs is used directly; there is no handler startAt remap.
 * stopAtMs marks the session end, never this view's actual native capture end.
 * States: ready, scheduled, recording, paused, ended. Times are server epoch ms.
 * Chunk declaration separately returns {uploadUrl, objectRef}; no other aliases.
 * @param {object} value
 * @returns {object}
 */
export function normalizeWorkoutRecordingResponse(value) {
  if (!value || typeof value.sessionId !== "string" || !value.sessionId
    || !Number.isSafeInteger(value.version) || value.version < 0
    || !Number.isFinite(value.serverTimeMs)
    || !["ready", "scheduled", "recording", "paused", "ended"].includes(value.state)
    || (value.deviceId !== undefined && typeof value.deviceId !== "string")
    || (value.startAtMs !== undefined && !Number.isFinite(value.startAtMs))) throw new Error("invalid_command");
  const cameras = value.cameras ?? [];
  if (!Array.isArray(cameras) || cameras.length > 2 || cameras.some((camera) =>
    !camera || typeof camera.deviceId !== "string" || !["front", "side"].includes(camera.role)
    || typeof camera.ready !== "boolean")) throw new Error("invalid_cameras");
  return { sessionId: value.sessionId, deviceId: value.deviceId, state: value.state,
    version: value.version, serverTimeMs: value.serverTimeMs, startAtMs: value.startAtMs,
    reason: typeof value.reason === "string" ? value.reason : "complete",
    maxDurationMs: Number.isFinite(value.limits?.maxDurationMs) && value.limits.maxDurationMs > 0
      ? value.limits.maxDurationMs : undefined,
    // Optional read-only preview, never a prerequisite or reservation for capture.
    analysis: value.analysis?.status === "unavailable" && value.analysis.reason === "monthly_compute_budget"
      && value.analysis.message === "Analysis is paused this month."
      ? { status: "unavailable", reason: "monthly_compute_budget", observations: [],
        ...(Number.isFinite(value.analysis.nextMonthAtMs) ? { nextMonthAtMs: value.analysis.nextMonthAtMs } : {}),
        message: value.analysis.message } : undefined,
    cameras: cameras.map(({ deviceId, role, ready }) => ({ deviceId, role, ready })) };
}

/** Whole-playlist Play only. A one-item queue is valid ONLY as an explicit full playlist. */
export function isRecordablePlaylist({ purpose, playlistId, fullPlaylist, queue } = {}) {
  return purpose === "play" && fullPlaylist === true && typeof playlistId === "string"
    && playlistId.length > 0 && Array.isArray(queue) && queue.length > 0;
}

/**
 * Single-setup policy/synchronizer; create a new instance for the next workout.
 * No host, DOM, automatic polling, camera discovery or gameplay mutations.
 * Host calls poll() about once/second while active; concurrent polls coalesce.
 * getAccount() MUST project actual authenticated account truth to
 * {id:string,signedIn:true,pro:true}; never use query strings/local entitlement.
 * api is createWorkoutRecordingApi's interface (injected; no tokens retained here).
 * Server enforces membership, >=1/max2 cameras, atomic player claim and Pro.
 * onState receives snapshots; subscriber errors never propagate into gameplay.
 * createRecorder defaults to the silent recorder; recorderOptions permits browser
 * dependencies, but upload/finalize cannot override this private transport.
 * Private hit metadata uses first-publication scoring-commit frame timestamps
 * in the renderer's performance clock, frozen against the winning start's server mapping.
 * These are frame-resolution score commits, not physical-contact or authored-note times.
 * Camera and camera-less winning player stop recording at the lower of the actual
 * API limit and approved 59:30 shared wall deadline; gameplay continues independently.
 * Local stop/tail upload are immediate; finalize waits for authoritative end,
 * no later than the approved API duration plus 15 seconds.
 * Transport owns bounded deadlines/retries; each call gets AbortSignal.
 * @param {object} options
 * @returns {object}
 */
export function createWorkoutRecordingController({ api, getAccount, onState = () => {},
  createRecorder = createWorkoutVideoRecorder, recorderOptions = {},
  normalizeResponse = normalizeWorkoutRecordingResponse,
  now = () => performance.now(), requestId = () => crypto.randomUUID(),
  setTimer = setTimeout, clearTimer = clearTimeout,
  maxChunks = 7200, maxDurationMs = 60 * 60 * 1000, maxStartLatenessMs = 5000
}) {
  if (!api || typeof getAccount !== "function" || !Number.isSafeInteger(maxChunks) || maxChunks < 1
    || !Number.isFinite(maxDurationMs) || maxDurationMs <= 0
    || !Number.isFinite(maxStartLatenessMs) || maxStartLatenessMs < 0) throw new TypeError("Invalid recording controller options");
  const abort = new AbortController();
  let alive = true, terminal = false, captureStopped = false, accountId = null;
  let sessionId = null, deviceId = null, recorder = null;
  let participantKind = null, armedCameraMode = null, analysis = null;
  let state = "idle", error = null, version = -1, cameras = [];
  let offsetMs = null, uncertaintyMs = null, bestRtt = Infinity;
  let observedServerTimeMs = -Infinity;
  let scheduledStartMs = null, actualStartMs = null, actualEndMs = null;
  let partial = false, stopReason = "complete", pauseSupported = true;
  let startTimer, durationTimer, pollPromise, enablePromise, startPromise, endPromise, stopPromise;
  const manifest = [];
  let captureOffsetMs = null, captureUncertaintyMs = null;
  let localInitiator = false, desiredPaused = false, limitStartLocalMs = null, limitDeadlineLocalMs = null;
  let acknowledgeSessionEnd;
  const sessionEnded = new Promise((resolve) => { acknowledgeSessionEnd = resolve; });
  let effectiveDurationMs = Math.min(maxDurationMs, 3600000), hitStartLocalMs = null, hitsAvailable = null;
  // Read-only visibility of the actual frozen hit clock, not independent protocol accuracy.
  let startClock = null;
  let seenJudgements = new WeakSet(), gameplaySourceId = null;
  // Mirror gameplay updateScore's hit-counter predicate, not the presentation result label.
  const isScoredHit = (judgement) => judgement?.schema === "aerobeat/gameplay_judgement" && judgement.version === 2
    && judgement.sessionPurpose === "play" && judgement.shadow === false && ["great", "good", "almost"].includes(judgement.tier);
  const scoredHitTimesMs = new Set(); // Private: never projected into snapshots, feedback or logs.
  const endTimeline = () => {
    if (!localInitiator || hitStartLocalMs === null) return {};
    const elapsedMs = now() - hitStartLocalMs; // Wall time, including every pause; fixed start-clock mapping.
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return {};
    return { elapsedMs, ...(hitsAvailable === true ? {
      scoredHitTimesMs: [...scoredHitTimesMs].filter((time) => time <= elapsedMs).sort((a, b) => a - b)
    } : {}) };
  };

  const snapshot = () => ({ state, error, sessionId, deviceId, version, participantKind,
    analysis: analysis ? { ...analysis, observations: [] } : undefined,
    cameras: cameras.map((camera) => ({ ...camera })), offsetMs, uncertaintyMs,
    scheduledStartMs, actualStartMs, actualEndMs, partial, pauseSupported,
    startClock: startClock ? { ...startClock } : null,
    recordingStoppedLocally: captureStopped && !terminal,
    recordingState: recorder?.state ?? "idle", recordingLimitReached: stopReason === "duration_limit",
    recordingLimitRemainingMs: terminal || limitDeadlineLocalMs === null ? null : Math.max(0, limitDeadlineLocalMs - now()) });
  const emit = () => { try { onState(snapshot()); } catch { /* Host rendering cannot break capture. */ } };
  const cancelTimers = () => { clearTimer(startTimer); clearTimer(durationTimer); };
  const accountMatches = () => {
    const account = getAccount();
    if (!account?.signedIn || !account.pro || typeof account.id !== "string" || !account.id) return false;
    if (accountId === null) accountId = account.id;
    return account.id === accountId;
  };
  const allowed = () => alive && accountMatches();
  const stopCapture = () => {
    if (!stopPromise) {
      actualEndMs = actualStartMs === null ? null : now() + captureOffsetMs;
      stopPromise = recorder ? recorder.stop(stopReason) : Promise.resolve(null);
    }
    return stopPromise;
  };
  const fail = (code) => {
    if (!alive || state === "failed") return;
    error = code; state = "failed"; terminal = true; partial = true;
    clearTimer(startTimer);
    // Failed capture cannot remove the winning player's duty to close paired cameras at the cap.
    if (!localInitiator) clearTimer(durationTimer);
    // A failed command/transport must release camera resources, not just hide UI.
    recorder?.dispose();
    emit();
  };
  const requireAccount = () => {
    if (allowed()) return true;
    if (alive) { fail("account_required"); abort.abort(); }
    return false;
  };
  const options = () => ({ signal: abort.signal });
  const armLimit = () => {
    if (terminal || !Number.isFinite(scheduledStartMs) || !Number.isFinite(offsetMs)) return;
    if (limitStartLocalMs === null) {
      limitStartLocalMs = scheduledStartMs - offsetMs;
      captureOffsetMs = offsetMs; captureUncertaintyMs = uncertaintyMs;
    }
    // Approved policy: stop recording at 59:30 wall elapsed; a smaller actual API limit wins.
    const deadline = limitStartLocalMs + Math.min(effectiveDurationMs, 59.5 * 60 * 1000);
    if (limitDeadlineLocalMs !== null && deadline >= limitDeadlineLocalMs) return;
    limitDeadlineLocalMs = deadline;
    clearTimer(durationTimer);
    durationTimer = setTimer(() => {
      if (!alive || (terminal && !(state === "failed" && localInitiator)) || !requireAccount()) return;
      if (localInitiator) void controller.endPlaylist({ partial: true, reason: "duration_limit" });
      else void endLocally("duration_limit", true); // Paired camera stops locally, never claims player authority.
    }, Math.max(0, deadline - now()));
  };
  // All command responses and clock samples pass through this boundary.
  const timed = async (call, availabilityPreview = false) => {
    if (!requireAccount()) throw new Error("account_required");
    const sent = now();
    const raw = await call();
    const received = now();
    if (!alive || abort.signal.aborted || !accountMatches()) throw new Error("stale_result");
    const command = normalizeResponse(raw);
    if (sessionId !== null && command.sessionId !== sessionId) throw new Error("wrong_session");
    // Only a fresh create/start preview can clear an earlier pause on healthy omission.
    // Device/heartbeat omission is not new availability, including across the month boundary.
    if (availabilityPreview || command.analysis) analysis = command.analysis ?? null;
    if (command.maxDurationMs !== undefined) { effectiveDurationMs = Math.min(effectiveDurationMs, command.maxDurationMs); armLimit(); }
    if (command.state === "ended") acknowledgeSessionEnd();
    // Even unchanged command versions acknowledge time; estimated local time can run ahead.
    observedServerTimeMs = Math.max(observedServerTimeMs, command.serverTimeMs);
    const rtt = Math.max(0, received - sent);
    if (!terminal && rtt < bestRtt) {
      bestRtt = rtt; uncertaintyMs = rtt / 2;
      offsetMs = command.serverTimeMs - (sent + received) / 2;
    }
    return command;
  };
  const ensureSession = async () => {
    if (sessionId) return;
    const response = await timed(() => api.createSession({ requestId: requestId() }, options()), true);
    if (terminal) throw new Error("stale_result");
    sessionId = response.sessionId;
  };
  const startCapture = () => {
    if (!alive || terminal || !recorder || actualStartMs !== null || !requireAccount()) return;
    if (now() - limitStartLocalMs > maxStartLatenessMs) { fail("start_too_late"); return; }
    actualStartMs = now() + captureOffsetMs;
    if (!recorder.start()) { fail("camera_start_failed"); return; }
    state = "recording";
    emit();
  };
  const endLocally = (reason, isPartial) => {
    if (terminal) return stopPromise ?? Promise.resolve(null);
    terminal = true; partial = captureStopped || isPartial; stopReason = reason;
    cancelTimers(); state = "saving"; emit();
    return stopCapture();
  };
  const apply = (command) => {
    if (!alive || terminal || command.sessionId !== sessionId || command.version <= version) return;
    version = command.version; cameras = command.cameras;
    clearTimer(startTimer);
    if (!captureStopped && Number.isFinite(command.startAtMs)) { scheduledStartMs = command.startAtMs; armLimit(); }
    if (command.state === "ended") {
      void endLocally(command.reason, command.reason !== "complete"); return;
    }
    if (captureStopped) { emit(); return; } // Session commands still acknowledge End; this single-use encoder stays stopped.
    if (command.state === "ready" && actualStartMs === null) {
      state = "ready"; scheduledStartMs = null; clearTimer(durationTimer);
      limitStartLocalMs = null; limitDeadlineLocalMs = null; captureOffsetMs = null; captureUncertaintyMs = null;
    }
    if (!recorder) { state = command.state; emit(); return; }
    if (["scheduled", "recording", "paused"].includes(command.state) && actualStartMs === null) {
      if (!Number.isFinite(command.startAtMs) || offsetMs === null) { fail("missing_start_time"); return; }
      scheduledStartMs = command.startAtMs;
      clearTimer(startTimer);
      state = "scheduled";
      const begin = () => {
        if (command.version !== version || terminal || !alive) return;
        startCapture();
        if (!terminal && command.state === "paused") pauseCapture();
      };
      startTimer = setTimer(begin, Math.max(0, limitStartLocalMs - now()));
    } else if (actualStartMs !== null && command.state === "paused") pauseCapture();
    else if (actualStartMs !== null && command.state === "recording" && state === "paused") {
      if (!recorder.resume()) { fail("camera_resume_failed"); return; }
      state = "recording";
    }
    emit();
  };
  const pauseCapture = () => {
    if (state === "paused") return;
    pauseSupported = recorder.pause();
    // Requested player pause is not evidence that this view's encoder paused.
    state = "paused";
    emit();
  };
  const watchRecorder = (local) => {
    void local.done.then((result) => {
      if (!alive || recorder !== local || state === "failed") return;
      if (result.status === "failed") { fail(result.reason); return; }
      if (terminal) { state = result.status === "complete" ? "saved" : "ended"; emit(); }
    });
  };
  const upload = async ({ blob, index, elapsedMs, mimeType, signal }) => {
    if (!allowed() || index >= maxChunks || index !== manifest.length) throw new Error("chunk_limit_or_stale");
    const declared = await api.declareChunk(sessionId, deviceId,
      { index, byteSize: blob.size, mimeType, elapsedMs }, { signal });
    if (!allowed() || signal.aborted) throw new Error("stale_upload");
    if (typeof declared?.uploadUrl !== "string" || typeof declared.objectRef !== "string"
      || declared.objectRef.length > 2048) throw new Error("invalid_chunk_declaration");
    // API uploadChunk deliberately sends no Authorization or cookies to presigned storage.
    await api.uploadChunk(declared.uploadUrl, blob, { contentType: mimeType, signal });
    if (!allowed() || signal.aborted) throw new Error("stale_upload");
    manifest.push({ index, objectRef: declared.objectRef, byteSize: blob.size, elapsedMs });
  };
  const finalize = async ({ elapsedMs, mimeType, signal, startedAtMs, pauses: nativePauses }) => {
    if (!allowed() || signal.aborted) throw new Error("stale_finalize");
    // Recorder metadata is elapsed monotonic wall time, frozen at native stop, not upload completion.
    // Keep view start/end/encoder pauses in ONE fixed server clock, shared with the accepted start.
    if (Number.isFinite(startedAtMs)) actualStartMs = startedAtMs + captureOffsetMs;
    actualEndMs = actualStartMs + elapsedMs;
    // Stop/tail upload do not wait for end RTT, but the API only finalizes ended sessions.
    await new Promise((resolve, reject) => {
      const cleanup = () => { clearTimer(endTimer); signal.removeEventListener("abort", cancelled); };
      const cancelled = () => { cleanup(); reject(new Error("stale_finalize")); };
      const endTimer = setTimer(() => { cleanup(); reject(new Error("session_end_unconfirmed")); },
        Math.max(0, limitStartLocalMs + effectiveDurationMs + 15000 - now()));
      signal.addEventListener("abort", cancelled, { once: true });
      void sessionEnded.then(() => { cleanup(); resolve(); });
      if (signal.aborted) cancelled();
    });
    if (!allowed() || signal.aborted) throw new Error("stale_finalize");
    // Transport owns this small immutable-in-practice manifest snapshot after send.
    const pauseClock = Array.isArray(nativePauses) ? { pauses: nativePauses.map(({ startMs, endMs }) => ({
      startMs: actualStartMs + startMs, endMs: actualStartMs + endMs })) } : {};
    await api.finalize(sessionId, deviceId, { chunks: [...manifest], partial, reason: captureStopped ? "early_end" : stopReason,
      mimeType, elapsedMs, scheduledStartMs, actualStartMs, actualEndMs,
      clockOffsetMs: captureOffsetMs, clockUncertaintyMs: captureUncertaintyMs, ...pauseClock }, { signal });
    if (!allowed() || signal.aborted) throw new Error("stale_finalize");
    manifest.length = 0;
  };
  const dispose = () => {
    if (!alive) return;
    alive = false; terminal = true; cancelTimers(); abort.abort();
    recorder?.dispose(); manifest.length = 0; analysis = null;
    scoredHitTimesMs.clear(); seenJudgements = new WeakSet(); hitsAvailable = null; hitStartLocalMs = null; gameplaySourceId = null;
    state = "disposed"; emit();
  };

  const draining = () => terminal && state === "saving" && recorder?.state === "stopping";
  const poll = () => {
    if (pollPromise) return pollPromise;
    if (!alive || (terminal && !draining()) || !sessionId || !deviceId || !requireAccount()) return Promise.resolve(snapshot());
    pollPromise = (async () => {
      try {
        let sentPaused;
        do {
          sentPaused = desiredPaused;
          const command = await timed(() => api.heartbeat(sessionId, deviceId,
            { ready: !terminal, version, localTimeMs: now(), recordingState: recorder?.state ?? "none",
              ...(!terminal && localInitiator && Number.isFinite(scheduledStartMs)
                && observedServerTimeMs >= scheduledStartMs ? { paused: sentPaused } : {}) }, options()));
          apply(command);
          // A manual change during a coalesced poll must follow its response.
        } while (alive && !terminal && localInitiator && desiredPaused !== sentPaused && requireAccount());
      } catch { if (alive && (!terminal || draining())) fail("heartbeat_failed"); }
      return snapshot();
    })().finally(() => { pollPromise = null; });
    return pollPromise;
  };

  const controller = {
    get snapshot() { return snapshot(); },
    /** Stop only this encoder; keep transport, player authority and polling until the real session End. */
    endCapture() {
      if (!alive || terminal || !recorder || actualStartMs === null || !requireAccount()) return false;
      if (captureStopped) return true;
      captureStopped = true; partial = true; stopReason = "early_end";
      clearTimer(startTimer); state = "saving"; emit();
      void stopCapture();
      return true;
    },
    /** Explicit consent precedes both camera permission and server registration. */
    enableCamera({ userGesture, stream, cameraMode = "play-front", role: legacyRole } = {}) {
      // Old role-only options must not silently acquire combined-player authority.
      if (!alive || terminal || captureStopped || !userGesture || legacyRole !== undefined || !["play-front", "front-only", "side-only"].includes(cameraMode)) return Promise.resolve(false);
      if (enablePromise) return cameraMode === armedCameraMode ? enablePromise : Promise.resolve(false);
      // A registered player-only participant cannot later become a different camera participant.
      if (deviceId || startPromise || !requireAccount()) return Promise.resolve(false);
      armedCameraMode = cameraMode;
      participantKind = cameraMode === "play-front" ? "player" : "camera";
      const role = cameraMode === "side-only" ? "side" : "front";
      enablePromise = (async () => {
        try {
          state = "arming"; emit();
          recorder = createRecorder({ ...recorderOptions, upload, finalize });
          watchRecorder(recorder);
          await recorder.arm({ userGesture: true, stream });
          if (!alive || terminal || !requireAccount()) return false;
          await ensureSession();
          if (!alive || terminal) return false;
          const command = await timed(() => api.registerDevice(sessionId,
            { kind: participantKind, role, consentVersion: 1, ready: true, mimeType: recorder.mimeType }, options()));
          if (!alive || terminal) return false;
          if (!command.deviceId) throw new Error("missing_device");
          deviceId = command.deviceId; state = "ready"; apply(command); emit();
          return !terminal;
        } catch { if (alive && !terminal) fail("camera_enable_failed"); return false; }
      })();
      return enablePromise;
    },
    /** Filter before any API call; per-song notifications should not call endPlaylist. */
    startPlaylist(playlist) {
      if (!isRecordablePlaylist(playlist) || !alive || terminal || captureStopped || participantKind === "camera") return Promise.resolve(false);
      if (startPromise) return startPromise;
      if (!requireAccount()) return Promise.resolve(false);
      startPromise = (async () => {
        try {
          if (enablePromise) await enablePromise;
          if (!alive || terminal) return false;
          await ensureSession();
          if (!alive || terminal) return false;
          if (!deviceId) {
            participantKind = "player";
            const registered = await timed(() => api.registerDevice(sessionId,
              { kind: "player", role: "player", consentVersion: 1 }, options()));
            if (!alive || terminal) return false;
            if (!registered.deviceId) throw new Error("missing_device");
            deviceId = registered.deviceId; apply(registered);
          }
          if (terminal) return false;
          const command = await timed(() => api.start(sessionId,
            { requestId: requestId(), deviceId, playlistId: playlist.playlistId, fullPlaylist: true, queue: playlist.queue,
              ...(playlist.comparisonContext ? { comparisonContext: playlist.comparisonContext } : {}) }, options()), true);
          if (terminal) return false;
          apply(command);
          localInitiator = !terminal;
          if (localInitiator && Number.isFinite(scheduledStartMs) && Number.isFinite(offsetMs)) {
            // Freeze one mapping for the entire playlist: later lower-RTT samples cannot move hits/end.
            hitStartLocalMs = scheduledStartMs - offsetMs;
            startClock = { hitStartLocalMs, scheduledStartMs, offsetMs, uncertaintyMs };
            scoredHitTimesMs.clear(); seenJudgements = new WeakSet(); hitsAvailable = null; gameplaySourceId = null;
          }
          return localInitiator;
        } catch { if (alive && !terminal) fail("playlist_start_failed"); return false; }
      })();
      return startPromise;
    },
    /** Local terminal latch is immediate: delayed starts cannot resurrect capture. */
    endPlaylist({ partial: isPartial = false, reason = isPartial ? "early_end" : "complete" } = {}) {
      if (endPromise) return endPromise;
      if (!alive) return Promise.resolve(false);
      if (terminal) {
        // Capture failure cannot remove the winning player's duty to end paired cameras.
        // Keep failed capture terminal: no stop/finalize, command application or state reset.
        if (state !== "failed" || !localInitiator || !sessionId || !deviceId
          || abort.signal.aborted || !allowed()) return Promise.resolve(false);
        clearTimer(durationTimer);
        const timeline = endTimeline();
        endPromise = (async () => {
          try {
            await timed(() => api.end(sessionId,
              { requestId: requestId(), deviceId, reason: "camera_failure", ...timeline }, options()));
            return allowed() && !abort.signal.aborted;
          } catch { return false; } // Preserve the original local failure; do not retry.
        })();
        return endPromise;
      }
      const timeline = endTimeline();
      const drained = endLocally(reason, Boolean(isPartial));
      endPromise = (async () => {
        try {
          // Normalize only the public command; retain the detailed local/finalize reason.
          const endReason = reason === "duration_limit" ? "early_end" : reason === "complete" || reason === "early_end"
            ? (isPartial ? "early_end" : reason) : "camera_failure";
          if (sessionId && deviceId && requireAccount()) await timed(() => api.end(sessionId,
            { requestId: requestId(), deviceId, reason: endReason, ...timeline }, options()));
          await drained;
          if (alive && !recorder && state !== "failed") { state = "ended"; emit(); }
          return alive && state !== "failed";
        } catch { if (alive) fail("playlist_end_failed"); return false; }
      })();
      return endPromise;
    },
    /** Full synchronous coordinator publications, never public telemetry or authored/song timing. */
    observeGameplay(gameplay) {
      if (!alive || terminal || !localInitiator || !allowed() || hitStartLocalMs === null
        || gameplay?.schema !== "aerobeat/gameplay_coordinator_snapshot" || gameplay.version !== 2
        || gameplay.session?.purpose !== "play" || !Number.isFinite(gameplay.session.timestampMs)
        || typeof gameplay.session.sessionId !== "string" || !Array.isArray(gameplay.judgements)) return;
      const time = gameplay.session.timestampMs - hitStartLocalMs;
      if (gameplaySourceId !== gameplay.session.sessionId) {
        // subscribe() immediately replays a snapshot. Its existing records have unknown commit times.
        gameplaySourceId = gameplay.session.sessionId;
        for (const judgement of gameplay.judgements) if (judgement && typeof judgement === "object") seenJudgements.add(judgement);
        if (time >= 0) {
          if (gameplay.judgements.some(isScoredHit) && !scoredHitTimesMs.size) hitsAvailable = false;
          else if (hitsAvailable === null) hitsAvailable = true;
        }
        return;
      }
      if (time >= 0 && hitsAvailable === null) hitsAvailable = true;
      for (const judgement of gameplay.judgements) {
        if (!judgement || typeof judgement !== "object" || seenJudgements.has(judgement)) continue;
        // Publications copy the array but retain each immutable judgement object, including live chart swaps.
        seenJudgements.add(judgement);
        if (isScoredHit(judgement) && time >= 0 && time <= 3600000) {
          scoredHitTimesMs.add(time); hitsAvailable = true;
        }
      }
    },
    /** Publish manual player intent only; server replies still drive camera pause intervals. */
    setPaused(paused) {
      if (typeof paused !== "boolean" || !alive || terminal || !localInitiator || !allowed()) return Promise.resolve(false);
      if (desiredPaused === paused) return Promise.resolve(true);
      desiredPaused = paused;
      return poll().then(() => alive && !terminal && accountMatches());
    },
    poll,
    signOut: dispose,
    dispose
  };
  return controller;
}
