// Screens: each builds its glass parts for the kit and returns them (main.js reveals them).
// Layout is on the 1600x1000 design frame. The system strip sits bottom centre (y 930-990) and the
// account chip top right; screens keep clear of both.
import { T, firstRunOnly } from '@aerobeat/web-ui/menu-kit';
import { PLAYLISTS, LIBRARY, MUSIC, state, INPUT_MODE_KEY } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { gameplay } from './gameplay.js';
import { accountScreens } from './screens-account.js';
import { demoAction } from './demo-picker.js';
import { mockCalibrationPanel, savedCalibration } from './mock-calibration.js';
import { createCalibrationScreen, createSetupScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { tracking, startTrackingLoad, retryTrackingLoad, trackingReady, trackingModel, onTracking, resetTracking, setTrackingInFrame } from './mock-tracking.js';
import { homeV2Screens } from './screens-home-v2.js';
import { weeklyGoalScreens } from './screens-weekly-goal.js';
import { socialSettingsScreens } from './screens-settings-social.js';

const allPlaylists = () => Object.fromEntries([...Object.values(PLAYLISTS), ...LIBRARY, ...MUSIC.playlists, ...MUSIC.shared].map(p => [p.id, p]));
import { dailyById } from './daily.js';
export const playlistById = (id) => dailyById(id) ?? allPlaylists()[id] ?? PLAYLISTS.daily;
/** Compatibility hook for existing simulation callers; the shared Demo owns its presentation. */
export function mockPill(kit, x, y, label, onSelect, w = 230) {
  return demoAction({ kit, name: 'mock-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label, onSelect });
}
/** A heading on a glass panel sized to its text (text never floats free over the sky). */
export function heading(kit, x, y, text, sub, maxW = 1100) {
  const m = document.createElement('canvas').getContext('2d');
  m.font = `700 38px Aqua Sans`; const tw = m.measureText(text).width;
  m.font = `400 21px Aqua Sans`; const sw = sub ? m.measureText(sub).width : 0;
  const w = Math.min(maxW, Math.max(tw, sw) + 72), h = sub ? 104 : 70;
  return kit.add({ kind: 'panel', x, y, w, h, depth: 1.9, name: 'heading',
    draw: (g, W) => {
      T(g, text, W / 2, sub ? 50 : 48, { size: 38, align: 'center', max: W - 40 });
      if (sub) T(g, sub, W / 2, 84, { size: 21, weight: 400, align: 'center', max: W - 40 });
    } });
}

// ---------------------------------------------------------------------------------------------
// 1. Loading and setup: the onboarding shell (common Home v2 panel kit, palette tokens)
// ---------------------------------------------------------------------------------------------
// First run shows the step tracker and Back/Next bars instead of the Home shared bars. Re-entry
// from Settings/pause (params.from / params.then) keeps the owning page's chrome: Home v2 shared
// bars when present, otherwise a Back-only shell bar. Sign-in is not offered here: it happens
// after calibration from the main menu. Calibration is one-time (Derrick 16:53): a returning
// player starts at Home (main.js) and only reaches this choice again from Settings.
// The body is the kit's shared Setup presenter (@aerobeat/web-ui/screens createSetupScreen, view 'input'); this host
// supplies the Webcam/VR/Mouse choices and selection, and owns the step tracker, Next and the body-tracking load.
function setup(ctx) {
  const { nav, params, state: st } = ctx;
  const previousInput = st.input;
  const known = st.account !== 'guest';
  const choice = (id, label, detail) => ({ id, kind: id, label, detail, selected: st.input === id, available: true, disabled: false });
  const model = () => ({ view: 'input', title: known ? `Welcome Back, ${st.handle.split('#')[0]}` : 'Welcome To AeroBeat',
    subtitle: 'How are you working out today?', busy: false, disabled: false, account: null,
    choices: [choice('webcam', 'Webcam', 'Play with your camera'), choice('vr', 'VR', 'Play in your headset'), choice('mouse', 'Mouse', null)] });
  // Choosing Webcam starts the body-tracking load at once (Derrick Dec 9 11:13); VR never loads it.
  const screen = mountScreen(ctx, createSetupScreen, { model: model(), actions: { selectInput(id) {
    if (nav.current !== 'setup' || nav.params !== params) return;
    if (id === 'webcam' && (!previousInput || previousInput === id)) startTrackingLoad();
    st.input = id; screen.update(model()); ob.setCanNext(true);
  } } });
  const ob = buildOnboardingNav(ctx, { step: 'camera', canNext: Boolean(st.input),
    // Back exists only when re-choosing input after calibration (Settings > Input).
    // Selecting is only a draft until Next; cancel must retain the active mode and its calibration.
    onBack: st.inputReady ? () => { st.input = previousInput; nav.back(); } : null,
    onNext: () => {
      if (st.input === 'mouse') {
        st.input = previousInput;
        nav.go('setup-mouse');
        return;
      }
      if (!['webcam', 'vr'].includes(st.input)) return;
      try { localStorage.setItem(INPUT_MODE_KEY, st.input); } catch { /* Browser-local preference unavailable. */ }
      // A different input starts with a fresh page/session, never an in-place XR swap.
      if (previousInput && previousInput !== st.input) { location.reload(); return; }
      st.calibrated = Boolean(savedCalibration(st));
      if (st.calibrated) { nav.home(); return; }
      if (st.input === 'webcam') startTrackingLoad();
      nav.go(st.input === 'vr' ? 'setup-vr' : 'setup-webcam');
    } });
  return [...screen.parts, ...ob.parts];
}
// Live camera for the framing picture (Derrick Dec 7 18:46): once permission is given the camera is on, so
// framing shows the actual feed, mirrored. One stream is kept while the athlete stays on Webcam setup and is
// stopped when they leave. No camera (headless, denied, no device) leaves a neutral placeholder.
const camera = { stream: null, video: null, pending: null };
function liveCamera() {
  if (camera.stream?.active && camera.video) return Promise.resolve(camera.video);
  if (camera.pending) return camera.pending;
  if (!navigator.mediaDevices?.getUserMedia) return Promise.resolve(null);
  camera.pending = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
    .then(async (stream) => {
      const video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play().catch(() => {});
      camera.stream = stream; camera.video = video;
      return video;
    })
    .catch(() => null)
    .finally(() => { camera.pending = null; });
  return camera.pending;
}
// Review/test probe: the live framing stream, or null (tools/webcam-bounds.mjs, e2e).
window.__mlCameraStream = () => (camera.stream?.active ? camera.stream : null);
function stopCamera() {
  camera.stream?.getTracks().forEach((t) => t.stop());
  if (camera.video) camera.video.srcObject = null;
  camera.stream = null; camera.video = null;
}
/** The host frame pump shared by Webcam framing and the body-tracking view: copies the live <video> mirrored into a
 * host canvas on a timer (not window rAF, which pauses inside an immersive XR session), a new frame version per tick
 * (~30 Hz), then calls publish(). Returns the presenter frame (null until the first frame, or with no camera). The
 * camera stops once the owning screen is gone and the athlete has left Webcam setup and the tracking view. */
function cameraFeed(nav, alive, publish, onEnd = () => {}) {
  const frame = { canvas: document.createElement('canvas'), video: null, mirrored: true, version: 0, live: false, resolved: false };
  // Review/test probe (tools/webcam-bounds.mjs, e2e): this screen's published canvas, its source video and version.
  window.__mlSetupFrame = frame;
  const end = () => { onEnd(); if (!['setup-webcam', 'setup-tracking'].includes(nav.current)) stopCamera(); };
  liveCamera().then((video) => {
    frame.video = video; frame.resolved = true;
    if (!alive()) { end(); return; }
    if (!video) return;
    const pump = setInterval(() => {
      if (!alive()) { clearInterval(pump); end(); return; }
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return;
      const c = frame.canvas;
      if (c.width !== vw || c.height !== vh) { c.width = vw; c.height = vh; }
      const g = c.getContext('2d');
      g.setTransform(-1, 0, 0, 1, vw, 0); g.drawImage(video, 0, 0, vw, vh); g.setTransform(1, 0, 0, 1, 0, 0);
      frame.live = true; frame.version++;
      publish();
    }, 33);
  });
  return () => frame.live ? { source: frame.canvas, frameVersion: frame.version, width: frame.canvas.width, height: frame.canvas.height } : null;
}
// Webcam setup body: the kit's shared Setup presenter (view 'camera'). The host owns permission, the stream and frame
// pump, the mock fixtures, the framing-ok auto-advance and the onboarding shell.
function setupWebcam(ctx) {
  const { nav, params, state: st } = ctx;
  // Old torso links now open the single upper-body framing flow, not a second play mode.
  const step = params.step === 'torso' ? 'framing' : params.step ?? 'permission';
  const again = (step) => nav.go('setup-webcam', { ...params, step });
  const here = () => nav.current === 'setup-webcam' && nav.params === params;
  const firstRun = firstRunOnly(params);
  const ok = step === 'framing-ok', asking = step === 'permission' || step === 'blocked';
  const toTpose = () => { st.input = 'webcam'; nav.go('tpose', { then: params.from, thenParams: params.fromParams ?? {} }); };
  // Ceremony rule (Derrick Quest 3 review Dec 7 12:22): in the onboarding shell, Allow / Try again is the
  // bottom-nav Next; only Settings re-entry (shared bars, no shell) keeps them in the centre panel.
  const shell = !ctx.sharedBars;
  const action = shell ? null : step === 'permission' ? { kind: 'allowCamera', label: 'Allow camera', available: true, disabled: false }
    : step === 'blocked' ? { kind: 'retryCamera', label: 'Try again', available: true, disabled: false } : null;
  let feed = () => null;
  // Derrick Dec 7 18:46: no subtitle on Webcam setup; Dec 7 17:13: no framing help text, the picture uses the panel.
  const model = () => ({ view: 'camera', title: 'Webcam setup', subtitle: null, busy: false, disabled: false, camera: {
    state: asking ? step : 'framing',
    label: step === 'blocked' ? 'The camera is blocked' : step === 'permission' ? 'AeroBeat needs your camera' : null,
    guidance: step === 'blocked' ? 'Allow it in the address bar, then try again.' : null,
    status: asking ? null : ok ? 'In view: starting T-pose' : 'Keep your head and arms visible',
    framing: asking ? null : { inFrame: ok }, frame: asking ? null : feed(), action } });
  const screen = mountScreen(ctx, createSetupScreen, { model: model(), actions: {
    allowCamera: () => { if (here()) again('framing'); }, retryCamera: () => { if (here()) again('permission'); } } });
  if (!asking) feed = cameraFeed(nav, () => screen.parts.some(it => it.alive && !it.removing), () => { if (here()) screen.update(model()); });
  else if (step === 'blocked') stopCamera();
  if (step === 'permission') mockPill(ctx.kit, 800, 790, 'Camera blocked', () => again('blocked'));
  else if (step === 'framing') mockPill(ctx.kit, 800, 760, 'Upper body in view', () => again('framing-ok'), 320);
  // Existing design: the T-pose starts on its own once the body is in view; Next is also live.
  if (ok) setTimeout(() => { if (here()) toTpose(); }, 1600);
  // First run (Derrick Dec 9 11:13): after permission, the body-tracking view, or straight to the T-pose when ready.
  const afterAllow = () => firstRun ? (trackingReady() ? toTpose() : (st.input = 'webcam', nav.go('setup-tracking', {}))) : again('framing');
  const forward = step === 'permission' ? { nextLabel: 'Allow', canNext: true, onNext: afterAllow }
    : step === 'blocked' ? { nextLabel: 'Try again', canNext: true, onNext: () => again('permission') } : { canNext: ok, onNext: toTpose };
  const ob = shell ? buildOnboardingNav(ctx, { step: firstRun ? 'camera' : null, onBack: () => nav.back(), ...forward }) : null;
  return [...screen.parts, ...(ob?.parts ?? [])];
}
// Body-tracking view (Derrick Dec 9 11:13 + 11:34): after camera permission on first run, the shared Calibration
// presenter's tracking view shows the live camera (the shared host frame pump above), the guidance, and the (mock)
// MediaPipe load's progress ring. Ready shows soft framing info only; Next (host bottom-right) is live once tracking
// is ready and goes to the T-pose. Failure shows the error and Retry.
// The host stops the camera when the athlete leaves Webcam setup and this view (including for the T-pose).
function setupTracking(ctx) {
  const { nav, params, state: st } = ctx;
  const here = () => nav.current === 'setup-tracking' && nav.params === params;
  const alive = () => screen.parts.some(it => it.alive && !it.removing);
  const feed = cameraFeed(nav, alive, () => sync(), () => off());
  const screen = mountScreen(ctx, createCalibrationScreen, { model: trackingModel(feed()), actions: { retry: () => { if (here()) retryTrackingLoad(); } } });
  let ob = null;
  const sync = () => {
    if (!here()) { if (!alive()) off(); return; }
    const model = trackingModel(feed());
    // Review/test probe (e2e tracking checks): the last model published to the presenter.
    window.__mlTrackingModel = { ...model, tracking: { ...model.tracking, feed: model.tracking.feed && { ...model.tracking.feed, source: model.tracking.feed.source.tagName } } };
    screen.update(model); ob?.setCanNext(trackingReady());
  };
  const off = onTracking(sync); sync();
  const toTpose = () => { if (!trackingReady()) return; st.input = 'webcam'; nav.go('tpose', {}); };
  if (!ctx.sharedBars) ob = buildOnboardingNav(ctx, { step: 'camera', canNext: trackingReady(), onBack: () => nav.back(), onNext: toTpose });
  // Demo fixtures for the review: restart the load (known / indeterminate progress), make it fail, toggle framing.
  const reload = (config) => { resetTracking({ failAttempts: 0, ...config }); startTrackingLoad(); };
  demoAction({ kit: ctx.kit, name: 'tracking-reload', label: 'Body tracking: load again', onSelect: () => reload({ progress: 'known' }) });
  demoAction({ kit: ctx.kit, name: 'tracking-indeterminate', label: 'Body tracking: load without a known size', onSelect: () => reload({ progress: 'indeterminate' }) });
  demoAction({ kit: ctx.kit, name: 'tracking-fail', label: 'Body tracking: fail the load', onSelect: () => reload({ progress: 'known', failAttempts: 1 }) });
  demoAction({ kit: ctx.kit, name: 'tracking-framing', label: () => `Body tracking: ${tracking.inFrame ? 'in frame' : 'too close'}`, onSelect: () => setTrackingInFrame(!tracking.inFrame) });
  return [...screen.parts, ...(ob?.parts ?? [])];
}
// VR setup body: the kit's shared Setup presenter (view 'vr'); the host owns XR entry and the shell.
function setupVr(ctx) {
  const { kit, nav, menu, params } = ctx;
  const screen = mountScreen(ctx, createSetupScreen, { model: { view: 'vr', title: 'VR setup', busy: false, disabled: false,
    subtitle: menu.xr.active ? 'You are in VR. Choose Next to calibrate.' : 'Put on your headset and press Enter VR.',
    entry: menu.xr.active ? null : { label: 'Enter VR', detail: menu.xr.available ? 'Start your headset session' : 'Connect a headset to continue', available: true, disabled: false } },
  actions: { enterVr: () => (menu.xr.available ? menu.xr.enter().catch(() => {}) : nav.go('tpose')) } });
  if (!menu.xr.active) demoAction({ kit, name: 'setup-vr-calibrate', label: 'Continue to calibration', onSelect: () => nav.go('tpose') });
  const ob = ctx.sharedBars ? null : buildOnboardingNav(ctx, { step: firstRunOnly(params) ? 'camera' : null, canNext: menu.xr.active, onBack: () => nav.back(), onNext: () => nav.go('tpose') });
  return [...screen.parts, ...(ob?.parts ?? [])];
}
const setupVrScreen = { build: setupVr, strip: false, onboarding: firstRunOnly, onXr: ({ nav, menu }) => { if (menu.xr.active) nav.go('tpose', {}); } };

/** T-pose calibration: the shared calibration centre panel (also Settings > Recalibrate).
 * First run: host lock → Next enabled → Home; celebration is visual only. The preshell is camera + calibration
 * only (Derrick Dec 7 12:22); Birthday, Country and Multiplayer belong to Create Account.
 * Re-entry (params.then from Settings/pause): lock → celebration → back to its owner. */
export function tpose(ctx) {
  const { nav, state: st, params } = ctx;
  const firstRun = firstRunOnly(params);
  let ob = null;
  const current = () => nav.current === 'tpose' && nav.params === params;
  // Actual host completion enables Continue; the visual burst is never a permission gate.
  // Lowering the arms/releasing either control cannot revoke the completed result.
  const back = () => firstRun ? nav.go('setup') : nav.go(params.then, params.thenParams ?? {});
  const calibration = mockCalibrationPanel(ctx, { title: 'Calibrate', onLock: () => {
    if (!current()) return;
    st.calibrated = true; ob?.setCanNext(true);
  }, onCelebrated: () => {
    if (current() && !firstRun) back();
  } });
  if (!ctx.sharedBars) ob = buildOnboardingNav(ctx, { step: firstRun ? 'calibrate' : null, canNext: false, onBack: back,
    onNext: () => { if (current() && st.calibrated) firstRun ? nav.home() : back(); }, nextLabel: firstRun ? 'Next' : null });
  return [...calibration.parts, ...(ob?.parts ?? [])];
}

const previews = new Map();
export function previewImg(themeId, onload) {
  const t = { 'frutiger-aqua': 1, 'frutiger-aero': 1, 'winter-holidays': 1, 'new-years': 1 }[themeId] ? themeId : 'frutiger-aqua';
  if (previews.has(t)) return previews.get(t).complete ? previews.get(t) : null;
  const img = new Image(); img.src = `./previews/${t}.jpg`; img.onload = () => onload?.(); previews.set(t, img);
  return null;
}

// ---------------------------------------------------------------------------------------------
// 4-5. Gameplay, pause, results (gameplay.js owns the stand-in highway and the panels)
// ---------------------------------------------------------------------------------------------
function setupMouse(ctx) {
  const { nav, state: st } = ctx;
  const screen = mountScreen(ctx, createSetupScreen, {
    model: { view: 'mouse', title: 'Mouse', subtitle: null, busy: false, disabled: false }, actions: {},
  });
  const ob = buildOnboardingNav(ctx, { step: 'mouse', canNext: true, onBack: () => nav.back(), onNext: () => {
    if (nav.current !== 'setup-mouse') return;
    try { localStorage.setItem(INPUT_MODE_KEY, 'mouse'); } catch { /* Session only. */ }
    st.input = 'mouse'; st.calibrated = false;
    resetTracking();
    nav.home();
  } });
  return [...screen.parts, ...ob.parts];
}

export const screens = {
  'setup-mouse': { build: setupMouse, strip: false, onboarding: true, back: () => ['setup', {}] },
  setup: { build: setup, strip: false, onboarding: true },
  'setup-webcam': { build: setupWebcam, strip: false, onboarding: firstRunOnly, back: (p) => [p.from ?? 'setup', p.fromParams ?? {}] },
  'setup-vr': { ...setupVrScreen, back: () => ['setup', {}] },
  'setup-tracking': { build: setupTracking, strip: false, onboarding: true, back: () => ['setup', {}] },
  tpose: { build: tpose, strip: false, onboarding: firstRunOnly, back: (p) => p.then ? [p.then, p.thenParams ?? {}] : state.input === 'vr' ? ['setup-vr', {}] : ['setup-tracking', {}] },
  ...gameplay.screens,
  ...accountScreens,
  ...weeklyGoalScreens,
  ...socialSettingsScreens,
  ...homeV2Screens,
};
