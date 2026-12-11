// Current shared Settings review bodies. No services, persistence, grants, theme swaps or uploads.
// Parent merges socialSettingsScreens into the canonical Home Settings registry.
import { palette, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { nkPage } from './settings-page.js';
import { demoAction } from './demo-picker.js';
import { state } from './data.js';

export const socialSettingsState = {
  themes: {
    fixture: 'unearned-free', tier: 'free', account: 'fixture-owner', collection: 'ready',
    earnedThemeIds: [], completedWorkouts: 0, savedThemeId: 'aqua',
  },
  ghosts: {
    fixture: 'guest-local', tier: 'guest', account: null, source: 'off', localBest: true,
    friend: 'accepted', eligibleCurrentRun: false, busy: false, currentRunId: 'current-run',
    currentStatus: 'unshared', manage: false, selectedRunId: 'older-run',
    ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'shared' }],
  },
};
const paid = tier => tier === 'paid' || tier === 'pro' || tier === 'premium' || tier === 'admin';
const themeCatalog = [
  { id: 'aqua', title: 'Aqua', requirement: 'Default · no achievement required' },
  { id: 'frutiger-aero', title: 'Aero', requirement: 'Aero · complete 5 workouts' },
  { id: 'winter-holidays', title: 'Winter Holidays', requirement: 'Winter Visitor · any workout Dec 18–26 UTC inclusive' },
  { id: 'new-years', title: 'New Year’s', requirement: 'Midnight Mover · any workout Dec 28–Jan 2 UTC inclusive' },
];
function effectiveEarned(s) {
  return s.account && s.collection === 'ready' ? s.earnedThemeIds : [];
}
function effectiveTheme(s) {
  return s.savedThemeId === 'aqua' || (paid(s.tier) && effectiveEarned(s).includes(s.savedThemeId)) ? s.savedThemeId : 'aqua';
}
// Common kit pages (settings-page.js) at the VR legibility tokens. Buttons keep their keys and the legacy pill
// fields; a selection applies, then refreshes the page (tab/page are kept in nav params).
function pill(nav, name, label, action, disabled = false, accent = false) {
  return { name, label, disabled, accent, onSelect: () => { if (disabled) return; action(); nav.refresh(); } };
}
const back = (nav) => ({ sub: 'Settings', onSelect: () => nav.go('home-v2', { panel: 'settings' }) });
const themeFixtures = [
  'unearned-free', 'unearned-pro', 'first-steps', 'earned-free', 'earned-pro', 'earned-admin', 'downgraded',
  'loading', 'failed', 'signed-out', 'account-changed',
];
function setThemeFixture(name) {
  const s = socialSettingsState.themes;
  Object.assign(s, { fixture: name, tier: name.includes('pro') ? 'paid' : name === 'earned-admin' ? 'admin' : 'free',
    account: name === 'signed-out' ? null : name === 'account-changed' ? 'other-fixture-owner' : 'fixture-owner',
    collection: name === 'loading' || name === 'failed' ? name : 'ready',
    earnedThemeIds: [], completedWorkouts: 0, savedThemeId: 'aqua' });
  if (name === 'first-steps') s.completedWorkouts = 1;
  if (name.startsWith('earned-') || name === 'downgraded') {
    s.earnedThemeIds = themeCatalog.slice(1).map(t => t.id); s.completedWorkouts = 5;
  }
  if (['downgraded', 'loading', 'failed', 'signed-out', 'account-changed'].includes(name)) s.savedThemeId = 'frutiger-aero';
  // Unknown/other accounts never inherit effective earned IDs. These are examples, not awards.
}
function themes(ctx) {
  const { kit, nav } = ctx;
  const s = socialSettingsState.themes, earned = effectiveEarned(s), current = effectiveTheme(s);
  const rows = [{ key: 'next-themes-status',
    title: `Current: ${themeCatalog.find(t => t.id === current)?.title ?? 'Aqua'} · Your choice: ${themeCatalog.find(t => t.id === s.savedThemeId)?.title ?? 'Aqua'}`,
    detail: [`${!s.account ? 'Signed out' : paid(s.tier) ? 'Pro Athlete' : 'Free Athlete'} · ${s.collection === 'loading' ? 'Loading rewards…' : s.collection === 'failed' ? 'Unable to load rewards' : 'Your rewards'} · First Steps: ${s.account && s.collection === 'ready' && s.completedWorkouts >= 1 ? 'Earned' : 'Not earned'} (1 workout)`] }];
  themeCatalog.forEach(theme => {
    const unlocked = theme.id === 'aqua' || earned.includes(theme.id);
    const allowed = theme.id === 'aqua' || (unlocked && paid(s.tier));
    const label = !unlocked ? 'Not earned' : !allowed ? 'Earned / Pro required' : current === theme.id ? 'Current theme' : 'Switch theme';
    rows.push({ key: 'next-themes-row-' + theme.id, title: theme.title, detail: [theme.requirement],
      choices: [pill(nav, 'next-themes-' + theme.id, label,
        () => { if (theme.id === 'aqua' || (effectiveEarned(s).includes(theme.id) && paid(s.tier))) s.savedThemeId = theme.id; }, !allowed, current === theme.id)] });
  });
  const rules = [{ key: 'next-themes-rules', title: 'Annual Return', detail: [
    'Missed a holiday? Earn it in the same UTC window next year.',
    'No paid Vault bypass. Downgrade keeps your saved preference; Aqua is effective while ineligible.',
    'Playlist themes are separate from your personal collection.',
  ] }];
  const labels = ['Free · no rewards yet', 'Pro · no rewards yet', 'First workout completed', 'Free · rewards earned',
    'Pro · rewards earned', 'Admin · rewards earned', 'Changed to Free', 'Rewards loading', 'Rewards unavailable', 'Signed out', 'Different athlete'];
  themeFixtures.forEach((name, i) => demoAction({ kit, name: 'next-themes-fixture-' + name,
    group: 'Themes', label: 'Themes · ' + labels[i], onSelect: () => {
      setThemeFixture(name);
      state.account = !s.account ? 'guest' : paid(s.tier) ? 'premium' : 'free';
      state.chrome?.rebuild(); nav.refresh();
    } }));
  const tabs = [{ key: 'collection', label: 'Collection' }, { key: 'rules', label: 'Rules' }];
  const tab = nav.params?.nkTab === 'rules' ? 'rules' : 'collection';
  return nkPage(ctx, { prefix: 'settings-rewards', title: 'Themes', tabs, tab, rows: tab === 'rules' ? rules : rows, back: back(nav) }).parts;
}
const ghostFixtures = ['guest-local', 'free-completed', 'pro-friend', 'downgraded-owner', 'friend-revoked', 'friend-unavailable', 'no-eligible-run', 'busy', 'already-shared', 'withdrawn'];
function setGhostFixture(name) {
  const s = socialSettingsState.ghosts;
  Object.assign(s, { fixture: name, tier: name === 'guest-local' ? 'guest' : name.startsWith('friend-') || name === 'pro-friend' ? 'paid' : 'free',
    account: name === 'guest-local' ? null : 'fixture-owner', source: 'off', localBest: true,
    friend: name === 'friend-revoked' ? 'revoked' : name === 'friend-unavailable' ? 'unavailable' : 'accepted',
    eligibleCurrentRun: !['guest-local', 'no-eligible-run'].includes(name), busy: name === 'busy',
    currentStatus: name === 'already-shared' ? 'shared' : name === 'withdrawn' ? 'withdrawn' : 'unshared',
    manage: false, selectedRunId: 'older-run', ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'shared' }] });
  if (s.currentStatus !== 'unshared') s.ownedRuns.push({ id: s.currentRunId, label: 'Current completed run', status: s.currentStatus });
}
function friendReason(s) {
  if (!s.account) return 'Sign in with Pro to use a current Friend’s shared run.';
  if (!paid(s.tier)) return 'Pro required for Friend ghosts; owner sharing and withdrawal stay Free.';
  if (s.friend === 'revoked') return 'Friend access revoked: this run is no longer eligible.';
  if (s.friend !== 'accepted') return 'No eligible shared run is available from this current Friend.';
  return 'Your friend has a shared run available.';
}
function ghosts(ctx) {
  const { kit, nav } = ctx;
  const s = socialSettingsState.ghosts;
  const friendOK = !!s.account && paid(s.tier) && s.friend === 'accepted';
  // Re-check effective source when fixtures/eligibility change, without uploading anything.
  if (s.source === 'friend' && !friendOK || s.source === 'personal-best' && !s.localBest) s.source = 'off';
  const shareOK = !!s.account && s.eligibleCurrentRun && !s.busy && s.currentStatus === 'unshared';
  const shareReason = !s.account ? 'Sign in to share your current completed run.' : !s.eligibleCurrentRun ? 'No eligible current completed run.' : s.busy ? 'Sharing in progress…' : s.currentStatus === 'shared' ? 'This current run is already shared.' : s.currentStatus === 'withdrawn' ? 'This current run was withdrawn.' : 'Explicit opt-in for this current completed run only; never an older personal best.';
  const ghost = [
    { key: 'next-ghosts-source-info', title: 'Choose a ghost', detail: [
      'Off by default. Numeric movement only; no camera or audio.',
      'Personal best is Free, including guest/local. It stays local; no automatic upload.',
      'Friend ghosts require Pro and a currently eligible Friend’s shared run.'],
    choices: [['off', 'Off · default', true], ['personal-best', 'Personal best · Free', s.localBest], ['friend', 'Friend · Pro', friendOK]].map(([id, label, allowed]) =>
      pill(nav, 'next-ghosts-' + id, label, () => { if (id !== 'friend' || (!!s.account && paid(s.tier) && s.friend === 'accepted')) s.source = id; }, !allowed, s.source === id)) },
    { key: 'next-ghosts-friend-reason', title: friendReason(s), titleSize: 25, detail: ['Unshared runs are not discoverable. No leaderboard.'] },
    { key: 'next-ghosts-preview', title: `Ghost · ${s.source === 'off' ? 'Off' : s.source === 'friend' ? 'Friend' : 'Personal best'}`,
      detail: ['Follow a subtle movement trail. Your personal best stays on this device.'],
      // Path-only design sample on the row backing; not an actor, theme asset or playback.
      below: s.source === 'off' ? undefined : { h: 40, make: (cx, top) => kit.add({ kind: 'plate', noMat: true, name: 'next-ghosts-path-points', x: cx, y: top + 20, w: 500, h: 40, depth: 1.7,
        draw: (g) => { g.strokeStyle = palette.mutedText; g.lineWidth = strokeWidth(3); g.beginPath();
          const pts = [[30, 28], [130, 18], [240, 25], [350, 10], [470, 20]];
          pts.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
          pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = palette.mutedText; g.fill(); }); } }) } },
  ];
  const sharing = [];
  if (!s.manage) {
    sharing.push({ key: 'next-ghosts-share-info', title: 'Share the current completed run', detail: [
      'Any signed-in owner can share on Free, including after downgrade. Friends-only; this is separate from choosing a ghost.', shareReason],
    choices: [pill(nav, 'next-ghosts-share-current', 'Share this completed run with friends', () => {
      if (!s.account || !s.eligibleCurrentRun || s.busy || s.currentStatus !== 'unshared') return;
      s.currentStatus = 'shared';
      s.ownedRuns.push({ id: s.currentRunId, label: 'Current completed run', status: 'shared' });
    }, !shareOK), pill(nav, 'next-ghosts-manage', 'Manage my shared runs · Free', () => { s.manage = true; }, !s.account)] });
  } else {
    const owned = s.account ? s.ownedRuns : [];
    const selected = owned.find(r => r.id === s.selectedRunId);
    sharing.push({ key: 'next-ghosts-owned-info', title: 'Manage my shared runs · Free', detail: [
      selected ? `${selected.label} · ${selected.status}` : 'No owned shared run selected.',
      'Select an owned run, then withdraw it. This never shares an older best.'],
    choices: [pill(nav, 'next-ghosts-owned-run-picker', selected ? 'Owned run · ' + selected.label : 'No owned runs', () => {
      s.selectedRunId = owned[(owned.findIndex(r => r.id === s.selectedRunId) + 1) % owned.length]?.id ?? null;
    }, !owned.length || s.busy), pill(nav, 'next-ghosts-withdraw-selected', 'Withdraw selected run', () => {
      if (!s.account || s.busy || !selected || selected.status !== 'shared') return;
      selected.status = 'withdrawn';
      if (selected.id === s.currentRunId) s.currentStatus = 'withdrawn';
    }, !selected || selected.status !== 'shared' || s.busy), pill(nav, 'next-ghosts-manage-close', 'Done managing', () => { s.manage = false; })] });
  }
  sharing.push({ key: 'next-ghosts-withdrawal-note', title: 'Withdrawal prevents new access to this shared run.', titleSize: 25, detail: [
    'Already issued links may last 1 hour. Downloaded numeric data cannot be recalled.',
    'Local personal best is separate and is not removed by cloud withdrawal.'] });
  const labels = ['Guest · personal best', 'Free · workout completed', 'Pro · friend available', 'Free · existing shared runs',
    'Friend access removed', 'Friend run unavailable', 'No completed workout', 'Sharing in progress', 'Workout already shared', 'Workout withdrawn'];
  ghostFixtures.forEach((name, i) => demoAction({ kit, name: 'next-ghosts-fixture-' + name,
    group: 'Ghosts', label: 'Ghosts · ' + labels[i], onSelect: () => {
      setGhostFixture(name);
      state.account = !s.account ? 'guest' : paid(s.tier) ? 'premium' : 'free';
      state.chrome?.rebuild(); nav.refresh();
    } }));
  const tabs = [{ key: 'ghost', label: 'Ghost' }, { key: 'sharing', label: 'Sharing' }];
  const tab = nav.params?.nkTab === 'sharing' ? 'sharing' : 'ghost';
  return nkPage(ctx, { prefix: 'settings-ghosts', title: 'Ghosts', tabs, tab, rows: tab === 'sharing' ? sharing : ghost, back: back(nav) }).parts;
}
export const socialSettingsScreens = {
  'settings-rewards': { build: themes, back: () => ['home-v2', { panel: 'settings' }] },
  'settings-ghosts': { build: ghosts, back: () => ['home-v2', { panel: 'settings' }] },
};
