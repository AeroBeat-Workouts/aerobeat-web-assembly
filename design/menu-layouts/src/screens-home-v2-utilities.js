import { C, T, rr, part, onboardingPanel, onboardingGeometry, palette, homeV2Chevron, disableTarget, isNarrow, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H2, H3, TARGET_MIN, TARGET_GAP } from './tokens.js';
import { state } from './data.js';
import { mockCalibrationPanel, CALIBRATION_VR_COPY } from './mock-calibration.js';
import { homeV2State } from './screens-home-v2.js';
import { page, pageButton, pageWidth, PAGE, wrap, textWidth, BAND } from './screens-multiplayer.js';

// Centre-frame pages (VR legibility, Derrick/C4 Dec 6 00:30–00:47): one v2Centre card panel in
// the shared band (760 wide, 600 on phones), title H2, body tokens, 75 px targets with 25 px gaps.
const PAD = PAGE.pad;
function disable(menu, it, value) { disableTarget(menu, it, value); it.redraw(); }
function audio(ctx) {
  const { kit, menu } = ctx;
  homeV2State.panel = 'settings';
  const ROW_H = 125, PITCH = ROW_H + TARGET_GAP, rows = [['music', 'Music'], ['sfx', 'Sound Effects']];
  const p = page(ctx, 'v2-audio-panel', { title: 'Audio', subtitle: 'Set your music and sound effects volume.', w: pageWidth(menu, PAGE.card),
    draw: (g, W, H, info) => rows.forEach(([, label], i) => {
      const top = info.contentTop - BAND.top + 16 + i * PITCH;
      rr(g, PAD, top, W - PAD * 2, ROW_H, 16); g.fillStyle = palette.rowFill; g.fill();
      // Room left of the chevron/value/chevron group (300 wide); the label steps down from H3 only on phones.
      const max = W - PAD * 4 - 300 - PAD;
      let size = H3; while (size > TEXT_MIN && textWidth(label, size) > max) size--;
      T(g, label, PAD * 2, top + ROW_H / 2 + size * 0.36, { size, color: palette.text, max });
    }) });
  const { left, inner, contentTop } = p.page, right = left + inner - PAD;
  const out = [p];
  rows.forEach(([key], i) => {
    const y = contentTop + 16 + i * PITCH + ROW_H / 2;
    const nextX = right - TARGET_MIN / 2, valueX = nextX - TARGET_MIN / 2 - TARGET_GAP - 50, prevX = valueX - 50 - TARGET_GAP - TARGET_MIN / 2;
    const number = kit.add({ kind: 'plate', noMat: true, name: `v2-audio-${key}-value`, x: valueX, y, w: 100, h: TARGET_MIN, depth: 1.7,
      draw: (g, W, H) => T(g, String(state.audio[key]), W / 2, H / 2 + H2 * 0.36, { size: H2, color: palette.text, align: 'center', max: W - 12 }) });
    let previous, next;
    const update = delta => {
      state.audio[key] = Math.max(0, Math.min(10, state.audio[key] + delta));
      number.redraw();
      disable(menu, previous, state.audio[key] <= 0);
      disable(menu, next, state.audio[key] >= 10);
    };
    previous = homeV2Chevron(ctx, `v2-audio-${key}-prev`, prevX, y, 'left', state.audio[key] <= 0, () => update(-2));
    next = homeV2Chevron(ctx, `v2-audio-${key}-next`, nextX, y, 'right', state.audio[key] >= 10, () => update(2));
    out.push(number, previous, next);
  });
  return out;
}
// Settings > Recalibrate reuses the onboarding calibration centre panel (calibrationPanel):
// same Home centre frame, ring, lock celebration. Shared bars stay (it is a Settings page).
// Calibration is one-time (Derrick 16:53); after the lock celebration it returns to Settings.
function calibrate(ctx) {
  const { kit, nav, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const input = state.input, ownerParams = nav.params;
  const subtitle = input === 'vr' ? CALIBRATION_VR_COPY : input === 'webcam' ? 'Keep your head, shoulders and playing arms in view.' : 'Choose your input in Settings before calibrating.';
  const name = 'v2-calibrate-panel';
  const { w } = onboardingGeometry(menu), inner = w - 80;
  // Text block under the onboardingPanel subtitle, then one primary action below it.
  const message = (text) => kit.add({ kind: 'plate', noMat: true, name: 'v2-calibrate-vr-note', x: 800, y: 420, w: inner, h: 140, depth: 1.7, message: text,
    draw: (g, W, H, it) => {
      const lines = wrap(it.message, W, BODY, 700).slice(0, 2);
      lines.forEach((line, i) => T(g, line, W / 2, H / 2 + BODY * 0.36 + (i - (lines.length - 1) / 2) * BODY * 1.3, { size: BODY, color: palette.text, align: 'center', max: W }));
    } });
  const action = (key, label, onSelect) => pageButton(ctx, key, label, 800, 560, Math.min(inner, 420), onSelect, { primary: true });
  if (!['vr', 'webcam'].includes(input)) {
    return [onboardingPanel(kit, name, null, { title: 'Recalibrate', subtitle }), action('v2-calibrate-input', 'Input settings', () => nav.go('settings-input'))];
  }
  if (input === 'vr' && !menu.xr.active) {
    const out = [onboardingPanel(kit, name, null, { title: 'Recalibrate', subtitle })];
    const status = message(menu.xr.available ? 'Enter VR to calibrate in your headset.' : 'Connect your headset to calibrate in VR.');
    out.push(status);
    if (menu.xr.available) out.push(action('v2-calibrate-enter-vr', 'Enter VR', () => {
      menu.xr.enter().catch(() => {
        if (!status.alive || status.removing) return;
        status.message = 'VR could not start. Check your headset and try again.'; status.redraw();
      });
    }));
    return out;
  }
  // Opening this page never changes selected input or requests microphone/camera access.
  const current = () => nav.current === 'home-v2-calibration' && nav.params === ownerParams;
  const calibration = mockCalibrationPanel({ ...ctx, params }, { name, title: 'Recalibrate', subtitle, onLock: () => {
    if (current()) state.calibrated = true;
  }, onCelebrated: () => {
    // The Locked! burst has finished; hold "Calibrated" for a beat, then return to Settings.
    if (current()) setTimeout(() => { if (current() && calibration.ring.done) nav.go('home-v2', { panel: 'settings' }); }, 1000);
  } });
  return calibration.parts;
}
function achievements(ctx) {
  const { kit, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const p = page(ctx, 'v2-achievements-panel', { title: 'Achievements', subtitle: 'Milestones to celebrate along the way.', w: pageWidth(menu, PAGE.card) });
  const { inner, contentTop } = p.page, CARD_H = 150, out = [p];
  for (const [i, achievement] of [
    { id: 'first-steps', title: 'First Steps', detail: 'Complete your first workout.' },
    { id: 'aero', title: 'Aero', detail: 'Complete five workouts.' },
  ].entries()) {
    const selected = params.achievementId === achievement.id;
    // Common kit card (part → fillPanel, then the cardFill token); its glass slab carries the kit flash.
    const card = part(kit, `v2-achievement-${achievement.id}`, 800, contentTop + 24 + CARD_H / 2 + i * (CARD_H + TARGET_GAP), inner, CARD_H,
      (g, W, H) => {
        rr(g, 0, 0, W, H, 18); g.fillStyle = palette.cardFill; g.fill();
        g.beginPath(); g.arc(PAD + 34, H / 2, 34, 0, Math.PI * 2); g.fillStyle = selected ? C.sun : palette.badgeOff; g.fill();
        g.strokeStyle = C.ink; g.lineWidth = strokeWidth(4.5); g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(PAD + 18, H / 2); g.lineTo(PAD + 30, H / 2 + 13); g.lineTo(PAD + 52, H / 2 - 14); g.stroke();
        const x = PAD + 68 + PAD, max = W - x - PAD;
        T(g, achievement.title, x, 64, { size: H3, color: selected ? palette.highlight : palette.text, max });
        const size = isNarrow(menu) ? 30 : BODY;
        T(g, achievement.detail, x, 64 + 52, { size, weight: 400, color: palette.text, max });
      }, undefined, { depth: 1.72 });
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
