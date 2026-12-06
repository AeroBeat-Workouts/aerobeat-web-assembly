// @ts-check

/**
 * Packages consumed only by the menu integration build: the menu theme packages and
 * the athlete sign-in packages (aerobeat-web-api with its Cognito provider). The game
 * builds (friend game, phone, Flow tester, CV experiments) keep their exact
 * fourteen `@aerobeat/web-*` linked packages, so their inventory checks
 * exclude exactly these names and still reject any other dependency.
 */
export const menuThemeDependencyNames = Object.freeze(["@aerobeat/theme-frutiger-aero", "@aerobeat/theme-frutiger-aqua", "@aerobeat/theme-new-years", "@aerobeat/theme-winter-holidays", "@aerobeat/web-api", "@aerobeat/web-vendor-cognito"]);

/**
 * Return the assembly dependency entries that belong to the game builds.
 *
 * @param {Record<string, string> | undefined | null} dependencies
 * @returns {[string, string][]}
 */
export function gameLinkedDependencies(dependencies) {
  return Object.entries(dependencies ?? {}).filter(([name]) => !menuThemeDependencyNames.includes(name));
}
