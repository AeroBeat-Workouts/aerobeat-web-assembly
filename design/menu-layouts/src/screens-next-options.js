// Next-release design candidate only. No persistence, entitlement API or gameplay binding.
// Parent registers nextOptionsScreens; heading's existing circular live binding is intentional.
import { T, SOFT } from './kit.js';
import { state, isPaid } from './data.js';
import { heading } from './screens.js';

/** Page-load-local desired preferences. Stop unlocks; it never resets these values.
 * `knees` is the legacy modifier name: its effect is now an overhead two-hand grab.
 * Learned preferences are illustrative local values, not real athlete history.
 * Effective getters never rewrite desired values on a Free downgrade or in Boxing.
 */
export const nextOptionsState = {
  phase: 'ready', // ready | calibration | play | pause | stopped
  seated: false,
  oneHanded: 'off', // off | left | right (the selected wrist)
  noObstacles: false,
  noBombs: false,
  knees: true,
  speed: 1,
  mirror: false,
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
      knees: mode === 'boxing' && !this.seated && this.knees,
      speed: paid ? this.speed : 1,
      mirror: paid && this.oneHanded === 'off' && this.mirror,
    };
    // Boxing has no bomb modifier; retain the desired value without applying it.
    if (mode === 'flow') out.noBombs = this.noBombs;
    return out;
  },
};

const backTarget = (p = {}) => p.id ? ['next-preview', { ...p }] : ['next-home', {}];
const panel = (kit, name, x, y, w, h, lines) => kit.add({
  kind: 'panel', name: 'next-options-' + name, x, y, w, h, depth: 1.85,
  draw: (g, W) => lines.forEach((line, i) => T(g, line, 24, 24 + i * 22,
    { size: i ? 17 : 21, weight: i ? 400 : 700, color: i ? SOFT : undefined, max: W - 48 })),
});
function choice(kit, name, x, y, w, label, action, { selected = false, reason = '', pro = false, h = 52, showReason = true } = {}) {
  return kit.add({ kind: 'pill', name: 'next-options-' + name, x, y, w, h, depth: 1.72,
    disabled: Boolean(reason), accent: selected,
    // A native crown icon, without kit.locked's unrelated Premium/Upgrade modal.
    icon: pro ? 'crown' : undefined, label, sub: showReason && reason ? reason : undefined, size: 18,
    onSelect: () => { if (!reason) action(); },
  });
}
function options({ kit, nav, params = {} }) {
  const s = nextOptionsState, e = s.effective, paid = isPaid();
  const rerender = () => nav.go('next-options', { ...params });
  const change = (mutate) => { if (s.locked) return; mutate(); rerender(); };
  const lock = s.locked ? 'Stop to change' : '';
  const proReason = lock || (!paid ? 'Pro required' : '');
  const parts = [heading(kit, 800, 70, 'Workout options', 'Design candidate · local preferences only')];

  // Explicit review fixtures, not real run controls or real entitlement changes.
  parts.push(choice(kit, 'mock-phase', 570, 153, 470, `Mock · phase: ${s.phase}`, () => {
    const phases = ['ready', 'calibration', 'play', 'pause', 'stopped'];
    s.phase = phases[(phases.indexOf(s.phase) + 1) % phases.length]; rerender();
  }));
  parts.push(choice(kit, 'mock-stop', 950, 153, 230, 'Mock · Stop', () => {
    s.phase = 'stopped'; rerender(); // Preserve all preferences, including desired No Bombs.
  }));
  parts.push(choice(kit, 'mock-account', 1270, 153, 360, `Mock · ${paid ? 'Pro' : 'Free'} account`, () => {
    state.account = paid ? 'free' : 'premium'; rerender();
  }));

  parts.push(panel(kit, 'seated-info', 440, 280, 620, 176, [
    'Seated & overhead grabs · Free',
    'Former knee strikes → overhead two-hand grabs.',
    s.seated ? 'Seated turns grabs OFF. Standing does not restore them.' : 'Upper body only. No knee tracking is needed.',
  ]));
  parts.push(choice(kit, 'seated', 290, 324, 270, `Seated · ${s.seated ? 'On' : 'Off'}`, () => change(() => {
    s.seated = !s.seated; if (s.seated) s.knees = false;
  }), { selected: s.seated, reason: lock, h: 62 }));
  const kneeReason = lock || (s.seated ? 'Off while seated' : e.mode !== 'boxing' ? 'Boxing only' : '');
  parts.push(choice(kit, 'knees', 590, 324, 280, `Overhead grabs · ${e.knees ? 'On' : 'Off'}`,
    () => change(() => { s.knees = !s.knees; }), { selected: e.knees, reason: kneeReason, h: 62 }));

  parts.push(panel(kit, 'one-handed-info', 440, 440, 620, 130, [
    'One-handed · Free',
    s.mirror ? 'Turn saved Mirror off first; no automatic switching.' : 'All hand targets use your selected wrist.',
  ]));
  ['off', 'left', 'right'].forEach((wrist, i) => parts.push(choice(kit, 'one-handed-' + wrist,
    240 + i * 200, 468, 180, wrist === 'off' ? 'Off' : `${wrist === 'left' ? 'Left' : 'Right'} wrist`,
    () => change(() => { if (wrist !== 'off' && s.mirror) return; s.oneHanded = wrist; }),
    { selected: s.oneHanded === wrist, reason: lock || (wrist !== 'off' && s.mirror ? 'Saved Mirror is on' : '') })));

  parts.push(panel(kit, 'obstacles-info', 440, 565, 620, 110, [
    'No Obstacles · Free',
    e.mode === 'flow' ? 'Removes Flow walls.' : 'Removes Boxing squat / weave obstacles.',
  ]));
  parts.push(choice(kit, 'no-obstacles', 440, 590, 250, s.noObstacles ? 'On' : 'Off',
    () => change(() => { s.noObstacles = !s.noObstacles; }), { selected: s.noObstacles, reason: lock }));

  parts.push(panel(kit, 'bombs-info', 440, 685, 620, 110, [
    'No Bombs · Free',
    e.mode === 'flow' ? 'Removes Flow bombs.' : `Flow only. Saved choice: ${s.noBombs ? 'On' : 'Off'}; not applied here.`,
  ]));
  parts.push(choice(kit, 'no-bombs', 440, 710, 290, e.mode === 'flow' ? (s.noBombs ? 'On' : 'Off') : 'Not applicable',
    () => change(() => { if (s.effective.mode === 'flow') s.noBombs = !s.noBombs; }),
    { selected: e.mode === 'flow' && s.noBombs, reason: e.mode !== 'flow' ? 'Flow only · not a Pro lock' : lock }));

  parts.push(panel(kit, 'mode-info', 1160, 250, 620, 116, [
    'Workout mode', !paid && s.mode === 'boxing' ? 'Free uses Flow; saved Boxing preference is retained.' : 'Flow is Free. Boxing is Pro.',
  ]));
  parts.push(choice(kit, 'mode-flow', 1010, 276, 270, 'Flow · Free',
    () => change(() => { s.mode = 'flow'; }), { selected: e.mode === 'flow', reason: lock }));
  parts.push(choice(kit, 'mode-boxing', 1310, 276, 270, 'Boxing · Pro',
    () => change(() => { if (isPaid()) s.mode = 'boxing'; }), { selected: e.mode === 'boxing', reason: proReason, pro: true }));

  parts.push(panel(kit, 'difficulty-info', 1160, 391, 620, 150, [
    'Difficulty', 'Automatic is Free. Fixed levels 1–5 are Pro.',
    proReason ? `Fixed 1–5: ${proReason}. Saved: ${s.difficulty === 'auto' ? 'Automatic' : 'level ' + s.difficulty}.` : 'Automatic follows your local learned preference.',
  ]));
  parts.push(choice(kit, 'difficulty-auto', 978, 428, 208, 'Automatic · Free',
    () => change(() => { s.difficulty = 'auto'; }), { selected: e.difficulty === 'auto', reason: lock }));
  for (let level = 1; level <= 5; level++) parts.push(choice(kit, 'difficulty-' + level,
    1128 + (level - 1) * 68, 428, 62, String(level),
    () => change(() => { if (isPaid()) s.difficulty = level; }),
    // Reasons sit on a separate backed panel: too narrow to fit beneath each digit.
    { selected: e.difficulty === level, reason: proReason, pro: true, showReason: false }));

  parts.push(panel(kit, 'speed-info', 1160, 544, 620, 132, [
    'Speed · Pro', '0.75× / 1× / 1.25× · original pitch preserved.',
    proReason || 'Choose your pace for the next run.',
  ]));
  [0.75, 1, 1.25].forEach((speed, i) => parts.push(choice(kit, 'speed-' + String(speed).replace('.', '-'),
    960 + i * 200, 583, 180, `${speed}× · Pro`,
    () => change(() => { if (isPaid()) s.speed = speed; }), { selected: e.speed === speed, reason: proReason, pro: true })));

  const mirrorReason = lock || (s.oneHanded !== 'off' ? 'Turn One-handed off first' : !paid && !s.mirror ? 'Pro required' : '');
  parts.push(panel(kit, 'mirror-info', 1160, 685, 620, 110, [
    'Mirror · Pro', mirrorReason || (!paid && s.mirror ? 'Free: effectively Off. Select to clear the saved On choice.' : 'Reverses the layout. Cannot combine with One-handed.'),
  ]));
  parts.push(choice(kit, 'mirror', 1160, 710, 310, `Mirror · ${!paid && s.mirror ? 'Saved On' : e.mirror ? 'On' : 'Off'}`,
    () => change(() => { if ((isPaid() || s.mirror) && s.oneHanded === 'off') s.mirror = !s.mirror; }),
    { selected: e.mirror, reason: mirrorReason, pro: true }));

  parts.push(panel(kit, 'preferences', 1040, 842, 900, 166, [
    `Effective: ${e.mode === 'flow' ? 'Flow' : 'Boxing'} · ${e.difficulty === 'auto' ? 'Automatic' : 'Fixed ' + e.difficulty} · ${e.speed}×`,
    `Learned preferences · local mock: ${s.learned.mode === 'flow' ? 'Flow' : 'Boxing'} · level ${s.learned.difficulty}. No real history read.`,
    `Saved: ${s.mode === 'flow' ? 'Flow' : 'Boxing'} · ${s.difficulty === 'auto' ? 'Automatic' : 'Fixed ' + s.difficulty} · ${s.speed}× · Mirror ${s.mirror ? 'On' : 'Off'}.`,
    s.locked ? 'Choices locked during calibration, play and pause. Mock Stop unlocks, without resetting.' : 'Choices unlocked. Stop keeps preferences; only explicit changes replace them.',
    'Free fallback: Flow / Automatic / 1× / Mirror off. No real entitlement is claimed.',
    'Misses already let you continue. Upper-body tracking only; no knee tracking.',
  ]));
  const [route, backParams] = backTarget(params);
  parts.push(kit.add({ kind: 'pill', name: 'next-options-back', corner: true,
    x: 300, y: 830, w: 320, h: 120, label: 'Back', icon: 'back', sub: params.id ? 'Preview' : 'Home',
    onSelect: () => nav.go(route, backParams) }));
  return parts;
}

export const nextOptionsScreens = {
  'next-options': { build: options, back: backTarget },
};
