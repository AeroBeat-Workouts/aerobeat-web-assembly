// @ts-check
import { createWorkoutRecordingApi } from '../workout-recording-api.js';
import { createWorkoutRecordingController } from '../workout-recording-controller.js';
import { createWorkoutRecordingPanel } from '../menu/workout-recording-panel.js';
import { createWorkoutVideoSurface } from './workout-video-surface.js';
import { createWorkoutRecordingIndicator } from './workout-recording-indicator.js';

/** Frozen Feedback -> existing panel presentation. No ready-analysis DTO exists yet. */
export function projectWorkoutRecordingFeedback(feedback) {
  const views = Array.isArray(feedback?.views) ? feedback.views : [];
  const available = (view) => views.some((item) => item?.view === view && ['complete', 'partial'].includes(item.state));
  const pending = feedback?.state === 'uploading' || views.some((item) => item?.state === 'uploading');
  const state = pending ? 'uploading' : feedback?.state === 'partial' ? 'partial' : 'unavailable';
  const viewStatus = ['front', 'side'].map((view) => {
    const item = views.find((entry) => entry?.view === view);
    const status = { complete: 'saved', partial: 'partially saved', missing: 'missing', uploading: 'uploading' }[item?.state] ?? 'unavailable';
    return `${view === 'front' ? 'Front' : 'Side'}: ${status}.`;
  }).join(' ');
  const analysisStatus = feedback?.analysis?.status === 'unavailable'
    ? 'Form analysis is unavailable.' : 'Form analysis is unavailable for this response.';
  return { state, status: `${pending ? 'Video upload is not complete.' : state === 'partial' ? 'Saved video; feedback is partial.' : 'Workout feedback is unavailable.'} ${analysisStatus} ${viewStatus}`,
    frontAvailable: available('front'), sideAvailable: available('side'), needsPolling: pending,
    // Frozen analysis has observations:[], pointer:null and comparisons:[]. Do not
    // guess future measure/comparison fields or promote top-level legacy guesses.
    observations: [], comparison: '' };
}

/** Retention order, not createdAt order, identifies the next replaced slot. */
export function projectWorkoutRecordingSlots(list) {
  const slots = (Array.isArray(list?.slots) ? list.slots.slice(0, 3) : [])
    .filter((slot) => typeof slot?.id === 'string' && slot.id)
    .map((slot) => {
      const date = Number.isFinite(slot.createdAt) ? new Date(slot.createdAt) : null;
      const when = date && Number.isFinite(date.getTime()) ? date.toLocaleString() : 'time unavailable';
      return { id: slot.id, label: `Workout · ${when}` };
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
    indicator = createWorkoutRecordingIndicator({ menu, getSnapshot: () => controller?.snapshot,
      onEnd: () => { void feature.action('end'); } });
  }
  let disposed = false, generation = 0, busy = false, error = '', role = 'front', lastPaused = null;
  let slots = [], replacesLabel = '', selectedId = null, feedback = null, playback = false, playbackPaused = false, pollTimer = null, feedbackVisible = false;
  const pro = () => getTier() === 'paid';
  const changed = () => { if (!disposed) onChange(view()); };
  const releaseStream = () => { stream?.getTracks().forEach((track) => track.stop()); stream = null; };
  function reset() {
    generation++; lastPaused = null; clearTimeout(pollTimer); pollTimer = null;
    controller?.dispose(); api?.signOut(); controller = null; api = null;
    releaseStream(); surface?.clear(); feedback = null; selectedId = null; playback = false;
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
    if (!controller) controller = createWorkoutRecordingController({ api,
      getAccount: () => ({ id: auth.athlete?.athleteId, signedIn: Boolean(auth.athlete), pro: pro() }),
      onState(snapshot) {
        if (disposed) return;
        ensureIndicator();
        if (snapshot.error) error = 'Recording unavailable. Your workout can continue.';
        if (['saving','saved','ended','failed'].includes(snapshot.state)) {
          if (snapshot.state !== 'saving') releaseStream();
          if (snapshot.sessionId) selectedId = snapshot.sessionId;
          if (snapshot.state === 'saving') quitPlaylist();
          if (getMenu() && snapshot.state !== 'failed') navigate('workout-feedback');
        }
        changed();
      }
    });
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
      const active = () => controller === c && c && !['saving','saved','ended','failed','disposed'].includes(c.snapshot.state);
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
    if (!disposed && token === generation) ({ slots, replacesLabel } = projectWorkoutRecordingSlots(data));
  }
  async function refreshFeedback(id = selectedId) {
    if (!id) return;
    const client = current(), token = generation, data = await client.feedback(id);
    if (!disposed && token === generation && selectedId === id) feedback = data;
  }
  function view() {
    const s = controller?.snapshot;
    const projected = feedback ? projectWorkoutRecordingFeedback(feedback) : null;
    return { pro: pro() && Boolean(auth.athlete), busy, cameraRole: role,
      cameraArmed: Boolean(stream), cameras: (s?.cameras ?? []).map((camera) => ({ role: camera.role, status: camera.ready ? 'ready' : 'Not ready' })),
      state: projected?.state ?? (s?.state === 'saving' ? 'uploading' : s?.state ?? 'ready'),
      status: error || projected?.status || (s?.state === 'saved' ? 'Video saved. Refresh feedback to check availability.' : stream ? 'Camera ready. Play from here or your headset.' : 'Enable recording on one or two signed-in camera devices.'),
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
    const enabled = await c.enableCamera({ userGesture: true, stream, role });
    if (!enabled) { releaseStream(); return false; }
    await getSurface()?.preview(stream); schedulePoll(); changed(); return true;
  }
  async function stopCamera() {
    const snapshot = controller?.snapshot;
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
      if (action === 'back') { navigate('home'); return; }
      if (action === 'play') { await playPlaylist(); return; }
      if (action === 'end') { await feature.endPlaylist({ partial: true, reason: 'early_end' }); quitPlaylist(); return; }
      await task(async () => {
        if (action === 'enable-camera') return enableCamera();
        if (action === 'stop-camera') return stopCamera();
        if (action === 'camera-role') { role = payload === 'side' ? 'side' : 'front'; return; }
        if (action === 'pause-playback' && playback) { if (playbackPaused) { if (await surface?.resume()) playbackPaused = false; } else { surface?.pause(); playbackPaused = true; } return; }
        if (action === 'refresh') { await refreshSlots(); await refreshFeedback(); return; }
        if (action === 'feedback' && typeof payload === 'string') { selectedId = payload; feedback = null; navigate('workout-feedback'); await refreshFeedback(); return; }
        if (action === 'delete' && typeof payload === 'string') { await current().delete(payload); if (selectedId === payload) { selectedId = null; feedback = null; playback = false; surface?.clear(); } await refreshSlots(); return; }
        if (action === 'playback' && payload.id) {
          const data = await current().playback(payload.id, payload.view);
          playback = await getSurface()?.playback(data.url) ?? false; playbackPaused = false;
        }
      });
    },
    async startPlaylist(context) {
      if (!pro() || !auth.athlete || !context.fullPlaylist || context.purpose !== 'play') return false;
      const started = await capture().startPlaylist(context);
      if (started) {
        const active = controller, token = generation;
        selectedId = active.snapshot.sessionId; schedulePoll();
        const snapshot = active.snapshot;
        if (Number.isFinite(snapshot.scheduledStartMs) && Number.isFinite(snapshot.offsetMs)) {
          const waitMs = Math.max(0, snapshot.scheduledStartMs - (performance.now() + snapshot.offsetMs));
          await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
        const canPlay = !disposed && token === generation && controller === active && !['failed','saving','saved','ended','disposed'].includes(active.snapshot.state);
        // Server already accepted this start. Close paired cameras if local play
        // cannot proceed; controller owns identity/terminal/once-only authority.
        if (!canPlay) await active.endPlaylist({ partial: true, reason: 'camera_failure' });
        return canPlay;
      }
      return false;
    },
    observeGameplay(gameplay) {
      const state = gameplay?.session?.state;
      if (!controller || !['playing','countdown','paused_manual'].includes(state)) return;
      const paused = state === 'paused_manual';
      if (paused === lastPaused) return;
      lastPaused = paused;
      void controller.setPaused(paused);
    },
    async endPlaylist(ending) {
      if (!controller?.snapshot.sessionId || ['idle','failed','disposed'].includes(controller.snapshot.state)) return false;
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
