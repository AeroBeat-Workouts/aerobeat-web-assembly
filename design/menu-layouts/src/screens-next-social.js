// Design candidates only. No services, persistence, grants, theme swaps or uploads.
// Parent merges nextSocialScreens into its registry under More → Settings.
import { T, wrapLines, palette } from '@aerobeat/web-ui/menu-kit';
import { nkPanel, nkHeading, nkButton, ink } from './next-kit.js';
import { demoAction } from './demo-picker.js';
import { state } from './data.js';

export const nextSocialState = {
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
function panel(kit, name, x, y, w, h, lines) {
  return nkPanel(kit, name, x, y, w, h, (g, W) => {
    let y = 28;
    lines.forEach((text, index) => {
      const size = index === 0 ? 21 : 17;
      wrapLines(g, text, W - 44, { size, weight: index === 0 ? 700 : 400 }).forEach(line => {
        T(g, line, 22, y, { size, weight: index === 0 ? 700 : 400, color: ink(index === 0 ? 'text' : 'muted'), max: W - 44 });
        y += 24;
      });
    });
  });
}
function pill(kit, nav, name, x, y, w, label, action, disabled = false, accent = false) {
  return nkButton(kit, { name, x, y, w, h: 48, size: 17, label, disabled, accent,
    onSelect: () => { if (disabled) return; action(); nav.refresh(); } });
}
function back(kit, nav, prefix) {
  return nkButton(kit, { x: 300, y: 830, w: 320, h: 120, size: 34,
    name: prefix + '-back', label: 'Back', sub: 'Settings', icon: 'back', onSelect: () => nav.go('next-settings') });
}
const themeFixtures = [
  'unearned-free', 'unearned-pro', 'first-steps', 'earned-free', 'earned-pro', 'earned-admin', 'downgraded',
  'loading', 'failed', 'signed-out', 'account-changed',
];
function setThemeFixture(name) {
  const s = nextSocialState.themes;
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
function themes({ kit, nav }) {
  const s = nextSocialState.themes, earned = effectiveEarned(s), current = effectiveTheme(s);
  const parts = [nkHeading(kit, 800, 130, 'Themes', 'Settings · earn on Free or Pro; Pro equips earned rewards', 1240)];
  parts.push(panel(kit, 'next-themes-status', 800, 235, 1220, 80, [
    `Current: ${themeCatalog.find(t => t.id === current)?.title ?? 'Aqua'} · Your choice: ${themeCatalog.find(t => t.id === s.savedThemeId)?.title ?? 'Aqua'}`,
    `${!s.account ? 'Signed out' : paid(s.tier) ? 'Pro Athlete' : 'Free Athlete'} · ${s.collection === 'loading' ? 'Loading rewards…' : s.collection === 'failed' ? 'Unable to load rewards' : 'Your rewards'} · First Steps: ${s.account && s.collection === 'ready' && s.completedWorkouts >= 1 ? 'Earned' : 'Not earned'} (1 workout)`,
  ]));
  themeCatalog.forEach((theme, i) => {
    const unlocked = theme.id === 'aqua' || earned.includes(theme.id);
    const allowed = theme.id === 'aqua' || (unlocked && paid(s.tier));
    const label = !unlocked ? 'Not earned' : !allowed ? 'Earned / Pro required' : current === theme.id ? 'Current theme' : 'Switch theme';
    parts.push(panel(kit, 'next-themes-row-' + theme.id, 650, 335 + i * 90, 920, 76, [theme.title, theme.requirement]));
    parts.push(pill(kit, nav, 'next-themes-' + theme.id, 1270, 335 + i * 90, 290, label,
      () => { if (theme.id === 'aqua' || (effectiveEarned(s).includes(theme.id) && paid(s.tier))) s.savedThemeId = theme.id; }, !allowed, current === theme.id));
  });
  parts.push(panel(kit, 'next-themes-rules', 800, 700, 1220, 100, [
    'Annual Return · missed holiday? Earn it in the same UTC window next year.',
    'No paid Vault bypass. Downgrade keeps your saved preference; Aqua is effective while ineligible.',
    'Playlist themes are separate from your personal collection.',
  ]));
  const labels = ['Free · no rewards yet', 'Pro · no rewards yet', 'First workout completed', 'Free · rewards earned',
    'Pro · rewards earned', 'Admin · rewards earned', 'Changed to Free', 'Rewards loading', 'Rewards unavailable', 'Signed out', 'Different athlete'];
  themeFixtures.forEach((name, i) => demoAction({ kit, name: 'next-themes-fixture-' + name,
    group: 'Themes', label: 'Themes · ' + labels[i], onSelect: () => {
      setThemeFixture(name);
      state.account = !s.account ? 'guest' : paid(s.tier) ? 'premium' : 'free';
      state.chrome?.rebuild(); nav.refresh();
    } }));
  parts.push(back(kit, nav, 'next-themes'));
  return parts;
}
const ghostFixtures = ['guest-local', 'free-completed', 'pro-friend', 'downgraded-owner', 'friend-revoked', 'friend-unavailable', 'no-eligible-run', 'busy', 'already-shared', 'withdrawn'];
function setGhostFixture(name) {
  const s = nextSocialState.ghosts;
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
function ghosts({ kit, nav }) {
  const s = nextSocialState.ghosts;
  const friendOK = !!s.account && paid(s.tier) && s.friend === 'accepted';
  // Re-check effective source when fixtures/eligibility change, without uploading anything.
  if (s.source === 'friend' && !friendOK || s.source === 'personal-best' && !s.localBest) s.source = 'off';
  const shareOK = !!s.account && s.eligibleCurrentRun && !s.busy && s.currentStatus === 'unshared';
  const shareReason = !s.account ? 'Sign in to share your current completed run.' : !s.eligibleCurrentRun ? 'No eligible current completed run.' : s.busy ? 'Sharing in progress…' : s.currentStatus === 'shared' ? 'This current run is already shared.' : s.currentStatus === 'withdrawn' ? 'This current run was withdrawn.' : 'Explicit opt-in for this current completed run only; never an older personal best.';
  const parts = [nkHeading(kit, 800, 130, 'Ghosts', 'Settings · Off by default · numeric movement only; no camera or audio', 1300)];
  parts.push(panel(kit, 'next-ghosts-source-info', 450, 255, 600, 140, [
    'Choose a ghost', 'Personal best is Free, including guest/local. It stays local; no automatic upload.',
    'Friend ghosts require Pro and a currently eligible Friend’s shared run.',
  ]));
  [['off', 'Off · default', true], ['personal-best', 'Personal best · Free', s.localBest], ['friend', 'Friend · Pro', friendOK]].forEach(([id, label, allowed], i) => {
    parts.push(pill(kit, nav, 'next-ghosts-' + id, 450, 360 + i * 66, 540, label,
      () => { if (id !== 'friend' || (!!s.account && paid(s.tier) && s.friend === 'accepted')) s.source = id; }, !allowed, s.source === id));
  });
  parts.push(panel(kit, 'next-ghosts-friend-reason', 450, 565, 600, 100, [friendReason(s), 'Unshared runs are not discoverable. No leaderboard.']));
  parts.push(panel(kit, 'next-ghosts-preview', 450, 695, 600, 120, [
    `Ghost · ${s.source === 'off' ? 'Off' : s.source === 'friend' ? 'Friend' : 'Personal best'}`,
    'Follow a subtle movement trail. Your personal best stays on this device.',
  ]));
  if (s.source !== 'off') {
    // Tiny path-only design sample on contrast backing; not an actor, theme asset or playback.
    parts.push(kit.add({ kind: 'plate', noMat: true, name: 'next-ghosts-path-points', x: 450, y: 745, w: 500, h: 36, depth: 1.7,
      draw: (g, W) => { g.strokeStyle = palette.mutedText; g.lineWidth = 2; g.beginPath();
        [[30, 24], [130, 16], [240, 22], [350, 10], [470, 17]].forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
        [[30, 24], [130, 16], [240, 22], [350, 10], [470, 17]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fillStyle = palette.mutedText; g.fill(); }); } }));
  }
  if (!s.manage) {
    parts.push(panel(kit, 'next-ghosts-share-info', 1110, 270, 660, 150, [
      'Share the current completed run',
      'Any signed-in owner can share on Free, including after downgrade. Friends-only; this is separate from choosing a ghost.',
      shareReason,
    ]));
    parts.push(pill(kit, nav, 'next-ghosts-share-current', 1110, 395, 660, 'Share this completed run with friends', () => {
      if (!s.account || !s.eligibleCurrentRun || s.busy || s.currentStatus !== 'unshared') return;
      s.currentStatus = 'shared';
      s.ownedRuns.push({ id: s.currentRunId, label: 'Current completed run', status: 'shared' });
    }, !shareOK));
    parts.push(pill(kit, nav, 'next-ghosts-manage', 1110, 465, 560, 'Manage my shared runs · Free', () => { s.manage = true; }, !s.account));
  } else {
    const owned = s.account ? s.ownedRuns : [];
    const selected = owned.find(r => r.id === s.selectedRunId);
    parts.push(panel(kit, 'next-ghosts-owned-info', 1110, 265, 660, 140, [
      'Manage my shared runs · Free', selected ? `${selected.label} · ${selected.status}` : 'No owned shared run selected.',
      'Select an owned run, then withdraw it. This never shares an older best.',
    ]));
    parts.push(pill(kit, nav, 'next-ghosts-owned-run-picker', 1110, 375, 620, selected ? 'Owned run · ' + selected.label : 'No owned runs', () => {
      s.selectedRunId = owned[(owned.findIndex(r => r.id === s.selectedRunId) + 1) % owned.length]?.id ?? null;
    }, !owned.length || s.busy));
    parts.push(pill(kit, nav, 'next-ghosts-withdraw-selected', 1110, 440, 560, 'Withdraw selected run', () => {
      if (!s.account || s.busy || !selected || selected.status !== 'shared') return;
      selected.status = 'withdrawn';
      if (selected.id === s.currentRunId) s.currentStatus = 'withdrawn';
    }, !selected || selected.status !== 'shared' || s.busy));
    parts.push(pill(kit, nav, 'next-ghosts-manage-close', 1110, 500, 300, 'Done managing', () => { s.manage = false; }));
  }
  parts.push(panel(kit, 'next-ghosts-withdrawal-note', 1110, 600, 660, 130, [
    'Withdrawal prevents new access to this shared run.',
    'Already issued links may last 1 hour. Downloaded numeric data cannot be recalled.',
    'Local personal best is separate and is not removed by cloud withdrawal.',
  ]));
  const labels = ['Guest · personal best', 'Free · workout completed', 'Pro · friend available', 'Free · existing shared runs',
    'Friend access removed', 'Friend run unavailable', 'No completed workout', 'Sharing in progress', 'Workout already shared', 'Workout withdrawn'];
  ghostFixtures.forEach((name, i) => demoAction({ kit, name: 'next-ghosts-fixture-' + name,
    group: 'Ghosts', label: 'Ghosts · ' + labels[i], onSelect: () => {
      setGhostFixture(name);
      state.account = !s.account ? 'guest' : paid(s.tier) ? 'premium' : 'free';
      state.chrome?.rebuild(); nav.refresh();
    } }));
  parts.push(back(kit, nav, 'next-ghosts'));
  return parts;
}
export const nextSocialScreens = {
  'next-themes': { build: themes, back: () => ['next-settings', {}] },
  'next-ghosts': { build: ghosts, back: () => ['next-settings', {}] },
};
