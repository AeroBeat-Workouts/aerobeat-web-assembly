// @ts-check

/** @typedef {import("@aerobeat/web-contracts/pose-adapter").AeroPoseAdapter} AeroPoseAdapter */

/**
 * Narrow live-camera CPU-WASM worker CV service used by the product root. It
 * defaults to a 480px worker input long edge without cropping or mirroring.
 *
 * @param {{cvDispatch?:'current'|'newest',cvEdge?:number,poseAdapter?:AeroPoseAdapter,createPoseAdapter?:()=>Promise<AeroPoseAdapter>,submissionCadenceTargetFps?:number,now?:()=>number}} options
 */
export function createLockedProductionCvService(options) {
  let adapter = options.poseAdapter;
  const lazyAdapter = !adapter;
  const targetFps = options.submissionCadenceTargetFps ?? 15;
  if (!Number.isFinite(targetFps) || targetFps <= 0 || targetFps > 15) throw new TypeError("Production CV cadence must be within the 15fps ceiling");
  const now = options.now ?? (() => performance.now());
  let lifecycleState = "idle";
  let generation = 0;
  let timer = 0;
  let frameCallback = null;
  let nextAllowed = 0;
  let lastMediaTime = NaN;
  let resizePath = 'none';
  const limit = options.cvEdge ?? 480;
  let dimensions = {};
  // Keep only the newest presentation metadata. Sample the live video at dispatch.
  const compare = options.cvDispatch != null;
  let pendingPresentation = null;
  let poseTiming = {};
  const totals = compare ? { inferenceTotalMs: 0, inferenceCount: 0, detectedCount: 0 } : null;
  const interval = Math.ceil(1000 / targetFps);
  let activeSource = null;
  /** @type {CanvasRenderingContext2D|null} */ let scaler = null;
  /** @type {Promise<void>|null} */ let loading = null;
  let loadingGeneration = -1;
  let adapterLoadGeneration = -1;
  let adapterProgressBaseline = null;
  /** @type {Promise<unknown>} */ let adapterQueue = Promise.resolve();
  let latestPoseFrame;
  let latestPoseGeneration = -1;
  /** @type {Promise<unknown>|null} */ let nextFrameOperation = null;
  /** @type {Promise<void>|null} */ let disposeOperation = null;
  let lastError = null;
  let submittedFrameCount = 0;
  let poseFrameCount = 0;
  let droppedFrameCount = 0;
  /** @type {Promise<void>|null} */ let inFlight = null;
  let lastTimestampMs = -1;
  let preparationState = "idle";
  let preparationError = null;
  let modelGeneration = 0;
  let preparedAdapter = null;
  let modelLoadGeneration = -1;
  let modelProgressBaseline = null;
  /** @type {Promise<void>|null} */ let preparation = null;
  /** @type {(()=>void)|null} */ let cancelPreparation = null;

  return Object.freeze({
    serviceId: "aero.cv.pose",
    supportedSources: Object.freeze(["live-camera"]),
    get sourceKind() { return "live-camera"; },
    get running() { return lifecycleState === "running"; },
    // Explicit Camera selection may prepare the SAME model before permission resolves.
    // No source, camera, frame timer or estimate is created by preparation.
    prepare: prepareModel,
    getPreparationStatus() {
      const failed = preparationState === "ready" && adapter?.status === "failed";
      const state = failed ? "failed" : preparationState;
      return Object.freeze({ state, error: state === "failed" ? preparationError ?? lastError ?? "Production CV adapter failed" : null,
        progress: state === "loading" && modelLoadGeneration === modelGeneration ? readDownloadProgress(modelProgressBaseline) : null });
    },
    async start(source) {
      if (lifecycleState === "disposed") throw new Error("Production CV service is disposed");
      const normalized = normalizeSource(source);
      if (totals) totals.inferenceTotalMs = totals.inferenceCount = totals.detectedCount = 0;
      const token = ++generation;
      const modelToken = modelGeneration;
      stopTimer(); activeSource = null; latestPoseFrame = undefined; latestPoseGeneration = -1; nextFrameOperation = null; lifecycleState = "loading"; lastError = null;
      if (!preparedAdapter) { preparationState = "loading"; preparationError = null; }
      const operation = enqueueAdapter(async () => {
        const current = () => token === generation && modelToken === modelGeneration && lifecycleState !== "disposed";
        if (lazyAdapter && !current()) return;
        await loadModel(modelToken, current, () => {
          adapterLoadGeneration = token;
          adapterProgressBaseline = adapter.getModelDownloadProgress?.() ?? null;
        });
      }); loading = operation; loadingGeneration = token;
      try { await operation; }
      catch (error) { if (token !== generation || lifecycleState === "disposed") return; lastError = errorMessage(error); lifecycleState = "error"; throw new Error(lastError); }
      finally { if (loading === operation) loading = null; }
      if (token !== generation || lifecycleState === "disposed") return;
      activeSource = normalized; lifecycleState = "running";
      globalThis.document?.addEventListener?.('visibilitychange', visibilityChanged);
      visibilityChanged();
    },
    async stop() { if (disposeOperation) { await disposeOperation; return; } if (lifecycleState !== "disposed") stopCurrent(); },
    async dispose() {
      if (disposeOperation) { await disposeOperation; return; }
      if (lifecycleState === "disposed") return;
      ++generation; invalidatePreparation(); preparedAdapter = null; preparationState = "idle"; preparationError = null;
      stopTimer(); activeSource = null; latestPoseFrame = undefined; latestPoseGeneration = -1; nextFrameOperation = null; lifecycleState = "disposed";
      const operation = (async () => { await loading?.catch(() => {}); await inFlight?.catch(() => {}); await enqueueAdapter(() => adapter?.dispose?.()); })(); disposeOperation = operation; await operation;
    },
    async nextPoseFrame() {
      if (!activeSource || lifecycleState !== "running") throw new Error("Production CV source is not running");
      if (nextFrameOperation) return nextFrameOperation;
      const token = generation;
      const operation = (async () => {
        if (inFlight) { const pending = inFlight; await pending; if (inFlight === pending) inFlight = null; }
        if (token !== generation || lifecycleState !== "running" || !activeSource) throw new Error("Production CV source changed before a fresh frame completed");
        const previousFrameCount = poseFrameCount;
        await estimate(token);
        if (token !== generation || lifecycleState !== "running" || latestPoseGeneration !== token || poseFrameCount === previousFrameCount || !latestPoseFrame) throw new Error(lastError ?? "Production CV did not produce a fresh pose frame");
        return latestPoseFrame;
      })();
      nextFrameOperation = operation;
      try { return await operation; } finally { if (nextFrameOperation === operation) nextFrameOperation = null; }
    },
    submitFrame() { void estimate(generation); },
    getModelDownloadProgress() {
      if (lifecycleState !== "loading" || !loading || !adapter?.getModelDownloadProgress) return null;
      const token = generation;
      const currentLoading = loading;
      // The queued next load has not entered the adapter; its bytes still belong to the previous one.
      if (loadingGeneration !== token || adapterLoadGeneration !== token) return null;
      const progress = readDownloadProgress(adapterProgressBaseline);
      return token === generation && lifecycleState === "loading" && loading === currentLoading ? progress : null;
    },
    getLatestPoseFrame() { return latestPoseFrame; },
    getPerformanceSample() {
      const execution = validateLockedExecutionTelemetry(adapter?.getExecutionTelemetry?.());
      return Object.freeze({ ...dimensions, ...poseTiming, ...totals, running:lifecycleState === "running", submittedFrameCount, poseFrameCount, runtimeInferenceDurationMs:finiteDuration(execution?.runtimeInferenceDurationMs), estimateDurationMs:finiteDuration(execution?.estimateDurationMs) });
    },
    getStatus() {
      validateLockedExecutionTelemetry(adapter?.getExecutionTelemetry?.());
      return Object.freeze({
        serviceId: "aero.cv.pose", lifecycleState, running: lifecycleState === "running", sourceKind: "live-camera",
        sourceId: activeSource?.sourceId ?? "aero.mediapipe.live", mirrored: activeSource?.mirrored ?? true,
        selectedVendorId: adapter?.vendorId ?? null, selectedBackendId: "mediapipe", requestedBackendId: "mediapipe",
        providerId: "cpu-wasm", executionLocation: "worker", gameplaySource: "measured", resizePath,
        submissionCadenceTargetFps: targetFps, submittedFrameCount, poseFrameCount, droppedFrameCount,
        latestPoseTimestampMs: latestPoseFrame?.timestampMs ?? null, error: lastError
      });
    }
  });

  /** @param {number} token */
  async function estimate(token, scheduled = false) {
    if (inFlight) { droppedFrameCount += 1; return; }
    const source = activeSource;
    if (token !== generation || lifecycleState !== "running" || !source || globalThis.document?.hidden) return;
    const presentation = pendingPresentation;
    cancelWake();
    nextAllowed = now() + interval;
    if (!source.isFrameAvailable()) { schedule(token); return; }
    const {paused, ended, currentTime} = source.frameSource;
    if (scheduled && (paused || ended || (Number.isFinite(currentTime) && currentTime === lastMediaTime))) {
      schedule(token);
      return;
    }
    lastMediaTime = currentTime;
    submittedFrameCount += 1;
    const operation = runEstimate(token, source, presentation); inFlight = operation;
    // Notice a presentation during inference, not just the first one after it.
    if (lifecycleState === 'running') watchFrame(token);
    try { await operation; } finally {
      if (inFlight === operation) inFlight = null;
      schedule(token);
    }
  }

  /** @param {number} token @param {ReturnType<typeof normalizeSource>} source */
  async function runEstimate(token, source, presentation) {
    try {
      const rawTimestamp = source.getTimestampMs();
      const timestampMs = Math.max(lastTimestampMs + 0.001, Number.isFinite(rawTimestamp) ? rawTimestamp : now());
      const video = source.frameSource;
      const worker = adapter.getExecutionStatus?.().mode === 'worker';
      let input = video, frameWidth = source.frameWidth(), frameHeight = source.frameHeight();
      const edge = Math.max(video.videoWidth, video.videoHeight);
      if (worker && edge > limit) {
        scaler ??= document.createElement('canvas').getContext('2d', {alpha:false});
        if (scaler) {
          frameWidth = Math.max(1, Math.round(video.videoWidth * limit / edge));
          frameHeight = Math.max(1, Math.round(video.videoHeight * limit / edge));
          input = scaler.canvas;
          if (input.width !== frameWidth) input.width = frameWidth;
          if (input.height !== frameHeight) input.height = frameHeight;
          scaler.drawImage(video, 0, 0, frameWidth, frameHeight);
        }
      }
      resizePath = input === video ? 'none' : `canvas-${limit}`;
      const frameSource = worker ? createTransferFrame(input, timestampMs) : input;
      if (worker && options.cvEdge != null) dimensions = { sourceWidth: video.videoWidth, sourceHeight: video.videoHeight,
        transferWidth: frameSource.displayWidth, transferHeight: frameSource.displayHeight };
      const frame = await enqueueAdapter(() => adapter.estimateNormalizedPoseFrame(frameSource, { sourceId: source.sourceId, timestampMs, mirrored: source.mirrored, flipHorizontal: false, frameWidth, frameHeight }));
      const execution = validateLockedExecutionTelemetry(adapter?.getExecutionTelemetry?.());
      if (token !== generation || lifecycleState !== "running") return;
      if (totals && worker) {
        const duration = finiteDuration(execution?.runtimeInferenceDurationMs);
        if (duration !== null) {
          totals.inferenceTotalMs += duration;
          totals.inferenceCount += 1;
          // The worker returns fresh normalized landmarks before any gameplay hold.
          if (frame.landmarks?.length) totals.detectedCount += 1;
        }
      }
      if (compare) poseTiming = {
        poseCaptureTimeMs: finiteDuration(presentation?.captureTime),
        posePresentationTimeMs: finiteDuration(presentation?.presentationTime)
      };
      lastTimestampMs = timestampMs; latestPoseFrame = frame; latestPoseGeneration = token; poseFrameCount += 1; lastError = null;
    } catch (error) {
      if (token === generation) { latestPoseFrame = undefined; latestPoseGeneration = -1; lastError = errorMessage(error); lifecycleState = "error"; stopTimer(); }
    }
  }

  /** @param {number} token @param {()=>boolean} current @param {()=>void} [beforeLoad] */
  async function loadModel(token, current, beforeLoad = () => {}) {
    try {
      if (!adapter) {
        adapter = await options.createPoseAdapter();
        if (!current()) return;
      }
      beforeLoad();
      if (preparedAdapter !== adapter || adapter.status === "failed") {
        modelLoadGeneration = token;
        modelProgressBaseline = adapter.getModelDownloadProgress?.() ?? null;
        await adapter.load();
      }
      validateLockedExecutionTelemetry(adapter.getExecutionTelemetry?.());
      if (current()) { preparedAdapter = adapter; preparationState = "ready"; preparationError = null; }
    } catch (error) {
      preparationError = errorMessage(error);
      if (current()) { preparedAdapter = null; preparationState = "failed"; }
      throw error;
    }
  }

  /** @param {{retry?:boolean,signal?:AbortSignal}} [request] @returns {Promise<void>} */
  function prepareModel({ retry = false, signal } = {}) {
    const reject = (error) => { const promise = Promise.reject(error); void promise.catch(() => {}); return promise; };
    if (lifecycleState === "disposed") return reject(new Error("Production CV service is disposed"));
    if (signal?.aborted) return reject(new DOMException("Camera preparation canceled", "AbortError"));
    if (preparationState === "loading" && preparation) {
      if (!signal) return preparation;
      const shared = preparation, token = modelGeneration;
      const onAbort = () => { if (token === modelGeneration && preparation === shared) stopCurrent(); };
      signal.addEventListener("abort", onAbort, { once: true });
      const joined = shared.finally(() => signal.removeEventListener("abort", onAbort));
      void joined.catch(() => {});
      return joined;
    }
    const failed = preparationState === "failed" || adapter?.status === "failed";
    if (failed && !retry) {
      preparationState = "failed";
      preparationError = preparationError ?? lastError ?? "Production CV adapter failed";
      return reject(new Error(preparationError));
    }
    if (failed && adapter && !options.createPoseAdapter) return reject(new Error("Production CV retry requires an adapter factory"));
    if (!failed && preparedAdapter) return Promise.resolve();
    const token = modelGeneration;
    const current = () => token === modelGeneration && lifecycleState !== "disposed";
    preparationState = "loading"; preparationError = null;
    if (failed) { modelLoadGeneration = -1; modelProgressBaseline = null; }
    /** @type {Promise<never>} */ const cancellation = new Promise((_, rejectCanceled) => {
      cancelPreparation = () => rejectCanceled(new DOMException("Camera preparation canceled", "AbortError"));
    });
    const onAbort = () => { if (current()) stopCurrent(); };
    signal?.addEventListener("abort", onAbort, { once: true });
    const operation = enqueueAdapter(async () => {
      if (!current()) return;
      if (failed && adapter) {
        await adapter.dispose();
        adapter = undefined; preparedAdapter = null;
        if (!current()) return;
      }
      await loadModel(token, current);
    }).catch((error) => {
      if (current()) { preparationState = "failed"; preparationError = errorMessage(error); }
      throw error;
    });
    const pending = Promise.race([operation, cancellation]).finally(() => {
      signal?.removeEventListener("abort", onAbort);
      if (preparation === pending) { preparation = null; cancelPreparation = null; }
    });
    preparation = pending;
    // The host's synchronous Retry action may intentionally fire-and-observe status.
    // Awaiters still receive the original rejection; no internal promise is orphaned.
    void pending.catch(() => {});
    return pending;
  }

  function invalidatePreparation() {
    ++modelGeneration; cancelPreparation?.();
    if (preparationState === "loading") { preparationState = "idle"; preparationError = null; }
  }
  function stopCurrent() {
    ++generation; invalidatePreparation(); stopTimer(); activeSource = null;
    latestPoseFrame = undefined; latestPoseGeneration = -1; nextFrameOperation = null; lifecycleState = "stopped";
  }
  /** @param {{receivedBytes:number,totalBytes:number,verified:boolean,modelVerified?:boolean}|null} baseline */
  function readDownloadProgress(baseline) {
    const progress = adapter?.getModelDownloadProgress?.();
    if (progress == null || (baseline !== null && progress.receivedBytes === baseline.receivedBytes && progress.totalBytes === baseline.totalBytes && progress.verified === baseline.verified && progress.modelVerified === baseline.modelVerified) ||
      !Number.isSafeInteger(progress.receivedBytes) || progress.receivedBytes < 0 || !Number.isSafeInteger(progress.totalBytes) || progress.totalBytes <= 0 || progress.receivedBytes > progress.totalBytes) return null;
    return Object.freeze({ receivedBytes: progress.receivedBytes, totalBytes: progress.totalBytes, verified: true,
      ...(progress.modelVerified === true ? { modelVerified: true } : {}) });
  }

  /** @template T @param {()=>T|Promise<T>} operation @returns {Promise<T>} */
  function enqueueAdapter(operation) { const queued = adapterQueue.then(operation, operation); adapterQueue = queued.catch(() => {}); return queued; }
  function cancelWake() {
    pendingPresentation = null;
    globalThis.clearTimeout(timer);
    if (frameCallback !== null) activeSource.frameSource.cancelVideoFrameCallback?.(frameCallback);
    frameCallback = null;
  }
  function stopTimer() {
    lastMediaTime = NaN;
    resizePath = 'none';
    dimensions = {};
    poseTiming = {};
    scaler = null;
    cancelWake();
    globalThis.document?.removeEventListener?.('visibilitychange', visibilityChanged);
  }
  function visibilityChanged() {
    cancelWake();
    schedule(generation);
  }
  function watchFrame(token) {
    const video = activeSource.frameSource;
    if (!video.requestVideoFrameCallback) return;
    const id = video.requestVideoFrameCallback((_, metadata) => {
      if (token !== generation || frameCallback !== id) return;
      frameCallback = null;
      if (compare) {
        pendingPresentation = metadata;
        watchFrame(token);
      }
      schedule(token);
    });
    frameCallback = id;
  }
  function schedule(token) {
    if (token !== generation || lifecycleState !== 'running' || inFlight || globalThis.document?.hidden) return;
    globalThis.clearTimeout(timer);
    // Fall back to the available video if a browser stops reporting presentations.
    if (options.cvDispatch === 'newest' && pendingPresentation && now() >= nextAllowed) {
      void estimate(token, true);
      return;
    }
    const deadline = nextAllowed + (frameCallback !== null && !pendingPresentation ? interval : 0);
    timer = globalThis.setTimeout(() => {
      if (now() < nextAllowed) schedule(token);
      else void estimate(token, true);
    }, Math.max(0, Math.ceil(deadline - now())));
  }
}

/** @param {HTMLVideoElement} video @param {{sourceId?:string,mirrored?:boolean}} surface */
export function createLockedVideoFrameSource(video, surface) {
  if (!(video instanceof HTMLVideoElement)) throw new TypeError("Production CV requires an HTMLVideoElement");
  return Object.freeze({
    kind: "live-camera", sourceId: typeof surface.sourceId === "string" && surface.sourceId ? surface.sourceId : "aero.mediapipe.live",
    mirrored: surface.mirrored === true, frameSource: video,
    getTimestampMs: () => performance.now(),
    isFrameAvailable: () => video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0,
    frameWidth: () => video.videoWidth,
    frameHeight: () => video.videoHeight
  });
}

/** @param {unknown} source */
function normalizeSource(source) {
  if (!source || typeof source !== "object" || Object.getPrototypeOf(source) !== Object.prototype) throw new TypeError("Production CV source must be a plain record");
  for (const key of ["sourceId", "mirrored", "frameSource", "getTimestampMs", "isFrameAvailable", "frameWidth", "frameHeight"]) {
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) throw new TypeError(`Production CV source ${key} is invalid`);
  }
  if (typeof source.sourceId !== "string" || !source.sourceId || source.sourceId.length > 512 || typeof source.mirrored !== "boolean" || !(source.frameSource instanceof HTMLVideoElement) || typeof source.getTimestampMs !== "function" || typeof source.isFrameAvailable !== "function" || typeof source.frameWidth !== "function" || typeof source.frameHeight !== "function") throw new TypeError("Production CV source fields are invalid");
  return source;
}

/** @param {HTMLVideoElement|HTMLCanvasElement} video @param {number} timestampMs */
function createTransferFrame(video,timestampMs){if(typeof VideoFrame!=="function")throw new Error("Production MediaPipe worker requires transferable VideoFrame support");return new VideoFrame(video,{timestamp:Math.round(timestampMs*1000)});}
/** @param {unknown} telemetry */
function validateLockedExecutionTelemetry(telemetry) {
  if (telemetry === undefined) return undefined;
  if (!telemetry || typeof telemetry !== "object") throw new Error("Production CV execution telemetry is invalid");
  const execution = /** @type {{location?:unknown,provider?:unknown,fallback?:unknown,runtimeInferenceDurationMs?:unknown,estimateDurationMs?:unknown}} */ (telemetry);
  if (execution.location !== undefined && execution.location !== "worker") throw new Error("Production CV execution location contradicted locked worker route");
  if (execution.provider !== undefined && execution.provider !== "wasm") throw new Error("Production CV execution provider contradicted locked CPU-WASM route");
  if (execution.fallback !== undefined && execution.fallback !== false) throw new Error("Production CV execution fallback contradicted locked route");
  return execution;
}
/** @param {unknown} value */
function finiteDuration(value) { if(value===null||value===undefined)return null;const number=Number(value);return Number.isFinite(number)&&number>=0?number:null; }
/** @param {unknown} error */
function errorMessage(error) { if (!error || typeof error !== "object") return "Production CV failed"; const descriptor = Object.getOwnPropertyDescriptor(error, "message"); return descriptor && "value" in descriptor && typeof descriptor.value === "string" ? descriptor.value.slice(0, 2048) : "Production CV failed"; }
