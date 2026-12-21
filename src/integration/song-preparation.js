// @ts-check

// Bound foreground loading and native startup, excluding time waiting for the athlete.
export const SONG_PREPARATION_TIMEOUT_MS = 120_000;

/** Console details for a caught failure; never include request objects or signed URL queries.
 * @param {unknown} error @param {string} phase
 */
export function preparationFailureDetails(error, phase) {
  /** @param {unknown} value */
  const text = value => String(value ?? '').replace(/https?:\/\/[^\s)]+/gi, value => {
    try { const url = new URL(value); url.username = ''; url.password = ''; url.search = ''; url.hash = ''; return url.href; }
    catch { return '[url]'; }
  }).replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]').replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[token]').slice(0, 4000);
  /** @param {unknown} value */
  const describe = value => {
    const item = /** @type {Record<string, unknown>} */ (value !== null && typeof value === 'object' ? value : { message: value });
    return { name: text(item.name || 'Error'), message: text(item.message), code: text(item.code), stage: text(item.stage), stack: text(item.stack) };
  };
  const cause = error !== null && typeof error === 'object' ? /** @type {Record<string, unknown>} */ (error).cause : undefined;
  return { phase: text(phase), ...describe(error), cause: cause === undefined ? null : describe(cause) };
}

/**
 * The caller owns run/map identity and the visible Between state. Every actual
 * preparation stage receives this same signal; only real import steps renew it.
 * @param {{timeoutMs?: number, onProgress?: (progress: {phase: string, needsPose?: boolean, loadedBytes: number | null, totalBytes: number | null, state?: string, job?: import('./next-song.js').SongJob}) => void}} [options]
 */
export function createSongPreparation({ timeoutMs = SONG_PREPARATION_TIMEOUT_MS, onProgress = () => {} } = {}) {
  const controller = new AbortController();
  const progress = { phase: 'Preparing song', loadedBytes: /** @type {number | null} */ (null), totalBytes: /** @type {number | null} */ (null) };
  let settled = false, deadline = 0;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const importSteps = new Set();
  let workoutIndex = 0;
  // Ordered checkpoints, not an estimate of remaining time. Cached songs skip
  // stages; repeated polls and secondary downloads must not rewind the bar.
  // Reserve the final step for native readiness, when Between is removed.
  const stages = [
    ['request', 'job', 'metadata'], ['package'], ['download'], ['convert'], ['import', 'complete'],
    ['Applying prepared chart'], ['Starting workout'], ['host-attach'], ['selection-settling'],
    ['Preparing next song'], ['session-start'], ['body-readiness'],
  ];
  let loadingProgress = 0, loadingProgressLimit = 0;
  let pausedBudget = 0, queueWait = false;
  const remainingMs = () => progress.phase === 'body-readiness' ? pausedBudget : deadline - performance.now();
  const arm = (budget = timeoutMs) => {
    clearTimeout(timer);
    deadline = performance.now() + budget;
    timer = setTimeout(() => controller.abort(new DOMException('Song preparation timed out', 'TimeoutError')), budget);
  };
  const report = (next) => {
    if (settled || controller.signal.aborted) return;
    // Each new song gets its own budget. Polls and replayed events cannot extend it.
    if (Number.isInteger(next.workoutIndex) && next.workoutIndex > workoutIndex) {
      workoutIndex = next.workoutIndex;
      progress.job = undefined;
      queueWait = false;
      arm();
    } else if (next.phase === 'import' && !importSteps.has(next.state)) {
      importSteps.add(next.state);
      arm();
    } else if (next.phase === 'job' && ['queued', 'leased'].includes(next.job?.state ?? next.state)) {
      // The song is not converted yet: the athlete is waiting in the server
      // queue, not on loading. Pause the budget; polling continues.
      if (!queueWait) { queueWait = true; clearTimeout(timer); }
    } else if (queueWait) {
      queueWait = false;
      arm();
    } else if (typeof next.phase === 'string' && next.phase !== progress.phase) {
      if (next.phase === 'body-readiness') {
        pausedBudget = Math.max(0, remainingMs());
        clearTimeout(timer);
      } else if (progress.phase === 'body-readiness') {
        arm(pausedBudget);
      }
    }
    // Producer completion only means its save committed. Package loading,
    // hosted attachment and native calibration still belong to this operation.
    const phase = next.phase === 'complete' ? 'Loading saved song'
      : ['request', 'job'].includes(next.phase) ? 'Preparing song on server…' : next.phase;
    if (typeof phase === 'string' && phase !== progress.phase) {
      progress.phase = phase; progress.loadedBytes = null; progress.totalBytes = null;
    }
    if (typeof next.needsPose === 'boolean') progress.needsPose = next.needsPose;
    if (next.job) progress.job = Object.freeze({ ...next.job });
    if (Number.isFinite(next.loadedBytes) && next.loadedBytes >= 0) progress.loadedBytes = next.loadedBytes;
    if (Number.isFinite(next.totalBytes) && next.totalBytes >= 0) progress.totalBytes = next.totalBytes;
    const stage = stages.findIndex(names => names.includes(next.phase ?? progress.phase)) + 1;
    const { loadedBytes, totalBytes } = progress;
    const fraction = progress.phase === 'download' && totalBytes != null && totalBytes > 0 && loadedBytes != null && loadedBytes <= totalBytes
      ? loadedBytes / totalBytes : 0;
    // One payload finishing need not finish all downloads. Reserve the other
    // half of this interval until the producer actually moves on.
    loadingProgress = Math.max(loadingProgress, (stage + fraction / 2) / (stages.length + 1));
    loadingProgressLimit = Math.max(loadingProgressLimit, (stage + 1) / (stages.length + 1));
    onProgress({ ...progress });
  };
  return {
    signal: controller.signal,
    get loadingProgress() { return loadingProgress; },
    get loadingProgressLimit() { return loadingProgressLimit; },
    cancel(reason = new DOMException('Song preparation cancelled', 'AbortError')) { controller.abort(reason); },
    /** The deadline ends only when all preparation and native startup have settled. */
    async run(task) {
      controller.signal.throwIfAborted();
      arm();
      let abort;
      const cancelled = new Promise((_, reject) => {
        abort = () => reject(controller.signal.reason);
        controller.signal.addEventListener('abort', abort, { once: true });
      });
      try {
        return await Promise.race([Promise.resolve().then(() => {
          controller.signal.throwIfAborted();
          return task({ signal: controller.signal, onProgress: report, remainingMs });
        }), cancelled]);
      } catch (error) {
        // Release any other in-flight stage on ordinary failure, not only timeout.
        controller.abort(error);
        throw error;
      } finally {
        settled = true;
        clearTimeout(timer);
        controller.signal.removeEventListener('abort', abort);
      }
    },
  };
}
