// @ts-check

// One deadline covers the complete foreground operation, including native tracking
// readiness. A fetch-only timeout cannot bound response bodies or later imports.
export const SONG_PREPARATION_TIMEOUT_MS = 120_000;

/**
 * The caller owns run/map identity and the visible Between state. Every actual
 * preparation stage receives this same signal; no timeout restarts between stages.
 * @param {{timeoutMs?: number, onProgress?: (progress: {phase: string, loadedBytes: number | null, totalBytes: number | null}) => void}} [options]
 */
export function createSongPreparation({ timeoutMs = SONG_PREPARATION_TIMEOUT_MS, onProgress = () => {} } = {}) {
  const controller = new AbortController();
  const progress = { phase: 'Preparing song', loadedBytes: /** @type {number | null} */ (null), totalBytes: /** @type {number | null} */ (null) };
  let settled = false;
  const report = (next) => {
    if (settled || controller.signal.aborted) return;
    // Producer completion only means its save committed. Package loading,
    // hosted attachment and native calibration still belong to this operation.
    const phase = next.phase === 'complete' ? 'Loading saved song'
      : ['request', 'job'].includes(next.phase) ? 'Preparing song on server…' : next.phase;
    if (typeof phase === 'string' && phase !== progress.phase) {
      progress.phase = phase; progress.loadedBytes = null; progress.totalBytes = null;
    }
    if (Number.isFinite(next.loadedBytes) && next.loadedBytes >= 0) progress.loadedBytes = next.loadedBytes;
    if (Number.isFinite(next.totalBytes) && next.totalBytes >= 0) progress.totalBytes = next.totalBytes;
    onProgress({ ...progress });
  };
  return {
    signal: controller.signal,
    cancel(reason = new DOMException('Song preparation cancelled', 'AbortError')) { controller.abort(reason); },
    /** The deadline ends only when all preparation and native startup have settled. */
    async run(task) {
      controller.signal.throwIfAborted();
      const timer = setTimeout(() => controller.abort(new DOMException('Song preparation timed out', 'TimeoutError')), timeoutMs);
      let abort;
      const cancelled = new Promise((_, reject) => {
        abort = () => reject(controller.signal.reason);
        controller.signal.addEventListener('abort', abort, { once: true });
      });
      try {
        return await Promise.race([Promise.resolve().then(() => {
          controller.signal.throwIfAborted();
          return task({ signal: controller.signal, onProgress: report });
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
