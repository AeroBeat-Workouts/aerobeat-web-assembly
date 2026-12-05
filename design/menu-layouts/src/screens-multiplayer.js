// Review-local account preferences and safety actions. No network or media access.
import { SOFT, T, rr, toggle, wrapLines } from './kit.js';
import { state, FRIENDS, signedIn } from './data.js';
import { demoAction } from './demo-picker.js';
import { palette } from './palette.js';
import { buildOnboarding, onboardingPanel, onboardingButton, onboardingGeometry, readyPanel } from './onboarding-shell.js';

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
  return kit.add({ kind: 'panel', name: 'multiplayer-panel', x: 800, y: 485, w: 1160, h: 720, depth: 1.8,
    draw: (g, W) => {
      T(g, title, 48, 72, { size: 34, max: W - 96 });
      T(g, subtitle, 48, 112, { size: 19, weight: 400, color: SOFT, max: W - 96 });
    } });
}
function text(kit, name, lines, y, h = 100) {
  return kit.add({ kind: 'plate', name, x: 800, y, w: 1060, h, depth: 1.72,
    // 24px inset; the line block is vertically centred in its rounded row.
    draw: (g, W) => { const y0 = (h - lines.length * 26 + 35) / 2; lines.forEach((line, i) => T(g, line, 24, y0 + i * 26, { size: 18, weight: 400, max: W - 48 })); } });
}
function policyLink(kit, nav, from, fromParams, y = 680, x = 800) {
  return button(kit, 'multiplayer-privacy', 'Privacy policy', x, y, 280, () => nav.go('privacy-policy', { from, fromParams }));
}
const OPTIONS = [
  ['presence', 'Live presence', 'Accepted friends see when you are online and your shared workout activity.'],
  ['movement', 'Live movement', 'People in your room see your live figure, not camera video.'],
  ['friendsCanJoin', 'Friends Can Join Workouts', 'Accepted friends can join; their friends may also be in the room.'],
  ['voice', 'Voice', 'People in your room hear you only after you enable your microphone.'],
];
// Signup Multiplayer step (onboarding shell): four toggles, note and Privacy policy in the
// centre panel; Back → Country, Next saves then shows the "You're ready" finish panel.
// First-run onboarding (params.firstRun, after calibration) keeps the athlete a guest and its
// Continue goes Home; account signup continues to the weekly goal.
/** Who may save the signup step: a signed-in athlete, or the first-run guest onboarding. */
const mayChoose = (params) => signedIn() || params.firstRun === true;
const signupNext = (params) => params.firstRun === true ? ['home', {}] : ['weekly-goal', { from: 'multiplayer-options', fromParams: { ...params, status: null, ready: false }, next: params.next || 'setup', nextParams: params.nextParams || {} }];
function signupOptions(ctx, band) {
  const { kit, nav, menu, params } = ctx;
  if (params.ready) {
    return [...readyPanel(ctx, { onContinue: () => nav.go(...signupNext(params)) }).parts,
      ...buildOnboarding(ctx, { step: 'multiplayer', nextLabel: null, onBack: () => nav.go('multiplayer-options', { ...params, ready: false, status: null }) }).parts];
  }
  params.draft ??= multiplayerPreferences();
  const busy = params.status === 'saving', { w, narrow } = onboardingGeometry(menu), inner = w - 48;
  const subtitle = band === 'teen' ? 'Start with everything off. Turn on only what you want to use.' : 'Choose what you share. You can change these options in Settings.';
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Multiplayer Options', subtitle })];
  // Panel 198–848: rows from 354 (below a two-line subtitle), note, then Privacy policy ≥24px above the fill edge.
  const ROW_H = 80, PITCH = 88, ROW_TOP = 198 + 156;
  OPTIONS.forEach(([key, label, sub], i) => {
    const it = kit.add({ kind: 'plate', noMat: true, name: 'multiplayer-' + key, x: 800, y: ROW_TOP + ROW_H / 2 + i * PITCH, w: inner, h: ROW_H, depth: 1.72, disabled: busy,
      draw: (g, W, H) => {
        rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
        T(g, label, 24, narrow ? 31 : 34, { size: 22, color: palette.text, max: W - 120 });
        wrapLines(g, sub, W - 120, { size: narrow ? 14 : 16, weight: 400 }).slice(0, narrow ? 2 : 1).forEach((line, n) =>
          T(g, line, 24, (narrow ? 53 : 60) + n * 17, { size: narrow ? 14 : 16, weight: 400, color: palette.mutedText, max: W - 120 }));
        toggle(g, W - 24 - 54, H / 2 - 15, params.draft[key]);
      }, onSelect: () => { if (!busy) { params.draft[key] = !params.draft[key]; it.redraw(); } } });
    parts.push(it);
  });
  const noteY = ROW_TOP + 3 * PITCH + ROW_H + 28;
  const note = params.status === 'error' ? ['Could not save. Your changes are still here. Try again.']
    : ['Saving never opens your microphone or camera. On room entry, choose', 'Enable microphone or Continue muted. Device permission is separate.'];
  parts.push(kit.add({ kind: 'plate', noMat: true, name: params.status === 'error' ? 'multiplayer-save-error' : 'multiplayer-permission-note', x: 800, y: noteY, w: inner, h: 52, depth: 1.71,
    draw: (g, W) => note.forEach((line, n) => T(g, line, 24, 20 + n * 20 + (note.length === 1 ? 10 : 0), { size: narrow ? 13 : 15, weight: note.length === 1 ? 700 : 400,
      color: params.status === 'error' ? '#FF8A80' : palette.mutedText, max: W - 48 })) }));
  const privacy = onboardingButton(kit, 'multiplayer-privacy', 800, noteY + 58, 260, 48, 'Privacy policy', () => nav.go('privacy-policy', { from: 'multiplayer-options', fromParams: params }), { enabled: !busy });
  parts.push(privacy);
  const save = () => {
    if (params.status === 'saving') return;
    params.status = 'saving'; nav.refresh();
    setTimeout(() => {
      if (nav.current !== 'multiplayer-options' || nav.params !== params) return;
      if (!mayChoose(params) || !['adult', 'teen'].includes(multiplayerAgeBand())) { restrictMultiplayer(); nav.refresh(); return; }
      if (multiplayerState.failNextSave) { multiplayerState.failNextSave = false; params.status = 'error'; nav.refresh(); return; }
      for (const key of MULTIPLAYER_KEYS) multiplayerState.preferences[key] = params.draft[key] === true;
      params.status = null; params.ready = true; nav.refresh();
    }, 350);
  };
  parts.push(...buildOnboarding(ctx, { step: 'multiplayer', canNext: !busy, nextLabel: busy ? 'Saving…' : 'Next',
    onBack: () => nav.go('country', countryParams(params)), onNext: save }).parts);
  demoAction({ kit, name: 'multiplayer-save-failure', label: 'Save unavailable', onSelect: () => { multiplayerState.failNextSave = true; save(); } });
  return parts;
}
/** Country step params rebuilt from the Multiplayer params (Country Back → Birthday still works). */
const countryParams = (p) => ({ ageParams: p.ageParams || {}, next: p.next, nextParams: p.nextParams, firstRun: p.firstRun });
function options(ctx) {
  const { kit, nav, params = {} } = ctx;
  const signup = nav.current === 'multiplayer-options', route = nav.current;
  const band = multiplayerAgeBand();
  // Settings keeps the signed-in guard; only the signup route admits the first-run guest.
  if (!(signup ? mayChoose(params) : signedIn()) || !band || band === 'under13') {
    restrictMultiplayer();
    const action = () => {
      if (band === 'under13') { state.account = 'guest'; state.chrome?.rebuild(); nav.go(state.input && state.calibrated ? 'home' : 'setup'); }
      else nav.go('age', { ...params, edit: !signup });
    };
    if (signup) {
      return [onboardingPanel(kit, 'ob-panel', null, { title: 'Multiplayer Options', subtitle: band === 'under13' ? 'AeroBeat accounts are for ages 13 and over.' : 'Complete your birthday before choosing multiplayer options.' }),
        onboardingButton(kit, 'multiplayer-age', 800, 420, 440, 64, band === 'under13' ? 'Keep playing as a guest' : 'Continue to birthday', action, { primary: true }),
        ...buildOnboarding(ctx, { step: 'multiplayer', nextLabel: null, onBack: () => nav.back() }).parts];
    }
    return [panel(kit, 'Multiplayer Options', band === 'under13' ? 'AeroBeat accounts are for ages 13 and over.' : 'Complete your birthday before choosing multiplayer options.'),
      button(kit, 'multiplayer-age', band === 'under13' ? 'Keep playing as a guest' : 'Continue to birthday', 800, 420, 440, action)];
  }
  if (signup) return signupOptions(ctx, band);
  params.draft ??= multiplayerPreferences();
  const busy = params.status === 'saving';
  const parts = [panel(kit, 'Multiplayer Options', band === 'teen' ? 'Start with everything off. Turn on only what you want to use.' : 'Choose what you share. You can change these options in Settings.')];
  OPTIONS.forEach(([key, label, sub], i) => {
    const it = kit.add({ kind: 'plate', name: 'multiplayer-' + key, x: 800, y: 318 + i * 90, w: 1060, h: 84, depth: 1.72, disabled: busy,
      draw: (g, W) => {
        T(g, label, 24, 36, { size: 23, max: W - 176 });
        T(g, sub, 24, 62, { size: 17, weight: 400, color: SOFT, max: W - 176 });
        toggle(g, W - 96, 26, params.draft[key]);
      }, onSelect: () => { if (!busy) { params.draft[key] = !params.draft[key]; it.redraw(); } } });
    parts.push(it);
  });
  if (params.status !== 'error') parts.push(text(kit, 'multiplayer-permission-note', ['Saving never opens your microphone or camera. On room entry, choose', 'Enable microphone or Continue muted. Device permission is separate.'], 680, 80));
  // One action row: Cancel · Privacy policy · Save, with clear gaps.
  const privacy = policyLink(kit, nav, route, params, 770, 800);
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
      nav.go(...target(params));
    }, 350);
  };
  parts.push(button(kit, 'multiplayer-save', busy ? 'Saving…' : 'Save', 1130, 770, 320, save, { accent: true, disabled: busy }));
  parts.push(button(kit, 'multiplayer-cancel', 'Cancel', 470, 770, 280, () => nav.go(...target(params))));
  // The save error takes the note's place so nothing overlaps the action row.
  if (params.status === 'error') parts.push(kit.add({ kind: 'plate', name: 'multiplayer-save-error', x: 800, y: 680, w: 1060, h: 80, depth: 1.71,
    draw: (g, W, H) => T(g, 'Could not save. Your changes are still here. Try again.', 24, H / 2 + 6, { size: 18, color: '#B3261E', max: W - 48 }) }));
  demoAction({ kit, name: 'multiplayer-save-failure', label: 'Save unavailable', onSelect: () => { multiplayerState.failNextSave = true; save(); } });
  return parts;
}
function safety({ kit, nav, params = {} }) {
  const selected = params.handle || FRIENDS[0]?.handle;
  const parts = [panel(kit, 'Safety', 'Choose an athlete to manage mute, block and report options.')];
  if (!selected) return [...parts, text(kit, 'safety-empty', ['No athletes to manage.'], 390)];
  FRIENDS.slice(0, 3).forEach((f, i) => parts.push(button(kit, 'safety-athlete-' + i, f.handle, 450 + i * 350, 324, 320,
    () => nav.go('settings-safety', { handle: f.handle }), { accent: f.handle === selected })));
  const muted = multiplayerState.muted.has(selected), blocked = multiplayerState.blocked.has(selected);
  parts.push(text(kit, 'safety-status', [selected, `${muted ? 'Muted' : 'Not muted'} · ${blocked ? 'Blocked' : 'Not blocked'}`], 415, 92));
  parts.push(button(kit, 'safety-mute', muted ? 'Unmute' : 'Mute', 450, 510, 300, () => {
    muted ? multiplayerState.muted.delete(selected) : multiplayerState.muted.add(selected); nav.refresh();
  }));
  parts.push(button(kit, 'safety-block', blocked ? 'Unblock' : 'Block', 800, 510, 300, () => nav.go('safety-confirm', { handle: selected, action: blocked ? 'unblock' : 'block' })));
  parts.push(button(kit, 'safety-report', 'Report', 1150, 510, 300, () => nav.go('safety-report', { handle: selected })));
  parts.push(text(kit, 'safety-history', [multiplayerState.reports.some(r => r.handle === selected) ? 'Report could not be sent. Try again later.' : 'Choose Report to select a reason before sending.', 'In a live room, use Mute, Block, Report or Leave whenever you need to.'], 626, 92));
  return parts;
}
function safetyConfirm({ kit, nav, params }) {
  const report = params.action === 'report', unblock = params.action === 'unblock';
  const back = () => nav.go('settings-safety', { handle: params.handle });
  return [panel(kit, report ? 'Send this report?' : `${unblock ? 'Unblock' : 'Block'} ${params.handle}?`, report ? 'Check the athlete and reason before sending.' : 'Confirm your blocked-list change.'),
    text(kit, 'safety-confirm-body', report ? [params.handle, params.reason, 'You can cancel and choose another reason.'] :
      [unblock ? 'Remove this athlete from your blocked list?' : 'Add this athlete to your blocked list?'], 410, 130),
    button(kit, 'safety-confirm-cancel', 'Cancel', 590, 650, 300, back),
    button(kit, 'safety-confirm-yes', report ? 'Send report' : unblock ? 'Unblock' : 'Block', 1010, 650, 300, () => {
      if (report) multiplayerState.reports.push({ handle: params.handle, reason: params.reason });
      else if (unblock) multiplayerState.blocked.delete(params.handle);
      else multiplayerState.blocked.add(params.handle);
      back();
    }, { accent: true })];
}
function safetyReport({ kit, nav, params }) {
  return [panel(kit, `Report ${params.handle}`, 'Choose a reason. You can check it before sending.'),
    ...['Offensive handle', 'Harassment', 'Cheating'].map((reason, i) => button(kit, 'safety-reason-' + i, reason, 800, 355 + i * 95, 800,
      () => nav.go('safety-confirm', { ...params, action: 'report', reason })))];
}
// Existing canonical destinations confirmed by the website owner.
export const accountLegalUrls = {
  terms: 'https://www.aerobeat-workouts.com/legal/terms/',
  copyright: 'https://www.aerobeat-workouts.com/help/copyright/',
};
function data({ kit, nav }) {
  const openLegal = key => { if (accountLegalUrls[key]) window.open(accountLegalUrls[key], '_blank', 'noopener,noreferrer'); };
  return [panel(kit, 'More', 'Privacy, legal information and account data, in one place.'),
    // Two columns with clear gaps: legal on the left, sharing and account data on the right.
    button(kit, 'data-terms', 'Terms', 525, 345, 500, () => openLegal('terms'), { disabled: !accountLegalUrls.terms }),
    button(kit, 'data-policy', 'Privacy Policy', 525, 455, 500, () => nav.go('privacy-policy', { from: 'settings-data' })),
    button(kit, 'data-copyright', 'Copyright / DMCA', 525, 565, 500, () => openLegal('copyright'), { disabled: !accountLegalUrls.copyright }),
    button(kit, 'data-sharing', 'Sharing & privacy', 1075, 345, 500, () => nav.go('privacy')),
    button(kit, 'data-download', 'Download my data', 1075, 455, 500, () => nav.go('account-data-download')),
    button(kit, 'data-delete', 'Delete my account', 1075, 565, 500, () => nav.go('account-data-delete')),
    text(kit, 'data-review-note', ['Your sharing preferences and device permissions are separate.', 'You control what you share in Multiplayer Options.'], 720, 80)];
}
function rights({ kit, nav, params = {} }) {
  const deleting = nav.current === 'account-data-delete';
  const lines = deleting ? ['Deleting an account removes access to its profile and social features.', 'Check this choice carefully. Your account has not been deleted.'] :
    ['Account download is unavailable. Please try again later.', 'No account archive has been downloaded.'];
  return [panel(kit, deleting ? 'Delete my account' : 'Download my data', deleting ? 'Review this choice before continuing.' : 'Keep a copy of your account information.'),
    text(kit, 'account-rights-explanation', lines, 415, 140),
    ...(deleting && !params.confirm ? [button(kit, 'data-delete-review', 'Review deletion', 800, 610, 420, () => nav.go('account-data-delete', { confirm: true }))] : []),
    ...(deleting && params.confirm ? [
      button(kit, 'data-delete-confirm', 'Delete my account', 800, 565, 420, () => {
        params.status = 'unavailable'; nav.refresh();
      }, { disabled: params.status === 'unavailable' }),
      ...(params.status === 'unavailable' ? [text(kit, 'data-delete-unavailable', ['Account deletion is unavailable. Your account has not been deleted.'], 635, 60)] : []),
    ] : []),
    button(kit, 'account-rights-done', deleting ? 'Keep my account' : 'Done', 800, 710, 440, () => nav.go('settings-data'))];
}
function policy({ kit, nav, params = {} }) {
  return [panel(kit, 'Privacy policy', 'Understand your sharing choices and device permissions.'),
    kit.add({ kind: 'plate', name: 'privacy-policy-copy', x: 800, y: 490, w: 1060, h: 380, depth: 1.72, draw: (g, W) => {
      const paragraphs = ['Choose what you share in Multiplayer Options. You can change these choices in Settings.',
        'Live presence is for accepted friends. Live movement and voice are for people in the room, who may include friends of friends. Saving a preference does not grant device permissions or start sharing.',
        'Microphone access needs a separate local action and device permission when entering a room. You can continue muted.',
        'Find Download my data and Delete my account in Settings, under More. Read the full privacy policy in your browser for more about your account information.'];
      let y = 30;
      for (const p of paragraphs) { for (const line of wrapLines(g, p, W - 24, { size: 20 })) { T(g, line, 12, y, { size: 20, weight: 400, max: W - 24 }); y += 28; } y += 18; }
    } }), button(kit, 'privacy-policy-open', 'Read full privacy policy', 800, 700, 520, () => {
      window.open('https://www.aerobeat-workouts.com/legal/privacy/', '_blank', 'noopener,noreferrer');
    }), button(kit, 'privacy-policy-done', 'Done', 800, 775, 300, () => nav.go(...target(params)))];
}
export const multiplayerScreens = {
  // Signup step 'multiplayer' uses the onboarding shell (no Home shared bars); Back → Country.
  'multiplayer-options': { build: options, strip: false, onboarding: true, back: p => ['country', countryParams(p)] },
  'settings-multiplayer': { build: options, back: target },
  'settings-safety': { build: safety, back: () => ['settings', {}] },
  'safety-confirm': { build: safetyConfirm, back: p => ['settings-safety', { handle: p.handle }] },
  'safety-report': { build: safetyReport, back: p => ['settings-safety', { handle: p.handle }] },
  'settings-data': { build: data, back: () => ['settings', {}] },
  'account-data-download': { build: rights, back: () => ['settings-data', {}] },
  'account-data-delete': { build: rights, back: () => ['settings-data', {}] },
  'privacy-policy': { build: policy, back: target },
};
