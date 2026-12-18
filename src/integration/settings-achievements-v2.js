// @ts-check
import { createSettingsAchievementsScreen } from '@aerobeat/web-ui/screens';
import { publicUtility } from './settings-v2.js';

// Only the host can confirm an award. Leave grouping and filtering to the SDK.
const achievements = [
  { id: 'first-steps', title: 'First Steps', detail: 'Complete your first workout.' },
  { id: 'aero', title: 'Aero', detail: 'Complete five workouts.' },
];

export function renderSettingsAchievementsV2(kit, view, actions) {
  return publicUtility(kit, view, actions, 'settings', createSettingsAchievementsScreen,
    v => ({ achievements: achievements.map(row => ({ ...row,
      earned: v.achievements?.some(a => a.id === row.id && a.earned === true) ?? false,
    })) }), () => ({}));
}
