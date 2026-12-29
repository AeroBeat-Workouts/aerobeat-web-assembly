// Leave updates, input and scoring at full cadence. Only skip scene draws when
// the webcam worker consistently exceeds its 15 Hz frame budget.
/** @param {any} app */
export function webcamDrawBudget(app) {
  let limited = false, lastDraw = -Infinity, count = 0, total = 0, frames = 0;
  /** @type {any} */
  let source;
  function release() {
    if (limited) app.autoRender = app.renderNextFrame = true;
    limited = false;
    lastDraw = -Infinity;
    count = total = frames = 0;
    source = null;
  }
  /** @param {any} cv @param {number} now */
  return function update(cv, now) {
    if (source !== cv) release();
    // Software rendering and the XR startup guard manage their own draws.
    if (!cv || (!limited && !app.autoRender)) return;
    const s = cv.getPerformanceSample?.();
    if (!s?.running || !s.poseFrameCount || s.poseFrameCount < frames) return release();
    source = cv;
    if (s.poseFrameCount !== frames && Number.isFinite(s.runtimeInferenceDurationMs)) {
      frames = s.poseFrameCount;
      total += s.runtimeInferenceDurationMs;
      if (++count === 6) {
        const mean = total / count;
        count = total = 0;
        // Separate thresholds avoid oscillation after freeing worker time.
        if (limited && mean < 55) return release();
        if (mean > 90) limited = true;
      }
    }
    if (!limited) return;
    app.autoRender = false;
    app.renderNextFrame = now - lastDraw >= 49; // ~20 Hz at 60 Hz, allowing for clock jitter
    if (app.renderNextFrame) lastDraw = now;
  };
}
