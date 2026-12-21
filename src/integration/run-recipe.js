// @ts-check

/** @typedef {{mode: 'flow'|'boxing'|'mixed', lane: 'off'|'90'|'360', knees?: boolean}} PreviewChoices */
/** @typedef {Readonly<{musicalVariants: Readonly<{profile: 'selected-v1', mode: PreviewChoices['mode'], lane: PreviewChoices['lane'], knees: boolean}>}>} RunRecipe */
/** @typedef {Readonly<{packageId: string, mode: null|'mixed'|'boxing', direction: null|'lane-turns'|'full-circle'}>} AuthoredSelection */
/** @typedef {{packageId?: string}|null|undefined} PreparedSelection */
/** @typedef {{setAuthoredTransitionSelection?: (selection: AuthoredSelection|null) => Promise<AuthoredSelection|null>}} AuthoredGame */

/** Copy only the three independent Preview axes, synchronously before any run await.
 * @param {PreviewChoices} choices @returns {RunRecipe}
 */
export function createRunRecipe(choices) {
  if (!choices || !['flow', 'boxing', 'mixed'].includes(choices.mode) || !['off', '90', '360'].includes(choices.lane) || (choices.knees !== undefined && typeof choices.knees !== 'boolean')) throw new TypeError('Invalid run recipe axes');
  return Object.freeze({ musicalVariants: Object.freeze({ profile: 'selected-v1', mode: choices.mode, lane: choices.lane, knees: choices.knees === true }) });
}

/** The baseline package a playlist song plays when its selected variant is not ready. */
export const FLOW_RECIPE = createRunRecipe({ mode: 'flow', lane: 'off', knees: false });

/** Athlete copy for a selected recipe, for example "Mixed · 360".
 * @param {RunRecipe} recipe */
export function recipeLabel(recipe) {
  const value = variants(recipe);
  return [{ flow: 'Flow', boxing: 'Boxing', mixed: 'Mixed' }[value.mode], value.lane !== 'off' ? value.lane : null, value.knees ? 'Knee strikes' : null]
    .filter(Boolean).join(' · ');
}

/** Validate without copying: both prepare paths must retain the owning run's snapshot.
 * @param {RunRecipe} recipe
 */
function variants(recipe) {
  const value = recipe?.musicalVariants;
  if (!value || value.profile !== 'selected-v1' || !['flow', 'boxing', 'mixed'].includes(value.mode) || !['off', '90', '360'].includes(value.lane) || typeof value.knees !== 'boolean') throw new TypeError('Invalid run recipe snapshot');
  return value;
}

/** Knee content is a genuine selected package feature, not just a native toggle.
 * Only Flow + lanes Off + knees Off omits the selector. Boxing needs authored stances.
 * Service sign-in and paid admission remain authoritative; never drop a requested
 * knee profile to make an ordinary package appear playable.
 * @param {RunRecipe} recipe @returns {RunRecipe|undefined}
 */
export function selectedApiRecipe(recipe) {
  const value = variants(recipe);
  return value.mode !== 'flow' || value.lane !== 'off' || value.knees ? recipe : undefined;
}

/** Map the same run recipe to its genuine prepared package, never a provider id.
 * Native gameplay mode and knees remain the host's existing setup responsibility.
 * @param {RunRecipe} recipe @param {PreparedSelection} prepared @returns {AuthoredSelection|null}
 */
export function authoredSelectionForRun(recipe, prepared) {
  const value = variants(recipe);
  // Knee-only packages use canonical composition, never a fake heading carrier.
  const stanceOnly = value.mode === 'boxing' && value.lane === 'off' && !value.knees;
  if (!stanceOnly && value.mode !== 'mixed' && value.lane === 'off') return null;
  const packageId = prepared?.packageId;
  if (typeof packageId !== 'string' || !packageId.trim() || packageId.length > 512) throw new Error('Selected workout requires a prepared packageId');
  return Object.freeze({ packageId, mode: stanceOnly ? 'boxing' : value.mode === 'mixed' ? 'mixed' : null,
    direction: value.lane === '90' ? 'lane-turns' : value.lane === '360' ? 'full-circle' : null });
}

/** Bind the incoming package before normal hosted Play activates/validates it.
 * The current snapshot can still describe the outgoing package: do not pre-gate
 * against it. Baseline clears stale selection; never swallow native errors.
 * @param {AuthoredGame} game @param {RunRecipe} recipe @param {PreparedSelection} prepared
 * @returns {Promise<AuthoredSelection|null>}
 */
export async function applyRunAuthoredSelection(game, recipe, prepared) {
  const selection = authoredSelectionForRun(recipe, prepared);
  if (typeof game?.setAuthoredTransitionSelection !== 'function') throw new Error('Native authored selection is unsupported');
  const result = await game.setAuthoredTransitionSelection(selection);
  if (selection === null ? result !== null : !result || result.packageId !== selection.packageId || result.mode !== selection.mode || result.direction !== selection.direction) throw new Error('Native authored selection was not applied');
  return selection;
}
