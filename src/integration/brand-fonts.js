// @ts-check
// Canvas text drawn before a font loads keeps the browser's fallback, so load the menu's brand fonts first.
import { BRAND_FONT_URLS, BRAND_TYPOGRAPHY } from '@aerobeat/web-ui/menu-kit';

/** Load the brand fonts menu text uses. Never rejects: a missing font must not stop the menu.
 * @param {Document} [doc] @returns {Promise<void>} */
export async function loadMenuBrandFonts(doc = document) {
  await Promise.all(/** @type {const} */ (['title', 'subtitle']).map(async role => {
    const { family, weight, style } = BRAND_TYPOGRAPHY[role];
    try { doc.fonts.add(await new FontFace(family, `url(${JSON.stringify(BRAND_FONT_URLS[role])})`, { weight: String(weight), style }).load()); }
    catch (error) { console.warn(`[brand-fonts] ${family} did not load`, error); }
  }));
}
