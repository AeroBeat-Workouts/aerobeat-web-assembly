// Onboarding Back/Next bar (Derrick/C4 Dec 6 00:30–00:47, review 09:13). The shared kit's
// buildOnboarding owns the legible paint since producer 874b7e8: outline Back, primary Next
// (dimmed CTA when disabled, label ink >= 3:1), BODY labels and the phone "Step n of N · Label"
// tracker. Review policy kept here: a step with no Back action omits Back and its target
// (kit hideBack) instead of the kit's default disabled placeholder.
import { buildOnboarding } from '@aerobeat/web-ui/menu-kit';

/** Same contract as the kit's buildOnboarding; Back is omitted when there is no onBack. */
export function buildOnboardingNav(ctx, options = {}) {
  return buildOnboarding(ctx, { hideBack: !options.onBack, ...options });
}
