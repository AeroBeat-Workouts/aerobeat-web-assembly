import { createIconSelectorScreen } from '@aerobeat/web-ui/screens';
import { avatarIconCollections, narrowFramedScreens, paintAvatarIcon } from '@aerobeat/web-ui/menu-kit';
import { mountScreen } from './shared-screen.js';
import { state, isPaid, signedIn } from './data.js';
import { AVATAR_ICONS, avatarV2State, drawAvatarIcon } from './screens-avatar-v2.js';
import { homeV2State } from './screens-home-v2.js';

const ROUTE = 'home-v2-icon';
narrowFramedScreens.add(ROUTE);

function collection(key, label) {
  const icons = avatarIconCollections[key].map(art => ({ id: `${key}-${art.toLowerCase()}`,
    draw: (g, x, y, r) => paintAvatarIcon(g, { art }, x, y, r) }));
  return { label, free: icons.slice(0, 3), premium: icons.slice(3) };
}
const sample = ([id]) => ({ id, draw: (g, x, y, r) => drawAvatarIcon(g, id, x, y, r) });
function build(ctx) {
  homeV2State.panel = 'settings';
  const { free, paid, achievements } = AVATAR_ICONS;
  const categories = [collection('tide', 'Tide'), collection('orbit', 'Orbit'),
    { label: 'Classics', free: free.slice(0, 6).map(sample), premium: paid.map(sample) },
    { label: 'Nature', free: free.slice(6).map(sample), premium: [] },
    { label: 'Achievements', freeLabel: 'Earned', free: achievements.map(({ id, earned }) => ({ ...sample([id]), disabled: !signedIn() || !earned })), premium: [] },
  ];
  const model = () => ({ categories, selected: avatarV2State.icon, premium: isPaid(),
    profile: { name: signedIn() ? state.handle : 'Guest', sessions: signedIn() ? 42 : 0, streak: signedIn() ? state.streak : 0 } });
  const screen = mountScreen(ctx, createIconSelectorScreen, { model: model(), actions: {
    chooseIcon(id) {
      const allowed = icons => icons.some(icon => icon.id === id && !icon.disabled);
      if (!categories.some(category => allowed(category.free) || (isPaid() && allowed(category.premium)))) return;
      avatarV2State.icon = id;
      screen.update(model());
    },
    openAvatar: () => ctx.nav.go('home-v2-avatar', { from: ROUTE }),
  } });
  return screen.parts;
}
export const iconV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'settings' }] } };
