// @ts-check
import { createWorkoutRecordingApi } from '../workout-recording-api.js';
import { createWorkoutRecordingController } from '../workout-recording-controller.js';
import { createWorkoutRecordingPanel } from '../menu/workout-recording-panel.js';
import { createWorkoutVideoSurface } from './workout-video-surface.js';
import { createWorkoutRecordingIndicator } from './workout-recording-indicator.js';

const METRICS = Object.freeze({
  lean: { unit: 'projected_degrees', label: 'Projected torso lean', format: (value) => `${value.toFixed(1)}° (2D)` },
  guard: { unit: 'visible_sample_fraction', label: 'Wrists near shoulders, visible samples', fraction: true, format: (value) => `${(value * 100).toFixed(1)}%` },
  relativeHandActivity: { unit: 'torso_lengths_per_second', label: 'Relative hand activity', format: (value) => `${value.toFixed(2)} torso lengths/s` },
  armBalance: { unit: 'left_travel_fraction', label: 'Left share of hand travel, not a symmetry target', fraction: true, format: (value) => `${(value * 100).toFixed(1)}%` }
});
const viewLabel = (view) => view === 'front' ? 'Front' : 'Side';
const validValue = (metric, value) => Number.isFinite(value) && (!metric.fraction || (value >= 0 && value <= 1));

/** Schema1 measurements: explicit legacy v1 and approved v2, never mixed versions. */
function measuredFeedback(analysis, entries) {
  const supported = ['modest2d-v1', 'modest2d-v2'].includes(analysis?.version) && ['partial', 'ready', 'queued', 'processing', 'insufficient_visibility'].includes(analysis.status);
  const views = supported && Array.isArray(analysis.views) ? analysis.views.filter((view) =>
    view?.schemaVersion === 1 && view.metricVersion === analysis.version && ['front', 'side'].includes(view.view)
    && typeof view.modelVersion === 'string' && view.modelVersion.length > 0) : [];
  const observations = (Array.isArray(analysis?.observations) ? analysis.observations : []).flatMap((item) => {
    const metric = Object.hasOwn(METRICS, item?.metric) ? METRICS[item.metric] : null;
    if (!metric || item.unit !== metric.unit || !validValue(metric, item.estimate)
      || !Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1
      || !views.some((view) => view.view === item.view && ['ready', 'partial'].includes(view.status))
      || !Number.isFinite(item.timestampSec) || item.timestampSec < 0
      || !Array.isArray(item.intervalSec) || item.intervalSec.length !== 2
      || !item.intervalSec.every(Number.isFinite) || item.intervalSec[0] < 0 || item.intervalSec[1] < item.intervalSec[0]) return [];
    return [{ ...item, text: `${viewLabel(item.view)} · ${metric.label}: ${metric.format(item.estimate)}; ${item.intervalSec[0].toFixed(1)}–${item.intervalSec[1].toFixed(1)}s; confidence ${(item.confidence * 100).toFixed(0)}%.` }];
  });
  // Pointer goes first: the existing panel shows at most three observation lines.
  if (views.length && typeof analysis.pointer === 'string' && analysis.pointer.trim()) observations.unshift({ text: analysis.pointer });
  const comparisons = (Array.isArray(entries) ? entries : []).flatMap((entry) => {
    if (entry?.comparable !== true || entry.contextSource !== 'owner_selected'
      || typeof entry.previousRecordingId !== 'string' || !entry.previousRecordingId
      || !views.some((view) => view.view === entry.view && view.metricVersion === entry.metricVersion && view.modelVersion === entry.modelVersion)) return [];
    return Object.entries(entry.deltas ?? {}).flatMap(([key, change]) => {
      const metric = Object.hasOwn(METRICS, key) ? METRICS[key] : null;
      if (!metric || change?.unit !== metric.unit || !validValue(metric, change.current)
        || !validValue(metric, change.previous) || !Number.isFinite(change.delta)) return [];
      const changeText = change.delta === 0 ? 'no change' : `change ${change.delta > 0 ? '+' : ''}${metric.fraction ? (change.delta * 100).toFixed(1) + ' percentage points' : change.delta.toFixed(2) + ' ' + metric.unit}`;
      return [{ text: `${viewLabel(entry.view)} · ${metric.label}: ${changeText} (previous ${metric.format(change.previous)}, current ${metric.format(change.current)}).` }];
    });
  });
  return { observations, comparisons, hasMeasurements: observations.some((item) => item.metric !== undefined) };
}

/** Frozen Feedback plus configured-worker results -> existing panel presentation. */
export function projectWorkoutRecordingFeedback(feedback) {
  const views = Array.isArray(feedback?.views) ? feedback.views : [];
  const available = (view) => views.some((item) => item?.view === view && ['complete', 'partial'].includes(item.state));
  const measured = measuredFeedback(feedback?.analysis, feedback?.comparisons);
  const budgetPaused = feedback?.analysis?.status === 'unavailable' && feedback.analysis.reason === 'monthly_compute_budget';
  const processing = ['queued', 'processing'].includes(feedback?.analysis?.status);
  const pending = feedback?.state === 'uploading' || views.some((item) => item?.state === 'uploading');
  const state = pending ? 'uploading' : processing ? 'processing' : feedback?.state === 'partial' ? 'partial' : 'unavailable';
  const viewStatus = ['front', 'side'].map((view) => {
    const item = views.find((entry) => entry?.view === view);
    const status = { complete: 'saved', partial: 'partially saved', missing: 'missing', uploading: 'uploading' }[item?.state] ?? 'unavailable';
    return `${view === 'front' ? 'Front' : 'Side'}: ${status}.`;
  }).join(' ');
  const nextBudgetAt = budgetPaused && Number.isFinite(feedback.analysis.nextMonthAtMs) ? new Date(feedback.analysis.nextMonthAtMs) : null;
  const resetStatus = nextBudgetAt && Number.isFinite(nextBudgetAt.getTime()) ? ` Next budget reset: ${nextBudgetAt.toLocaleString()}.` : '';
  const analysisStatus = budgetPaused ? `Analysis is paused this month.${resetStatus}` : processing ? 'Form analysis is processing.' : measured.hasMeasurements
    ? 'Partial 2D estimates; not a form grade.' : feedback?.analysis?.status === 'unavailable'
      ? 'Form analysis is unavailable.' : 'Form analysis is unavailable for this response.';
  return { state, status: `${pending ? 'Video upload is not complete.' : feedback?.state === 'partial' ? 'Video saved.' : 'Workout feedback is unavailable.'} ${analysisStatus} ${viewStatus}`,
    frontAvailable: available('front'), sideAvailable: available('side'), needsPolling: !budgetPaused && (pending || processing),
    observations: measured.observations, comparison: measured.comparisons[0]?.text ?? '' };
}

// Only the authenticated owned-list/feedback DTO supplies a reusable setup; never infer it.
const ownedComparisonContext = (value) => typeof value?.setupId === 'string' && value.setupId.length > 0 && value.setupId.length <= 128
  && typeof value.mode === 'string' && value.mode.length > 0 && value.mode.length <= 64
  ? { setupId: value.setupId, mode: value.mode } : null;

/** Retention order, not createdAt order, identifies the next replaced slot. */
export function projectWorkoutRecordingSlots(list) {
  const slots = (Array.isArray(list?.slots) ? list.slots.slice(0, 3) : [])
    .filter((slot) => typeof slot?.id === 'string' && slot.id)
    .map((slot) => {
      // Current GET producer stores ISO8601 UTC; earlier local fixtures used epoch ms.
      const date = Number.isFinite(slot.createdAt) || (typeof slot.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}T/u.test(slot.createdAt)) ? new Date(slot.createdAt) : null;
      const when = date && Number.isFinite(date.getTime()) ? date.toLocaleString() : 'time unavailable';
      return { id: slot.id, label: `Workout · ${when}`, comparisonContext: ownedComparisonContext(slot.comparisonContext) };
    });
  const reserved = slots.find((slot) => slot.id === list?.reservation?.replacesId);
  return { slots, replacesLabel: reserved?.label ?? (slots.length === 3 ? slots[0].label : '') };
}

/**
 * Narrow adapter for the existing menu host. Account identity/tier are supplied
 * from its real authenticated athlete; this module never reads URL entitlements.
 * Backend JSON projections below must match the deployed bsgen contract before
 * public enablement. Controller/upload logic lives in the importable modules.
 */
export function createWorkoutRecordingFeature({ auth, getTier, getMenu, getCameraStream, navigate, playPlaylist, quitPlaylist,
  apiBase = 'https://api.aerobeat-workouts.com', onChange = () => {} }) {
  let api, controller, accountId, stream = null, surface = null, menuOwner = null;
  let indicator = null, indicatorMenu = null;
  function ensureIndicator() {
    const menu = getMenu();
    if (!menu || indicatorMenu === menu) return;
    indicator?.dispose(); indicatorMenu = menu;
    indicator = createWorkoutRecordingIndicator({ menu,
      getSnapshot: () => controller ? { ...controller.snapshot, cameraOnly: cameraMode !== 'play-front' } : null,
      onEnd: () => { void feature.action(cameraMode === 'play-front' ? 'end' : 'stop-camera'); } });
  }
  let disposed = false, generation = 0, busy = false, starting = false, error = '', cameraMode = 'play-front', role = 'front', lastPaused = null;
  let slots = [], replacesLabel = '', selectedId = null, feedback = null, playback = false, playbackPaused = false, pollTimer = null, feedbackVisible = false;
  let sameSetup = null;
  const latestSetup = () => slots.at(-1)?.comparisonContext ? slots.at(-1) : null;
  const pro = () => getTier() === 'paid';
  const changed = () => { if (!disposed) onChange(view()); };
  const releaseStream = () => { stream?.getTracks().forEach((track) => track.stop()); stream = null; };
  function reset() {
    generation++; lastPaused = null; sameSetup = null; clearTimeout(pollTimer); pollTimer = null;
    controller?.dispose(); api?.signOut(); controller = null; api = null;
    releaseStream(); surface?.clear(); feedback = null; selectedId = null; playback = false; slots = []; replacesLabel = '';
  }
  function current() {
    const id = auth.athlete?.athleteId ?? null;
    if (!api || id !== accountId) {
      reset(); accountId = id;
      api = createWorkoutRecordingApi({ apiBase, getAccessToken: () => auth.getToken() });
    }
    return api;
  }
  function capture() {
    current();
    if (controller && ['saved','ended','failed','disposed'].includes(controller.snapshot.state)) { controller.dispose(); controller = null; }
    if (!controller) {
      feedback = null; selectedId = null; playback = false; playbackPaused = false; surface?.clear();
      controller = createWorkoutRecordingController({ api,
        getAccount: () => ({ id: auth.athlete?.athleteId, signedIn: Boolean(auth.athlete), pro: pro() }),
        onState(snapshot) {
          if (disposed) return;
          ensureIndicator();
          if (snapshot.error) error = snapshot.error === 'capacity_limit'
            ? 'Recording stopped at the storage limit. Your workout can continue.'
            : 'Recording unavailable. Your workout can continue.';
          if (['saving','saved','ended','failed'].includes(snapshot.state)) {
            sameSetup = null;
            if (snapshot.state !== 'saving') releaseStream();
            if (snapshot.sessionId) selectedId = snapshot.sessionId;
            if (!snapshot.recordingLimitReached && !snapshot.recordingStoppedLocally) {
              if (snapshot.state === 'saving' && cameraMode === 'play-front') quitPlaylist();
              if (cameraMode === 'play-front' && getMenu() && snapshot.state !== 'failed') navigate('workout-feedback');
            }
          }
          changed();
        }
      });
    }
    return controller;
  }
  function getSurface() {
    const menu = getMenu();
    if (!menu) return null;
    if (menuOwner !== menu) {
      surface?.dispose(); menuOwner = menu;
      surface = createWorkoutVideoSurface({ menu, pc: menu.context.pc,
        onError() { error = 'Video unavailable. Refresh feedback to try again.'; changed(); } });
    }
    return surface;
  }
  function schedulePoll() {
    if (disposed || pollTimer) return;
    pollTimer = setTimeout(async () => {
      pollTimer = null;
      if (disposed) return;
      const c = controller, token = generation;
      const active = () => controller === c && c && !['saved','ended','failed','disposed'].includes(c.snapshot.state);
      if (active()) await c.poll();
      if (feedbackVisible && selectedId && auth.athlete) {
        try { await refreshFeedback(); changed(); } catch { error = 'Feedback is unavailable. Refresh to try again.'; changed(); }
      }
      if (!disposed && token === generation && (active() || (feedbackVisible && selectedId && (!feedback || projectWorkoutRecordingFeedback(feedback).needsPolling)))) schedulePoll();
    }, 1000);
  }
  async function task(operation) {
    if (busy || disposed) return false;
    current();
    busy = true; error = ''; changed(); const token = generation;
    try { return await operation(); }
    catch { if (!disposed && token === generation) error = 'Recording service unavailable. Try again.'; return false; }
    finally { if (!disposed && token === generation) { busy = false; changed(); } }
  }
  async function refreshSlots() {
    if (!auth.athlete) { slots = []; replacesLabel = ''; return; }
    const client = current(), token = generation, data = await client.list();
    if (!disposed && token === generation) {
      ({ slots, replacesLabel } = projectWorkoutRecordingSlots(data));
      // Unknown newest setup cannot mean "same as previous"; never fall back or switch silently.
      if (sameSetup && (!latestSetup() || !slots.some((slot) => slot.id === sameSetup.id
        && slot.comparisonContext?.setupId === sameSetup.setupId && slot.comparisonContext?.mode === sameSetup.mode))) sameSetup = null;
    }
  }
  async function refreshFeedback(id = selectedId) {
    if (!id) return;
    const client = current(), token = generation, data = await client.feedback(id);
    if (!disposed && token === generation && selectedId === id) feedback = data;
  }
  function view() {
    const s = controller?.snapshot;
    const projected = feedback ? projectWorkoutRecordingFeedback(feedback) : null;
    return { pro: pro() && Boolean(auth.athlete), busy: busy || starting, cameraRole: role, cameraMode, cameraOnly: cameraMode !== 'play-front',
      analysis: s?.analysis, errorCode: s?.error || null,
      startClock: s?.startClock ? { ...s.startClock } : null,
      sameSetup: Boolean(sameSetup), canCompareSetup: Boolean(latestSetup()) && auth.athlete?.athleteId === accountId,
      cameraOnlyScreen: cameraMode !== 'play-front' && Boolean(stream || s?.state === 'saving'),
      cameraArmed: Boolean(stream), cameras: (s?.cameras ?? []).map((camera) => ({ role: camera.role, status: camera.ready ? 'ready' : 'Not ready' })),
      state: projected?.state ?? (s?.state === 'saving' ? 'uploading' : s?.state ?? 'ready'),
      status: [error || projected?.status || (s?.recordingLimitReached ? 'Recording stopped at the time limit. Your workout can continue.' : s?.state === 'paused' && s?.pauseSupported === false ? 'This browser keeps recording while your workout is paused.' : s?.state === 'saved' ? 'Video saved. Refresh feedback to check availability.' : stream ? cameraMode === 'play-front' ? 'Camera ready. Play from here or your headset.' : 'Camera ready. Start the workout on your player.' : 'Enable recording on one or two signed-in camera devices.'),
        !projected ? s?.analysis?.message : null].filter(Boolean).join(' '),
      recordingId: selectedId ?? s?.sessionId, slots, replacesLabel,
      observations: projected?.observations ?? [], comparison: projected?.comparison ?? '',
      frontAvailable: projected?.frontAvailable ?? false,
      sideAvailable: projected?.sideAvailable ?? false,
      mediaVisible: Boolean(stream || playback), playback, playbackPaused };
  }
  async function enableCamera() {
    if (!auth.athlete || !pro()) return false;
    if (stream) return true;
    const c = capture(), token = generation;
    // Clone an existing webcam lease so the menu can stop its CV tracks at game
    // handoff without killing this explicitly consented recording track.
    const existing = getCameraStream?.();
    const acquired = existing?.getVideoTracks().length
      ? new MediaStream(existing.getVideoTracks().map((track) => track.clone()))
      : await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } } });
    if (disposed || token !== generation || c !== controller) { acquired.getTracks().forEach((track) => track.stop()); return false; }
    stream = acquired;
    const enabled = await c.enableCamera({ userGesture: true, stream, cameraMode });
    if (!enabled) { releaseStream(); return false; }
    await getSurface()?.preview(stream); schedulePoll(); changed(); return true;
  }
  async function stopCamera() {
    const snapshot = controller?.snapshot;
    if (controller?.endCapture()) {
      // Keep its registered device and drain alive; release only this feature's silent camera lease.
      releaseStream(); surface?.clear(); schedulePoll(); changed(); return;
    }
    controller?.dispose(); controller = null; releaseStream(); surface?.clear();
    if (snapshot?.sessionId && snapshot.deviceId) await current().removeDevice(snapshot.sessionId, snapshot.deviceId);
    changed();
  }
  const feature = {
    view,
    open() { navigate('workout-recording'); void task(refreshSlots); },
    render(kit, feedbackScreen = false) {
      feedbackVisible = feedbackScreen;
      if (feedbackScreen) schedulePoll();
      const panel = createWorkoutRecordingPanel({ kit, onAction: (action, payload) => { void feature.action(action, payload); } });
      const project = () => ({ ...view(), screen: feedbackScreen ? 'feedback' : 'setup' });
      panel.show(project());
      if (stream && !playback) void getSurface()?.preview(stream);
      return { parts: [], update() { panel.update(project()); }, reveal() {}, remove() { feedbackVisible = false; panel.dispose(); surface?.hide(); } };
    },
    async action(action, payload = {}) {
      // Old controls cannot leave the dedicated page or cancel its retained save.
      if (view().cameraOnlyScreen && (controller?.snapshot.state === 'saving' || !['stop-camera','end'].includes(action))) return false;
      if (action === 'same-setup') {
        if (busy || disposed || !auth.athlete || !pro()) return;
        current();
        const prior = latestSetup();
        sameSetup = sameSetup ? null : prior ? { id: prior.id, ...prior.comparisonContext } : null;
        changed(); return;
      }
      if (action === 'camera-role') {
        if (disposed || busy || starting || stream || !['idle','saved','ended','failed','disposed',undefined].includes(controller?.snapshot.state)
          || !['play-front','front-only','side-only'].includes(payload)) return false;
        cameraMode = payload; role = cameraMode === 'side-only' ? 'side' : 'front'; sameSetup = null;
        changed(); return true;
      }
      if (action === 'back') { navigate('home'); return; }
      if (action === 'play') { if (disposed || busy || starting || cameraMode !== 'play-front') return false; await playPlaylist(); return; }
      if (action === 'end') {
        if (cameraMode !== 'play-front') return task(stopCamera);
        await feature.endPlaylist({ partial: true, reason: 'early_end' }); quitPlaylist(); return;
      }
      await task(async () => {
        if (action === 'enable-camera') return enableCamera();
        if (action === 'stop-camera') return stopCamera();
        if (action === 'pause-playback' && playback) { if (playbackPaused) { if (await surface?.resume()) playbackPaused = false; } else { surface?.pause(); playbackPaused = true; } return; }
        if (action === 'refresh') { await refreshSlots(); await refreshFeedback(); return; }
        if (action === 'feedback' && typeof payload === 'string') { if (selectedId !== payload) sameSetup = null; selectedId = payload; feedback = null; navigate('workout-feedback'); await refreshFeedback(); return; }
        if (action === 'delete' && typeof payload === 'string') { await current().delete(payload); if (selectedId === payload) { selectedId = null; feedback = null; playback = false; surface?.clear(); } await refreshSlots(); return; }
        if (action === 'playback' && payload.id) {
          const data = await current().playback(payload.id, payload.view);
          playback = await getSurface()?.playback(data.url) ?? false; playbackPaused = false;
        }
      });
    },
    async startPlaylist(context) {
      if (disposed || starting || cameraMode !== 'play-front' || !pro() || !auth.athlete || !context.fullPlaylist || context.purpose !== 'play') return false;
      starting = true; changed();
      try {
        const activeController = capture(); // Refresh account before reading its per-workout choice.
        const comparisonContext = { setupId: sameSetup?.setupId ?? crypto.randomUUID(),
          mode: getMenu()?.xr?.active ? 'vr' : 'webcam' };
        const started = await activeController.startPlaylist({ ...context, comparisonContext });
        if (started) {
          const active = controller, token = generation;
          selectedId = active.snapshot.sessionId; schedulePoll();
          const snapshot = active.snapshot;
          if (Number.isFinite(snapshot.scheduledStartMs) && Number.isFinite(snapshot.offsetMs)) {
            const waitMs = Math.max(0, snapshot.scheduledStartMs - (performance.now() + snapshot.offsetMs));
            await new Promise((resolve) => setTimeout(resolve, waitMs));
          }
          const canPlay = !disposed && token === generation && controller === active && (active.snapshot.recordingStoppedLocally || !['failed','saving','saved','ended','disposed'].includes(active.snapshot.state));
          // Server already accepted this start. Close paired cameras if local play
          // cannot proceed; controller owns identity/terminal/once-only authority.
          if (!canPlay) await active.endPlaylist({ partial: true, reason: 'camera_failure' });
          return canPlay;
        }
        return false;
      } finally { starting = false; changed(); }
    },
    observeGameplay(gameplay) {
      controller?.observeGameplay(gameplay);
      const state = gameplay?.session?.state;
      if (!controller || !['playing','countdown','paused_manual'].includes(state)) return;
      const paused = state === 'paused_manual';
      if (paused === lastPaused) return;
      lastPaused = paused;
      void controller.setPaused(paused);
    },
    async endPlaylist(ending) {
      if (cameraMode !== 'play-front' || !controller?.snapshot.sessionId || ['idle','disposed'].includes(controller.snapshot.state)) return false;
      const active = controller;
      selectedId = active.snapshot.sessionId;
      // Route immediately, keeping upload/finalization visible rather than hiding
      // feedback behind encoder/network drain. Actual success comes from the API.
      navigate('workout-feedback');
      const ended = await active.endPlaylist(ending);
      if (ended) void task(async () => { await refreshSlots(); await refreshFeedback(); });
      return true;
    },
    accountChanged() { const id = auth.athlete?.athleteId ?? null; if (id !== accountId || !pro()) { reset(); accountId = id; slots = []; replacesLabel = ''; busy = false; error = ''; changed(); } },
    suspend() { if (disposed) return; reset(); busy = false; error = 'Recording stopped because this page was closed. Enable recording mode again to continue.'; changed(); },
    dispose() { if (disposed) return; disposed = true; reset(); indicator?.dispose(); indicator = null; surface?.dispose(); surface = null; }
  };
  return feature;
}
