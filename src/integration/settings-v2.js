// @ts-check
// Root owns identity, navigation, policy and persistence. Public screens own bodies.
import { avatarIconCategories, buildHomeV2Bars, disableTarget, createTextEntry } from '@aerobeat/web-ui/menu-kit';
import * as screens from '@aerobeat/web-ui/screens';
import { menuSurroundings } from './surroundings-v2.js';

import { createReviewBody } from './create-v2.js';

export function renderDestinationV2(kit, view, actions, route) {
  if (route === 'create') return utilityScreen(kit, view, actions, route, () => createReviewBody(kit, actions));
  if (route === 'recordings') return publicUtility(kit, view, actions, route, screens.createRecordingsScreen,
    () => ({ capability: 'unavailable', status: 'unavailable', disabled: true, tab: 'library',
      slots: [], selected: null, slotsLabel: null, emptyTitle: 'Recordings',
      emptyDetail: 'Recordings are not available yet.', manageTitle: 'Manage', manageDetail: null,
      deleteConfirmation: null }), () => ({}));
  if (route === 'lobby') return publicUtility(kit, view, actions, route, screens.createComingSoonScreen,
    () => ({ name: 'v2-lobby', title: 'Lobby' }), () => ({}));
  throw new Error('This destination is not available yet.');
}

// Shared host chrome/lifetime only; no body drawing or fallback renderer.
export function utilityScreen(kit, initial, actions, selected, createBody) {
  const menu = kit.menu, parts = [];
  let view = initial ?? {}, removed = false;
  const ar = menuSurroundings(menu, () => view);
  const busy = () => Boolean(view.saving || view.loading);
  const request = (fn, ...args) => { if (!removed && !busy()) return fn?.(...args); };
  const account = { label: '', subLabel: '', onSelect: () => request(actions.account) };
  const createBars = () => buildHomeV2Bars({ kit, menu }, { account, selected, navOption: 'a', phoneNavigation: selected === 'account',
    ...(kit.metrics.id === 'mobile' ? {} : { width: 960 }),
    utilities: [
      ...ar.utilities(),
      ar.mode(() => request(actions.fullscreen)),
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: () => request(actions.calibrate) },
      // bfbg.33: every page keeps Home's standard top bar, Volume included.
      ...(actions.audio ? [{ id: 'sound', icon: 'volume', onSelect: () => request(actions.audio) }] : []),
    ], onSelect: key => request(actions[key]) });
  const barFrame = () => JSON.stringify([kit.metrics, kit.layout, menu.xr.active]);
  let bars = createBars(), frame = barFrame(), body;
  try { body = createBody(request); }
  catch (error) { bars.dispose?.(); for (const p of bars) kit.remove(p); throw error; }
  function refresh() {
    const nextFrame = barFrame();
    if (nextFrame !== frame) {
      bars.dispose?.(); for (const p of bars) kit.remove(p);
      bars = createBars(); frame = nextFrame; kit.reveal(bars, { delay: 0 });
    }
    account.icon = view.profileIcon;
    account.label = view.signedIn === true ? view.handle?.split('#')[0] || 'Your account' : view.accountUnknown ? 'Your account' : view.signedIn === false ? 'Guest' : '—';
    account.subLabel = view.signedIn === true ? view.tierLabel || '' : view.signedIn === false && !view.accountUnknown ? 'Log in to save' : '';
    parts.splice(0, parts.length, ...bars, ...body.parts);
    ar.sync(bars);
    if (busy()) bars.closeMore?.();
    for (const p of bars) {
      if (!p.name.startsWith('v2-nav-') || p.name === 'v2-nav-bg') continue;
      const key = p.name.slice('v2-nav-'.length);
      if (p.locked) p.set({ locked: false });
      else p.locked ??= false;
      disableTarget(menu, p, busy() || (key !== 'more' && !actions[key]));
    }
    for (const [name, action] of [['v2-top-bar', 'account'], ['v2-utility-mode', 'fullscreen'], ['v2-utility-calibrate', 'calibrate'], ['v2-utility-sound', 'audio']]) {
      const target = bars.find(p => p.name === name);
      if (target) disableTarget(menu, target, busy() || !actions[action]);
    }
    // The shared footer owns selection and More ink; disabled opacity is applied live.
    for (const p of bars) if (!p.name.startsWith('v2-nav-')) p.redraw();
  }
  refresh();
  return { parts,
    update(next) { if (removed) return; view = next ?? view; body.update(view); refresh(); },
    reveal(options) { if (!removed) { kit.reveal(bars, options); body.reveal(options); } },
    remove() { if (removed) return; removed = true; body.remove(); bars.dispose?.(); for (const p of bars) kit.remove(p); parts.length = 0; },
  };
}

// The collection is not the published theme picker. Game has no reward write service.
export function renderThemeCollectionV2(kit, view, actions) {
  const nav = { current: 'settings-rewards', params: {}, go(_route, params) {
    nav.params = params;
    screen.update();
  } };
  const screen = utilityScreen(kit, view, actions, 'settings', () => {
    const build = model => screens.buildThemeCollection({ kit, menu: kit.menu, nav }, model);
    let parts = build(view);
    const remove = () => { for (const part of parts) kit.remove(part); };
    return { get parts() { return parts; }, remove,
      reveal(options) { kit.reveal(parts, options); },
      update(next) { remove(); parts = build(next); kit.reveal(parts, { delay: 0 }); } };
  });
  return screen;
}

// Map supplied models once on each complete snapshot, retaining SDK update/lifecycle.
export function publicUtility(kit, view, actions, selected, factory, model, intents, aliases = () => {}) {
  if (typeof factory !== 'function') throw new Error('Required public utility screen is not available in the pinned UI supplier.');
  return utilityScreen(kit, view, actions, selected, request => {
    const sdkActions = Object.fromEntries(Object.entries(intents(request)).filter(([, value]) => typeof value === 'function'));
    const body = factory({ kit, menu: kit.menu }, { model: model(view), actions: sdkActions });
    aliases(body.parts);
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options), remove: () => body.remove(),
      update(next) { body.update(model(next)); aliases(body.parts); } };
  });
}
export const renderRemovedPlaylistV2 = (kit, view, actions, notice) => publicUtility(kit, view, actions,
  'home', screens.createDataScreen, () => ({
    view: 'policy', title: notice.title,
    paragraphs: [{ id: 'removed-reason', text: notice.reason },
      ...(notice.replacement ? [{ id: 'removed-replacement', text: `Similar: ${notice.replacement.title}` }] : [])],
    fullPolicy: notice.replacement ? { id: 'removed-similar', label: notice.label, available: true } : null,
    done: { id: 'removed-home', label: 'Home', available: true },
  }), request => ({ done: () => request(actions.home), openPolicy: actions.similar }));

export const renderSettingsFriendsV2 = (kit, view, actions, controller) => publicUtility(kit, view, actions,
  'settings', screens.createSocialSettingsScreen, controller.model, () => controller.actions);

export const renderFriendsV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'friends', screens.createFriendsScreen,
  v => ({ signedIn: v.signedIn, section: 'list', sections: [{ id: 'list', label: 'Friends' }], showBack: false,
    signInDisabled: false, message: v.message, friends: v.friends }),
  request => ({ guestSignIn: () => request(actions.account) }));

const message = v => v.error || (v.loading ? 'Loading…' : v.saving ? 'Saving…' : null);
const entry = (r, busy) => ({ id: r.id, label: r.label, disabled: busy || Boolean(r.disabled), locked: Boolean(r.locked) });
export const renderSettingsV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createSettingsScreen,
  v => ({ disabled: Boolean(v.loading || v.saving), message: message(v) }),
  request => ({
    audio: actions.audio && ((part, input) => request(actions.audio, part, input)),
    avatar: actions.avatar && ((part, input) => request(actions.avatar, part, input)),
    achievements: actions.achievements && ((part, input) => request(actions.achievements, part, input)),
    family: view.signedIn && actions.family && ((part, input) => request(actions.family, part, input)),
    friends: view.signedIn && actions.settingsFriends && ((part, input) => request(actions.settingsFriends, part, input)),
    multiplayer: actions.multiplayer && ((part, input) => request(actions.multiplayer, part, input)),
    themes: actions.themes && ((part, input) => request(actions.themes, part, input)),
    icon: actions.icon && ((part, input) => request(actions.icon, part, input)),
    weekly: actions.weekly && ((part, input) => request(actions.weekly, part, input)),
    theme: actions.theme && ((part, input) => request(actions.theme, part, input)),
    data: actions.data && ((part, input) => request(actions.data, part, input)),
    'camera-menu-controls': actions['camera-menu-controls'] && ((part, input) => request(actions['camera-menu-controls'], part, input)),
    privacy: view.signedIn && actions.privacy && ((part, input) => request(actions.privacy, part, input)),
  }),
  parts => { for (const p of parts) if (p.settingId) p.name = 'settings-' + p.settingId; });

const accountModel = v => ({ signedIn: v.signedIn === true, account: { handle: v.handle ?? null, initial: v.initial ?? null,
  icon: v.profileIcon, tierLabel: v.profileIcon ? (v.paid ? 'Pro' : 'Free') : v.tierLabel ?? null, friendCode: v.friendCode ?? null,
    // bfbg.47: the card's 'Recommended difficulty' line shows the same label as the tile.
    scoreLabel: v.scoreLabel ?? v.progress?.recommendedDifficulty ?? null, avatar: v.avatar ?? null },
  // bfbg.36: host-read facts only (account-progress.js); unknown stays null.
  progress: { lifetimeWorkoutMinutes: v.progress?.lifetimeWorkoutMinutes ?? null, completedWorkouts: v.progress?.completedWorkouts ?? null,
    estimatedCalories: v.progress?.estimatedCalories ?? null,
    recommendedDifficulty: v.progress?.recommendedDifficulty ?? null, favoriteMode: v.progress?.favoriteMode ?? null,
    // Streak tiles only when the host read them (GET /v1/me/stats); absent hides the two tiles.
    ...(v.progress && ('currentStreakDays' in v.progress || 'bestStreakDays' in v.progress)
      ? { currentStreakDays: v.progress.currentStreakDays ?? null, bestStreakDays: v.progress.bestStreakDays ?? null } : {}),
    weeklyMinutes: v.progress?.weeklyMinutes ?? null, trendsLocked: v.progress?.trendsLocked === true,
    trendsUnavailable: v.progress?.trendsUnavailable === true, disabled: true },
  categories: Array.isArray(v.categories) ? v.categories : null, category: v.category ?? null,
  rows: (v.rows ?? []).map(r => ({ ...entry(r, Boolean(v.saving || v.loading)), sub: r.sub ?? null, value: r.value ?? null, category: r.category ?? null })),
  signInDisabled: Boolean(v.saving || v.loading), showBack: false });

export function renderAccountV2(kit, view, actions) {
  return utilityScreen(kit, view, actions, 'account', request => {
    const context = { kit, menu: kit.menu }, forward = actions.select && ((id, p, input) => request(actions.select, id, p, input));
    let body, page, removed = false, revealed = false, revealOptions;
    const aliases = () => { if (page === 'rights') for (const p of body.parts) if (p.controlId) p.name = 'account-' + p.controlId; };
    const pageFor = v => v.sms ? 'sms' : v.weightEdit ? 'weight' : v.dataRights ? 'rights' : 'account';
    const model = v => v.sms ?? v.weightEdit ?? (v.dataRights == null ? accountModel(v)
      : { ...v.dataRights, disabled: Boolean(v.dataRights.disabled || v.saving || v.loading) });
    function install(next) {
      // Root explicitly chooses the data-rights view and owns every warning,
      // status paragraph, capability and control ID. No row-ID/business inference.
      const nextPage = pageFor(next);
      const candidate = nextPage === 'sms'
        ? screens.createSmsScreen(context, { model: model(next), actions: actions.sms })
        : nextPage === 'weight'
        ? createWeightEditor(kit, model(next), actions.weight ?? {})
        : nextPage === 'rights'
        ? screens.createDataScreen(context, { model: model(next), actions: { openDownload: forward, reviewDeletion: forward, confirmDeletion: forward, done: forward } })
        : screens.createAccountScreen(context, { model: model(next), actions: { selectAccountItem: forward, selectCategory: actions.selectCategory,
          signIn: actions.signIn && ((p, input) => request(actions.signIn, p, input)) } });
      try { if (revealed) candidate.reveal(revealOptions); }
      catch (error) { candidate.remove(); throw error; }
      const prior = body; body = candidate; page = nextPage; aliases(); prior?.remove();
    }
    install(view);
    return { get parts() { return body.parts; },
      update(next) { if (!removed) { if (pageFor(next) !== page) install(next); else { body.update(model(next)); aliases(); } } },
      reveal(options) { if (!removed) { body.reveal(options); revealed = true; revealOptions = options; } },
      remove() { if (!removed) { removed = true; body.remove(); } },
    };
  });
}

// bfbg.50 Account > Profile > Workout history. The controller (workout-history-v2.js) owns query,
// filters, pages and DELETE; typing uses the shared text entry exactly as Search does.
export function renderHistoryV2(kit, view, actions, controller) {
  return utilityScreen(kit, view, actions, 'account', request => {
    let entry;
    const c = controller.actions;
    const body = screens.createWorkoutHistoryScreen({ kit, menu: kit.menu }, { model: controller.model(), actions: {
      requestQuery(value, part) {
        entry ??= createTextEntry(kit, kit.menu);
        c.type(value, true);
        return entry.requestQuery({ value, part, label: 'Search', maxLength: 64,
          onChange: next => c.type(next, true), onSubmit: next => c.search(next), onCancel: () => c.cancelTyping() });
      },
      selectFilter: (key, id) => c.selectFilter(key, id), loadMore: c.loadMore, retry: () => c.retry(),
      openPlaylist: id => request(c.openPlaylist, id), deleteRun: id => c.deleteRun(id),
      ...(actions.back && { back: () => request(actions.back) }),
    } });
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      update: () => body.update(controller.model()), remove() { body.remove(); entry?.dispose(); } };
  });
}

// bfbg.31 Weight editor: the shared Settings page rows and buttons (as Themes uses) plus the
// shared text entry (native input flat, Quest keyboard in XR). Root owns the draft, policy and saves.
function createWeightEditor(kit, initial, actions) {
  let view = initial, parts = [], removed = false, revealed = false, revealOptions, shape, entry, stopEntry = null;
  const nav = { current: 'account', params: {}, go(_route, params) { nav.params = params; build(); } };
  const ctx = { kit, menu: kit.menu, nav };
  const busy = () => Boolean(view.saving);
  const call = (fn, ...args) => { if (!removed && !busy()) fn?.(...args); };
  function type(part) {
    if (removed || busy()) return;
    entry ??= createTextEntry(kit, kit.menu);
    const done = value => { stopEntry = null; actions.change?.(value, false); };
    stopEntry = entry.requestQuery({ value: view.draft ?? '', part, label: 'Weight', maxLength: 6,
      onChange: value => actions.change?.(value, true), onSubmit: done, onCancel: done });
    // Like Search, the field reads as focused (highlight outline and caret) as soon as typing opens.
    field()?.redraw();
  }
  const field = () => parts.find(p => p.name === 'account-weight-type');
  const rows = () => [
    // Derrick Dec 28: the weight reads as a text field (the shared Search field look with a caret), not a button.
    { key: 'account-weight-value', title: 'Weight', detail: ['Private. Improves calorie estimates.'], stack: true,
      choices: [{ name: 'account-weight-type', label: 'Type weight', w: 'full', disabled: busy(), onSelect: part => type(part),
        field: () => ({ value: view.draft ?? '', placeholder: 'Enter your weight', focused: Boolean(stopEntry), suffix: view.unit }) }] },
    { key: 'account-weight-unit', title: 'Unit', choices: ['kg', 'lb'].map(unit => ({ name: `account-weight-${unit}`, label: unit,
      accent: view.unit === unit, disabled: busy(), onSelect: () => call(actions.unit, unit) })) },
    { key: 'account-weight-consent', title: view.consentText, choices: [{ name: 'account-weight-consent-check',
      label: 'I agree', icon: view.checked ? 'check' : undefined, accent: Boolean(view.checked), disabled: busy(), onSelect: () => call(actions.toggle) }] },
    ...(view.error ? [{ key: 'account-weight-status', detail: [{ text: view.error, color: 'error' }] }] : []),
    { plain: true, choices: [
      { name: 'account-weight-cancel', label: 'Cancel', disabled: busy(), onSelect: () => call(actions.cancel) },
      ...(view.saved ? [{ name: 'account-weight-clear', label: 'Clear weight', disabled: busy(), onSelect: () => call(actions.clear) }] : []),
      { name: 'account-weight-save', label: view.saving ? 'Saving…' : 'Save', accent: true, disabled: busy() || !view.canSave, onSelect: () => call(actions.save) },
    ] },
  ];
  // Typing only repaints the live field and re-gates Save; any other change rebuilds the page.
  const shapeOf = v => JSON.stringify([v.unit, v.checked, v.saving, v.error, Boolean(v.saved), v.consentText, kit.metrics?.id, kit.layout?.width, kit.layout?.height, kit.menu?.xr?.active]);
  function build() {
    for (const p of parts) kit.remove(p);
    parts = screens.buildSettingsPage(ctx, { prefix: 'account-weight', title: 'Weight', rows: rows() }).parts;
    shape = shapeOf(view);
    if (revealed) kit.reveal(parts, { delay: 0 });
  }
  build();
  return { get parts() { return parts; },
    update(next) {
      if (removed) return;
      view = next;
      if (shapeOf(view) !== shape) build();
      else {
        // Typing repaints the field in place (the native input keeps focus) and only re-gates Save.
        parts.find(p => p.name === 'account-weight-type')?.redraw();
        const save = parts.find(p => p.name === 'account-weight-save');
        if (save && disableTarget(kit.menu, save, busy() || !view.canSave)) save.redraw();
      }
    },
    reveal(options) { if (!removed) { revealed = true; revealOptions = options; kit.reveal(parts, revealOptions); } },
    remove() { if (removed) return; removed = true; stopEntry?.(); stopEntry = null; entry?.dispose(); for (const p of parts) kit.remove(p); parts = []; },
  };
}

export function renderIconV2(kit, view, actions) {
  const classic = id => ({ id, draw: (g, x, y, r) => screens.paintClassicAvatarIcon(g, { art: id }, x, y, r, kit.metrics) });
  const medals = [['first-steps', '1'], ['aero', '5'], ['winter-visitor', 'WV'], ['midnight-mover', 'MM']].map(([id, badge]) => {
    const earned = view.signedIn && view.achievements?.some(row => row?.id === id && typeof row.earnedAt === 'string' && Number.isFinite(Date.parse(row.earnedAt)));
    return { id, disabled: !earned, draw: (g, x, y, r) => screens.paintClassicAvatarIcon(g, { art: 'medal', badge, earned }, x, y, r, kit.metrics) };
  });
  const categories = [...avatarIconCategories,
    { label: 'Classics', free: ['cat', 'dog', 'bolt', 'star', 'orb', 'diamond'].map(classic), premium: ['rocket', 'planet', 'flame', 'moon'].map(classic) },
    { label: 'Nature', free: ['leaf', 'flower'].map(classic), premium: [] },
    { label: 'Achievements', freeLabel: 'Earned', free: medals, premium: [] },
  ];
  const allowed = id => categories.some(category => category.free.some(icon => icon.id === id && !icon.disabled));
  const paid = id => categories.some(category => category.premium.some(icon => icon.id === id));
  // bfbg.47: signed-in athletes reach the pickers from Account, so the bar highlights Account; guests from Settings.
  return publicUtility(kit, view, actions, view.signedIn ? 'account' : 'settings', screens.createIconSelectorScreen,
    v => ({ categories, selected: allowed(v.selected) || (v.premium && paid(v.selected)) ? v.selected : categories[0].free[0].id, premium: v.premium,
      profile: { name: v.signedIn || v.accountUnknown ? v.handle || 'Your account' : 'Guest', sessions: v.sessions ?? '—', streak: v.streak ?? '—' } }),
    request => ({ openAvatar: () => request(actions.avatar), chooseIcon(id) {
      if (allowed(id)) return request(actions.chooseIcon, id, false);
      if (paid(id)) return request(actions.chooseIcon, id, true);
    } }));
}

export const renderAvatarV2 = (kit, view, actions) => utilityScreen(kit, view, actions, view.signedIn ? 'account' : 'settings', request => {
  // Avatar owns its live controls and actor; identity refreshes only update the bars.
  const body = screens.createAvatarScreen({ kit, menu: kit.menu }, { model: view.avatar, actions: {
    createPreview: actions.createPreview, change: (value, mode) => request(actions.change, value, mode),
  } });
  return { get parts() { return body.parts; }, reveal: options => body.reveal(options), remove: () => body.remove(), update() {} };
});

export const renderAudioV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createAudioScreen,
  v => {
    const channel = gain => ({ value: Math.round(gain * 10), ready: Number.isFinite(gain), previousDisabled: gain <= 0, nextDisabled: gain >= 1 });
    return { music: channel(v.musicVolume), sfx: channel(v.sfxVolume), disabled: false, showBack: false };
  }, request => ({ adjustVolume: (key, delta) => request(actions.adjustVolume, key, delta) }));

export const renderCameraMenuControlsV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createCameraMenuControlsScreen,
  v => { const { title, experiment, subtitle, value, enabled, options, error } = v; return { title, experiment, subtitle, value, enabled, options, error }; },
  request => ({ setCameraControls: actions.setCameraControls && ((id, p, input) => request(actions.setCameraControls, id, p, input)) }));

// The public list expresses explicit choices, not a hidden difficulty cycle.
export function renderOptionsV2(kit, view, actions) {
  let intents = new Map();
  const model = v => {
    intents = new Map();
    const busy = Boolean(v.saving || v.loading);
    const known = v.difficulty === 'auto' || (Number.isInteger(v.difficulty) && v.difficulty >= 1 && v.difficulty <= 5);
    const choices = ['auto', 1, 2, 3, 4, 5].map(value => {
      const id = 'difficulty-' + value, selected = known && v.difficulty === value;
      const disabled = busy || !known || selected || typeof actions.setDifficulty !== 'function';
      intents.set(id, { disabled, action: actions.setDifficulty, args: [value] });
      return { id, label: `Difficulty: ${value === 'auto' ? 'Automatic' : 'Level ' + value}${selected ? ' · Selected' : ''}`,
        disabled, locked: false };
    });
    const state = key => typeof v[key] === 'boolean' ? v[key] ? 'On' : 'Off' : '—';
    const disabled = busy || typeof v.obstaclesOff !== 'boolean' || typeof actions.setOption !== 'function';
    intents.set('obstaclesOff', { disabled, action: actions.setOption, args: ['obstaclesOff', !v.obstaclesOff] });
    intents.set('done', { disabled: busy || typeof actions.done !== 'function', action: actions.done, args: [] });
    return { title: 'Options', message: message(v) || (known ? undefined : 'Current difficulty: —'), entries: [
      ...choices, { id: 'obstaclesOff', label: 'Obstacles off: ' + state('obstaclesOff'), disabled, locked: false },
      { id: 'oneHanded', label: 'One-handed: ' + state('oneHanded') + ' · Unavailable', disabled: true, locked: false },
      { id: 'done', label: 'Done', disabled: intents.get('done').disabled, locked: false },
    ] };
  };
  return publicUtility(kit, view, actions, null, screens.createOptionsScreen, model,
    request => ({ selectOption(id, p, input) {
      const intent = intents.get(id);
      if (intent && !intent.disabled) return request(intent.action, ...intent.args, p, input);
    } }), parts => { for (const p of parts) if (p.settingId) p.name = 'opt-' + p.settingId; });
}

export const renderMoreV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createDataScreen,
  v => v.policy ? { view: 'policy', title: 'Privacy policy', subtitle: 'Understand your sharing choices and device permissions.',
    paragraphs: [
      'Choose what you share in Multiplayer Options. You can change these choices in Settings.',
      'Presence is for accepted friends. Your avatar and voice are for people in your lobby, who may include friends of friends. Saving a preference does not grant device permissions or start sharing.',
      'Microphone access needs a separate local action and device permission when entering a room. You can continue muted.',
      'Find Download my data and Delete my account in Settings, under More. Read the full privacy policy in your browser for more about your account information.',
    ].map((text, i) => ({ id: i ? `privacy-policy-copy-${i}` : 'privacy-policy-copy', text })),
    fullPolicy: { id: 'privacy-policy-open', label: kit.metrics.id === 'mobile' ? 'Full policy' : 'Read full privacy policy', available: true },
    done: { id: 'privacy-policy-done', label: 'Done', available: true },
  } : { view: 'more', title: 'More', legalTitle: 'Legal', personalTitle: 'Your data', note: null,
    personal: [
      { id: 'data-delete', kind: 'deletion', label: 'Delete my account', available: Boolean(v.signedIn && v.dataEligible) },
      { id: 'data-download', kind: 'download', label: 'Download my data', available: Boolean(v.signedIn && v.dataEligible) },
      { id: 'data-sharing', kind: 'sharing', label: 'Sharing & privacy', available: Boolean(v.signedIn) },
    ],
    legal: [
      { id: 'data-copyright', kind: 'legal', label: 'Copyright / DMCA', available: true },
      { id: 'data-info', kind: 'legal', label: 'Info', available: true },
      { id: 'data-policy', kind: 'policy', label: 'Privacy Policy', available: true },
      { id: 'data-terms', kind: 'legal', label: 'Terms', available: true },
    ] },
  request => ({
    openDeletion: (_id, part, input) => request(actions.reviewDeletion, part, input),
    openDownload: (_id, part, input) => request(actions.download, part, input),
    openSharing: (_id, part, input) => request(actions.sharing, part, input),
    openLegal: (id, part, input) => request(({ 'data-info': actions.info, 'data-copyright': actions.copyright, 'data-terms': actions.terms })[id], part, input),
    openPolicy: (id, part, input) => request(id === 'privacy-policy-open' ? actions.fullPolicy : actions.policy, part, input),
    done: (_id, part, input) => request(actions.done, part, input),
  }));

export const renderInfoAboutV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createInfoScreen,
  v => ({ title: v.title, notices: v.notices }),
  request => ({ openSource: actions.openSource && ((id, url, p, input) => request(actions.openSource, id, url, p, input)) }),
  parts => { for (const p of parts) if (p.noticeId) p.name = 'info-source-' + p.noticeId; });
