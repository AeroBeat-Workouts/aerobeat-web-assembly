// Shared by account creation, Settings and the Home goal summary.
import { C, SOFT, T, glyph } from '@aerobeat/web-ui/menu-kit';

export const weeklyGoalState = { days: 3 };
const validDays = value => Number.isInteger(value) && value >= 1 && value <= 7;
const backTarget = (params = {}) => [params.from || 'home', params.fromParams || {}];

/**
 * Params: from/fromParams = explicit Back destination; edit = Save rather than Continue;
 * next/nextParams = destination after committing (defaults to the Back destination).
 * days is the unsaved selection, kept in nav.params across a redraw, never a separate store.
 */
function buildWeeklyGoal({ kit, nav, params = {} }) {
  if (!validDays(params.days)) params.days = validDays(weeklyGoalState.days) ? weeklyGoalState.days : 3;
  const out = [], choices = [];
  const summary = kit.add({ kind: 'panel', name: 'weekly-goal-summary', x: 800, y: 300, w: 960, h: 220, depth: 1.8,
    draw: (g, W) => {
      T(g, `Weekly goal: ${params.days} of 7 days`, W / 2, 82, { size: 42, align: 'center', max: W - 80 });
      T(g, 'Make time for a little more movement.', W / 2, 132, { size: 24, weight: 400, color: SOFT, align: 'center', max: W - 80 });
      T(g, 'Choose how many days you want to work out each week.', W / 2, 173, { size: 21, weight: 400, color: SOFT, align: 'center', max: W - 80 });
    } });
  out.push(summary);
  for (let days = 1; days <= 7; days++) {
    const choice = kit.add({ kind: 'pill', name: `weekly-goal-${days}`, x: 380 + (days - 1) * 140, y: 510,
      w: 116, h: 126, depth: 1.75, accent: params.days === days,
      onSelect: () => {
        params.days = days;
        summary.redraw();
        for (let i = 0; i < choices.length; i++) choices[i].set({ accent: i + 1 === days });
      },
      draw: (g, W, H) => {
        T(g, String(days), W / 2, 54, { size: 38, align: 'center', max: W - 24 });
        T(g, days === 1 ? 'day' : 'days', W / 2, 81, { size: 18, weight: 400, color: SOFT, align: 'center', max: W - 24 });
        if (params.days === days) glyph(g, 'check', W / 2, H - 23, 9, C.ink);
      } });
    choices.push(choice); out.push(choice);
  }
  out.push(kit.add({ kind: 'panel', name: 'weekly-goal-note', x: 800, y: 660, w: 720, h: 64, depth: 1.8,
    draw: (g, W) => T(g, 'Your pace. You can change your goal in Settings.', W / 2, 40,
      { size: 21, weight: 400, color: SOFT, align: 'center', max: W - 48 }) }),
  kit.add({ kind: 'pill', corner: true, name: 'weekly-goal-back', x: 300, y: 830, w: 320, h: 120,
    label: 'Back', icon: 'back', onSelect: () => nav.go(...backTarget(params)) }),
  kit.add({ kind: 'pill', corner: true, name: 'weekly-goal-save', x: 1300, y: 830, w: 340, h: 120,
    label: params.edit ? 'Save' : 'Continue', icon: params.edit ? 'check' : 'next', accent: true,
    onSelect: () => {
      weeklyGoalState.days = params.days;
      const [route, routeParams] = backTarget(params);
      nav.go(params.next || route, params.nextParams || routeParams);
    } }));
  return out;
}

export const weeklyGoalScreens = {
  'weekly-goal': { build: buildWeeklyGoal, back: backTarget },
};
