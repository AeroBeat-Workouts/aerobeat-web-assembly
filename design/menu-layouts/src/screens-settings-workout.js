// Current shared Settings review body. No persistence, entitlement API or gameplay binding.
// Parent registers workoutSettingsScreens.
import { nkPage, withoutPage } from './settings-page.js';
import { state, isPaid } from './data.js';
import { demoAction } from './demo-picker.js';

/** Page-load-local desired preferences. Stop unlocks; it never resets these values.
 * `knees` is the legacy modifier name: its effect is now an overhead two-hand grab.
 * Learned preferences are illustrative local values, not real athlete history.
 * Effective getters never rewrite desired values on a Free downgrade or in Boxing.
 */
export const workoutSettingsState = {
  phase: 'ready', // ready | calibration | play | pause | stopped
  seated: false,
  oneHanded: 'off', // off | left | right (the selected wrist)
  noObstacles: false,
  noBombs: false,
  knees: true,
  // Mirror and Playback Speed are Playlist preview modifiers (Derrick Dec 9 08:55), stored in state.prefs.modifiers.
  mode: 'flow',
  difficulty: 'auto', // auto | 1..5
  learned: { mode: 'flow', difficulty: 3 },
  get locked() { return ['calibration', 'play', 'pause'].includes(this.phase); },
  get effective() {
    const paid = isPaid();
    const mode = paid ? this.mode : 'flow';
    const out = {
      mode, difficulty: paid ? this.difficulty : 'auto',
      seated: this.seated, oneHanded: this.oneHanded,
      noObstacles: this.noObstacles,
      knees: mode === 'boxing' && this.knees,
    };
    // Boxing has no bomb modifier; retain the desired value without applying it.
    if (mode === 'flow') out.noBombs = this.noBombs;
    return out;
  },
};

const backTarget = (p = {}) => p.id ? ['home-v2-preview', withoutPage(p)] : ['home-v2', { panel: 'settings' }];
// Common kit page (settings-page.js) at the VR legibility tokens: three tabs (Workout · Comfort · Summary), one
// row per option group with its choices; whole rows page behind the kit chevrons where a tab is too tall.
// Keys are unchanged: info rows next-options-<group>-info, choices next-options-<choice>.
function choice(name, label, action, { selected = false, reason = '', pro = false, showReason = true } = {}) {
  return { name: 'next-options-' + name, label, disabled: Boolean(reason), accent: selected,
    // A native crown icon, without kit.locked's unrelated Premium/Upgrade modal.
    icon: pro ? 'crown' : undefined, sub: showReason && reason ? reason : undefined,
    onSelect: () => { if (!reason) action(); } };
}
function options(ctx) {
  const { kit, nav, params = {} } = ctx;
  const s = workoutSettingsState, e = s.effective, paid = isPaid();
  const rerender = () => nav.go('settings-workout', { ...nav.params });
  const change = (mutate) => { if (s.locked) return; mutate(); rerender(); };
  const lock = s.locked ? 'Stop to change' : '';
  const proReason = lock || (!paid ? 'Pro required' : '');

  [['ready', 'Ready to start'], ['calibration', 'Calibrating'], ['play', 'Workout running'],
    ['pause', 'Workout paused'], ['stopped', 'Workout stopped']].forEach(([phase, label]) => {
    demoAction({ kit, name: 'next-options-phase-' + phase, group: 'Workout state', label: 'Options · ' + label,
      onSelect: () => { s.phase = phase; rerender(); } });
  });
  demoAction({ kit, name: 'next-options-mock-stop', label: 'Options · Stop workout',
    onSelect: () => { s.phase = 'stopped'; rerender(); } });
  demoAction({ kit, name: 'next-options-mock-account', label: paid ? 'Options · Switch to Free Athlete' : 'Options · Switch to Pro Athlete',
    onSelect: () => { state.account = paid ? 'free' : 'premium'; state.chrome?.rebuild(); rerender(); } });

  // One-handed still cannot combine with Mirror, which now lives in the Playlist preview modifiers (no auto switching).
  const mirrorOn = Boolean(state.prefs.modifiers?.mirror);
  const kneeReason = lock || (e.mode !== 'boxing' ? 'Boxing only' : '');
  const workout = [
    { key: 'next-options-mode-info', title: 'Workout mode',
      detail: [!paid && s.mode === 'boxing' ? 'Free uses Flow; saved Boxing preference is retained.' : 'Flow is Free. Boxing is Pro.'],
      choices: [choice('mode-flow', 'Flow · Free', () => change(() => { s.mode = 'flow'; }), { selected: e.mode === 'flow', reason: lock }),
        choice('mode-boxing', 'Boxing · Pro', () => change(() => { if (isPaid()) s.mode = 'boxing'; }), { selected: e.mode === 'boxing', reason: proReason, pro: true })] },
    { key: 'next-options-difficulty-info', title: 'Difficulty',
      detail: ['Automatic is Free. Fixed levels 1–5 are Pro.',
        proReason ? `Fixed 1–5: ${proReason}. Saved: ${s.difficulty === 'auto' ? 'Automatic' : 'level ' + s.difficulty}.` : 'Automatic follows your usual difficulty.'],
      choices: [choice('difficulty-auto', 'Automatic · Free', () => change(() => { s.difficulty = 'auto'; }), { selected: e.difficulty === 'auto', reason: lock }),
        // Reasons sit in the row text: too narrow to fit beneath each digit.
        ...[1, 2, 3, 4, 5].map(level => choice('difficulty-' + level, String(level), () => change(() => { if (isPaid()) s.difficulty = level; }),
          { selected: e.difficulty === level, reason: proReason, showReason: false }))] },
  ];
  const comfort = [
    { key: 'next-options-seated-info', title: 'Seated & overhead grabs · Free',
      detail: ['Former knee strikes → overhead two-hand grabs.', 'Overhead grabs are available seated or standing.'],
      choices: [choice('seated', `Seated · ${s.seated ? 'On' : 'Off'}`, () => change(() => { s.seated = !s.seated; }), { selected: s.seated, reason: lock }),
        choice('knees', `Overhead grabs · ${e.knees ? 'On' : 'Off'}`, () => change(() => { s.knees = !s.knees; }), { selected: e.knees, reason: kneeReason })] },
    { key: 'next-options-one-handed-info', title: 'One-handed · Free',
      detail: [mirrorOn ? 'Turn Mirror off in the Playlist preview first; no automatic switching.' : 'All hand targets use your selected wrist.'],
      choices: ['off', 'left', 'right'].map(wrist => choice('one-handed-' + wrist, wrist === 'off' ? 'Off' : `${wrist === 'left' ? 'Left' : 'Right'} wrist`,
        () => change(() => { if (wrist !== 'off' && mirrorOn) return; s.oneHanded = wrist; }),
        { selected: s.oneHanded === wrist, reason: lock || (wrist !== 'off' && mirrorOn ? 'Saved Mirror is on' : '') })) },
    { key: 'next-options-obstacles-info', title: 'No Obstacles · Free',
      detail: [e.mode === 'flow' ? 'Removes Flow walls.' : 'Removes Boxing squat / weave obstacles.'],
      choices: [choice('no-obstacles', s.noObstacles ? 'On' : 'Off', () => change(() => { s.noObstacles = !s.noObstacles; }), { selected: s.noObstacles, reason: lock })] },
    { key: 'next-options-bombs-info', title: 'No Bombs · Free',
      detail: [e.mode === 'flow' ? 'Removes Flow bombs.' : `Flow only. Saved choice: ${s.noBombs ? 'On' : 'Off'}; not applied here.`],
      choices: [choice('no-bombs', e.mode === 'flow' ? (s.noBombs ? 'On' : 'Off') : 'Not applicable',
        () => change(() => { if (s.effective.mode === 'flow') s.noBombs = !s.noBombs; }),
        { selected: e.mode === 'flow' && s.noBombs, reason: e.mode !== 'flow' ? 'Flow only · not a Pro lock' : lock })] },
  ];
  const summary = [
    { key: 'next-options-preferences', title: `This workout: ${e.mode === 'flow' ? 'Flow' : 'Boxing'} · ${e.difficulty === 'auto' ? 'Automatic' : 'Fixed ' + e.difficulty}`,
      detail: [`Your usual workout: ${s.learned.mode === 'flow' ? 'Flow' : 'Boxing'} · level ${s.learned.difficulty}.`,
        `Saved: ${s.mode === 'flow' ? 'Flow' : 'Boxing'} · ${s.difficulty === 'auto' ? 'Automatic' : 'Fixed ' + s.difficulty}.`,
        { text: s.locked ? 'Stop your workout to change options. Your preferences are kept.' : 'Ready to change. Your preferences are kept after stopping.', color: 'text' }] },
    { key: 'next-options-free-note', title: 'Free Athlete',
      detail: ['Flow / Automatic.', 'Misses already let you continue. Upper-body tracking only; no knee tracking.'] },
  ];
  const tabs = [{ key: 'workout', label: 'Workout' }, { key: 'comfort', label: 'Comfort' }, { key: 'summary', label: 'Summary' }];
  const tab = tabs.some(t => t.key === params.nkTab) ? params.nkTab : 'workout';
  const [route, backParams] = backTarget(params);
  return nkPage(ctx, { prefix: 'settings-workout', title: 'Workout options', tabs, tab,
    rows: tab === 'comfort' ? comfort : tab === 'summary' ? summary : workout,
    back: { sub: params.id ? 'Preview' : 'Home', onSelect: () => nav.go(route, backParams) } }).parts;
}

export const workoutSettingsScreens = {
  'settings-workout': { build: options, back: backTarget },
};
