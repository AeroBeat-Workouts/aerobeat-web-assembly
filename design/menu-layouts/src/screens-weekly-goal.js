// Shared by account creation, Settings and the Home goal summary.
// Common UI kit page (Derrick Dec 6 16:46): one band-filling Settings card (screens-multiplayer page kit),
// palette-token day choices (>= 75 px targets, 25 px apart) and kit buttons instead of glass pills.
import { T, rr, palette, glyph, isNarrow, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, TARGET_MIN, TARGET_GAP } from './tokens.js';
import { page, pageWidth, pageButton, PAGE, ACTION_Y, textWidth } from './screens-multiplayer.js';

export const weeklyGoalState = { days: 3 };
const validDays = value => Number.isInteger(value) && value >= 1 && value <= 7;
const backTarget = (params = {}) => [params.from || 'home', params.fromParams || {}];

/**
 * Params: from/fromParams = explicit Back destination; edit = Save rather than Continue;
 * next/nextParams = destination after committing (defaults to the Back destination).
 * days is the unsaved selection, kept in nav.params across a redraw, never a separate store.
 */
function buildWeeklyGoal(ctx) {
  const { kit, nav, menu, params = {} } = ctx;
  if (!validDays(params.days)) params.days = validDays(weeklyGoalState.days) ? weeklyGoalState.days : 3;
  const narrow = isNarrow(menu);
  const p = page(ctx, 'weekly-goal-panel', { w: pageWidth(menu, PAGE.card), title: 'Weekly goal',
    subtitle: 'Choose how many days to work out each week. You can change it in Settings.' });
  const { left, inner, contentTop } = p.page;
  const summaryText = () => `${params.days} of 7 days`;
  const summary = kit.add({ kind: 'plate', noMat: true, name: 'weekly-goal-summary', x: 800, y: contentTop + 24 + 30, w: inner, h: 60, depth: 1.72,
    draw: (g, W, H) => {
      let size = H3; while (size > TEXT_MIN && textWidth(summaryText(), size) > W - 24) size--;
      T(g, summaryText(), W / 2, H / 2 + size * 0.36, { size, align: 'center', color: palette.highlight, max: W - 24 });
    } });
  const out = [p, summary], choices = [];
  // Wide: one row of seven. Phones: 4 + 3, so each choice keeps >= 75 px with 25 px gaps.
  const perRow = narrow ? 4 : 7, cw = (inner - TARGET_GAP * (perRow - 1)) / perRow, ch = narrow ? 90 : 110;
  const rowTop = contentTop + 24 + 60 + TARGET_GAP;
  for (let days = 1; days <= 7; days++) {
    const i = days - 1, r = Math.floor(i / perRow), c = i % perRow, inRow = Math.min(perRow, 7 - r * perRow);
    const x = 800 + (c - (inRow - 1) / 2) * (cw + TARGET_GAP);
    const choice = kit.add({ kind: 'plate', noMat: true, name: `weekly-goal-${days}`, x, y: rowTop + ch / 2 + r * (ch + TARGET_GAP),
      w: Math.max(TARGET_MIN, cw), h: ch, depth: 1.7, accent: params.days === days,
      onSelect: () => {
        params.days = days;
        summary.redraw();
        for (let k = 0; k < choices.length; k++) choices[k].set({ accent: k + 1 === days });
      },
      draw: (g, W, H) => {
        const on = params.days === days;
        rr(g, 0, 0, W, H, 16); g.fillStyle = on ? palette.selectedFill : palette.rowFill; g.fill();
        if (on) { rr(g, 1.5, 1.5, W - 3, H - 3, 15); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(3); g.stroke(); }
        T(g, String(days), W / 2, H / 2 + (on ? -2 : 6), { size: BODY, align: 'center', color: on ? palette.highlight : palette.text, max: W - 12 });
        if (on) glyph(g, 'check', W / 2, H - 18, 8, palette.highlight);
        else T(g, days === 1 ? 'day' : 'days', W / 2, H - 14, { size: TEXT_MIN, weight: 400, align: 'center', color: palette.mutedText, max: W - 8 });
      } });
    choices.push(choice); out.push(choice);
  }
  const save = () => {
    weeklyGoalState.days = params.days;
    const [route, routeParams] = backTarget(params);
    nav.go(params.next || route, params.nextParams || routeParams);
  };
  const saveLabel = params.edit ? 'Save' : 'Continue';
  // Home v2: the shared bars are Back. Retained reviews keep a kit Back beside Save.
  if (ctx.sharedBars) out.push(pageButton(ctx, 'weekly-goal-save', saveLabel, 800, ACTION_Y, Math.min(inner, 400), save, { primary: true }));
  else {
    const w = Math.min(400, (inner - TARGET_GAP) / 2);
    out.push(pageButton(ctx, 'weekly-goal-back', 'Back', left + w / 2, ACTION_Y, w, () => nav.go(...backTarget(params))),
      pageButton(ctx, 'weekly-goal-save', saveLabel, left + inner - w / 2, ACTION_Y, w, save, { primary: true }));
  }
  return out;
}

export const weeklyGoalScreens = {
  'weekly-goal': { build: buildWeeklyGoal, back: backTarget },
};
