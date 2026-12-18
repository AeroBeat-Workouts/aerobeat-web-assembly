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
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createParentEmailScreen, createParentConsentStatusScreen, createParentApprovedScreen, createChildOptionsScreen,
  createParentDashboardScreen, createFamilyScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { state, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { demoAction, registerDemoStates } from './demo-picker.js';
import { multiplayerScreens, restrictMultiplayer, resetMultiplayerRegistration } from './screens-multiplayer.js';
import { drawMockAvatar } from './screens-account.js';
import { strokeFloored } from './screens-avatar-v2.js';
import { homeV2State, registerFamilyAction } from './screens-home-v2.js';
import { CHILD_STEPS } from './screens-country.js';
export { CHILD_STEPS, CHILD_MARKETS } from './screens-country.js';
import { needsParentConsent } from './kai-mock.js';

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
  parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)),
  /** The signed-in adult's linked children (ids): [] for most adults; Settings > Family appears when any. */
  linked: [], kaiOpened: 0, sibling: null,
};
export function resetU13() {
  Object.assign(u13State, { consent: 'none', email: '', status: null, resent: false, parentReady: false, downloaded: false,
    parent: off(PARENT_PERMISSIONS.map(([k]) => k)), child: off(CHILD_OPTIONS.map(([k]) => k)), linked: [], kaiOpened: 0, sibling: freshSibling() });
}
function freshSibling() { return { consent: SIBLING.consent, parent: { ...SIBLING.parent }, downloaded: false }; }
u13State.sibling = freshSibling();
/** A linked child's profile plus its mutable consent record (the first child is the live signup's u13State). */
const childRecord = id => id === SIBLING.id ? { profile: SIBLING, rec: u13State.sibling } : { profile: CHILD, rec: u13State };
export const linkedChildren = () => u13State.linked.map(childRecord);
/** A parent signed into their own adult account with at least one linked child sees Settings > Family. */
export const isLinkedParent = () => signedIn() && state.age === 'adult' && state.handle === PARENT.handle
  && u13State.linked.length > 0 && u13State.linked.every(id => id === CHILD.id || id === SIBLING.id)
  && linkedChildren().every(({ rec }) => ['approved', 'withdrawn', 'deleted'].includes(rec.consent));

// Reject stale navigation before childRecord can substitute the default child.
export function familyRouteAllowed(id, params) {
  if (id === FAMILY) return isLinkedParent();
  if (id !== DASH && id !== 'u13-parent-confirm') return true;
  if (!isLinkedParent() || !u13State.linked.includes(params.child)) return false;
  return id === DASH || (childRecord(params.child).rec.consent === 'approved'
    && ['withdraw', 'delete'].includes(params.action));
}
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
const playAsGuest = nav => { state.account = 'guest'; state.chrome?.rebuild(); state.inputReady ? nav.go('home-v2', { panel: 'home' }) : nav.go('setup', {}); };
// Every body below is a kit presenter (@aerobeat/web-ui/screens) mounted through shared-screen.js. This host supplies
// the copy, the review-local consent facts and capabilities, and keeps routing, the onboarding shell (tracker,
// Back/Next), text entry, Kai Family Connect and every outcome. Local changes publish a new model (screen.update);
// nothing changes optimistically inside a presenter.
const on = label => ({ label, available: true, disabled: false });
const live = (nav, route, params) => nav.current === route && (!params || nav.params === params);

// ---- Ask a parent (signup step 'parent') ---------------------------------------------------------
// The kit's shared text entry in email mode (Derrick 17:01; producer c97560b): flat, a hidden type=email
// input focused by tapping the field; VR, the world keyboard with @ and . keys (no Quest system keyboard).
// While the VR keyboard is up the presenter hides the info and buttons, as Country does.
const EMAIL_MAX = 128;
function askParent(ctx) {
  const { nav, menu, params, textEntry } = ctx;
  params.email ??= u13State.email;
  let entryOpen = false, ob = null;
  const vrTyping = () => Boolean(menu.xr.active) && entryOpen;
  const model = () => ({ title: 'Ask a parent', subtitle: 'Ask your parent to finish setting up your account.',
    email: params.email, placeholder: menu.xr.active ? "Select to type your parent's email" : "Tap to type your parent's email",
    status: params.email && !entryOpen && !validEmail(params.email) ? 'Check the email address.' : null,
    info: ["We'll email your parent once. Nothing is shared until they say yes.", 'They choose what you can use. Friends and voice start off.'],
    note: 'You can play as a guest while you wait.', typing: entryOpen,
    emailEntry: { available: true, disabled: false }, privacy: on('Privacy policy'), guest: on('Play as guest'), busy: false, disabled: false });
  const publish = () => { if (live(nav, 'u13-parent', params)) { screen.update(model()); ob?.setCanNext(validEmail(params.email) && !vrTyping()); } };
  const screen = mountScreen(ctx, createParentEmailScreen, { model: model(), actions: {
    requestEmail(value) {
      const end = () => { entryOpen = false; publish(); };
      const cancel = textEntry.requestQuery({ mode: 'email', value: value ?? '', label: 'Parent email', maxLength: EMAIL_MAX,
        onChange: next => { params.email = next.replace(/\s+/g, '').slice(0, EMAIL_MAX); publish(); }, onSubmit: end, onCancel: end });
      entryOpen = true; publish();
      return () => { entryOpen = false; cancel?.(); };
    },
    privacy: () => nav.go('privacy-policy', { from: 'u13-parent', fromParams: params }),
    guest: () => playAsGuest(nav),
  } });
  ob = buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: validEmail(params.email), nextLabel: 'Send',
    onBack: () => nav.back(),
    onNext: () => {
      if (!validEmail(params.email) || vrTyping()) return;
      Object.assign(u13State, { email: params.email, consent: 'pending', status: null, resent: false, parentReady: false });
      nav.go('u13-pending', { countryParams: params.countryParams });
    } });
  return [...screen.parts, ...ob.parts];
}

// ---- Waiting for your parent (also: link ran out, parent said not now) --------------------------
const PENDING_COPY = {
  pending: { title: 'Waiting for your parent', subtitle: () => `We sent an email to ${maskEmail(u13State.email)}.` },
  expired: { title: 'The email ran out', subtitle: () => "Your parent didn't finish in 7 days." },
  declined: { title: 'Your parent said not now', subtitle: () => 'Maybe later! You can still play as a guest.' },
};
const message = (text, tone = 'text') => ({ text, role: 'message', tone }), note = text => ({ text, role: 'note', tone: 'muted' });
function statusParagraphs() {
  const c = u13State.consent, s = u13State.status;
  if (c === 'expired') return [message('Send it again, or play as a guest for now.')];
  if (c === 'declined') return [message('Your account was not set up. Nothing was saved.'), note('We deleted the email address.')];
  if (s === 'notYet') return [message('Not yet. Ask your parent to check their email.', 'highlight'), note('The link works for 7 days.')];
  if (s === 'resent') return [message('We sent the email again.', 'highlight'), note('You can send it again only once.')];
  return [message('Ask them to check their inbox and follow the link.'), note('The link works for 7 days.')];
}
const control = (intent, label, enabled = true) => ({ intent, label, enabled, disabled: !enabled });
// Ceremony rule (Derrick Quest 3 review Dec 7 12:22): each step's next/confirm is the bottom-nav Next
// (kit ob-next); the centre panel keeps only the other choices (Resend, Change email, Play as guest, Ask again).
function pendingScreen(ctx) {
  const { nav, params } = ctx;
  if (!PENDING_COPY[u13State.consent]) u13State.consent = 'pending';
  const c = u13State.consent, copy = PENDING_COPY[c];
  const model = () => ({ title: copy.title, subtitle: copy.subtitle(), paragraphs: statusParagraphs(), busy: false, disabled: false,
    controls: c === 'pending' ? [[control('resend', u13State.resent ? 'Sent again' : 'Resend email', !u13State.resent), control('changeEmail', 'Change email')], [control('playGuest', 'Play as guest')]]
      : c === 'expired' ? [[control('changeEmail', 'Change email'), control('playGuest', 'Play as guest')]] : [[control('askAgain', 'Ask again')]] });
  const publish = () => { if (live(nav, 'u13-pending', params)) screen.update(model()); };
  const changeEmail = email => nav.go('u13-parent', { email, countryParams: params.countryParams });
  const screen = mountScreen(ctx, createParentConsentStatusScreen, { model: model(), actions: {
    resend() { if (u13State.resent) return; Object.assign(u13State, { resent: true, status: 'resent' }); publish(); },
    changeEmail: () => changeEmail(u13State.email),
    askAgain: () => changeEmail(''),
    playGuest: () => playAsGuest(nav),
  } });
  const next = c === 'pending' ? { nextLabel: 'Check', onNext: () => {
      if (u13State.parentReady) { becomeChild('approved'); nav.go('u13-approved', {}); }
      else { u13State.status = 'notYet'; publish(); }
    } }
    : c === 'expired' ? { nextLabel: 'Send', onNext: () => { Object.assign(u13State, { consent: 'pending', status: 'resent', resent: false, parentReady: false }); nav.refresh(); } }
    // Declined: Continue plays as a guest; Ask again is the other choice.
    : { nextLabel: 'Continue', onNext: () => playAsGuest(nav) };
  if (c === 'pending') {
    demoAction({ name: 'u13-demo-parent-approves', group: 'Under-13', label: `Parent approves${u13State.parentReady ? ' · done' : ''}`,
      onSelect: () => { u13State.parentReady = true; Object.assign(u13State.parent, SAMPLE_GRANTS); } });
    demoAction({ name: 'u13-demo-expired', group: 'Under-13', label: 'Email link ran out', onSelect: () => { u13State.consent = 'expired'; u13State.status = null; nav.refresh(); } });
    demoAction({ name: 'u13-demo-declined', group: 'Under-13', label: 'Parent said not now', onSelect: () => { Object.assign(u13State, { consent: 'declined', status: null, email: '' }); nav.refresh(); } });
  }
  return [...screen.parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: true, ...next, onBack: null }).parts];
}

// ---- You're all set (consent approved) ------------------------------------------------------------
function approvedScreen(ctx) {
  const { nav } = ctx;
  const granted = PARENT_PERMISSIONS.filter(([k]) => parentAllows(k)).map(([, label]) => label);
  const screen = mountScreen(ctx, createParentApprovedScreen, { model: { title: "You're all set!",
    subtitle: 'Your parent finished setting up your account. Your workouts now save.', showBadge: true, celebrate: true,
    paragraphs: [
      { text: granted.length ? 'Your parent turned on' : 'Your parent kept sharing off', role: 'note', tone: 'muted' },
      { text: granted.length ? granted.join(' · ') : 'Private workouts and saved progress', role: 'body', tone: 'text' },
      { text: `${granted.length < PARENT_PERMISSIONS.length ? 'Everything else is off. ' : ''}Your parent can see your saved workouts and change this.`, role: 'note', tone: 'muted' }] }, actions: {} });
  return [...screen.parts, ...buildOnboardingNav(ctx, { step: 'parent', steps: CHILD_STEPS, canNext: true, nextLabel: "Let's go", onNext: () => nav.go('home-v2', { panel: 'home' }), onBack: null }).parts];
}

// ---- Parent: Settings > Family and the dashboard (the parent's own adult account) -----------------
// Derrick 17:01: a parent signed into a normal adult account sees Settings > Family whenever children
// are linked. Family lists each child; selecting one opens that child's dashboard. Consent permissions
// live in Kai Family Connect (k-ID's parent portal): the dashboard shows them read-only with one
// external-link row (mocked). Activity/data, Download data, Delete account and Withdraw consent stay here.
const DASH = 'u13-parent-dashboard', FAMILY = 'u13-family';
narrowFramedScreens.add(DASH);
const consentLine = rec => ({ approved: 'Given Dec 5, 2026', withdrawn: 'Withdrawn', deleted: 'Account deleted' }[rec.consent] ?? 'Waiting for you');
const ended = rec => ['withdrawn', 'deleted'].includes(rec.consent);
/** This record's parent allows the capability (rooms/movement/voice also need Friends). */
const recAllows = (rec, key) => rec.consent === 'approved' && rec.parent[key] === true && (!NEEDS_FRIENDS.has(key) || rec.parent.friends === true);
/** The dashboard's child: params.child, else the first linked child (the live signup child). */
const dashChild = params => childRecord(u13State.linked.includes(params?.child) ? params.child : CHILD.id);
/** The mock avatar as decoded artwork (88 px: the presenters' 44 px disc, art radius 32), one canvas per avatar. */
const avatars = new Map();
function avatarArt(id) {
  if (!avatars.has(id)) {
    const c = document.createElement('canvas'); c.width = c.height = 88;
    const g = c.getContext('2d'); strokeFloored(g, 32, () => drawMockAvatar(g, 44, 44, 32, id));
    avatars.set(id, c);
  }
  return avatars.get(id);
}
function dashboardModel({ profile, rec }) {
  const approved = rec.consent === 'approved', over = ended(rec);
  return { childId: profile.id, busy: false, disabled: false,
    child: { title: 'Your child', name: profile.name, accountLabel: 'Child account', country: profile.country, avatar: avatarArt(profile.avatar),
      consent: { id: 'consent', label: 'Consent', value: consentLine(rec), tone: over ? 'muted' : 'highlight' },
      consentNote: over ? 'Data deleted within 30 days.' : 'Private progress is always on.', friendsLabel: 'Accepted friends',
      friendsNames: recAllows(rec, 'friends') ? (profile === CHILD ? ['sam_e', 'rio_k'] : ['juno_b']) : [over ? 'None' : 'Friends is off'],
      friendsNote: "You don't approve each friend. Your child accepts friends with a private code and can remove or block them." },
    features: { title: `What ${profile.name} can use`, subtitle: 'Set by you in Kai Family Connect. Your child still chooses what is on.',
      status: approved ? null : { text: `Nothing is shared. ${rec.consent === 'deleted' ? 'The account was deleted.' : 'Consent was withdrawn.'} Your child can still play as a guest.`, tone: 'text' },
      permissions: approved ? PARENT_PERMISSIONS.map(([key, title, detail]) => ({ id: key, title, value: recAllows(rec, key), valueLabel: null, tone: null,
        detail: NEEDS_FRIENDS.has(key) && !rec.parent.friends ? 'Needs Friends.' : detail })) : [],
      // External link: the only way to change consent permissions.
      portal: approved ? { ...on('Change in Kai Family Connect'), status: null } : null },
    data: { title: 'Activity & data', rows: [
      { id: 'week', label: 'This week', value: over ? 'No activity' : profile.week ?? '3 workouts · 64 min', tone: 'text' },
      { id: 'saved', label: 'Saved', value: over ? 'Being deleted' : 'Workouts, scores, friends', tone: 'text' },
      { id: 'never', label: 'Never saved', value: 'Camera video or voice', tone: 'text' }],
      download: { label: rec.downloaded ? 'Download ready · 24 h' : 'Download data', available: true, disabled: rec.consent === 'deleted', status: null },
      deleteAccount: { label: 'Delete account', available: true, disabled: over, status: null },
      withdrawConsent: { label: 'Withdraw consent', available: true, disabled: over, status: null } } };
}
/** Opens Kai Family Connect (mocked): a new browser tab flat; in VR, the existing Leaving VR step first. */
function openKai(ctx) {
  const { nav, menu } = ctx;
  u13State.kaiOpened++;
  if (menu.xr.active) nav.go('leave-vr', { why: 'open Kai Family Connect', from: nav.current, fromParams: { ...nav.params } });
  else window.open(KAI_FAMILY_CONNECT_URL, '_blank', 'noopener,noreferrer');
}
function dashboard(ctx) {
  const { nav, params = {} } = ctx;
  homeV2State.panel = 'settings';
  const child = dashChild(params);
  const publish = () => { if (live(nav, DASH, params)) screen.update(dashboardModel(child)); };
  const confirm = action => nav.go('u13-parent-confirm', { action, child: child.profile.id });
  const screen = mountScreen(ctx, createParentDashboardScreen, { model: dashboardModel(child), actions: {
    openParentPortal: () => openKai(ctx),
    downloadData() { child.rec.downloaded = true; publish(); },
    deleteAccount: () => confirm('delete'),
    withdrawConsent: () => confirm('withdraw'),
  } });
  // Review stand-in for the parent's changes in Kai Family Connect: flip one permission and come back.
  for (const [key, label] of PARENT_PERMISSIONS) demoAction({ name: `u13-kai-${key}`, group: 'Kai Family Connect',
    label: `Kai: ${label} · ${child.rec.parent[key] ? 'on → off' : 'off → on'}`, onSelect: () => {
      child.rec.parent[key] = !child.rec.parent[key];
      // The parent's permission is a ceiling: turning one off also turns the child's own choice off.
      if (child.rec === u13State) syncChildChoices();
      publish();
    } });
  return screen.parts;
}
/** Settings > Family: one row per linked child; selecting one opens that child's dashboard. */
function family(ctx) {
  const { nav } = ctx;
  homeV2State.panel = 'settings';
  const kids = linkedChildren();
  return mountScreen(ctx, createFamilyScreen, { model: { view: 'list', title: 'Family', busy: false, disabled: false,
    subtitle: kids.length > 1 ? 'Your linked children. Select one to see their dashboard.' : 'Your linked child. Select to see their dashboard.',
    rows: kids.map(({ profile, rec }) => ({ id: profile.id, name: profile.name, avatar: avatarArt(profile.avatar), available: true, disabled: false,
      meta: `Age ${profile.age} · ${ended(rec) ? consentLine(rec) : 'Consent given'}`, metaTone: ended(rec) ? 'muted' : 'highlight' })),
    note: 'You change what each child can use in Kai Family Connect. Data, downloads and deleting stay here.' },
  actions: { selectChild: id => nav.go(DASH, { child: id, from: FAMILY }) } }).parts;
}
function confirmScreen(ctx) {
  const { nav, params } = ctx;
  homeV2State.panel = 'settings';
  const { profile, rec } = dashChild(params), del = params.action === 'delete', name = profile.name;
  const back = () => nav.go(DASH, { child: profile.id });
  return mountScreen(ctx, createFamilyScreen, { model: { view: 'confirmation', childId: profile.id, busy: false, disabled: false,
    title: del ? `Delete ${name}'s account?` : 'Withdraw consent?', subtitle: del ? 'This cannot be undone.' : 'You can give consent again later.',
    paragraphs: del
      ? [{ text: 'Saved workouts, friends and settings are deleted within 30 days.', role: 'body', tone: 'text' }, { text: 'Copies friends already downloaded cannot be recalled.', role: 'note', tone: 'muted' }]
      : [{ text: `${name} can no longer use this account. Sharing stops now.`, role: 'body', tone: 'text' }, { text: 'Their data is deleted within 30 days. They can still play as a guest.', role: 'note', tone: 'muted' }],
    cancel: on('Cancel'), confirm: on(del ? 'Delete account' : 'Withdraw') },
  actions: { cancel: back, confirm() {
    rec.consent = del ? 'deleted' : 'withdrawn';
    for (const k of Object.keys(rec.parent)) rec.parent[k] = false;
    if (rec === u13State) for (const k of Object.keys(u13State.child)) u13State.child[k] = false;
    back();
  } } }).parts;
}
// Settings > Family appears only for a signed-in parent with linked children.
registerFamilyAction(({ nav }) => isLinkedParent()
  ? () => { homeV2State.panel = 'settings'; nav.go(FAMILY, { from: 'home-v2', fromParams: { panel: 'settings' } }); } : undefined);

// ---- Child Settings > Multiplayer Options: parent-managed rows are locked ---------------------------
/** Host policy: the parent's permission is a ceiling, so a choice the parent does not allow is off. */
function syncChildChoices() { for (const [key, parentKey] of CHILD_OPTIONS) if (!parentAllows(parentKey)) u13State.child[key] = false; }
function childOptions(ctx) {
  const { nav, params = {} } = ctx;
  homeV2State.panel = 'settings';
  syncChildChoices();
  const model = () => ({ title: 'Multiplayer Options', subtitle: 'Your parent chooses what you can use. You choose what is on.', busy: false, disabled: false,
    rows: CHILD_OPTIONS.map(([id, parentKey, title, detail]) => { const managed = !parentAllows(parentKey);
      return { id, title, detail, value: u13State.child[id], managed, managedLabel: managed ? 'Managed by your parent' : null, available: true, disabled: false }; }) });
  const screen = mountScreen(ctx, createChildOptionsScreen, { model: model(), actions: {
    setOption(id, value) {
      const option = CHILD_OPTIONS.find(([key]) => key === id);
      if (!option || !parentAllows(option[1])) return;
      u13State.child[id] = value;
      if (live(nav, 'settings-multiplayer', params)) screen.update(model());
    },
  } });
  return screen.parts;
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
  'u13-parent': { build: askParent, strip: false, onboarding: true, back: p => ['country', p.countryParams || {}], onXr: ({ nav }) => nav.refresh() },
  'u13-pending': { build: pendingScreen, strip: false, onboarding: true, back: p => ['u13-parent', { email: u13State.email, countryParams: p.countryParams }] },
  'u13-approved': { build: approvedScreen, strip: false, onboarding: true, back: () => ['home-v2', { panel: 'home' }] },
  // Parent's view (shared Home v2 bars).
  [FAMILY]: { build: family, back: () => ['home-v2', { panel: 'settings' }] },
  [DASH]: { build: dashboard, back: p => isLinkedParent() ? [FAMILY, { from: 'home-v2', fromParams: { panel: 'settings' } }] : ['home-v2', { panel: 'settings' }] },
  'u13-parent-confirm': { build: confirmScreen, back: p => [DASH, { child: p.child }] },
  // A consented child's Settings > Multiplayer Options; everyone else keeps the adult/teen page.
  'settings-multiplayer': { ...adultMultiplayer, build: ctx => childAccount() ? childOptions(ctx) : adultMultiplayer.build(ctx) },
};
