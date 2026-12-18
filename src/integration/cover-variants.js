// @ts-check
/** @typedef {{png:string, ktx256:string, ktx512?:string}} CoverVariants */

/** Only consume explicitly linked files. PlayCanvas chooses its parser by extension.
 * @param {unknown} raw @returns {{coverVariants?:CoverVariants}} */
export function artwork(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const v = /** @type {Record<string, unknown>} */ (raw);
  /** @param {unknown} url @param {string} suffix @returns {url is string} */
  const valid = (url, suffix) => typeof url === 'string' && /^https:\/\/[^/\s]+\/[^?#\s]+$/u.test(url)
    && url.endsWith(suffix) && URL.canParse(url);
  if (!valid(v.png, '.png') || !valid(v.ktx256, '.ktx2')) return {};
  return { coverVariants: { png: v.png, ktx256: v.ktx256,
    ...(valid(v.ktx512, '.ktx2') && { ktx512: v.ktx512 }) } };
}
