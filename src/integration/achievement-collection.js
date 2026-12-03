// @ts-check
// Read-only account collection for GET /v1/me/achievements (Backend Lead2, 2026-12-03).
// The host owns sign-in, current tier, workout completion and rendering. This module never
// grants awards, posts completions or reads browser storage. Call refresh at account changes
// and after real completion; clear immediately on sign-out. Late reads cannot cross accounts.

/** The reward themes this client knows, including before a collection request succeeds. */
export const REWARD_THEME_IDS = Object.freeze(['frutiger-aero', 'winter-holidays', 'new-years']);

/**
 * @typedef {{id: string, name: string, requirement: {completedWorkouts?: number}, earnedAt: string | null,
 *   reward?: {kind: 'theme', id: string}, window?: {from: string, to: string}}} Achievement
 * @typedef {{completedWorkouts: number, earnedThemeIds: string[], canEquipRewards: boolean,
 *   achievements: Achievement[], grandfathering: {status: string}}} Collection
 * @typedef {{accountId: string | null, status: 'guest' | 'loading' | 'ready' | 'error',
 *   collection: Collection | null, earnedThemeIds: readonly string[]}} CollectionSnapshot
 * @typedef {(path: string) => Promise<{status: number, body: unknown}>} CollectionRequest
 */

/** Parse only the agreed response, never infer ownership from a saved selection or counter.
 * @param {unknown} value @returns {Collection}
 */
function readCollection(value) {
  if (!value || typeof value !== 'object') throw new TypeError('Invalid achievement collection');
  const body = /** @type {Record<string, unknown>} */ (value);
  if (!Number.isInteger(body.completedWorkouts) || Number(body.completedWorkouts) < 0 ||
      typeof body.canEquipRewards !== 'boolean' || !Array.isArray(body.earnedThemeIds) ||
      !body.earnedThemeIds.every((id) => typeof id === 'string' && id.length > 0) ||
      !Array.isArray(body.achievements)) throw new TypeError('Invalid achievement collection');
  // Keep the catalog as server data, without inventing milestone/calendar rules in the client.
  for (const row of body.achievements) {
    if (!row || typeof row !== 'object' || typeof row.id !== 'string' || typeof row.name !== 'string' ||
        !(row.earnedAt === null || typeof row.earnedAt === 'string')) throw new TypeError('Invalid achievement row');
  }
  return /** @type {Collection} */ (structuredClone(body));
}

/**
 * Instance-local loader. Pass the existing signed-in API request function, not a token.
 * Current Pro eligibility remains the host's real tier; canEquipRewards is server information,
 * not permission to replace that tier. Supply eligibility() to every picker/save/resolver call.
 * @param {{request: CollectionRequest}} options
 */
export function createAchievementCollection({ request }) {
  let revision = 0;
  /** @type {CollectionSnapshot} */
  let snapshot = { accountId: null, status: 'guest', collection: null, earnedThemeIds: [] };
  /** @param {string | null} accountId @param {CollectionSnapshot['status']} status */
  function reset(accountId, status) {
    snapshot = { accountId, status, collection: null, earnedThemeIds: [] };
  }
  return {
    /** @returns {CollectionSnapshot} */
    getSnapshot() { return structuredClone(snapshot); },
    /** No account/collection data survives sign-out, loading or a failed read. */
    clear() { revision++; reset(null, 'guest'); },
    /** @returns {{rewardThemeIds: readonly string[], earnedThemeIds: readonly string[]}} */
    eligibility() { return { rewardThemeIds: REWARD_THEME_IDS, earnedThemeIds: [...snapshot.earnedThemeIds] }; },
    /** Use the actual stable account ID, never the tier or a local theme ID.
     * @param {string | null} accountId @returns {Promise<CollectionSnapshot>}
     */
    async refresh(accountId) {
      const current = ++revision;
      if (!accountId) { reset(null, 'guest'); return this.getSnapshot(); }
      reset(accountId, 'loading');
      try {
        const response = await request('/v1/me/achievements');
        if (current !== revision) return this.getSnapshot();
        if (response.status !== 200) throw new Error('Achievement collection unavailable');
        const collection = readCollection(response.body);
        snapshot = { accountId, status: 'ready', collection, earnedThemeIds: [...collection.earnedThemeIds] };
      } catch {
        if (current === revision) reset(accountId, 'error');
      }
      return this.getSnapshot();
    }
  };
}
