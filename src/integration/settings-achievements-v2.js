// @ts-check
import { createSettingsAchievementsScreen } from '@aerobeat/web-ui/screens';
import { publicUtility } from './settings-v2.js';
import { GUEST_THEME_LOCKS, localWindowHowTo } from './theme-locks.js';

// Only the host can confirm an award. Leave grouping and filtering to the SDK.
const informationalAchievements = [
  { id: 'first-steps', title: 'First Steps', detail: 'Complete your first workout.' },
  ...Object.values(GUEST_THEME_LOCKS).map(({ achievementId, name, howTo }) => ({
    id: achievementId, title: name, detail: howTo,
  })),
];

function achievementDetail(row) {
  if (row.requirement?.completedWorkouts != null) {
    const count = row.requirement.completedWorkouts;
    return `Complete ${count} workout${count === 1 ? '' : 's'}.`;
  }
  if (row.requirement?.level != null) return `Reach level ${row.requirement.level}.`;
  const local = localWindowHowTo(row.window);
  if (local) return local;
  if (row.window?.from && row.window?.to) {
    return `Complete a workout from ${row.window.from.slice(0, 10)} until ${row.window.to.slice(0, 10)} (UTC).`;
  }
  return row.detail ?? '';
}

export function renderSettingsAchievementsV2(kit, view, actions) {
  return publicUtility(kit, view, actions, 'settings', createSettingsAchievementsScreen,
    v => ({ ...(typeof v.focusId === 'string' ? { focusId: v.focusId } : {}), achievements: (Array.isArray(v.achievements) ? v.achievements : informationalAchievements).map(row => ({
      id: row.id,
      title: row.name ?? row.title,
      detail: achievementDetail(row),
      earned: typeof row.earnedAt === 'string' && Number.isFinite(Date.parse(row.earnedAt)),
    })) }), () => ({}));
}
