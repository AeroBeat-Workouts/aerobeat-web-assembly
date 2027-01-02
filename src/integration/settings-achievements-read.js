// @ts-check
// Read-only: the server owns awards; a removed/account-switched screen cannot publish.
/** Publishes the whole GET /v1/me/achievements body (earnedThemeIds, canEquipRewards, ...). */
export async function readMyAchievements({ request, isCurrent, publish, unavailable }) {
  try {
    const { status, body } = await request('/v1/me/achievements');
    if (!isCurrent()) return;
    if (status !== 200 || !Array.isArray(body?.achievements)) {
      unavailable();
      return;
    }
    publish(body);
  } catch {
    if (isCurrent()) unavailable();
  }
}

/** Settings -> Achievements needs only the achievement rows. */
export function readSettingsAchievements({ publish, ...rest }) {
  return readMyAchievements({ ...rest, publish: body => publish(body.achievements) });
}
