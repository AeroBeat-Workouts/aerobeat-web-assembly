import { createAudioScreen, createSettingsAchievementsScreen, createCalibrationScreen, createCameraMenuControlsScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { state } from './data.js';
import { mockCalibrationPanel, CALIBRATION_VR_COPY } from './mock-calibration.js';
import { homeV2State } from './screens-home-v2.js';
import { buildOnboardingNav } from './onboarding-nav.js';

// Audio and Achievements bodies are the kit's shared presenters (@aerobeat/web-ui/screens); this host supplies
// review-local display truth and applies the named intents to state.audio (0..10, clamped here, never in the kit).
const audioChannel = value => ({ value, ready: true, previousDisabled: value <= 0, nextDisabled: value >= 10 });
const audioModel = () => ({ music: audioChannel(state.audio.music), sfx: audioChannel(state.audio.sfx), disabled: false });
function audio(ctx) {
  homeV2State.panel = 'settings';
  const screen = mountScreen(ctx, createAudioScreen, { model: audioModel(), actions: {
    adjustVolume(channel, delta) {
      state.audio[channel] = Math.max(0, Math.min(10, state.audio[channel] + delta));
      screen.update(audioModel());
    },
  } });
  return screen.parts;
}
// Settings > Camera Menu Controls: the kit's shared single-choice body. The host owns the default (Two-Hand Hold), the
// stored choice (state.prefs.cameraControls) and the copy; a choice is stored first, then the body redraws from it.
const CAMERA_CONTROLS = [
  { id: 'mouse-only', label: 'Mouse Only', description: 'Use the mouse for menus. Camera tracking stays on for workouts.', enabled: true },
  { id: 'two-hand-hold', label: 'Two-Hand Hold', description: 'Hold both hands on a target to select.', enabled: true },
  { id: 'point-swipe', label: 'Point & Swipe', description: 'Point with either hand, then swipe down to select.', enabled: true },
  { id: 'one-hand-hold', label: 'One-Hand Hold', description: 'Hold one hand a little longer to select.', enabled: true },
  { id: 'wrist-confirm-left', label: 'Wrist + Confirm (Left)', description: 'Hold your left wrist on a target, then move your right wrist to Confirm.', enabled: true },
  { id: 'wrist-confirm-right', label: 'Wrist + Confirm (Right)', description: 'Hold your right wrist on a target, then move your left wrist to Confirm.', enabled: true },
];
const cameraControlsModel = () => ({ title: 'Camera Menu Controls', subtitle: null, value: state.prefs.cameraControls ?? 'two-hand-hold',
  enabled: true, options: CAMERA_CONTROLS, error: null });
function cameraControls(ctx) {
  homeV2State.panel = 'settings';
  const screen = mountScreen(ctx, createCameraMenuControlsScreen, { model: cameraControlsModel(), actions: {
    setCameraControls(id) {
      state.prefs.cameraControls = id;
      ctx.menu.app.fire('camera-controls:change');
      screen.update(cameraControlsModel());
    },
  } });
  return screen.parts;
}
// Recalibrate uses the existing preshell body/Back shell in the current mode (C4/Derrick Dec 11).
// Home bars are hidden while calibrating; Back and completion return to the actual caller.
// Without a usable input, retain the shared Input settings / Enter VR capability notice.
const calibrationOwner = (p = {}) => [p.then ?? p.from ?? 'home-v2', p.thenParams ?? p.fromParams ?? { panel: 'settings' }];
function calibrate(ctx) {
  const { nav, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const input = state.input, ownerParams = nav.params;
  const leave = () => nav.go(...calibrationOwner(params));
  const withBack = parts => [...parts, ...buildOnboardingNav(ctx, { step: null, nextLabel: null, onBack: leave }).parts];
  const subtitle = input === 'vr' ? CALIBRATION_VR_COPY : input === 'webcam' ? '' : 'Choose your input before calibrating.';
  const notice = (text, noticeAction) => ({ view: 'notice', title: 'Recalibrate', subtitle, notice: text, status: null, progress: null, locked: null,
    noticeAction, busy: false, disabled: false });
  if (!['vr', 'webcam'].includes(input)) {
    return withBack(mountScreen(ctx, createCalibrationScreen, { model: notice(null, { kind: 'inputSettings', label: 'Choose input', available: true, disabled: false }),
      actions: { inputSettings: () => nav.go('setup') } }).parts);
  }
  if (input === 'vr' && !menu.xr.active) {
    const enter = menu.xr.available ? { kind: 'enterVr', label: 'Enter VR', available: true, disabled: false } : null;
    const screen = mountScreen(ctx, createCalibrationScreen, {
      model: notice(menu.xr.available ? 'Enter VR to calibrate in your headset.' : 'Connect your headset to calibrate in VR.', enter),
      actions: { enterVr: () => menu.xr.enter().catch(() => screen.update(notice('VR could not start. Check your headset and try again.', enter))) } });
    return withBack(screen.parts);
  }
  // Opening this page never changes selected input or requests microphone/camera access.
  const current = () => nav.current === 'home-v2-calibration' && nav.params === ownerParams;
  const calibration = mockCalibrationPanel({ ...ctx, params }, { title: 'Recalibrate', subtitle, onLock: () => {
    if (current()) state.calibrated = true;
  }, onCelebrated: () => {
    // Hold the completed result for a beat, then return to this caller rather than a fixed Settings page.
    if (current()) setTimeout(() => { if (current() && calibration.ring.done) leave(); }, 1000);
  } });
  return withBack(calibration.parts);
}
const ACHIEVEMENTS = [
  // Review fixture truth: First Steps is earned; Aero is not yet (only earned === true paints the check).
  { id: 'first-steps', title: 'First Steps', detail: 'Complete your first workout.', earned: true },
  { id: 'aero', title: 'Aero', detail: 'Complete five workouts.', earned: false },
];
function achievements(ctx) {
  const { params } = ctx;
  homeV2State.panel = 'settings';
  // A friend link highlights a row without changing the SDK's Earned and Unearned groups.
  const achievements = ACHIEVEMENTS.map(a => {
    const selected = params.achievementId === a.id;
    return { ...a, earned: state.account !== 'guest' && a.earned, selected, animate: selected && Boolean(params.animateAchievement) };
  });
  return mountScreen(ctx, createSettingsAchievementsScreen, { model: { achievements }, actions: {} }).parts;
}
const back = () => ['home-v2', { panel: 'settings' }];
export const homeV2UtilityScreens = {
  'home-v2-audio': { build: audio, back },
  'home-v2-camera-controls': { build: cameraControls, back },
  'home-v2-achievements': { build: achievements, back: p => [p.from ?? 'home-v2', p.fromParams ?? { panel: 'settings' }] },
  'home-v2-calibration': { build: calibrate, back: calibrationOwner, onboarding: true, onXr: ({ nav }) => nav.refresh() },
};
