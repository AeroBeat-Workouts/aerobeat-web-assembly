// @ts-check
// Read-only: the server owns awards; a removed/account-switched screen cannot publish.
export async function readSettingsAchievements({ request, isCurrent, publish, unavailable }) {
  try {
    const { status, body } = await request('/v1/me/achievements');
    if (!isCurrent()) return;
    if (status !== 200 || !Array.isArray(body?.achievements)) {
      unavailable();
      return;
    }
    publish(body.achievements);
  } catch {
    if (isCurrent()) unavailable();
  }
}
