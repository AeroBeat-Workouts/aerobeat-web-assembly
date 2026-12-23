// @ts-check
// Bundled station cover art (4cfzk.6.6), keyed by station ID and served by this build. It goes
// through the normal menu cover path (menu-covers.js), like a song's coverVariants.
import { STATION_IDS } from '@aerobeat/web-ui/screens';

export const RADIO_COVER_STYLES = Object.freeze(['aero', 'poster', 'badge', 'number']);

/** Review only: `?radioCoverStyle=poster` picks another set for captures. There is no control for it.
 * @param {string} [search] */
export function radioCoverStyle(search = '') {
  const style = new URLSearchParams(search).get('radioCoverStyle') ?? '';
  return RADIO_COVER_STYLES.includes(style) ? style : RADIO_COVER_STYLES[0];
}

/** @param {string} stationId @param {string} style @param {string} base document base URL
 * @returns {import('./cover-variants.js').CoverVariants|null} null for a station without bundled art */
export function radioCoverVariants(stationId, style, base) {
  if (!STATION_IDS.includes(stationId)) return null;
  const url = name => new URL(`assets/radio-covers/${style}/${stationId}/${name}`, base).href;
  return Object.freeze({ png: url('256.png'), ktx256: url('256.ktx2'), ktx512: url('512.ktx2') });
}
