// Under-13 child accounts with parental consent (plan aerobeat-web-assembly-lobby-plan
// .plans/2026-12-04-under13-accounts-parental-consent.md §2, §3, §5–7; Bead aerobeat-web-assembly-z16y6).
// Mockup for Derrick's review, flat and VR, on the shared onboarding shell and Home v2 panel kit:
//   Birthday (under 13) → Country (existing; child-account markets US, CA, GB, EU27) → Ask a parent
//   (parent email, Send) → Waiting for your parent (Check again / Resend / Change email / Play as guest)
//   → You're all set (what the parent turned on) → Home as a private child account.
//   Parent view (Demo): the parent dashboard with consent status, per-feature permissions (all start
//   OFF; friends-only rooms), activity summary, Download data, Delete account and Withdraw consent.
//   Child view: Settings > Multiplayer Options locks parent-denied rows with "Managed by your parent".
// Review-local only: no email is sent, and no consent provider (k-ID Kai), account or data service is
// called. Effective access = consent AND the parent's permission AND the child's own choice.
import { T, rr, glyph, toggle, palette, onboardingPanel, onboardingGeometry, onboardingButton, setOnboardingEnabled,
  celebrationBurst, panelSwitcher, isNarrow, narrowFramedScreens, NARROW,
  TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
import { state, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { demoAction, registerDemoStates } from './demo-picker.js';
import { multiplayerScreens, multiplayerAgeBand, restrictMultiplayer, resetMultiplayerRegistration,
  page, pageButton, pageWidth, PAGE, wrap, textWidth, textPlate, layoutLines, scrollList, actionRow, ACTION_Y, BAND } from './screens-multiplayer.js';
import { fitSize, drawMockAvatar } from './screens-account.js';
import { homeV2State } from './screens-home-v2.js';
import { CHILD_STEPS } from './screens-country.js';
export { CHILD_STEPS, CHILD_MARKETS } from './screens-country.js';
import { panel, prose } from './v2-panels.js';

const PAD = PAGE.pad;
// ---- Review-local state ---------------------------------------------------------------------------
/** What a parent may enable (plan §3). Every permission starts OFF. Rooms, movement and voice are
 *  friends-only, so they need Friends. Private progress is the core consent and is always on. */
export const PARENT_PERMISSIONS = [
  ['friends', 'Friends', 'Add friends with a private code. No public profile or search.'],
  ['rooms', 'Friends can join workouts', 'Live workouts with accepted friends only. No strangers.'],
  ['movement', 'Live movement', 'People in the room see a moving figure, never camera video.'],
  ['voice', 'Voice chat', 'Talk in the room, with mute and Leave. Never recorded.'],
  ['ghosts', 'Saved ghosts', 'Keeps workout replays for 90 days. Accepted friends can download them.'],
];
const NEEDS_FRIENDS = new Set(['rooms', 'movement', 'voice']);
/** The child's own choices: [key, parent permission, label, description]. All start OFF. */
export const CHILD_OPTIONS = [
  ['friends', 'friends', 'Friends', 'Add and accept friends with your code.'],
  ['presence', 'rooms', 'Live presence', 'Friends see when you are working out.'],
  ['friendsCanJoin', 'rooms', 'Friends Can Join Workouts', 'Accepted friends can join your workout.'],
  ['movement', 'movement', 'Live movement', 'Your room sees your figure, not video.'],
  ['voice', 'voice', 'Voice', 'Your room hears you when your mic is on.'],
  ['ghosts', 'ghosts', 'Saved ghosts', 'Friends can race your saved replays.'],
];
export const CHILD = Object.freeze({ handle: 'tidal_fox#2207', name: 'tidal_fox', avatar: 'cat' });
export const PARENT = Object.freeze({ handle: 'jordan_p#1180' });
/** The parent's choices in the review's "parent approves" step (friends, rooms and movement on). */
export const SAMPLE_GRANTS = Object.freeze({ friends: true, rooms: true, movement: true, voice: false, ghosts: false });
const off = keys => Object.fromEntries(keys.map(k => [k, false]));
export const u13State = {
  /** none | pending | expired | declined | approved | withdrawn | deleted */
  consent: 'none', email: '', status: null, resent: false, parentReady: false, downloaded: false,
  parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)), dashTab: 'child',
};
export function resetU13() {
  Object.assign(u13State, { consent: 'none', email: '', status: null, resent: false, parentReady: false, downloaded: false, dashTab: 'child',
    parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)) });
}
/** The parent allows this capability (rooms/movement/voice also need Friends). */
export const parentAllows = key => u13State.consent === 'approved' && u13State.parent[key] === true
  && (!NEEDS_FRIENDS.has(key) || u13State.parent.friends === true);
/** A signed-in, consented under-13 account (the child's own device). */
export const childAccount = () => signedIn() && multiplayerAgeBand() === 'under13' && u13State.consent === 'approved';
export const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v));
/** p•••@example.com: the pending screen never shows the whole address. */
export const maskEmail = e => { const [user, domain] = String(e).split('@'); return domain ? `${user.slice(0, 1)}•••@${domain}` : String(e); };
const childBirthday = () => ({ y: new Date().getFullYear() - 10, m: 0, d: 15 });
const US = { code: 'US', name: 'United States' };
/** Review fixture: this device is the child's (signed in only once consent is approved). */
export function becomeChild(consent = u13State.consent) {
  u13State.consent = consent;
  Object.assign(state, { input: state.input ?? 'webcam', calibrated: true, birthday: childBirthday(), age: 'under13', country: state.country ?? US,
    account: consent === 'approved' ? 'free' : 'guest', handle: CHILD.handle, avatar: CHILD.avatar });
  restrictMultiplayer();
  state.chrome?.rebuild();
}
/** Review fixture: this device is the parent's own adult account. */
export function becomeParent() {
  Object.assign(state, { input: state.input ?? 'webcam', calibrated: true, birthday: { y: 1986, m: 6, d: 9 }, age: 'adult', country: US,
    account: 'free', handle: PARENT.handle });
  state.chrome?.rebuild();
}
const playAsGuest = nav => { state.account = 'guest'; state.chrome?.rebuild(); nav.go(state.input && state.calibrated ? 'home' : 'setup', {}); };
const centre = menu => { const geo = onboardingGeometry(menu), inner = geo.w - 48; return { ...geo, top: geo.panelY - geo.panelH / 2, inner, half: (inner - TARGET_GAP) / 2 }; };
/** A TARGET_MIN onboarding button whose label uses the largest token size that fits. */
const obBtn = (kit, name, x, y, w, label, onSelect, opts = {}) =>
  onboardingButton(kit, name, x, y, w, TARGET_MIN, label, onSelect, { labelSize: fitSize(label, w - (opts.icon ? 76 : 24)), ...opts });

// ---- Ask a parent (signup step 'parent') ---------------------------------------------------------
// Flat: the kit's shared text entry (name mode keeps every character; hidden DOM input, tap the
// field). VR: the kit world keyboard has no @ or ., so Keyboard opens the Quest system keyboard
// (the review fills a canned address, as the Handle step does).
let typing = null;
const stopTyping = () => { typing?.(); typing = null; };
function askParent(ctx) {
  const { kit, nav, menu, params, textEntry } = ctx;
  const vr = Boolean(menu.xr.active);
  stopTyping();
  params.email ??= u13State.email;
  const { top, inner, half, narrow } = centre(menu);
  const panelPart = onboardingPanel(kit, 'ob-panel', null, { title: 'Ask a parent', subtitle: 'Ask your parent to finish setting up your account.' });
  const field = kit.add({ kind: 'plate', noMat: true, name: 'u13-email-field', x: 800, y: top + 200, w: inner, h: TARGET_MIN + 5, depth: 1.7, draw: (g, W, H) => {
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = typing ? palette.highlight : palette.mutedText; g.lineWidth = 2; g.stroke();
    const value = params.email, size = value ? fitSize(value, W - 60, { sizes: [BODY, 34, 30, TEXT_MIN] }) : 30;
    const w = T(g, value || (vr ? "Your parent's email" : "Tap to type your parent's email"), 24, H / 2 + size * 0.36,
      { size, weight: value ? 700 : 400, color: value ? palette.text : palette.mutedText, max: W - 48 });
    if (typing) { g.fillStyle = palette.highlight; g.fillRect(24 + (value ? w : 0) + 3, H / 2 - 16, 3, 32); }
  }, onSelect: vr ? undefined : () => {
    stopTyping();
    const end = () => { typing = null; if (field.alive && !field.removing) { field.redraw(); syncStatus(); } };
    typing = textEntry.requestName({ value: params.email, label: "Parent's email", maxLength: 64,
      onChange: value => { if (field.alive && !field.removing) setEmail(value.replace(/\s+/g, '')); }, onSubmit: end, onCancel: end });
    field.redraw();
  } });
  const statusText = () => params.email && !typing && !validEmail(params.email) ? 'Check the email address.' : '';
  const status = kit.add({ kind: 'plate', noMat: true, name: 'u13-email-status', x: 800, y: top + 262, w: inner, h: 40, depth: 1.7, draw: (g, W, H) =>
    T(g, statusText(), W / 2, H / 2 + 9, { size: TEXT_MIN, align: 'center', color: palette.name === 'light' ? '#B3261E' : '#FF8A80', max: W - 24 }) });
  const syncStatus = () => { status.hidden = !statusText(); if (!status.hidden) status.redraw(); };
  syncStatus();
  const size = narrow ? TEXT_MIN : 30;
  const info = textPlate(ctx, 'u13-parent-info', 800, top + 292, inner, [
    { text: "We'll email your parent once. Nothing is shared until they say yes.", size },
    { text: 'They choose what you can use. Friends and voice start off.', size },
    { text: 'You can play as a guest while you wait.', size, color: 'mutedText' }]);
  const ob = buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: validEmail(params.email), nextLabel: 'Send',
    onBack: () => { stopTyping(); nav.back(); },
    onNext: () => {
      if (!validEmail(params.email)) return;
      stopTyping();
      Object.assign(u13State, { email: params.email, consent: 'pending', status: null, resent: false, parentReady: false });
      nav.go('u13-pending', { countryParams: params.countryParams });
    } });
  function setEmail(value) {
    params.email = value.slice(0, 64);
    field.redraw(); syncStatus();
    ob.setCanNext(validEmail(params.email));
  }
  const privacy = () => { stopTyping(); nav.go('privacy-policy', { from: 'u13-parent', fromParams: params }); };
  const guest = () => { stopTyping(); playAsGuest(nav); };
  const y = top + 547, left = 800 - inner / 2;
  const parts = [panelPart, field, status, info];
  if (vr) {
    const third = (inner - 2 * TARGET_GAP) / 3;
    parts.push(obBtn(kit, 'u13-email-keyboard', left + third / 2, y, third, 'Keyboard', () => setEmail('parent@example.com')),
      obBtn(kit, 'u13-privacy', 800, y, third, 'Privacy policy', privacy),
      obBtn(kit, 'u13-guest', left + inner - third / 2, y, third, 'Play as guest', guest));
  } else {
    parts.push(obBtn(kit, 'u13-privacy', left + half / 2, y, half, 'Privacy policy', privacy),
      obBtn(kit, 'u13-guest', left + inner - half / 2, y, half, 'Play as guest', guest));
  }
  return [...parts, ...ob.parts];
}

// ---- Waiting for your parent (also: link ran out, parent said not now) --------------------------
const PENDING_COPY = {
  pending: { title: 'Waiting for your parent', subtitle: () => `We sent an email to ${maskEmail(u13State.email)}.` },
  expired: { title: 'The email ran out', subtitle: () => "Your parent didn't finish in 7 days." },
  declined: { title: 'Your parent said not now', subtitle: () => 'Maybe later! You can still play as a guest.' },
};
function statusItems() {
  const c = u13State.consent, s = u13State.status;
  if (c === 'expired') return [{ text: 'Send it again, or play as a guest for now.', size: BODY, weight: 700 }];
  if (c === 'declined') return [{ text: 'Your account was not set up. Nothing was saved.', size: BODY, weight: 700 },
    { text: 'We deleted the email address.', size: TEXT_MIN, color: 'mutedText' }];
  if (s === 'notYet') return [{ text: 'Not yet. Ask your parent to check their email.', size: BODY, weight: 700, color: 'highlight' },
    { text: 'The link works for 7 days.', size: TEXT_MIN, color: 'mutedText' }];
  if (s === 'resent') return [{ text: 'We sent the email again.', size: BODY, weight: 700, color: 'highlight' },
    { text: 'You can send it again only once.', size: TEXT_MIN, color: 'mutedText' }];
  return [{ text: 'Ask them to check their inbox and follow the link.', size: BODY, weight: 700 },
    { text: 'The link works for 7 days.', size: TEXT_MIN, color: 'mutedText' }];
}
function pendingScreen(ctx) {
  const { kit, nav, menu, params } = ctx;
  if (!PENDING_COPY[u13State.consent]) u13State.consent = 'pending';
  const c = u13State.consent, copy = PENDING_COPY[c];
  const { top, inner, half } = centre(menu), left = 800 - inner / 2;
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: copy.title, subtitle: copy.subtitle() }),
    textPlate(ctx, 'u13-pending-status', 800, top + 160, inner, statusItems(), { fill: true })];
  const rowA = top + 447, rowB = top + 547, L = left + half / 2, R = left + inner - half / 2;
  const change = () => nav.go('u13-parent', { email: c === 'declined' ? '' : u13State.email, countryParams: params.countryParams });
  const guest = () => obBtn(kit, 'u13-guest', R, rowB, half, 'Play as guest', () => playAsGuest(nav));
  if (c === 'pending') {
    const check = () => {
      if (u13State.parentReady) { becomeChild('approved'); nav.go('u13-approved', {}); }
      else { u13State.status = 'notYet'; nav.refresh(); }
    };
    const resend = obBtn(kit, 'u13-resend', R, rowA, half, u13State.resent ? 'Sent again' : 'Resend email', () => {
      if (u13State.resent) return;
      Object.assign(u13State, { resent: true, status: 'resent' }); nav.refresh();
    }, { enabled: !u13State.resent });
    parts.push(obBtn(kit, 'u13-check', L, rowA, half, 'Check again', check, { primary: true }), resend,
      obBtn(kit, 'u13-change', L, rowB, half, 'Change email', change), guest());
  } else if (c === 'expired') {
    parts.push(obBtn(kit, 'u13-send-again', L, rowA, half, 'Send again', () => {
      Object.assign(u13State, { consent: 'pending', status: 'resent', resent: false, parentReady: false }); nav.refresh();
    }, { primary: true }), obBtn(kit, 'u13-change', R, rowA, half, 'Change email', change), guest());
  } else {
    parts.push(obBtn(kit, 'u13-change', L, rowB, half, 'Ask again', change),
      obBtn(kit, 'u13-guest', R, rowB, half, 'Play as guest', () => playAsGuest(nav), { primary: true }));
  }
  if (c === 'pending') {
    demoAction({ name: 'u13-demo-parent-approves', group: 'Under-13', label: `Parent approves${u13State.parentReady ? ' · done' : ''}`,
      onSelect: () => { u13State.parentReady = true; Object.assign(u13State.parent, SAMPLE_GRANTS); } });
    demoAction({ name: 'u13-demo-expired', group: 'Under-13', label: 'Email link ran out', onSelect: () => { u13State.consent = 'expired'; u13State.status = null; nav.refresh(); } });
    demoAction({ name: 'u13-demo-declined', group: 'Under-13', label: 'Parent said not now', onSelect: () => { Object.assign(u13State, { consent: 'declined', status: null, email: '' }); nav.refresh(); } });
  }
  return [...parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, nextLabel: null, onBack: null }).parts];
}

// ---- You're all set (consent approved) ------------------------------------------------------------
function approvedScreen(ctx) {
  const { kit, nav, menu } = ctx;
  const { top, inner, narrow } = centre(menu);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: "You're all set!", subtitle: 'Your parent finished setting up your account. Your workouts now save.' })];
  const badgeY = top + 235;
  const badge = kit.add({ kind: 'plate', noMat: true, name: 'ob-ready-badge', x: 800, y: badgeY, w: 140, h: 140, depth: 1.72, draw: (g, W, H) => {
    g.beginPath(); g.arc(W / 2, H / 2, 62, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill();
    g.strokeStyle = palette.panelFill; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(W / 2 - 27, H / 2 + 2); g.lineTo(W / 2 - 7, H / 2 + 22); g.lineTo(W / 2 + 30, H / 2 - 20); g.stroke();
  } });
  const burst = celebrationBurst(kit, 'ob-ready-celebrate', 800, badgeY, 'All set!');
  setTimeout(() => { if (burst.alive && !burst.removing) { badge.flash = 1; burst.play(); } }, 450);
  const on = PARENT_PERMISSIONS.filter(([k]) => parentAllows(k)).map(([, label]) => label);
  const items = size => [
    { text: on.length ? 'Your parent turned on' : 'Your parent kept sharing off', size: TEXT_MIN, color: 'mutedText' },
    { text: on.length ? on.join(' · ') : 'Private workouts and saved progress', size, weight: 700 },
    { text: `${on.length < PARENT_PERMISSIONS.length ? 'Everything else is off. ' : ''}Your parent can see your saved workouts and change this.`, size: TEXT_MIN, color: 'mutedText' }];
  const featuresTop = top + 330, room = 790 - TARGET_MIN / 2 - 12 - featuresTop;
  const size = [BODY, 30, TEXT_MIN].find(s => layoutLines(items(s), inner).h <= room) ?? TEXT_MIN;
  parts.push(badge, burst, textPlate(ctx, 'u13-approved-features', 800, featuresTop, inner, items(narrow ? Math.min(size, 30) : size), { align: 'center' }),
    onboardingButton(kit, 'ob-ready-continue', 800, 790, 300, TARGET_MIN, "Let's go", () => nav.go('home', {}), { primary: true, icon: 'next', iconSide: 'right' }));
  return [...parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, nextLabel: null, onBack: null }).parts];
}

// ---- Parent dashboard (the parent's own adult account) --------------------------------------------
const DASH = 'u13-parent-dashboard';
narrowFramedScreens.add(DASH);
const H = BAND.bottom - BAND.top;
const WIDE = { child: { x: 255, w: 450 }, perms: { x: 800, w: 600 }, data: { x: 1345, w: 450 } };
const consentLine = () => ({ approved: 'Given Dec 5, 2026', withdrawn: 'Withdrawn', deleted: 'Account deleted' }[u13State.consent] ?? 'Waiting for you');
/** Largest of the given sizes whose single line fits. */
const sizeFor = (value, room, sizes, weight = 700) => sizes.find(s => textWidth(value, s, weight) <= room) ?? sizes.at(-1);
function childPanel(ctx, x, w) {
  return panel(ctx.kit, 'u13-dash-child', x, BAND.top, w, H, (g, W) => {
    const inner = W - PAD * 2;
    T(g, 'Your child', PAD, 69, { size: H2, color: palette.text, max: inner });
    rr(g, PAD, 96, inner, 130, 18); g.fillStyle = palette.cardFill; g.fill();
    g.beginPath(); g.arc(PAD + 24 + 44, 161, 44, 0, Math.PI * 2); g.fillStyle = palette.rowFill; g.fill();
    drawMockAvatar(g, PAD + 24 + 44, 161, 32, CHILD.avatar);
    const tx = PAD + 24 + 88 + 24, room = PAD + inner - 20 - tx;
    T(g, CHILD.name, tx, 146, { size: sizeFor(CHILD.name, room, [H3, BODY, 30]), color: palette.text, max: room });
    T(g, 'Child account', tx, 178, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: room });
    T(g, 'United States', tx, 208, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: room });
    const ended = ['withdrawn', 'deleted'].includes(u13State.consent);
    T(g, 'Consent', PAD, 268, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner });
    T(g, consentLine(), PAD, 308, { size: BODY, color: ended ? palette.mutedText : palette.highlight, max: inner });
    T(g, ended ? 'Data deleted within 30 days.' : 'Private progress is always on.', PAD, 340, { size: TEXT_MIN, weight: 400, color: palette.text, max: inner });
    T(g, 'Accepted friends', PAD, 392, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner });
    const friends = parentAllows('friends') ? ['sam_e', 'rio_k'] : [ended ? 'None' : 'Friends is off'];
    friends.forEach((name, i) => T(g, name, PAD, 428 + i * 34, { size: 30, color: palette.text, max: inner }));
    prose(g, "You don't approve each friend. Your child accepts friends with a private code and can remove or block them.", PAD, 512, inner,
      { size: TEXT_MIN, lineH: 32, limit: 4 });
  });
}
const SWITCH = 1.4;
const permLabelRoom = w => w - PAD * 3 - 54 * SWITCH;
const blockedPerm = key => NEEDS_FRIENDS.has(key) && !u13State.parent.friends;
const permDesc = (key, sub) => blockedPerm(key) ? 'Turn on Friends first.' : sub;
const permHeight = (w, [key, label, sub]) => 52 + (wrap(label, permLabelRoom(w), BODY, 700).length - 1) * 46 + 36 + (wrap(permDesc(key, sub), w - PAD * 2, TEXT_MIN).length - 1) * 32 + PAD;
function permRow(ctx, rows, [key, label, sub], x, y, w, h) {
  const it = ctx.kit.add({ kind: 'plate', noMat: true, name: `u13-perm-${key}`, x, y, w, h, depth: 1.72, draw: (g, W, Hh) => {
    const blocked = blockedPerm(key), on = u13State.parent[key] === true && !blocked;
    rr(g, 0, 0, W, Hh, 16); g.fillStyle = palette.rowFill; g.fill();
    const names = wrap(label, permLabelRoom(W), BODY, 700), subTop = 52 + (names.length - 1) * 46 + 36;
    names.forEach((line, n) => T(g, line, PAD, 52 + n * 46, { size: BODY, color: blocked ? palette.mutedText : palette.text, max: permLabelRoom(W) }));
    const desc = permDesc(key, sub);
    wrap(desc, W - PAD * 2, TEXT_MIN).forEach((line, n) => T(g, line, PAD, subTop + n * 32, { size: TEXT_MIN, weight: blocked ? 700 : 400, color: blocked ? palette.text : palette.mutedText, max: W - PAD * 2 }));
    toggle(g, W - PAD - 54 * SWITCH, 39 - 15 * SWITCH, on, { scale: SWITCH, locked: blocked });
  }, onSelect: () => {
    if (blockedPerm(key) || u13State.consent !== 'approved') return;
    u13State.parent[key] = !u13State.parent[key];
    // The parent's permission is a ceiling: turning one off also turns the child's choice off.
    for (const [childKey, parentKey] of CHILD_OPTIONS) if (!parentAllows(parentKey)) u13State.child[childKey] = false;
    if (key === 'friends') ctx.nav.refresh(); else it.redraw();
  } });
  rows.push(it);
  return it;
}
const permStore = {};
function permsPanel(ctx, x, w) {
  const name = CHILD.name, inner = w - PAD * 2, title = `What ${name} can use`;
  const subtitle = 'Everything starts off. Your child still chooses what is on.';
  const lines = wrap(subtitle, inner, TEXT_MIN).slice(0, 2), titleSize = textWidth(title, H2) <= inner ? H2 : H3;
  const owner = panel(ctx.kit, 'u13-dash-perms', x, BAND.top, w, H, g => {
    T(g, title, PAD, 66, { size: titleSize, color: palette.text, max: inner });
    lines.forEach((line, i) => T(g, line, PAD, 106 + i * 32, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner }));
  });
  const top = BAND.top + 130 + (lines.length - 1) * 32;
  if (u13State.consent !== 'approved') {
    return [owner, textPlate(ctx, 'u13-perms-ended', x, top + 12, inner, [{ text: 'Nothing is shared. Consent was withdrawn.', size: 30, weight: 700 },
      { text: 'Your child can still play as a guest.', size: TEXT_MIN, color: 'mutedText' }], { fill: true })];
  }
  const rows = [];
  const items = PARENT_PERMISSIONS.map(p => ({ h: width => permHeight(width, p),
    make: (px, py, pw, ph) => permRow(ctx, rows, p, px, py, pw, ph) }));
  if (permStore.route !== DASH) { permStore.route = DASH; permStore.offset = 0; }
  return [owner, ...scrollList(ctx, { id: 'u13-perms', owner, x, top, w: inner, h: BAND.bottom - PAD - top, items, store: permStore })];
}
function dataPanel(ctx, x, w) {
  const { nav, menu } = ctx, inner = w - PAD * 2, ended = u13State.consent !== 'approved';
  const rows = [['This week', ended ? 'No activity' : '3 workouts · 64 min'], ['Saved', ended ? 'Being deleted' : 'Workouts, scores, friends'], ['Never saved', 'Camera video or voice']];
  const owner = panel(ctx.kit, 'u13-dash-data', x, BAND.top, w, H, g => {
    T(g, 'Activity & data', PAD, 69, { size: sizeFor('Activity & data', inner, [H2, H3]), color: palette.text, max: inner });
    rows.forEach(([label, value], i) => {
      const y = 120 + i * 80;
      T(g, label, PAD, y, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner });
      T(g, value, PAD, y + 34, { size: sizeFor(value, inner, [30, TEXT_MIN]), color: palette.text, max: inner });
    });
  });
  const bx = x, btn = (i, key, label, onSelect, opts) => pageButton(ctx, key, label, bx, BAND.bottom - PAD - TARGET_MIN / 2 - (2 - i) * (TARGET_MIN + TARGET_GAP), inner, onSelect, opts);
  const download = btn(0, 'u13-download', u13State.downloaded ? 'Download ready · 24 h' : 'Download data', () => {
    u13State.downloaded = true; download.label = 'Download ready · 24 h'; download.redraw();
  }, { disabled: u13State.consent === 'deleted' });
  return [owner, download,
    btn(1, 'u13-delete', 'Delete account', () => nav.go('u13-parent-confirm', { action: 'delete' }), { disabled: ended }),
    btn(2, 'u13-withdraw', 'Withdraw consent', () => nav.go('u13-parent-confirm', { action: 'withdraw' }), { disabled: ended })];
}
function dashboard(ctx) {
  const { nav, menu } = ctx;
  homeV2State.panel = 'settings';
  if (isNarrow(menu)) {
    const tabs = [{ key: 'child', label: 'Child' }, { key: 'perms', label: 'Features' }, { key: 'data', label: 'Data' }];
    if (!tabs.some(t => t.key === u13State.dashTab)) u13State.dashTab = 'child';
    const { x, width } = NARROW, t = u13State.dashTab;
    const body = t === 'perms' ? permsPanel(ctx, x, width) : t === 'data' ? dataPanel(ctx, x, width) : [childPanel(ctx, x, width)];
    return [...panelSwitcher(ctx, { id: 'u13-dash', tabs, selected: t, onSelect: key => { u13State.dashTab = key; nav.refresh(); } }), ...body];
  }
  return [childPanel(ctx, WIDE.child.x, WIDE.child.w), ...permsPanel(ctx, WIDE.perms.x, WIDE.perms.w), ...dataPanel(ctx, WIDE.data.x, WIDE.data.w)];
}
function confirmScreen(ctx) {
  const { nav, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const del = params.action === 'delete', name = CHILD.name;
  const p = page(ctx, 'u13-confirm-panel', { w: pageWidth(menu, PAGE.card), title: del ? `Delete ${name}'s account?` : 'Withdraw consent?',
    subtitle: del ? 'This cannot be undone.' : 'You can give consent again later.' });
  const body = del
    ? [{ text: 'Saved workouts, friends and settings are deleted within 30 days.', size: BODY }, { text: 'Copies friends already downloaded cannot be recalled.', size: TEXT_MIN, color: 'mutedText' }]
    : [{ text: `${name} can no longer use this account. Sharing stops now.`, size: BODY }, { text: 'Their data is deleted within 30 days. They can still play as a guest.', size: TEXT_MIN, color: 'mutedText' }];
  const back = () => nav.go(DASH, {});
  return [p, textPlate(ctx, 'u13-confirm-body', 800, p.page.contentTop + 12, p.page.inner, body, { fill: true }),
    ...actionRow(ctx, p, [['u13-confirm-cancel', 'Cancel', back], ['u13-confirm-yes', del ? 'Delete account' : 'Withdraw', () => {
      u13State.consent = del ? 'deleted' : 'withdrawn';
      for (const k of Object.keys(u13State.parent)) u13State.parent[k] = false;
      for (const k of Object.keys(u13State.child)) u13State.child[k] = false;
      back();
    }, { primary: true }]])];
}

// ---- Child Settings > Multiplayer Options: parent-managed rows are locked ---------------------------
const childLabelRoom = w => w - PAD * 3 - 54 * SWITCH;
const childHeight = (w, [key, parentKey, label, sub]) => 52 + (wrap(label, childLabelRoom(w), BODY, 700).length - 1) * 46 + 36
  + (wrap(sub, w - PAD * 2, TEXT_MIN).length - 1) * 32 + (parentAllows(parentKey) ? 0 : 36) + PAD;
function childRow(ctx, option, x, y, w, h) {
  const [key, parentKey, label, sub] = option, allowed = parentAllows(parentKey);
  if (!allowed) u13State.child[key] = false;
  const it = ctx.kit.add({ kind: 'plate', noMat: true, name: `u13-child-${key}`, x, y, w, h, depth: 1.72, managed: !allowed, draw: (g, W, Hh) => {
    rr(g, 0, 0, W, Hh, 16); g.fillStyle = palette.rowFill; g.fill();
    const names = wrap(label, childLabelRoom(W), BODY, 700), subLines = wrap(sub, W - PAD * 2, TEXT_MIN), subTop = 52 + (names.length - 1) * 46 + 36;
    names.forEach((line, n) => T(g, line, PAD, 52 + n * 46, { size: BODY, color: allowed ? palette.text : palette.mutedText, max: childLabelRoom(W) }));
    subLines.forEach((line, n) => T(g, line, PAD, subTop + n * 32, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - PAD * 2 }));
    if (allowed) toggle(g, W - PAD - 54 * SWITCH, 39 - 15 * SWITCH, u13State.child[key], { scale: SWITCH });
    else {
      glyph(g, 'lock', W - PAD - 38, 39, 13, palette.mutedText);
      const ly = subTop + (subLines.length - 1) * 32 + 36;
      glyph(g, 'lock', PAD + 11, ly - 9, 9, palette.highlight);
      T(g, 'Managed by your parent', PAD + 32, ly, { size: TEXT_MIN, color: palette.highlight, max: W - PAD * 2 - 32 });
    }
  }, onSelect: allowed ? () => { u13State.child[key] = !u13State.child[key]; it.redraw(); } : undefined });
  return it;
}
const childStore = {};
function childOptions(ctx) {
  const { nav, menu, params = {} } = ctx;
  homeV2State.panel = 'settings';
  if (params !== childStore.params) { childStore.params = params; childStore.offset = 0; }
  const p = page(ctx, 'multiplayer-panel', { title: 'Multiplayer Options', w: pageWidth(menu, 1400),
    subtitle: 'Your parent chooses what you can use. You choose what is on.' });
  const { left, inner, contentTop, contentBottom } = p.page, room = contentBottom - contentTop;
  if (!isNarrow(menu)) {
    const colW = (inner - TARGET_GAP) / 2, rows = [0, 1, 2].map(r => Math.max(...CHILD_OPTIONS.slice(r * 2, r * 2 + 2).map(o => childHeight(colW, o))));
    if (rows.reduce((a, b) => a + b, 0) + TARGET_GAP * 2 <= room + 0.5) {
      const out = [p];
      CHILD_OPTIONS.forEach((o, i) => {
        const r = Math.floor(i / 2), y = contentTop + rows.slice(0, r).reduce((a, b) => a + b + TARGET_GAP, 0) + rows[r] / 2;
        out.push(childRow(ctx, o, left + colW / 2 + (i % 2) * (colW + TARGET_GAP), y, colW, rows[r]));
      });
      return out;
    }
  }
  const items = CHILD_OPTIONS.map(o => ({ h: w => childHeight(w, o), make: (x, y, w, h) => childRow(ctx, o, x, y, w, h) }));
  return [p, ...scrollList(ctx, { id: 'u13-child-list', owner: p, x: 800, top: contentTop, w: inner, h: room, items, store: childStore })];
}

// ---- Demo (group Under-13) --------------------------------------------------------------------------
registerDemoStates('*', ({ nav }) => [
  { name: 'u13-demo-start', group: 'Under-13', label: 'Start child signup', onSelect: () => {
    resetU13(); resetMultiplayerRegistration();
    Object.assign(state, { input: 'webcam', calibrated: true, birthday: null, age: null, country: null, account: 'guest' });
    state.chrome?.rebuild();
    nav.go('age', { ...childBirthday(), firstRun: true });
  } },
  { name: 'u13-demo-pending', group: 'Under-13', label: 'Consent pending', onSelect: () => {
    resetU13(); u13State.email = 'parent@example.com'; becomeChild('pending'); nav.go('u13-pending', {});
  } },
  { name: 'u13-demo-approved', group: 'Under-13', label: 'Consent approved', onSelect: () => {
    resetU13(); u13State.email = 'parent@example.com'; Object.assign(u13State.parent, SAMPLE_GRANTS); becomeChild('approved'); nav.go('u13-approved', {});
  } },
  { name: 'u13-demo-dashboard', group: 'Under-13', label: 'Parent dashboard', onSelect: () => {
    if (!['approved', 'withdrawn', 'deleted'].includes(u13State.consent)) { u13State.consent = 'approved'; u13State.email ||= 'parent@example.com'; }
    becomeParent(); nav.go(DASH, {});
  } },
  { name: 'u13-demo-child-settings', group: 'Under-13', label: 'Child settings', onSelect: () => {
    if (u13State.consent !== 'approved') { u13State.consent = 'approved'; u13State.email ||= 'parent@example.com'; }
    becomeChild('approved'); homeV2State.panel = 'settings';
    nav.go('settings-multiplayer', { from: 'home-v2', fromParams: { panel: 'settings' } });
  } },
]);

const adultMultiplayer = multiplayerScreens['settings-multiplayer'];
export const under13Screens = {
  // Signup (onboarding shell), after Country: Back returns to Country with its own params.
  'u13-parent': { build: askParent, strip: false, onboarding: true, back: p => ['country', p.countryParams || {}], onXr: ({ nav }) => nav.refresh() },
  'u13-pending': { build: pendingScreen, strip: false, onboarding: true, back: p => ['u13-parent', { email: u13State.email, countryParams: p.countryParams }] },
  'u13-approved': { build: approvedScreen, strip: false, onboarding: true, back: () => ['home', {}] },
  // Parent's view (shared Home v2 bars).
  [DASH]: { build: dashboard, back: () => ['home-v2', { panel: 'settings' }] },
  'u13-parent-confirm': { build: confirmScreen, back: () => [DASH, {}] },
  // A consented child's Settings > Multiplayer Options; everyone else keeps the adult/teen page.
  'settings-multiplayer': { ...adultMultiplayer, build: ctx => childAccount() ? childOptions(ctx) : adultMultiplayer.build(ctx) },
};
