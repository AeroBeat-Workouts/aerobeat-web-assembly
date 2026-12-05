import { C, T, rr } from './kit.js';
import { state } from './data.js';
import { homeV2State, homeV2Chevron } from './screens-home-v2.js';
import { onboardingPanel, calibrationPanel } from './onboarding-shell.js';
import { palette, fillPanel } from './palette.js';

function panel(kit, name, title, subtitle, draw) {
  return kit.add({ kind: 'panel', name, x: 800, y: 525, w: 960, h: 620, depth: 1.8,
    draw: (g, W, H, it) => {
      fillPanel(g, W, H);
      T(g, title, 48, 66, { size: 32, color: palette.text, max: W - 96 });
      T(g, subtitle, 48, 106, { size: 20, weight: 400, color: palette.mutedText, max: W - 96 });
      draw?.(g, W, H, it);
    } });
}
function action(kit, name, y, label, onSelect) {
  return kit.add({ kind: 'plate', noMat: true, name, x: 800, y, w: 360, h: 66, depth: 1.69,
    draw: (g, W, H) => T(g, label, W / 2, H / 2 + 8, { size: 22, color: palette.highlight, align: 'center', max: W - 48 }), onSelect });
}
function disable(menu, it, value) {
  it.disabled = value;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = value;
  if (value && it.target) { it.target.hover = false; it.target.arm = 0; }
  it.redraw();
}
function audio(ctx) {
  const { kit, menu } = ctx;
  homeV2State.panel = 'settings';
  const out = [panel(kit, 'v2-audio-panel', 'Audio', 'Set your music and sound effects volume.', (g) => {
    T(g, 'Music', 48, 236, { size: 26, color: palette.text, max: 380 });
    T(g, 'Sound Effects', 48, 396, { size: 26, color: palette.text, max: 380 });
  })];
  for (const [key, y] of [['music', 440], ['sfx', 600]]) {
    const number = kit.add({ kind: 'plate', noMat: true, name: `v2-audio-${key}-value`, x: 1090, y, w: 88, h: 56, depth: 1.7,
      draw: (g, W, H) => T(g, String(state.audio[key]), W / 2, H / 2 + 11, { size: 32, color: palette.text, align: 'center', max: W - 24 }) });
    let previous, next;
    const update = delta => {
      state.audio[key] = Math.max(0, Math.min(10, state.audio[key] + delta));
      number.redraw();
      disable(menu, previous, state.audio[key] <= 0);
      disable(menu, next, state.audio[key] >= 10);
    };
    previous = homeV2Chevron(ctx, `v2-audio-${key}-prev`, 1012, y, 'left', state.audio[key] <= 0, () => update(-2));
    next = homeV2Chevron(ctx, `v2-audio-${key}-next`, 1168, y, 'right', state.audio[key] >= 10, () => update(2));
    out.push(number, previous, next);
  }
  return out;
}
// Settings > Recalibrate reuses the onboarding calibration centre panel (calibrationPanel):
// same Home centre frame, ring, lock celebration. Shared bars stay (it is a Settings page).
// Calibration is one-time (Derrick 16:53); after the lock celebration it returns to Settings.
function calibrate(ctx) {
  const { kit, nav, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const input = state.input, ownerParams = nav.params;
  const subtitle = input === 'vr' ? 'Hold your arms out to the sides with your controllers.' : input === 'webcam' ? 'Keep your head, shoulders and playing arms in view.' : 'Choose your input in Settings before calibrating.';
  const name = 'v2-calibrate-panel';
  if (!['vr', 'webcam'].includes(input)) {
    return [onboardingPanel(kit, name, null, { title: 'Recalibrate', subtitle }), action(kit, 'v2-calibrate-input', 525, 'Input settings', () => nav.go('settings-input'))];
  }
  if (input === 'vr' && !menu.xr.active) {
    const out = [onboardingPanel(kit, name, null, { title: 'Recalibrate', subtitle })];
    const status = kit.add({ kind: 'plate', noMat: true, name: 'v2-calibrate-vr-note', x: 800, y: 470, w: 700, h: 72, depth: 1.7,
      draw: (g, W) => T(g, menu.xr.available ? 'Enter VR to calibrate in your headset.' : 'Connect your headset to calibrate in VR.', W / 2, 42, { size: 23, weight: 400, color: palette.text, align: 'center', max: W - 48 }) });
    out.push(status);
    if (menu.xr.available) out.push(action(kit, 'v2-calibrate-enter-vr', 590, 'Enter VR', () => {
      menu.xr.enter().catch(() => {
        if (!status.alive || status.removing) return;
        status.set({ draw: (g, W) => T(g, 'VR could not start. Check your headset and try again.', W / 2, 42, { size: 22, color: palette.text, align: 'center', max: W - 48 }) });
      });
    }));
    return out;
  }
  // Opening this page never changes selected input or requests microphone/camera access.
  const calibration = calibrationPanel({ ...ctx, params }, { name, title: 'Recalibrate', subtitle, onLock: () => {
    if (nav.current !== 'home-v2-calibration' || nav.params !== ownerParams) return;
    state.calibrated = true;
    // Hold "Calibrated" for a beat after the Locked! burst, then return to Settings.
    setTimeout(() => { if (nav.current === 'home-v2-calibration' && nav.params === ownerParams) nav.go('home-v2', { panel: 'settings' }); }, 1000);
  } });
  return calibration.parts;
}
function achievements({ kit, params }) {
  homeV2State.panel = 'settings';
  const out = [panel(kit, 'v2-achievements-panel', 'Achievements', 'Milestones to celebrate along the way.')];
  for (const [i, achievement] of [
    { id: 'first-steps', title: 'First Steps', detail: 'Complete your first workout.' },
    { id: 'aero', title: 'Aero', detail: 'Complete five workouts.' },
  ].entries()) {
    const selected = params.achievementId === achievement.id;
    const card = kit.add({ kind: 'panel', name: `v2-achievement-${achievement.id}`, x: 800, y: 465 + i * 190, w: 864, h: 150, depth: 1.72,
      draw: (g, W, H) => {
        rr(g, 0, 0, W, H, 18); g.fillStyle = palette.cardFill; g.fill();
        g.beginPath(); g.arc(62, H / 2, 24, 0, Math.PI * 2); g.fillStyle = selected ? C.sun : palette.badgeOff; g.fill();
        g.strokeStyle = C.ink; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(49, H / 2); g.lineTo(58, H / 2 + 9); g.lineTo(76, H / 2 - 11); g.stroke();
        T(g, achievement.title, 112, 58, { size: 27, color: selected ? palette.highlight : palette.text, max: W - 160 });
        T(g, achievement.detail, 112, 98, { size: 21, weight: 400, color: palette.text, max: W - 160 });
      } });
    // Reuse the kit's genuine, decaying glass-flash animation on this item only.
    // This celebrates the linked milestone; it does not grant it to this account.
    if (selected && params.animateAchievement) card.flash = 1;
    out.push(card);
  }
  return out;
}
const back = () => ['home-v2', { panel: 'settings' }];
export const homeV2UtilityScreens = {
  'home-v2-audio': { build: audio, back },
  'home-v2-achievements': { build: achievements, back: p => [p.from ?? 'home-v2', p.fromParams ?? { panel: 'settings' }] },
  'home-v2-calibration': { build: calibrate, back, onXr: ({ nav }) => nav.refresh() },
};
