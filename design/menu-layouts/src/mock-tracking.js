// Review-only stand-in for the body-tracking (MediaPipe) load in the webcam preshell (Derrick Dec 9 11:13 + 11:34).
// Choosing Webcam starts the load at once; after camera permission the athlete sees the shared Calibration
// presenter's tracking view (kit createCalibrationScreen, view 'tracking') with the live feed and this progress.
// Nothing is downloaded: a timer walks a download-then-initialise curve over `durationMs`.
//   config.durationMs    whole load time (default 4000)
//   config.progress      'known' (real fraction 0..1) | 'indeterminate' (null progress: the kit spins a segment)
//   config.failAttempts  how many of the next attempts fail part-way (the Demo "fail" option sets 1; Retry then loads)
// State is { state: 'idle'|'loading'|'ready'|'error', progress, attempt }. Ready is explicit host truth set when
// the mock load finishes, never inferred from progress or time by the presenter. `inFrame` is a soft framing
// signal for the ready view only (Demo toggle); it never gates Next.
const listeners = new Set();
export const tracking = {
  config: { durationMs: 4000, progress: 'known', failAttempts: 0 },
  state: 'idle', progress: null, attempt: 0, startedAt: null, inFrame: true, held: false,
};
// Review URL options: ?trackingMs=6000, ?tracking=indeterminate | fail.
{ const q = new URLSearchParams(location.search), ms = Number(q.get('trackingMs'));
  if (ms > 0) tracking.config.durationMs = ms;
  if (q.get('tracking') === 'indeterminate') tracking.config.progress = 'indeterminate';
  if (q.get('tracking') === 'fail') tracking.config.failAttempts = 1; }
let timer = null;
const notify = () => { for (const fn of [...listeners]) fn(tracking); };
/** Download (0→0.8, slight bursts) then initialise (0.8→1), monotonic, rounded to whole percent. */
function curve(t) {
  const x = Math.min(1, Math.max(0, t));
  const p = x < 0.7 ? 0.8 * ((x / 0.7) - 0.06 * Math.sin(2 * Math.PI * 3 * (x / 0.7)) / (2 * Math.PI * 3)) : 0.8 + 0.2 * (x - 0.7) / 0.3;
  return Math.round(Math.min(1, p) * 100) / 100;
}
function stop() { clearInterval(timer); timer = null; }
/** Starts the load (choosing Webcam). Idempotent while loading or ready. */
export function startTrackingLoad() {
  if (tracking.state === 'loading' || tracking.state === 'ready') return;
  stop();
  const fails = tracking.config.failAttempts > 0;
  if (fails) tracking.config.failAttempts--;
  Object.assign(tracking, { state: 'loading', attempt: tracking.attempt + 1, startedAt: performance.now(), held: false,
    progress: tracking.config.progress === 'indeterminate' ? null : 0 });
  notify();
  timer = setInterval(() => {
    if (tracking.held) return;
    const t = (performance.now() - tracking.startedAt) / Math.max(1, tracking.config.durationMs);
    if (fails && t >= 0.45) { stop(); Object.assign(tracking, { state: 'error', progress: null }); notify(); return; }
    if (t >= 1) { stop(); Object.assign(tracking, { state: 'ready', progress: null }); notify(); return; }
    if (tracking.config.progress === 'indeterminate') return;
    const p = curve(t);
    if (p !== tracking.progress) { tracking.progress = p; notify(); }
  }, 50);
}
/** Retry after a failure: a fresh attempt from the start. */
export function retryTrackingLoad() {
  if (tracking.state !== 'error') return;
  tracking.state = 'idle'; startTrackingLoad();
}
/** Forget the load (Demo → Start first-run setup). Optional config patch for the next load. */
export function resetTracking(config = {}) {
  stop(); Object.assign(tracking.config, config);
  Object.assign(tracking, { state: 'idle', progress: null, startedAt: null, held: false });
  notify();
}
/** Capture fixture: pin an exact state (and progress) with the timer stopped. */
export function holdTracking(state, progress = null) {
  stop(); Object.assign(tracking, { state, progress, held: true }); notify();
}
export function setTrackingInFrame(inFrame) { tracking.inFrame = inFrame; notify(); }
export function onTracking(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const trackingReady = () => tracking.state === 'ready';

// Copy supplied to the kit presenter (all host owned).
export const TRACKING_GUIDANCE = 'Step back so your whole body is in frame';
export const TRACKING_LOADING = 'Getting body tracking ready…';
export const TRACKING_READY = 'Body tracking is ready';
export const TRACKING_FAILED = 'Body tracking didn’t load';
export const TRACKING_ERROR = 'Check your connection, then try again.';
export const FRAMING_IN = 'Upper body visible ✓';
export const FRAMING_OUT = 'Move back a little';

/** The CalibrationModel for the tracking view; `feed` is the live camera frame or null. */
export function trackingModel(feed) {
  const s = tracking.state === 'idle' ? 'loading' : tracking.state;
  return { view: 'tracking', title: 'Webcam setup', subtitle: null, status: null, notice: null, locked: null, noticeAction: null,
    progress: s === 'loading' ? tracking.progress : null, busy: false, disabled: false,
    tracking: { state: s, guidance: TRACKING_GUIDANCE,
      label: s === 'loading' ? TRACKING_LOADING : s === 'ready' ? TRACKING_READY : TRACKING_FAILED,
      error: s === 'error' ? TRACKING_ERROR : null, feed,
      retry: s === 'error' ? { label: 'Retry', available: true, disabled: false } : null,
      framing: s === 'ready' ? { inFrame: tracking.inFrame, label: tracking.inFrame ? FRAMING_IN : FRAMING_OUT } : null } };
}
// Review/test probe (tools/tracking-checks.mjs, shots fixtures).
window.__mlTracking = { tracking, startTrackingLoad, retryTrackingLoad, resetTracking, holdTracking, setTrackingInFrame };
