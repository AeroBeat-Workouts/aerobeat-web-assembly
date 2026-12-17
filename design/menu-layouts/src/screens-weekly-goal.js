// Shared by account creation, Settings and the Home goal summary.
// The body is the kit's shared Weekly Goal presenter (@aerobeat/web-ui/screens createWeeklyGoalScreen); this host
// owns the unsaved draft (nav.params.days), the saved goal (weeklyGoalState) and routing.
import { createWeeklyGoalScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { state } from './data.js';
import { homeV2State } from './screens-home-v2.js';

export const weeklyGoalState = { days: 3 };
const validDays = value => Number.isInteger(value) && value >= 1 && value <= 7;
const backTarget = (params = {}) => [params.from || 'home-v2', params.fromParams || { panel: 'home' }];

/**
 * Params: from/fromParams = explicit Back destination; edit commits each choice immediately.
 * next/nextParams = onboarding destination after Continue (defaults to the Back destination).
 * days keeps the current selection across redraws; only onboarding has an unsaved draft.
 */
function buildWeeklyGoal(ctx) {
  const { nav, params = {} } = ctx;
  if (!validDays(params.days)) params.days = validDays(weeklyGoalState.days) ? weeklyGoalState.days : 3;
  // In Settings the day itself commits the preference. Only onboarding needs Continue.
  const model = () => ({ selectedDays: params.days, completedDays: state.account === 'guest' ? 0 : homeV2State.completedDays,
    disabled: false, saveDisabled: false, saveLabel: params.edit ? null : 'Continue',
    showBack: !ctx.sharedBars, backDisabled: false });
  const screen = mountScreen(ctx, createWeeklyGoalScreen, { model: model(), actions: {
    chooseDays(days) {
      if (!validDays(days)) return;
      params.days = days;
      if (params.edit) weeklyGoalState.days = days;
      screen.update(model());
    },
    save(days) {
      if (!validDays(days)) return;
      weeklyGoalState.days = days;
      const [route, routeParams] = backTarget(params);
      nav.go(params.next || route, params.nextParams || routeParams);
    },
    back() { nav.go(...backTarget(params)); },
  } });
  return screen.parts;
}

export const weeklyGoalScreens = {
  'weekly-goal': { build: buildWeeklyGoal, back: backTarget },
};
