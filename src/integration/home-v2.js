// @ts-check
// Root owns identity, catalog and navigation. The public screen owns every body pixel.
import { createHomeScreen } from '@aerobeat/web-ui/screens';
import { buildHomeV2Bars } from '@aerobeat/web-ui/menu-kit';

/** Shared host chrome only; never a second screen body. */
export function withPrimaryChrome(kit, initial, actions, selected, createBody) {
  const menu = kit.menu;
  const account = { onSelect: actions.account };
  const identity = view => ({ label: view.signedIn ? view.handle?.split('#')[0] ?? '' : 'Guest',
    subLabel: view.signedIn ? view.tierLabel ?? '' : 'Login To Save Progress' });
  Object.assign(account, identity(initial));
  const bars = buildHomeV2Bars({ kit, menu }, { account, selected, items: [
    { key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' },
    { key: 'library', label: 'Library', icon: 'library' }, { key: 'friends', label: 'Friends', icon: 'friends' },
    { key: 'settings', label: 'Settings', icon: 'settings' },
  ], utilities: [
    { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: actions.fullscreen },
    { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: actions.calibrate },
    { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: actions.settings },
  ], onSelect: key => actions[key === 'search' && selected === 'search' ? 'searchRoute' : key]?.() });
  let body, removed = false;
  try { body = createBody(); } catch (error) { for (const p of bars) kit.remove(p); throw error; }
  return {
    get parts() { return [...bars, ...body.parts]; },
    snapshot() { return removed ? null : body.snapshot?.() ?? null; },
    update(view) {
      if (removed) return;
      const next = identity(view);
      if (next.label !== account.label || next.subLabel !== account.subLabel) {
        Object.assign(account, next); bars.find(p => p.name === 'v2-top-bar')?.redraw();
      }
      body.update(view);
    },
    reveal(options) { if (!removed) { kit.reveal(bars, options); body.reveal(options); } },
    remove() { if (!removed) { removed = true; body.remove(); for (const p of bars) kit.remove(p); } },
  };
}

export function homeScreenModel(view) {
  if (view.model) return view.model;
  const tile = (p, disabled) => ({ id: p.id, name: p.name, artwork: p.coverImage ?? null,
    completed: null, disabled, hover: { summary: p.total ?? null,
      songs: (p.songs ?? []).map(s => ({ id: s.id, title: s.title, length: s.length ?? null })) } });
  const rows = [
    { id: 'daily', label: "Today's playlist", cards: view.daily ? [tile(view.daily, Boolean(view.loading))] : [] },
    { id: 'recommended', label: 'Recommended', cards: (view.cards ?? []).map(p => tile(p, Boolean(view.loading))) },
    { id: 'library', label: 'Library', cards: (view.library ?? []).map(p => tile(p, false)) },
  ];
  return { rows, initialPlaylistId: view.daily?.id ?? rows.flatMap(r => r.cards)[0]?.id ?? null, progress: { goalDays: null, completedDays: null, level: null, points: null, days: Array(7).fill(null) },
    feed: { status: view.loading ? 'loading' : view.error ? 'error' : rows.some(r => r.cards.length) ? 'ready' : 'empty', detail: view.error || '' },
    friends: view.signedIn === false
      ? { status: 'empty', title: 'Find your workout crew', detail: 'Sign in to see friends.', items: [] }
      : { status: 'unavailable', title: view.friendsCard?.title ?? '', detail: (view.friendsCard?.lines ?? []).join('\n'), items: [] },
    activity: { status: 'unavailable', title: '', detail: '', items: [] } };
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
