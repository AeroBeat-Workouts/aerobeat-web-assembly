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
// Derrick Dec 6 17:01: (a) anyone under their region's consent age (mock Kai, kai-mock.js; teens too)
// uses this flow; (b) the parent email in VR uses the kit world keyboard in email mode; (c) a parent's own
// adult account with linked children gets Settings > Family → the dashboard, whose consent permissions are
// changed in Kai Family Connect (external link, mocked); (d) France's child agreement is not modelled.
import { T, rr, glyph, toggle, palette, onboardingPanel, onboardingGeometry, onboardingButton, setOnboardingEnabled,
  celebrationBurst, panelSwitcher, isNarrow, narrowFramedScreens, NARROW, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, H2, TARGET_MIN, TARGET_GAP, onTokens, SWITCHED, LABEL_SM, LAYOUT, liveOnboardingGeometry } from './tokens.js';
import { state, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { demoAction, registerDemoStates } from './demo-picker.js';
import { multiplayerScreens, multiplayerAgeBand, restrictMultiplayer, resetMultiplayerRegistration,
  page, pageButton, pageWidth, PAGE, wrap, textWidth, textPlate, layoutLines, scrollList, actionRow, ACTION_Y, BAND } from './screens-multiplayer.js';
import { fitSize, drawMockAvatar } from './screens-account.js';
import { strokeFloored } from './screens-avatar-v2.js';
import { homeV2State } from './screens-home-v2.js';
import { CHILD_STEPS } from './screens-country.js';
export { CHILD_STEPS, CHILD_MARKETS } from './screens-country.js';
import { panel, prose } from './v2-panels.js';
import { needsParentConsent, kaiConsentAge, ageYears } from './kai-mock.js';
import { registerSettingsEntries } from './screens-home-v2.js';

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
// Row copy follows the adult Multiplayer page (Derrick Dec 7 12:22); Join Workouts keeps the child's friends-only line.
export const CHILD_OPTIONS = [
  ['friends', 'friends', 'Friends', 'Add and accept friends with your code.'],
  ['presence', 'rooms', 'Presence', 'Friends see you online and activity.'],
  ['friendsCanJoin', 'rooms', 'Join Workouts', 'Accepted friends can join your workout.'],
  ['movement', 'movement', 'Avatar', 'Show your avatar in multiplayer'],
  ['voice', 'voice', 'Voice', 'Your voice is shared in lobbies'],
  ['ghosts', 'ghosts', 'Saved ghosts', 'Friends can race your saved replays.'],
];
export const CHILD = Object.freeze({ id: 'tidal-fox', handle: 'tidal_fox#2207', name: 'tidal_fox', avatar: 'cat', country: 'United States', age: 10 });
export const PARENT = Object.freeze({ handle: 'jordan_p#1180' });
/** A second linked child (Demo → Parent signed in · 2 children). Static mock record: consent given, its
 * permissions read from Kai Family Connect. The first child (CHILD) is the live signup flow's u13State. */
export const SIBLING = Object.freeze({ id: 'pip-lark', handle: 'pip_lark#3391', name: 'pip_lark', avatar: 'leaf', country: 'United States', age: 12,
  consent: 'approved', parent: { friends: true, rooms: false, movement: false, voice: false, ghosts: true }, week: '1 workout · 18 min' });
/** Mock Kai Family Connect (k-ID's parent portal). Consent permissions are changed there, not in AeroBeat. */
export const KAI_FAMILY_CONNECT_URL = 'https://family.k-id.com/';
/** The parent's choices in the review's "parent approves" step (friends, rooms and movement on). */
export const SAMPLE_GRANTS = Object.freeze({ friends: true, rooms: true, movement: true, voice: false, ghosts: false });
const off = keys => Object.fromEntries(keys.map(k => [k, false]));
export const u13State = {
  /** none | pending | expired | declined | approved | withdrawn | deleted */
  consent: 'none', email: '', status: null, resent: false, parentReady: false, downloaded: false,
  parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)), dashTab: 'child',
  /** The signed-in adult's linked children (ids): [] for most adults; Settings > Family appears when any. */
  linked: [], kaiOpened: 0, sibling: null,
};
export function resetU13() {
  Object.assign(u13State, { consent: 'none', email: '', status: null, resent: false, parentReady: false, downloaded: false, dashTab: 'child',
    parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)), linked: [], kaiOpened: 0, sibling: freshSibling() });
}
function freshSibling() { return { consent: SIBLING.consent, parent: { ...SIBLING.parent }, downloaded: false }; }
u13State.sibling = freshSibling();
/** A linked child's profile plus its mutable consent record (the first child is the live signup's u13State). */
const childRecord = id => id === SIBLING.id ? { profile: SIBLING, rec: u13State.sibling } : { profile: CHILD, rec: u13State };
export const linkedChildren = () => u13State.linked.map(childRecord);
/** A parent signed into their own adult account with at least one linked child sees Settings > Family. */
export const isLinkedParent = () => signedIn() && state.handle === PARENT.handle && u13State.linked.length > 0;
/** The parent allows this capability (rooms/movement/voice also need Friends). */
export const parentAllows = key => u13State.consent === 'approved' && u13State.parent[key] === true
  && (!NEEDS_FRIENDS.has(key) || u13State.parent.friends === true);
/** A signed-in, consented under-13 account (the child's own device). */
export const childAccount = () => signedIn() && needsParentConsent() && u13State.consent === 'approved';
export const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v));
/** p•••@example.com: the pending screen never shows the whole address. */
export const maskEmail = e => { const [user, domain] = String(e).split('@'); return domain ? `${user.slice(0, 1)}•••@${domain}` : String(e); };
const childBirthday = () => ({ y: new Date().getFullYear() - 10, m: 0, d: 15 });
const US = { code: 'US', name: 'United States' };
/** Review fixture: this device is the child's (signed in only once consent is approved). */
export function becomeChild(consent = u13State.consent) {
  u13State.consent = consent;
  // A minor who signed up keeps their own birthday/country (e.g. a 14-year-old in Germany); fixtures use a 10-year-old.
  const keep = state.birthday && needsParentConsent();
  Object.assign(state, { input: state.input ?? 'webcam', calibrated: true, birthday: keep ? state.birthday : childBirthday(),
    age: keep ? state.age : 'under13', country: state.country ?? US,
    account: consent === 'approved' ? 'free' : 'guest', handle: CHILD.handle, avatar: CHILD.avatar });
  restrictMultiplayer();
  state.chrome?.rebuild();
}
/** Review fixture: this device is the parent's own adult account, linked to `children` (1 or 2). */
export function becomeParent(children = Math.max(1, u13State.linked.length)) {
  Object.assign(state, { input: state.input ?? 'webcam', calibrated: true, birthday: { y: 1986, m: 6, d: 9 }, age: 'adult', country: US,
    account: 'free', handle: PARENT.handle });
  u13State.linked = children > 1 ? [CHILD.id, SIBLING.id] : [CHILD.id];
  state.chrome?.rebuild();
}
const playAsGuest = nav => { state.account = 'guest'; state.chrome?.rebuild(); nav.go(state.input && state.calibrated ? 'home' : 'setup', {}); };
// The live centre panel (kit.layout.centre via tokens). Heading-relative items keep their offsets from the kit's
// fixed title/subtitle lines; action rows sit on the panel's inner bottom (rowB) and one pitch above it (rowA), so a
// shorter centre (VR side-panel clearance, kit ca7a72e) moves the buttons up instead of overlapping them.
const centre = menu => {
  const geo = liveOnboardingGeometry(), inner = geo.w - 48, top = geo.panelY - geo.panelH / 2, bottom = geo.panelY + geo.panelH / 2;
  const rowB = bottom - 24 - TARGET_MIN / 2;
  return { ...geo, top, bottom, inner, half: (inner - TARGET_GAP) / 2, rowB, rowA: rowB - TARGET_MIN - TARGET_GAP };
};
/** A TARGET_MIN onboarding button; the kit fits its label from BODY down to TEXT_MIN (fit: true). */
const obBtn = (kit, name, x, y, w, label, onSelect, opts = {}) =>
  onboardingButton(kit, name, x, y, w, TARGET_MIN, label, onSelect, { labelSize: BODY, fit: true, ...opts });

// ---- Ask a parent (signup step 'parent') ---------------------------------------------------------
// The kit's shared text entry in email mode (Derrick 17:01; producer c97560b): flat, a hidden type=email
// input focused by tapping the field; VR, the world keyboard with @ and . keys (no Quest system keyboard).
// While the VR keyboard is up it replaces the info and buttons, as Country does.
let typing = null;
const stopTyping = () => { typing?.(); typing = null; };
const EMAIL_MAX = 128;
function askParent(ctx) {
  const { kit, nav, menu, params, textEntry } = ctx;
  const vr = Boolean(menu.xr.active), keys = vr && params.typing;
  stopTyping();
  params.email ??= u13State.email;
  const { top, inner, half, narrow, rowB } = centre(menu);
  const panelPart = onboardingPanel(kit, 'ob-panel', null, keys ? { title: 'Ask a parent' } : { title: 'Ask a parent', subtitle: 'Ask your parent to finish setting up your account.' });
  const fieldY = keys ? top + 125 : top + 200;
  const field = kit.add({ kind: 'plate', noMat: true, name: 'u13-email-field', x: 800, y: fieldY, w: inner, h: TARGET_MIN + 5, depth: 1.7, draw: (g, W, H) => {
    const focused = keys || Boolean(typing);
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = focused ? palette.highlight : palette.mutedText; g.lineWidth = strokeWidth(2); g.stroke();
    const value = params.email, size = value ? fitSize(value, W - 60, { sizes: [BODY, LABEL_SM, TEXT_MIN] }) : LABEL_SM;
    const w = T(g, value || (vr ? "Select to type your parent's email" : "Tap to type your parent's email"), 24, H / 2 + size * 0.36,
      { size, weight: value ? 700 : 400, color: value ? palette.text : palette.mutedText, max: W - 48 });
    if (focused) { g.fillStyle = palette.highlight; g.fillRect(24 + (value ? w : 0) + 3, H / 2 - 16, 3, 32); }
  }, onSelect: () => {
    if (vr) { if (!params.typing) { params.typing = true; nav.refresh(); } return; }
    stopTyping();
    const end = () => { typing = null; if (field.alive && !field.removing) { field.redraw(); syncStatus(); } };
    typing = textEntry.requestQuery({ mode: 'email', value: params.email, label: 'Parent email', maxLength: EMAIL_MAX,
      onChange: value => { if (field.alive && !field.removing) setEmail(value); }, onSubmit: end, onCancel: end });
    field.redraw();
  } });
  const statusText = () => params.email && !typing && !keys && !validEmail(params.email) ? 'Check the email address.' : '';
  const status = kit.add({ kind: 'plate', noMat: true, name: 'u13-email-status', x: 800, y: top + 262, w: inner, h: 40, depth: 1.7, draw: (g, W, H) =>
    T(g, statusText(), W / 2, H / 2 + 9, { size: TEXT_MIN, align: 'center', color: palette.name === 'light' ? '#B3261E' : '#FF8A80', max: W - 24 }) });
  const syncStatus = () => { status.hidden = !statusText(); if (!status.hidden) status.redraw(); };
  syncStatus();
  const ob = buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: validEmail(params.email) && !keys, nextLabel: 'Send',
    onBack: () => { stopTyping(); nav.back(); },
    onNext: () => {
      if (!validEmail(params.email)) return;
      stopTyping();
      Object.assign(u13State, { email: params.email, consent: 'pending', status: null, resent: false, parentReady: false });
      nav.go('u13-pending', { countryParams: params.countryParams });
    } });
  function setEmail(value) {
    params.email = value.replace(/\s+/g, '').slice(0, EMAIL_MAX);
    field.redraw(); syncStatus();
    ob.setCanNext(validEmail(params.email) && !keys);
  }
  if (keys) {
    // VR: the kit world keyboard (email mode adds @ and .) and its Done replace the info and buttons.
    const end = () => { typing = null; if (nav.current === 'u13-parent' && nav.params === params) { params.typing = false; nav.refresh(); } };
    typing = textEntry.requestQuery({ mode: 'email', value: params.email, label: 'Parent email', maxLength: EMAIL_MAX,
      onChange: value => setEmail(value), onSubmit: end, onCancel: end });
    return [panelPart, field, ...ob.parts];
  }
  // Body copy on the profile tokens (critic r1 221/237): BODY text, the guest note TEXT_MIN muted, one weight.
  const info = textPlate(ctx, 'u13-parent-info', 800, top + 292, inner, [
    { text: "We'll email your parent once. Nothing is shared until they say yes.", size: BODY },
    { text: 'They choose what you can use. Friends and voice start off.', size: BODY },
    { text: 'You can play as a guest while you wait.', size: TEXT_MIN, color: 'mutedText' }]);
  const privacy = () => { stopTyping(); nav.go('privacy-policy', { from: 'u13-parent', fromParams: params }); };
  const guest = () => { stopTyping(); playAsGuest(nav); };
  const y = rowB, left = 800 - inner / 2;
  return [panelPart, field, status, info,
    obBtn(kit, 'u13-privacy', left + half / 2, y, half, 'Privacy policy', privacy),
    obBtn(kit, 'u13-guest', left + inner - half / 2, y, half, 'Play as guest', guest), ...ob.parts];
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
// Ceremony rule (Derrick Quest 3 review Dec 7 12:22): each step's next/confirm is the bottom-nav Next
// (kit ob-next); the centre panel keeps only the other choices (Resend, Change email, Play as guest).
function pendingScreen(ctx) {
  const { kit, nav, menu, params } = ctx;
  if (!PENDING_COPY[u13State.consent]) u13State.consent = 'pending';
  const c = u13State.consent, copy = PENDING_COPY[c];
  const { top, inner, half, rowB: rowB0 } = centre(menu), left = 800 - inner / 2;
  const status = textPlate(ctx, 'u13-pending-status', 800, top + 160, inner, statusItems(), { fill: true });
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: copy.title, subtitle: copy.subtitle() }), status];
  const L = left + half / 2, R = left + inner - half / 2;
  // The choices sit right under the status card (critic r1 222/254: a tall empty band above them), never below rowB.
  const pitch = TARGET_MIN + TARGET_GAP, firstY = top + 160 + status.blockH + TARGET_GAP + TARGET_MIN / 2;
  const rowA = Math.min(firstY, rowB0 - pitch), rowB = Math.min(firstY + pitch, rowB0);
  const change = () => nav.go('u13-parent', { email: c === 'declined' ? '' : u13State.email, countryParams: params.countryParams });
  const guest = (x, y, w = half) => obBtn(kit, 'u13-guest', x, y, w, 'Play as guest', () => playAsGuest(nav));
  let next;
  if (c === 'pending') {
    next = { nextLabel: 'Check', onNext: () => {
      if (u13State.parentReady) { becomeChild('approved'); nav.go('u13-approved', {}); }
      else { u13State.status = 'notYet'; nav.refresh(); }
    } };
    const resend = obBtn(kit, 'u13-resend', L, rowA, half, u13State.resent ? 'Sent again' : 'Resend email', () => {
      if (u13State.resent) return;
      Object.assign(u13State, { resent: true, status: 'resent' }); nav.refresh();
    }, { enabled: !u13State.resent });
    parts.push(resend, obBtn(kit, 'u13-change', R, rowA, half, 'Change email', change), guest(800, rowB, inner));
  } else if (c === 'expired') {
    next = { nextLabel: 'Send', onNext: () => { Object.assign(u13State, { consent: 'pending', status: 'resent', resent: false, parentReady: false }); nav.refresh(); } };
    parts.push(obBtn(kit, 'u13-change', L, rowA, half, 'Change email', change), guest(R, rowA));
  } else {
    // Declined: Continue plays as a guest; Ask again is the other choice.
    next = { nextLabel: 'Continue', onNext: () => playAsGuest(nav) };
    parts.push(obBtn(kit, 'u13-change', 800, rowA, inner, 'Ask again', change));
  }
  if (c === 'pending') {
    demoAction({ name: 'u13-demo-parent-approves', group: 'Under-13', label: `Parent approves${u13State.parentReady ? ' · done' : ''}`,
      onSelect: () => { u13State.parentReady = true; Object.assign(u13State.parent, SAMPLE_GRANTS); } });
    demoAction({ name: 'u13-demo-expired', group: 'Under-13', label: 'Email link ran out', onSelect: () => { u13State.consent = 'expired'; u13State.status = null; nav.refresh(); } });
    demoAction({ name: 'u13-demo-declined', group: 'Under-13', label: 'Parent said not now', onSelect: () => { Object.assign(u13State, { consent: 'declined', status: null, email: '' }); nav.refresh(); } });
  }
  return [...parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: true, ...next, onBack: null }).parts];
}

// ---- You're all set (consent approved) ------------------------------------------------------------
function approvedScreen(ctx) {
  const { kit, nav, menu } = ctx;
  const { top, inner, narrow } = centre(menu);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: "You're all set!", subtitle: 'Your parent finished setting up your account. Your workouts now save.' })];
  const badgeY = top + 235;
  const badge = kit.add({ kind: 'plate', noMat: true, name: 'ob-ready-badge', x: 800, y: badgeY, w: 140, h: 140, depth: 1.72, draw: (g, W, H) => {
    g.beginPath(); g.arc(W / 2, H / 2, 62, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill();
    g.strokeStyle = palette.panelFill; g.lineWidth = strokeWidth(10); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(W / 2 - 27, H / 2 + 2); g.lineTo(W / 2 - 7, H / 2 + 22); g.lineTo(W / 2 + 30, H / 2 - 20); g.stroke();
  } });
  const burst = celebrationBurst(kit, 'ob-ready-celebrate', 800, badgeY, false);
  setTimeout(() => { if (burst.alive && !burst.removing) { badge.flash = 1; burst.play(); } }, 450);
  const on = PARENT_PERMISSIONS.filter(([k]) => parentAllows(k)).map(([, label]) => label);
  const items = size => [
    { text: on.length ? 'Your parent turned on' : 'Your parent kept sharing off', size: TEXT_MIN, color: 'mutedText' },
    { text: on.length ? on.join(' · ') : 'Private workouts and saved progress', size, weight: 700 },
    { text: `${on.length < PARENT_PERMISSIONS.length ? 'Everything else is off. ' : ''}Your parent can see your saved workouts and change this.`, size: TEXT_MIN, color: 'mutedText' }];
  // The features text now runs to the panel's inner bottom: "Let's go" moved to the bottom-nav Next.
  const featuresTop = top + 330, room = centre(menu).bottom - 24 - featuresTop;
  const size = [BODY, 30, TEXT_MIN].find(s => layoutLines(items(s), inner).h <= room) ?? TEXT_MIN;
  parts.push(badge, burst, textPlate(ctx, 'u13-approved-features', 800, featuresTop, inner, items(narrow ? Math.min(size, 30) : size), { align: 'center' }));
  return [...parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: true, nextLabel: "Let's go", onNext: () => nav.go('home', {}), onBack: null }).parts];
}

// ---- Parent: Settings > Family and the dashboard (the parent's own adult account) -----------------
// Derrick 17:01: a parent signed into a normal adult account sees Settings > Family whenever children
// are linked. Family lists each child; selecting one opens that child's dashboard. Consent permissions
// live in Kai Family Connect (k-ID's parent portal): the dashboard shows them read-only with one
// external-link row (mocked). Activity/data, Download data, Delete account and Withdraw consent stay here.
const DASH = 'u13-parent-dashboard', FAMILY = 'u13-family';
narrowFramedScreens.add(DASH);
// The dashboard band starts below the phone panel switcher (tokens SWITCHED; equals the centre band off phones),
// so the narrow tabs never sit on the panel headings (overlap check, Dec 7).
let H, TOP, BOTTOM;
onTokens(() => { TOP = SWITCHED.top; BOTTOM = SWITCHED.bottom; H = BOTTOM - TOP; });
// Wide slots come from the live kit layout (kit.layout.columns, as the shared ParentDashboard body does), so in VR
// the three panels keep the kit's insets and gutters instead of the flat frame's edge-to-edge 30–1570 (critic r3 224).
const wide = () => { const [child, perms, data] = LAYOUT.columns([450, 600, 450]); return { child, perms, data }; };
const consentLine = rec => ({ approved: 'Given Dec 5, 2026', withdrawn: 'Withdrawn', deleted: 'Account deleted' }[rec.consent] ?? 'Waiting for you');
/** This record's parent allows the capability (rooms/movement/voice also need Friends). */
const recAllows = (rec, key) => rec.consent === 'approved' && rec.parent[key] === true && (!NEEDS_FRIENDS.has(key) || rec.parent.friends === true);
/** The dashboard's child: params.child, else the first linked child (the live signup child). */
const dashChild = params => childRecord(u13State.linked.includes(params?.child) ? params.child : CHILD.id);
/** Largest of the given sizes whose single line fits. */
const sizeFor = (value, room, sizes, weight = 700) => sizes.find(s => textWidth(value, s, weight) <= room) ?? sizes.at(-1);
function childPanel(ctx, x, w, { profile, rec }) {
  return panel(ctx.kit, 'u13-dash-child', x, TOP, w, H, (g, W) => {
    const inner = W - PAD * 2;
    T(g, 'Your child', PAD, 69, { size: H2, color: palette.text, max: inner });
    rr(g, PAD, 96, inner, 130, 18); g.fillStyle = palette.cardFill; g.fill();
    g.beginPath(); g.arc(PAD + 24 + 44, 161, 44, 0, Math.PI * 2); g.fillStyle = palette.rowFill; g.fill();
    strokeFloored(g, 32, () => drawMockAvatar(g, PAD + 24 + 44, 161, 32, profile.avatar));
    const tx = PAD + 24 + 88 + 24, room = PAD + inner - 20 - tx;
    T(g, profile.name, tx, 146, { size: sizeFor(profile.name, room, [H3, BODY, 30]), color: palette.text, max: room });
    T(g, 'Child account', tx, 178, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: room });
    T(g, profile.country, tx, 208, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: room });
    const ended = ['withdrawn', 'deleted'].includes(rec.consent);
    const friends = recAllows(rec, 'friends') ? (profile === CHILD ? ['sam_e', 'rio_k'] : ['juno_b']) : [ended ? 'None' : 'Friends is off'];
    const note = "You don't approve each friend. Your child accepts friends with a private code and can remove or block them.";
    const sub = ended ? 'Data deleted within 30 days.' : 'Private progress is always on.';
    const lh = Math.round(TEXT_MIN * 1.36), desc = TEXT_MIN * 0.3, fit = H - PAD - 226;
    // Consent block: label, value (+40), sub-line(s) (+32, wrapped to `w`). Friends block: label, names (+36, 34 apart).
    const consentH = w => 40 + 32 + (wrap(sub, w, TEXT_MIN).length - 1) * lh, friendsH = 36 + (friends.length - 1) * 34;
    const noteLines = w => wrap(note, w, TEXT_MIN).length;
    // Stacked (wide dashboard): consent, friends, note, gaps 42/52/50. The short MOBILE tablet panel (critic r1:
    // the note ran past the panel bottom) puts consent and friends side by side and narrows the gaps to fit.
    const stackedH = gaps => gaps[0] + consentH(inner) + gaps[1] + friendsH + gaps[2] + 36 + (noteLines(inner) - 1) * lh + desc;
    const colW = (inner - 24) / 2, sideH = gaps => gaps[0] + Math.max(consentH(colW), friendsH) + gaps[1] + 36 + (noteLines(inner) - 1) * lh + desc;
    const side = stackedH([20, 20, 20]) > fit && inner >= 480;
    let y = 226;
    if (!side) {
      const nominal = [42, 52, 50], k = Math.max(0, Math.min(1, (fit - stackedH([20, 20, 20])) / (stackedH(nominal) - stackedH([20, 20, 20]))));
      const [g1, g2, g3] = nominal.map(n => Math.round(20 + (n - 20) * k));
      y = consentBlock(PAD, y + g1, inner) + g2;
      y = friendsBlock(PAD, y) + g3;
    } else {
      const g = Math.max(12, Math.min(32, Math.floor((fit - sideH([0, 0])) / 2)));
      const top = y + g, bottom = Math.max(consentBlock(PAD, top, colW), friendsBlock(PAD + colW + 24, top));
      y = bottom + g;
    }
    // Last resort: the note keeps only the lines that fit above the inner bottom (never spills past the panel).
    const fitLines = Math.max(1, Math.floor((H - PAD - (y + 36) - desc) / lh) + 1);
    prose(g, note, PAD, y + 36, inner, { size: TEXT_MIN, lineH: lh, limit: Math.min(noteLines(inner), fitLines) });
    function consentBlock(x, y0, w) {
      T(g, 'Consent', x, y0, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: w });
      T(g, consentLine(rec), x, y0 + 40, { size: BODY, color: ended ? palette.mutedText : palette.highlight, max: w });
      return prose(g, sub, x, y0 + 72, w, { size: TEXT_MIN, lineH: lh, color: palette.text }) - lh;
    }
    function friendsBlock(x, y0) {
      T(g, 'Accepted friends', x, y0, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner });
      friends.forEach((name, i) => T(g, name, x, y0 + 36 + i * 34, { size: LABEL_SM, color: palette.text, max: inner }));
      return y0 + friendsH;
    }
  });
}
const SWITCH = 1.4;
// Critic r1 224/236: labels use a normal 1.2 line height and the On/Off column is measured, so "Friends can join
// workouts" stays on one line where it fits; rows are padded PAD top and bottom.
const permLabelRoom = w => w - PAD * 3 - textWidth('Off', BODY);
const blockedPerm = (rec, key) => NEEDS_FRIENDS.has(key) && !rec.parent.friends;
const permDesc = (rec, key, sub) => blockedPerm(rec, key) ? 'Needs Friends.' : sub;
const PERM = () => ({ name0: PAD + BODY * 0.8, nameStep: Math.round(BODY * 1.2), subGap: Math.round(BODY * 0.3 + TEXT_MIN * 1.05), subStep: Math.round(TEXT_MIN * 1.3) });
function permLayout(rec, W, [key, label, sub]) {
  const P = PERM(), names = wrap(label, permLabelRoom(W), BODY, 700), subs = wrap(permDesc(rec, key, sub), W - PAD * 2, TEXT_MIN);
  const subTop = P.name0 + (names.length - 1) * P.nameStep + P.subGap;
  return { P, names, subs, subTop, h: Math.ceil(subTop + (subs.length - 1) * P.subStep + TEXT_MIN * 0.3 + PAD) };
}
const permHeight = (rec, w, p) => permLayout(rec, w, p).h;
/** One read-only permission row: what Kai Family Connect currently allows (no in-app toggle). */
function permRow(ctx, rec, [key, label, sub], x, y, w, h) {
  return ctx.kit.add({ kind: 'plate', noMat: true, name: `u13-perm-${key}`, x, y, w, h, depth: 1.72, draw: (g, W, Hh) => {
    const on = recAllows(rec, key);
    rr(g, 0, 0, W, Hh, 16); g.fillStyle = palette.rowFill; g.fill();
    const { P, names, subs, subTop } = permLayout(rec, W, [key, label, sub]);
    names.forEach((line, n) => T(g, line, PAD, P.name0 + n * P.nameStep, { size: BODY, color: on ? palette.text : palette.mutedText, max: permLabelRoom(W) }));
    subs.forEach((line, n) => T(g, line, PAD, subTop + n * P.subStep, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - PAD * 2 }));
    T(g, on ? 'On' : 'Off', W - PAD, P.name0, { size: BODY, align: 'right', color: on ? palette.highlight : palette.mutedText, max: 100 });
  } });
}
/** Opens Kai Family Connect (mocked): a new browser tab flat; in VR, the existing Leaving VR step first. */
function openKai(ctx) {
  const { nav, menu } = ctx;
  u13State.kaiOpened++;
  if (menu.xr.active) nav.go('leave-vr', { why: 'open Kai Family Connect', from: nav.current, fromParams: { ...nav.params } });
  else window.open(KAI_FAMILY_CONNECT_URL, '_blank', 'noopener,noreferrer');
}
const permStore = {};
function permsPanel(ctx, x, w, { profile, rec }) {
  const name = profile.name, inner = w - PAD * 2, title = `What ${name} can use`;
  const subtitle = 'Set by you in Kai Family Connect. Your child still chooses what is on.';
  const lines = wrap(subtitle, inner, TEXT_MIN).slice(0, 2), titleSize = textWidth(title, H2) <= inner ? H2 : H3;
  const owner = panel(ctx.kit, 'u13-dash-perms', x, TOP, w, H, g => {
    T(g, title, PAD, 66, { size: titleSize, color: palette.text, max: inner });
    lines.forEach((line, i) => T(g, line, PAD, 106 + i * 32, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner }));
  });
  const top = TOP + 130 + (lines.length - 1) * 32;
  if (rec.consent !== 'approved') {
    return [owner, textPlate(ctx, 'u13-perms-ended', x, top + 12, inner, [{ text: 'Nothing is shared. Consent was withdrawn.', size: LABEL_SM, weight: 700 },
      { text: 'Your child can still play as a guest.', size: TEXT_MIN, color: 'mutedText' }], { fill: true })];
  }
  // External link row (kit button styling, browser glyph): the only way to change consent permissions.
  const linkY = BOTTOM - PAD - TARGET_MIN / 2;
  const kai = ctx.kit.add({ kind: 'plate', noMat: true, name: 'u13-kai-link', x, y: linkY, w: inner, h: TARGET_MIN, depth: 1.69, external: KAI_FAMILY_CONNECT_URL,
    draw: (g, W, Hh) => {
      rr(g, 0, 0, W, Hh, 18); g.fillStyle = palette.rowFill; g.fill();
      rr(g, 1, 1, W - 2, Hh - 2, 17); g.strokeStyle = palette.highlight; g.lineWidth = strokeWidth(2); g.stroke();
      const label = 'Change in Kai Family Connect', size = sizeFor(label, W - 120, [LABEL_SM, TEXT_MIN]);
      T(g, label, PAD, Hh / 2 + size * 0.36, { size, color: palette.text, max: W - 120 });
      glyph(g, 'browser', W - PAD - 18, Hh / 2, 13, palette.highlight);
    }, onSelect: () => openKai(ctx) });
  const items = PARENT_PERMISSIONS.map(p => ({ h: width => permHeight(rec, width, p), make: (px, py, pw, ph) => permRow(ctx, rec, p, px, py, pw, ph) }));
  const key = `${DASH}:${profile.id}`;
  if (permStore.route !== key) { permStore.route = key; permStore.offset = 0; }
  // Explicit owner panel: in VR every row, arrow and the link turn with the yawed side panel (critic r3 224).
  return [owner, ...[...scrollList(ctx, { id: 'u13-perms', owner, x, top, w: inner, h: linkY - TARGET_MIN / 2 - TARGET_GAP - top, items, store: permStore, snap: true, pinArrows: true }), kai].map(it => Object.assign(it, { panel: owner }))];
}
function dataPanel(ctx, x, w, { profile, rec }) {
  const { nav } = ctx, inner = w - PAD * 2, ended = rec.consent !== 'approved';
  const rows = [['This week', ended ? 'No activity' : profile.week ?? '3 workouts · 64 min'], ['Saved', ended ? 'Being deleted' : 'Workouts, scores, friends'], ['Never saved', 'Camera video or voice']];
  // Rows end TARGET_GAP above the buttons on the panel's inner bottom (critic r1: on the short MOBILE tablet panel
  // "Camera video or voice" ran into Download data). Three stacked buttons when the 80 px row pitch fits above them;
  // otherwise Delete and Withdraw share the bottom row (Download full width above) and the pitch narrows to 64.
  const rowsH = pitch => 120 + 2 * pitch + 34 + LABEL_SM * 0.3;
  const btnTop = n => H - PAD - n * TARGET_MIN - (n - 1) * TARGET_GAP;
  const stacked = rowsH(64) + TARGET_GAP <= btnTop(3);
  const buttonsTop = btnTop(stacked ? 3 : 2), rowPitch = Math.max(56, Math.min(80, (buttonsTop - TARGET_GAP - rowsH(0)) / 2));
  const owner = panel(ctx.kit, 'u13-dash-data', x, TOP, w, H, g => {
    T(g, 'Activity & data', PAD, 69, { size: sizeFor('Activity & data', inner, [H2, H3]), color: palette.text, max: inner });
    rows.forEach(([label, value], i) => {
      const y = 120 + i * rowPitch;
      T(g, label, PAD, y, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: inner });
      T(g, value, PAD, y + 34, { size: sizeFor(value, inner, [LABEL_SM, TEXT_MIN]), color: palette.text, max: inner });
    });
  });
  const rowY = r => BOTTOM - PAD - TARGET_MIN / 2 - r * (TARGET_MIN + TARGET_GAP), half = (inner - TARGET_GAP) / 2;
  const slot = stacked ? i => [x, rowY(2 - i), inner] : i => i === 0 ? [x, rowY(1), inner] : [x + (i === 1 ? -1 : 1) * (half + TARGET_GAP) / 2, rowY(0), half];
  const btn = (i, key, label, onSelect, opts) => { const [bx, by, bw] = slot(i); return pageButton(ctx, key, label, bx, by, bw, onSelect, opts); };
  const download = btn(0, 'u13-download', rec.downloaded ? 'Download ready · 24 h' : 'Download data', () => {
    rec.downloaded = true; download.label = 'Download ready · 24 h'; download.redraw();
  }, { disabled: rec.consent === 'deleted' });
  return [owner, ...[download,
    btn(1, 'u13-delete', 'Delete account', () => nav.go('u13-parent-confirm', { action: 'delete', child: profile.id }), { disabled: ended }),
    btn(2, 'u13-withdraw', 'Withdraw consent', () => nav.go('u13-parent-confirm', { action: 'withdraw', child: profile.id }), { disabled: ended })]
    .map(it => Object.assign(it, { panel: owner }))];   // the buttons turn with the yawed VR side panel (critic r3 224)
}
function dashboard(ctx) {
  const { nav, menu, params = {} } = ctx;
  homeV2State.panel = 'settings';
  const child = dashChild(params);
  // Review stand-in for the parent's changes in Kai Family Connect: flip one permission and come back.
  for (const [key, label] of PARENT_PERMISSIONS) demoAction({ name: `u13-kai-${key}`, group: 'Kai Family Connect',
    label: `Kai: ${label} · ${child.rec.parent[key] ? 'on → off' : 'off → on'}`, onSelect: () => {
      child.rec.parent[key] = !child.rec.parent[key];
      // The parent's permission is a ceiling: turning one off also turns the child's own choice off.
      if (child.rec === u13State) for (const [childKey, parentKey] of CHILD_OPTIONS) if (!parentAllows(parentKey)) u13State.child[childKey] = false;
      nav.refresh();
    } });
  if (isNarrow(menu)) {
    const tabs = [{ key: 'child', label: 'Child' }, { key: 'perms', label: 'Features' }, { key: 'data', label: 'Data' }];
    if (!tabs.some(t => t.key === u13State.dashTab)) u13State.dashTab = 'child';
    const { x, width } = NARROW, t = u13State.dashTab;
    const body = t === 'perms' ? permsPanel(ctx, x, width, child) : t === 'data' ? dataPanel(ctx, x, width, child) : [childPanel(ctx, x, width, child)];
    return [...panelSwitcher(ctx, { id: 'u13-dash', tabs, selected: t, onSelect: key => { u13State.dashTab = key; nav.refresh(); } }), ...body];
  }
  const W = wide();
  return [childPanel(ctx, W.child.x, W.child.w, child), ...permsPanel(ctx, W.perms.x, W.perms.w, child), ...dataPanel(ctx, W.data.x, W.data.w, child)];
}
/** Settings > Family: one row per linked child; selecting one opens that child's dashboard. */
function family(ctx) {
  const { kit, nav, menu } = ctx;
  homeV2State.panel = 'settings';
  const kids = linkedChildren();
  const p = page(ctx, 'u13-family-panel', { w: pageWidth(menu, PAGE.card), title: 'Family',
    subtitle: kids.length > 1 ? 'Your linked children. Select one to see their dashboard.' : 'Your linked child. Select to see their dashboard.' });
  const { inner, contentTop } = p.page, ROW = 130;
  const out = [p];
  kids.forEach(({ profile, rec }, i) => {
    const ended = rec.consent !== 'approved';
    out.push(kit.add({ kind: 'plate', noMat: true, name: `u13-family-child-${profile.id}`, x: 800, y: contentTop + 12 + ROW / 2 + i * (ROW + TARGET_GAP), w: inner, h: ROW, depth: 1.7,
      draw: (g, W, Hh) => {
        rr(g, 0, 0, W, Hh, 18); g.fillStyle = palette.rowFill; g.fill();
        g.beginPath(); g.arc(PAD + 44, Hh / 2, 44, 0, Math.PI * 2); g.fillStyle = palette.cardFill; g.fill();
        strokeFloored(g, 32, () => drawMockAvatar(g, PAD + 44, Hh / 2, 32, profile.avatar));
        const tx = PAD + 88 + PAD, room = W - tx - 70;
        T(g, profile.name, tx, Hh / 2 - 6, { size: sizeFor(profile.name, room, [H3, BODY, 30]), color: palette.text, max: room });
        T(g, `Age ${profile.age} · ${ended ? consentLine(rec) : 'Consent given'}`, tx, Hh / 2 + 32, { size: TEXT_MIN, weight: 400, color: ended ? palette.mutedText : palette.highlight, max: room });
        g.save(); g.translate(W - PAD - 18, Hh / 2); g.strokeStyle = palette.text; g.lineWidth = strokeWidth(3); g.lineCap = 'round';
        g.beginPath(); g.moveTo(-6, -12); g.lineTo(6, 0); g.lineTo(-6, 12); g.stroke(); g.restore();
      }, onSelect: () => nav.go(DASH, { child: profile.id, from: FAMILY }) }));
  });
  const noteTop = contentTop + 12 + kids.length * (ROW + TARGET_GAP);
  out.push(textPlate(ctx, 'u13-family-note', 800, noteTop, inner, [
    { text: 'You change what each child can use in Kai Family Connect. Data, downloads and deleting stay here.', size: TEXT_MIN, color: 'mutedText' }]));
  return out;
}
function confirmScreen(ctx) {
  const { nav, menu, params } = ctx;
  homeV2State.panel = 'settings';
  const { profile, rec } = dashChild(params), del = params.action === 'delete', name = profile.name;
  const p = page(ctx, 'u13-confirm-panel', { w: pageWidth(menu, PAGE.card), title: del ? `Delete ${name}'s account?` : 'Withdraw consent?',
    subtitle: del ? 'This cannot be undone.' : 'You can give consent again later.' });
  const body = del
    ? [{ text: 'Saved workouts, friends and settings are deleted within 30 days.', size: BODY }, { text: 'Copies friends already downloaded cannot be recalled.', size: TEXT_MIN, color: 'mutedText' }]
    : [{ text: `${name} can no longer use this account. Sharing stops now.`, size: BODY }, { text: 'Their data is deleted within 30 days. They can still play as a guest.', size: TEXT_MIN, color: 'mutedText' }];
  const back = () => nav.go(DASH, { child: profile.id });
  return [p, textPlate(ctx, 'u13-confirm-body', 800, p.page.contentTop + 12, p.page.inner, body, { fill: true }),
    ...actionRow(ctx, p, [['u13-confirm-cancel', 'Cancel', back], ['u13-confirm-yes', del ? 'Delete account' : 'Withdraw', () => {
      rec.consent = del ? 'deleted' : 'withdrawn';
      for (const k of Object.keys(rec.parent)) rec.parent[k] = false;
      if (rec === u13State) for (const k of Object.keys(u13State.child)) u13State.child[k] = false;
      back();
    }, { primary: true }]])];
}
// Settings > Family appears only for a signed-in parent with linked children (first, before Audio).
registerSettingsEntries(({ nav }) => isLinkedParent()
  ? [['family', 'Family', () => { homeV2State.panel = 'settings'; nav.go(FAMILY, { from: 'home-v2', fromParams: { panel: 'settings' } }); }]] : []);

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
  { name: 'u13-demo-parent-signed-in', group: 'Under-13', label: 'Parent signed in', onSelect: () => {
    if (!['approved', 'withdrawn', 'deleted'].includes(u13State.consent)) { u13State.consent = 'approved'; u13State.email ||= 'parent@example.com'; Object.assign(u13State.parent, SAMPLE_GRANTS); }
    becomeParent(1); homeV2State.panel = 'settings'; nav.go('home-v2', { panel: 'settings' });
  } },
  { name: 'u13-demo-parent-two', group: 'Under-13', label: 'Parent signed in · 2 children', onSelect: () => {
    if (!['approved', 'withdrawn', 'deleted'].includes(u13State.consent)) { u13State.consent = 'approved'; u13State.email ||= 'parent@example.com'; Object.assign(u13State.parent, SAMPLE_GRANTS); }
    becomeParent(2); homeV2State.panel = 'settings'; nav.go(FAMILY, { from: 'home-v2', fromParams: { panel: 'settings' } });
  } },
  { name: 'u13-demo-dashboard', group: 'Under-13', label: 'Parent dashboard', onSelect: () => {
    if (!['approved', 'withdrawn', 'deleted'].includes(u13State.consent)) { u13State.consent = 'approved'; u13State.email ||= 'parent@example.com'; }
    becomeParent(); nav.go(DASH, { child: CHILD.id });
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
  'u13-parent': { build: askParent, strip: false, onboarding: true, back: p => ['country', p.countryParams || {}], onXr: ({ nav }) => { nav.params.typing = false; nav.refresh(); } },
  'u13-pending': { build: pendingScreen, strip: false, onboarding: true, back: p => ['u13-parent', { email: u13State.email, countryParams: p.countryParams }] },
  'u13-approved': { build: approvedScreen, strip: false, onboarding: true, back: () => ['home', {}] },
  // Parent's view (shared Home v2 bars).
  [FAMILY]: { build: family, back: () => ['home-v2', { panel: 'settings' }] },
  [DASH]: { build: dashboard, back: p => isLinkedParent() ? [FAMILY, { from: 'home-v2', fromParams: { panel: 'settings' } }] : ['home-v2', { panel: 'settings' }] },
  'u13-parent-confirm': { build: confirmScreen, back: p => [DASH, { child: p.child }] },
  // A consented child's Settings > Multiplayer Options; everyone else keeps the adult/teen page.
  'settings-multiplayer': { ...adultMultiplayer, build: ctx => childAccount() ? childOptions(ctx) : adultMultiplayer.build(ctx) },
};
