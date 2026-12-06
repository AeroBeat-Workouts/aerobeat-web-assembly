// @ts-check
// One public supplier for the actually migrated menu routes.
import { createKit, bindMenuTheme, attachMenuFraming } from '@aerobeat/web-ui/menu-kit';
import { ONBOARDING_V2_ROUTES } from './onboarding-v2.js';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';

export function createMenuKit(menu, pc) {
  bindMenuTheme(primitives);
  return createKit(menu, pc);
}

/** Existing host visibility is authoritative; never frame a gameplay or XR camera. */
export function attachSharedMenuFraming(menu, host, isMenuVisible, refresh) {
  return attachMenuFraming(menu, {
    get current() { return host.active ? host.route : null; },
    refresh,
  }, { isMenuVisible, framedScreens: new Set(['home', 'preview', 'search', 'settings', 'account', 'options', 'more', 'privacy', 'themes', ...ONBOARDING_V2_ROUTES]) });
}
