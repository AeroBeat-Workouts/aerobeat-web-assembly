// Review-local account preferences and safety actions. No network or media access.
import { SOFT, T, toggle, wrapLines } from './kit.js';
import { state, FRIENDS, signedIn } from './data.js';
import { demoAction } from './demo-picker.js';

export const MULTIPLAYER_KEYS = ['presence', 'movement', 'friendsCanJoin', 'voice'];
export const multiplayerState = {
  preferences: {}, initializedBand: null, failNextSave: false,
  muted: new Set(), blocked: new Set(), reports: [],
};
export function multiplayerAgeBand(today = new Date()) {
  const b = state.birthday;
  if (!b || !Number.isInteger(b.y) || !Number.isInteger(b.m) || !Number.isInteger(b.d)) return null;
  const date = new Date(b.y, b.m, b.d);
  if (date.getFullYear() !== b.y || date.getMonth() !== b.m || date.getDate() !== b.d || date > today) return null;
  const years = today.getFullYear() - b.y - (b.m > today.getMonth() || (b.m === today.getMonth() && b.d > today.getDate()) ? 1 : 0);
  return years < 13 ? 'under13' : years < 18 ? 'teen' : 'adult';
}
export function restrictMultiplayer() {
  // Do not turn an unchosen option into an explicit opt-out just by visiting an age guard.
  for (const key of MULTIPLAYER_KEYS) {
    if (typeof multiplayerState.preferences[key] === 'boolean') multiplayerState.preferences[key] = false;
  }
}
export function multiplayerPreferences() {
  const band = multiplayerAgeBand();
  if (!band || band === 'under13') { restrictMultiplayer(); return Object.fromEntries(MULTIPLAYER_KEYS.map(key => [key, false])); }
  // Fill missing values only. False is a saved choice, including after the 18th birthday.
  for (const key of MULTIPLAYER_KEYS) {
    if (typeof multiplayerState.preferences[key] !== 'boolean') multiplayerState.preferences[key] = band === 'adult' && multiplayerState.initializedBand !== 'teen';
  }
  multiplayerState.initializedBand ??= band;
  return { ...multiplayerState.preferences };
}
export function resetMultiplayerRegistration() {
  multiplayerState.preferences = {}; multiplayerState.initializedBand = null;
}
const target = p => [p.from || 'settings', p.fromParams || {}];
const button = (kit, name, label, x, y, w, onSelect, extra = {}) => kit.add({ kind: 'pill', name, label, x, y, w, h: 60, depth: 1.7, onSelect, ...extra });
function panel(kit, title, subtitle) {
  return kit.add({ kind: 'panel', name: 'multiplayer-panel', x: 800, y: 485, w: 1160, h: 650, depth: 1.8,
    draw: (g, W) => {
      T(g, title, 40, 64, { size: 34, max: W - 80 });
      T(g, subtitle, 40, 104, { size: 19, weight: 400, color: SOFT, max: W - 80 });
    } });
}
function text(kit, name, lines, y, h = 100) {
  return kit.add({ kind: 'plate', name, x: 800, y, w: 1060, h, depth: 1.72,
    draw: (g, W) => lines.forEach((line, i) => T(g, line, 12, 26 + i * 26, { size: 18, weight: 400, max: W - 24 })) });
}
function policyLink(kit, nav, from, fromParams, y = 680, x = 800) {
  return button(kit, 'multiplayer-privacy', 'Privacy policy', x, y, 310, () => nav.go('privacy-policy', { from, fromParams }));
}
const OPTIONS = [
  ['presence', 'Live presence', 'Accepted friends see when you are online and your shared workout activity.'],
  ['movement', 'Live movement', 'People in your room see your live figure, not camera video.'],
  ['friendsCanJoin', 'Friends Can Join Workouts', 'Accepted friends can join; their friends may also be in the room.'],
  ['voice', 'Voice', 'People in your room hear you only after you enable your microphone.'],
];
function options({ kit, nav, params = {} }) {
  const signup = nav.current === 'multiplayer-options', route = nav.current;
  const band = multiplayerAgeBand();
  if (!signedIn() || !band || band === 'under13') {
    restrictMultiplayer();
    return [panel(kit, 'Multiplayer Options', band === 'under13' ? 'AeroBeat accounts are for ages 13 and over.' : 'Complete your birthday before choosing multiplayer options.'),
      button(kit, 'multiplayer-age', band === 'under13' ? 'Keep playing as a guest' : 'Continue to birthday', 800, 420, 440, () => {
        if (band === 'under13') { state.account = 'guest'; state.chrome?.rebuild(); nav.go('setup'); }
        else nav.go('age', { ...params, edit: !signup });
      })];
  }
  params.draft ??= multiplayerPreferences();
  const busy = params.status === 'saving';
  const parts = [panel(kit, 'Multiplayer Options', band === 'teen' ? 'Start with everything off. Turn on only what you want to use.' : 'Choose what you share. You can change these options in Settings.')];
  OPTIONS.forEach(([key, label, sub], i) => {
    const it = kit.add({ kind: 'plate', name: 'multiplayer-' + key, x: 800, y: 325 + i * 82, w: 1060, h: 76, depth: 1.72, disabled: busy,
      draw: (g, W) => {
        T(g, label, 12, 29, { size: 23, max: W - 160 });
        T(g, sub, 12, 57, { size: 17, weight: 400, color: SOFT, max: W - 160 });
        toggle(g, W - 82, 22, params.draft[key]);
      }, onSelect: () => { if (!busy) { params.draft[key] = !params.draft[key]; it.redraw(); } } });
    parts.push(it);
  });
  parts.push(text(kit, 'multiplayer-permission-note', ['Saving never opens your microphone or camera. On room entry, choose', 'Enable microphone or Continue muted. Device permission is separate.'], 648, 64));
  const privacy = policyLink(kit, nav, route, params, 711, 470);
  privacy.disabled = busy;
  parts.push(privacy);
  const save = () => {
    if (params.status === 'saving') return;
    params.status = 'saving'; nav.refresh();
    setTimeout(() => {
      if (nav.current !== route || nav.params !== params) return;
      if (!signedIn() || !['adult', 'teen'].includes(multiplayerAgeBand())) { restrictMultiplayer(); nav.refresh(); return; }
      if (multiplayerState.failNextSave) { multiplayerState.failNextSave = false; params.status = 'error'; nav.refresh(); return; }
      for (const key of MULTIPLAYER_KEYS) multiplayerState.preferences[key] = params.draft[key] === true;
      if (signup) nav.go('weekly-goal', { from: route, fromParams: { ...params, status: null }, next: params.next || 'setup', nextParams: params.nextParams || {} });
      else nav.go(...target(params));
    }, 350);
  };
  parts.push(button(kit, 'multiplayer-save', busy ? 'Saving…' : signup ? 'Save and continue' : 'Save', 1130, 770, 360, save, { accent: true, disabled: busy }));
  parts.push(button(kit, 'multiplayer-cancel', signup ? 'Back' : 'Cancel', 470, 770, 280, () => nav.go(...(signup ? ['age', params.ageParams || {}] : target(params)))));
  if (params.status === 'error') parts.push(kit.add({ kind: 'plate', name: 'multiplayer-save-error', x: 1030, y: 711, w: 600, h: 36, depth: 1.7,
    draw: (g, W) => T(g, 'Could not save. Your changes are still here. Try again.', 12, 25, { size: 17, color: '#B3261E', max: W - 24 }) }));
  demoAction({ kit, name: 'multiplayer-save-failure', label: 'Save unavailable', onSelect: () => { multiplayerState.failNextSave = true; save(); } });
  return parts;
}
function safety({ kit, nav, params = {} }) {
  const selected = params.handle || FRIENDS[0]?.handle;
  const parts = [panel(kit, 'Safety', 'Manage the sample athletes here. Changes stay in this review.')];
  if (!selected) return [...parts, text(kit, 'safety-empty', ['No athletes to manage.'], 390)];
  FRIENDS.slice(0, 3).forEach((f, i) => parts.push(button(kit, 'safety-athlete-' + i, f.handle, 450 + i * 350, 324, 320,
    () => nav.go('settings-safety', { handle: f.handle }), { accent: f.handle === selected })));
  const muted = multiplayerState.muted.has(selected), blocked = multiplayerState.blocked.has(selected);
  parts.push(text(kit, 'safety-status', [selected, `${muted ? 'Muted' : 'Not muted'} · ${blocked ? 'Blocked' : 'Not blocked'}`], 415, 76));
  parts.push(button(kit, 'safety-mute', muted ? 'Unmute' : 'Mute', 450, 510, 300, () => {
    muted ? multiplayerState.muted.delete(selected) : multiplayerState.muted.add(selected); nav.refresh();
  }));
  parts.push(button(kit, 'safety-block', blocked ? 'Unblock' : 'Block', 800, 510, 300, () => nav.go('safety-confirm', { handle: selected, action: blocked ? 'unblock' : 'block' })));
  parts.push(button(kit, 'safety-report', 'Report', 1150, 510, 300, () => nav.go('safety-report', { handle: selected })));
  parts.push(text(kit, 'safety-history', [`${multiplayerState.reports.filter(r => r.handle === selected).length} reports saved in this review. No report has been sent.`, 'In a live room, use Mute, Block, Report or Leave whenever you need to.'], 626, 80));
  return parts;
}
function safetyConfirm({ kit, nav, params }) {
  const report = params.action === 'report', unblock = params.action === 'unblock';
  const back = () => nav.go('settings-safety', { handle: params.handle });
  return [panel(kit, report ? 'Save this report?' : `${unblock ? 'Unblock' : 'Block'} ${params.handle}?`, 'This action applies only inside this review.'),
    text(kit, 'safety-confirm-body', report ? [params.handle, params.reason, 'The report will be saved here, not submitted to a moderation service.'] :
      [unblock ? 'Remove this athlete from your blocked list?' : 'Add this athlete to your blocked list?', 'No live room or account service is connected here.'], 410, 130),
    button(kit, 'safety-confirm-cancel', 'Cancel', 590, 650, 300, back),
    button(kit, 'safety-confirm-yes', report ? 'Save report' : unblock ? 'Unblock' : 'Block', 1010, 650, 300, () => {
      if (report) multiplayerState.reports.push({ handle: params.handle, reason: params.reason });
      else if (unblock) multiplayerState.blocked.delete(params.handle);
      else multiplayerState.blocked.add(params.handle);
      back();
    }, { accent: true })];
}
function safetyReport({ kit, nav, params }) {
  return [panel(kit, `Report ${params.handle}`, 'Choose a reason. You can review it before saving.'),
    ...['Offensive handle', 'Harassment', 'Cheating'].map((reason, i) => button(kit, 'safety-reason-' + i, reason, 800, 355 + i * 95, 800,
      () => nav.go('safety-confirm', { ...params, action: 'report', reason })))];
}
function data({ kit, nav }) {
  return [panel(kit, 'Privacy & account data', 'Your privacy controls and account choices, in one place.'),
    button(kit, 'data-sharing', 'Sharing & privacy', 800, 325, 1000, () => nav.go('privacy')),
    button(kit, 'data-policy', 'Privacy policy', 800, 415, 1000, () => nav.go('privacy-policy', { from: 'settings-data' })),
    button(kit, 'data-download', 'Download my data', 800, 505, 1000, () => nav.go('account-data-download')),
    button(kit, 'data-delete', 'Delete my account', 800, 595, 1000, () => nav.go('account-data-delete')),
    text(kit, 'data-review-note', ['This review is not connected to your account. Nothing here downloads', 'personal account data or deletes a real account.'], 717, 80)];
}
function rights({ kit, nav, params = {} }) {
  const deleting = nav.current === 'account-data-delete';
  const lines = deleting ? ['Deleting an account removes access to its profile and social features.', 'This review cannot delete your real account. No deletion request will be sent.'] :
    ['An account download should include the data actually kept about you.', 'This review has no account archive to download. It does not retain live voice', 'or live movement recordings, and cannot export a real account.'];
  return [panel(kit, deleting ? 'Delete my account' : 'Download my data', deleting ? 'Review this choice before continuing.' : 'Keep a copy of your account information.'),
    text(kit, 'account-rights-explanation', lines, 415, 140),
    ...(deleting && !params.confirm ? [button(kit, 'data-delete-review', 'Review deletion', 800, 610, 420, () => nav.go('account-data-delete', { confirm: true }))] : []),
    ...(deleting && params.confirm ? [
      button(kit, 'data-delete-confirm', 'Delete my account', 800, 565, 420, () => {
        params.status = 'unavailable'; nav.refresh();
      }, { disabled: params.status === 'unavailable' }),
      ...(params.status === 'unavailable' ? [text(kit, 'data-delete-unavailable', ['Account deletion is unavailable in this review. Your account is unchanged.'], 635, 60)] : []),
    ] : []),
    button(kit, 'account-rights-back', deleting ? 'Keep my account' : 'Back to privacy & data', 800, 710, 440, () => nav.go('settings-data'))];
}
function policy({ kit, nav, params = {} }) {
  return [panel(kit, 'Privacy policy', 'About the information used in this review.'),
    kit.add({ kind: 'plate', name: 'privacy-policy-copy', x: 800, y: 490, w: 1060, h: 380, depth: 1.72, draw: (g, W) => {
      const paragraphs = ['Account choices and sample safety actions stay in this page’s local review state. They are not sent to an account service.',
        'Live presence is for accepted friends. Live movement and voice are for people in the room, who may include friends of friends. Saving a preference does not grant device permissions or start sharing.',
        'Microphone access needs a separate local action and device permission when entering a room. You can continue muted.',
        'No real account download, deletion or report submission takes place here. Read the current account privacy policy in your browser for account information.'];
      let y = 30;
      for (const p of paragraphs) { for (const line of wrapLines(g, p, W - 24, { size: 20 })) { T(g, line, 12, y, { size: 20, weight: 400, max: W - 24 }); y += 28; } y += 18; }
    } }), button(kit, 'privacy-policy-open', 'Read full privacy policy', 800, 700, 520, () => {
      window.open('https://aerobeat-workouts.com/legal/privacy/', '_blank', 'noopener,noreferrer');
    }), button(kit, 'privacy-policy-back', 'Back', 800, 775, 300, () => nav.go(...target(params)))];
}
export const multiplayerScreens = {
  'multiplayer-options': { build: options, back: p => ['age', p.ageParams || {}] },
  'settings-multiplayer': { build: options, back: target },
  'settings-safety': { build: safety, back: () => ['settings', {}] },
  'safety-confirm': { build: safetyConfirm, back: p => ['settings-safety', { handle: p.handle }] },
  'safety-report': { build: safetyReport, back: p => ['settings-safety', { handle: p.handle }] },
  'settings-data': { build: data, back: () => ['settings', {}] },
  'account-data-download': { build: rights, back: () => ['settings-data', {}] },
  'account-data-delete': { build: rights, back: () => ['settings-data', {}] },
  'privacy-policy': { build: policy, back: target },
};
