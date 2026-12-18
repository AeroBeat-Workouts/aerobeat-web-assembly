// @ts-check
import { createSettingsMultiplayerScreen } from '@aerobeat/web-ui/screens';
import { publicUtility } from './settings-v2.js';

export function renderSettingsMultiplayerV2(kit, view, actions) {
  return publicUtility(kit, view, actions, 'settings', createSettingsMultiplayerScreen, v => {
    // Never let the SDK's adult signup defaults imply sharing is enabled in Game.
    const keys = ['presence', 'movement', 'friendsCanJoin', 'voice'];
    const complete = keys.every(key => typeof v.preferences?.[key] === 'boolean');
    return { signedIn: v.signedIn === true, ageBand: v.ageBand,
      preferences: Object.fromEntries(keys.map(key => [key, v.preferences?.[key] === true])),
      busy: Boolean(v.loading || v.saving || (!complete && v.signedIn === true && ['adult', 'teen'].includes(v.ageBand))),
      error: Boolean(v.error) };
  }, request => ({
    birthday: actions.birthday && (() => request(actions.birthday)),
    keepGuest: actions.keepGuest && (() => request(actions.keepGuest)),
    setPreference: actions.setPreference && ((key, value) => request(actions.setPreference, key, value)),
  }));
}
