// Onboarding Back/Next bar (Derrick/C4 Dec 6 00:30–00:47, review 09:13). The shared kit's
// buildOnboarding owns the legible paint since producer 874b7e8: outline Back, primary Next
// (dimmed CTA when disabled, label ink >= 3:1), BODY labels and the phone "Step n of N · Label"
// tracker. Review policy kept here: a step with no Back action omits Back and its target
// (kit hideBack) instead of the kit's default disabled placeholder.
//
// Two trackers (Derrick Quest 3 review, Dec 7 12:22): the preshell is camera choice + calibration
// ONLY; Birthday, Country and Multiplayer belong to the Create Account ceremony after sign-in and
// handle. The step id picks the tracker, so every caller shows the right one.
import { buildOnboarding } from '@aerobeat/web-ui/menu-kit';

/** First launch, before Home: camera choice and calibration. */
export const PRESHELL_STEPS = Object.freeze([{ id: 'camera', label: 'Camera' }, { id: 'calibrate', label: 'Calibrate' }]);
/** Create Account ceremony, after hosted sign-up: Handle → Avatar → Birthday → Country → Multiplayer. */
export const ACCOUNT_STEPS = Object.freeze([
  { id: 'handle', label: 'Handle' }, { id: 'avatar', label: 'Avatar' }, { id: 'birthday', label: 'Birthday' },
  { id: 'country', label: 'Country' }, { id: 'multiplayer', label: 'Multiplayer' },
]);
/** The tracker for a step. A child signup ends with its own last step (Parent) in place of Multiplayer. */
export function trackerSteps(step, steps) {
  if (step === 'mouse') return [{ id: 'camera', label: 'Input' }, { id: 'mouse', label: 'Mouse' }];
  if (PRESHELL_STEPS.some(s => s.id === step)) return PRESHELL_STEPS;
  const last = steps?.at(-1);
  return last && last.id !== 'multiplayer' && !ACCOUNT_STEPS.some(s => s.id === last.id) ? [...ACCOUNT_STEPS.slice(0, -1), last] : ACCOUNT_STEPS;
}

/** Same contract as the kit's buildOnboarding; Back is omitted when there is no onBack. */
export function buildOnboardingNav(ctx, options = {}) {
  return buildOnboarding(ctx, { hideBack: !options.onBack, ...options, steps: trackerSteps(options.step, options.steps) });
}
