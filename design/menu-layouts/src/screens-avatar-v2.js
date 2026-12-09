// Home v2 Settings > Avatar (Derrick Dec 6 12:19): the kit's shared Avatar presenter (@aerobeat/web-ui/screens
// createAvatarScreen): Customise (model, suit/accent/glow; Icon: FREE, PAID (crown + Premium tip), ACHIEVEMENTS),
// "Your ghost" (decorative figure loop) and "What others see". This host supplies the review-local catalogue,
// selection, Premium/earned facts, profile copy and the loop time; the presenter owns tabs and list scrolling.
// Product intent (not built here): the ghost binds to the live pose. The review only animates a fixed loop.
import { strokeWidth, text, palette, narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createAvatarScreen } from '@aerobeat/web-ui/screens';
import { TEXT_MIN } from './tokens.js';
import { state, isPaid } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { drawMockAvatar } from './screens-account.js';
import { demoAction } from './demo-picker.js';
import { mountScreen } from './shared-screen.js';

const ROUTE = 'home-v2-avatar';
narrowFramedScreens.add(ROUTE);

// ---- Review-local state and catalogue -----------------------------------------------------------
export const AVATAR_MODELS = [['male', 'Male athlete'], ['female', 'Female athlete']];
export const AVATAR_COLOURS = {
  suit: { label: 'Suit', options: [['aqua', 'Aqua', '#2EC9CF'], ['navy', 'Navy', '#2B5C8A'], ['coral', 'Coral', '#FF7A6B']] },
  accent: { label: 'Accent', options: [['sun', 'Sun', '#FFC93C'], ['white', 'White', '#F6F9FC'], ['lime', 'Lime', '#8BE04E']] },
  glow: { label: 'Glow', options: [['cyan', 'Cyan', '#5FF2FF'], ['pink', 'Pink', '#FF6FD8'], ['gold', 'Gold', '#FFD166']] },
};
/** Icon sections, in this order: FREE, PAID, ACHIEVEMENTS. */
export const AVATAR_ICONS = {
  free: [['cat', 'Cat'], ['dog', 'Pup'], ['bolt', 'Bolt'], ['star', 'Star'], ['orb', 'Orb'], ['diamond', 'Gem'], ['leaf', 'Leaf'], ['flower', 'Bloom']],
  paid: [['rocket', 'Rocket'], ['planet', 'Planet'], ['flame', 'Flame'], ['moon', 'Moon']],
  achievements: [
    { id: 'first-steps', title: 'First Steps', badge: '1', earned: true, detail: 'Earned Nov 28' },
    { id: 'ten-down', title: 'Ten Down', badge: '10', earned: false, detail: 'Finish 10 workouts' },
    { id: 'full-week', title: 'Full Week', badge: '7', earned: false, detail: 'Work out 7 days in a row' },
    { id: 'high-flyer', title: 'High Flyer', badge: '25', earned: false, detail: 'Reach level 25' },
  ],
};
export const avatarV2State = {
  model: 'male', suit: 'aqua', accent: 'sun', glow: 'cyan', icon: 'cat',
  /** Seconds: freezes the ghost loop at one pose (screenshots); null animates. */
  hold: null,
};
export function resetAvatarV2() {
  Object.assign(avatarV2State, { model: 'male', suit: 'aqua', accent: 'sun', glow: 'cyan', icon: 'cat', hold: null });
}
const colour = key => AVATAR_COLOURS[key].options.find(([id]) => id === avatarV2State[key])?.[2] ?? AVATAR_COLOURS[key].options[0][2];
const paidIds = new Set(AVATAR_ICONS.paid.map(([id]) => id));
const achievement = id => AVATAR_ICONS.achievements.find(a => a.id === id);

// ---- Icon art (stand-in canvas geometry, the same family as the signup avatars) -----------------
/** Run shared avatar art (drawn at radius 40, then scaled to r) with every stroke kept at least the profile's
 * stroke floor once scaled (Derrick Quest 3 rule 2). The art itself stays in screens-account.js. */
export function strokeFloored(g, r, paint) {
  const floor = strokeWidth(0) * 40 / Math.max(1, r), desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'lineWidth');
  Object.defineProperty(g, 'lineWidth', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, Math.max(v, floor)); } });
  try { return paint(); } finally { delete g.lineWidth; }
}
/** Draws any icon id centred at (cx, cy), fitting radius r. */
export function drawAvatarIcon(g, id, cx, cy, r) {
  const a = achievement(id);
  if (a) return medal(g, a, cx, cy, r);
  if (!paidIds.has(id)) return strokeFloored(g, r, () => drawMockAvatar(g, cx, cy, r, id));
  g.save(); g.translate(cx, cy); g.scale(r / 40, r / 40);
  // The art is drawn at radius 40 and scaled: keep the drawn stroke at least the profile floor (rule 2).
  g.fillStyle = '#7C6CF0'; g.strokeStyle = '#0B4566'; g.lineWidth = Math.max(3, strokeWidth(0) * 40 / r); g.lineJoin = 'round'; g.lineCap = 'round';
  const shape = () => { g.fill(); g.stroke(); };
  if (id === 'rocket') {
    g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(18, -14, 14, 18); g.lineTo(-14, 18); g.quadraticCurveTo(-18, -14, 0, -36); shape();
    g.fillStyle = '#FFC93C'; g.beginPath(); g.moveTo(-10, 20); g.lineTo(0, 36); g.lineTo(10, 20); shape();
    g.fillStyle = '#F6F9FC'; g.beginPath(); g.arc(0, -8, 7, 0, 7); shape();
  } else if (id === 'planet') {
    g.beginPath(); g.arc(0, 0, 22, 0, 7); shape();
    g.fillStyle = 'transparent'; g.beginPath(); g.ellipse(0, 0, 36, 11, -0.35, 0, 7); g.stroke();
  } else if (id === 'wave') {
    g.beginPath(); g.moveTo(-34, 22); g.quadraticCurveTo(-26, -30, 6, -26); g.quadraticCurveTo(26, -22, 20, -4);
    g.quadraticCurveTo(8, -14, 0, 2); g.quadraticCurveTo(-6, 18, 34, 22); g.closePath(); shape();
  } else if (id === 'flame') {
    g.fillStyle = '#FF7A3C'; g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(30, -4, 22, 16); g.quadraticCurveTo(14, 36, 0, 34);
    g.quadraticCurveTo(-14, 36, -22, 16); g.quadraticCurveTo(-26, -6, 0, -36); shape();
    g.fillStyle = '#FFC93C'; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(14, 12, 8, 22); g.quadraticCurveTo(0, 30, -8, 22); g.quadraticCurveTo(-12, 10, 0, -6); shape();
  } else if (id === 'heart') {
    g.fillStyle = '#FF6F91'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-40, 2, -24, -34, 0, -14); g.bezierCurveTo(24, -34, 40, 2, 0, 30); shape();
  } else if (id === 'moon') {
    g.fillStyle = '#FFD166'; g.beginPath(); g.arc(0, 0, 30, 0.6, Math.PI * 2 - 0.6); g.arc(16, 0, 22, Math.PI * 2 - 0.9, 0.9, true); g.closePath(); shape();
  }
  g.restore();
}
function medal(g, a, cx, cy, r) {
  g.save();
  g.fillStyle = a.earned ? '#2EC9CF' : palette.disabled;
  g.beginPath(); g.moveTo(cx - r * 0.5, cy - r); g.lineTo(cx - r * 0.1, cy - r * 0.2); g.lineTo(cx + r * 0.1, cy - r * 0.2); g.lineTo(cx + r * 0.5, cy - r); g.closePath(); g.fill();
  g.beginPath(); g.arc(cx, cy + r * 0.12, r * 0.78, 0, 7); g.fillStyle = a.earned ? '#FFC93C' : palette.badgeOff; g.fill();
  g.lineWidth = strokeWidth(Math.max(2, r * 0.08)); g.strokeStyle = '#0B4566'; g.stroke();
  const size = Math.max(TEXT_MIN, Math.round(r * (a.badge.length > 1 ? 0.62 : 0.8)));
  text(g, a.badge, cx, cy + r * 0.12 + size * 0.36, { size, align: 'center', color: '#0B4566', max: r * 1.5 });
  g.restore();
}

// ---- Shared Avatar presenter adapter -------------------------------------------------------------
const FREE_ART = new Set(['cat', 'dog', 'bolt', 'star', 'orb', 'diamond', 'leaf', 'flower']);
const icon = (id, label, extra = {}) => ({ id, label, art: FREE_ART.has(id) || paidIds.has(id) ? id : 'orb', selected: avatarV2State.icon === id, ...extra });
const medalIcon = a => ({ id: a.id, label: a.title, art: 'medal', badge: a.badge, detail: a.detail, earned: a.earned === true, selected: avatarV2State.icon === a.id });
const selectedIcon = () => { const a = achievement(avatarV2State.icon); return a ? medalIcon(a) : icon(avatarV2State.icon, avatarV2State.icon); };
const RECENT = [['Finished Morning Mix', '2 hours ago'], ['New High Score · Cloud Steps', 'Yesterday'], ['Achievement earned · Aero', 'Dec 3']];
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Seconds into the decorative ghost loop (hold freezes it for screenshots). */
const loopTime = () => avatarV2State.hold ?? (reducedMotion() ? 0.6 : performance.now() / 1000);
function avatarModel() {
  const s = avatarV2State, guest = state.account === 'guest', paid = isPaid();
  return {
    models: AVATAR_MODELS.map(([id, label]) => ({ id, label, style: id, selected: s.model === id })),
    colours: Object.entries(AVATAR_COLOURS).map(([id, { label, options }]) => ({ id, label,
      options: options.map(([oid, olabel, color]) => ({ id: oid, label: olabel, color, selected: s[id] === oid })) })),
    sections: [
      { id: 'free', label: 'Free', kind: 'free', icons: AVATAR_ICONS.free.map(([id, label]) => icon(id, label)) },
      { id: 'paid', label: 'Paid', kind: 'paid', ...(paid ? {} : { note: 'With Premium' }),
        icons: AVATAR_ICONS.paid.map(([id, label]) => icon(id, label, { locked: !paid })) },
      { id: 'achievements', label: 'Achievements', kind: 'achievements', icons: AVATAR_ICONS.achievements.map(medalIcon) },
    ],
    figure: { style: s.model, suit: colour('suit'), accent: colour('accent'), glow: colour('glow') },
    previewTime: loopTime(),
    ghostTitle: 'Your ghost',
    ghostCaption: state.input === 'vr' ? 'Follows your headset and controllers as you play.'
      : state.input === 'webcam' ? 'Mirrors your moves from the camera as you play.' : 'Mirrors your moves as you play.',
    profile: { title: 'What others see', name: guest ? 'Guest' : state.handle.split('#')[0], tier: guest ? 'Guest Athlete' : paid ? 'Pro Athlete' : 'Free Athlete',
      icon: selectedIcon(), glow: colour('glow'),
      stats: [{ id: 'level', label: `Level ${guest ? 1 : homeV2State.level}` }, { id: 'points', label: `${guest ? 0 : homeV2State.points.toLocaleString('en-US')} points` }],
      activityTitle: 'Recent activity',
      activity: (guest ? [['No workouts shared yet', 'Sign in to share your progress']] : RECENT).map(([title, detail], i) => ({ id: String(i), title, detail })) },
  };
}
function demo({ nav }) {
  demoAction({ name: 'avatar-reset', label: 'Avatar: default look', group: 'Avatar', onSelect: () => { resetAvatarV2(); nav.refresh(); } });
}
function build(ctx) {
  const { menu, nav } = ctx, s = avatarV2State;
  homeV2State.panel = 'settings';
  demo(ctx);
  const screen = mountScreen(ctx, createAvatarScreen, { model: avatarModel(), actions: {
    chooseModel(id) { s.model = id; screen.update(avatarModel()); },
    chooseColour(group, id) { s[group] = id; screen.update(avatarModel()); },
    // The presenter gates locked (Premium prompt) and unearned achievement choices; this only records the pick.
    chooseIcon(id) { s.icon = id; screen.update(avatarModel()); },
  } });
  // The ghost loop: publish the next loop time each frame while this route shows (pose-only, no repaint).
  const route = nav.current, params = nav.params;
  const tick = () => {
    if (nav.current !== route || nav.params !== params || !screen.parts.some(it => it.alive && !it.removing)) { menu.app.off('update', tick); return; }
    if (s.hold == null) screen.update(avatarModel());
  };
  menu.app.on('update', tick);
  return screen.parts;
}
export const avatarV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'settings' }] } };
