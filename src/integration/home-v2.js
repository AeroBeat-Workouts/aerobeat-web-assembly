// @ts-check
// Root owns identity, catalog and navigation. The public screen owns every body pixel.
import { createHomeScreen, createWeeklyGoalScreen } from '@aerobeat/web-ui/screens';
import { buildHomeV2Bars } from '@aerobeat/web-ui/menu-kit';
import { menuSurroundings } from './surroundings-v2.js';

/** Shared host chrome only; never a second screen body. */
export function withPrimaryChrome(kit, initial, actions, selected, createBody) {
  const menu = kit.menu;
  let body, removed = false, current = initial;
  const ar = menuSurroundings(menu, () => current);
  const whileActive = action => action && ((...args) => removed ? undefined : action(...args));
  const account = { onSelect: whileActive(actions.account) };
  const identity = view => ({ icon: view.profileIcon, label: view.signedIn ? view.handle?.split('#')[0] ?? '' : view.accountUnknown ? 'Your account' : 'Guest',
    subLabel: view.signedIn ? view.tierLabel ?? '' : view.accountUnknown ? '' : 'Log in to save' });
  Object.assign(account, identity(initial));
  const bars = buildHomeV2Bars({ kit, menu }, { account, selected, navOption: 'a',
    phoneNavigation: initial.previewReturn != null,
    ...(kit.metrics.id === 'mobile' ? {} : { width: 960 }), utilities: [
    ...ar.utilities(),
    ar.mode(whileActive(actions.fullscreen)),
    { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: whileActive(actions.calibrate) },
    { id: 'sound', icon: 'volume', onSelect: whileActive(actions.audio) },
  ], onSelect: whileActive(key => actions[key === 'search' && selected === 'search' ? 'searchRoute' : key]?.()) });
  const removeBars = () => { bars.dispose?.(); for (const p of bars) kit.remove(p); };
  try { body = createBody(); } catch (error) { removed = true; removeBars(); throw error; }
  return {
    get parts() { return removed ? [] : [...bars, ...body.parts]; },
    snapshot() { return removed ? null : body.snapshot?.() ?? null; },
    update(view) {
      if (removed) return;
      current = view;
      ar.sync(bars);
      const next = identity(view);
      if (next.icon !== account.icon || next.label !== account.label || next.subLabel !== account.subLabel) {
        Object.assign(account, next); bars.find(p => p.name === 'v2-top-bar')?.redraw();
      }
      body.update(view);
    },
    reveal(options) { if (!removed) { kit.reveal(bars, options); body.reveal(options); } },
    park() { if (!removed) { bars.closeMore?.(); body.park?.(); } },
    resume(view) {
      if (removed) return;
      current = view;
      ar.sync(bars);
      Object.assign(account, identity(view)); bars.find(p => p.name === 'v2-top-bar')?.redraw();
      body.resume?.(view);
    },
    remove() { if (!removed) { removed = true; body.remove(); removeBars(); } },
  };
}

export function homeScreenModel(view) {
  if (view.model) return view.model;
  const tile = (p, disabled) => ({ id: p.id, name: p.name, artwork: p.coverImage ?? null, ...(p.heroArtwork && { heroArtwork: p.heroArtwork }),
    completed: p.completed ?? null, disabled, hover: { summary: p.total ?? null,
      songs: (p.songs ?? []).map(s => ({ id: s.id, title: s.title, length: s.length ?? null })) } });
  const rows = [
    { id: 'daily', label: "Today's playlist", cards: view.daily ? [tile(view.daily, Boolean(view.loading))] : [] },
    { id: 'recommended', label: 'Recommended', cards: (view.cards ?? []).map(p => tile(p, Boolean(view.loading))) },
    { id: 'library', label: 'Library', cards: (view.library ?? []).map(p => tile(p, false)) },
  ];
  // Never fall back to the previous athlete's history after sign-out.
  const progress = view.signedIn === true ? view.progress : view.guestWeek;
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = progress?.days?.[i];
    return typeof day === 'boolean' ? day : null;
  });
  const completedDays = progress?.completedDays ?? (days.includes(null) ? null : days.filter(Boolean).length);
  return { rows, initialPlaylistId: view.daily?.id ?? rows.flatMap(r => r.cards)[0]?.id ?? null,
    progress: { goalDays: progress?.goalDays ?? null, completedDays, level: progress?.level ?? null,
      points: progress?.points ?? null, days,
      lifetimeWorkoutMinutes: progress?.lifetimeWorkoutMinutes ?? null,
      lifetimeEstimatedCalories: progress?.lifetimeEstimatedCalories ?? null },
    feed: { status: view.loading ? 'loading' : view.error ? 'error' : rows.some(r => r.cards.length) ? 'ready' : 'empty', detail: view.error || '' },
    friends: view.signedIn === false && !view.accountUnknown
      ? { status: 'empty', title: 'Find your workout crew', detail: 'Sign in to see friends.', items: [] }
      : view.signedIn === true
        ? { status: 'ready', title: 'Your workout crew', detail: 'View friends', items: [] }
        : { status: 'unavailable', title: '', detail: '', items: [] },
    activity: { status: 'unavailable', title: '', detail: '', items: [] } };
}

export function renderWeeklyGoal(kit, initial, actions) {
  const model = view => {
    const progress = view.signedIn ? view.progress : view.guestWeek;
    return { selectedDays: progress?.goalDays ?? 3, completedDays: progress?.completedDays ?? null,
      disabled: Boolean(view.savingGoal), saveDisabled: false, saveLabel: null, showBack: false, backDisabled: false };
  };
  return withPrimaryChrome(kit, initial, actions, initial.goalEntry ?? 'home', () => {
    const body = createWeeklyGoalScreen({ kit }, { model: model(initial), actions: { chooseDays: actions.chooseDays } });
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options), remove: () => body.remove(),
      update: view => body.update(model(view)) };
  });
}

export function renderHomeV2(kit, initial, actions) {
  let view = initial, removed = false;
  return withPrimaryChrome(kit, initial, actions, 'home', () => {
    const body = createHomeScreen({ kit }, { model: homeScreenModel(view), actions: {
      openPlaylist(id, part, input) {
        if (removed || view.loading) return;
        const playlist = [view.daily, ...(view.cards ?? []), ...(view.library ?? [])].find(p => p?.id === id);
        if (playlist) actions.selectPlaylist?.(playlist, part, input);
      },
      openFriends: (part, input) => actions.friends?.(undefined, part, input),
      ...actions.homeActions,
    } });
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options), remove: () => { removed = true; body.remove(); },
      update(next) { view = next; body.update(homeScreenModel(next)); } };
  });
}
