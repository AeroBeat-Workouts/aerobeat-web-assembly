// @ts-check

/** Host-side summary of one rebound package: identity, song record and the
 * converter provenance Root reads on selection (packageCarriesConverterProfile).
 * Chart beats and trace payloads stay in the worker.
 * @param {Record<string, any>} pkg */
export function packageSummary(pkg) {
  /** @param {unknown} value @param {string[]} keys */
  const pick = (value, keys) => value && typeof value === "object"
    ? Object.fromEntries(keys.filter(key => Object.hasOwn(value, key)).map(key => [key, /** @type {Record<string, unknown>} */ (value)[key]])) : value;
  const trace = pkg.conversionTrace;
  return { packageId: pkg.packageId, songName: pkg.songName, song: pkg.song, source: pkg.source,
    ...(trace && typeof trace === "object" ? { conversionTrace: { ...pick(trace, ["converterProfile"]),
      ...(Array.isArray(trace.boxing) ? { boxing: trace.boxing.map(entry => pick(entry, ["converterProfile", "chartId"])) } : {}),
      ...(Array.isArray(trace.flow) ? { flow: trace.flow.map(entry => pick(entry, ["converterProfile"])) } : {}) } } : {}),
    ...(Array.isArray(pkg.charts) ? { charts: pkg.charts.map(chart => chart && typeof chart === "object"
      ? { ...pick(chart, ["mode", "chartId"]), ...(chart.prototype && typeof chart.prototype === "object" ? { prototype: pick(chart.prototype, ["converterProfile", "rulesetId"]) } : {}) } : chart) } : {}) };
}

/** The only beats Root reads after preparation: hosted-song-score.js countRemovals. */
export const boxingWalls = ["squat", "weave_left", "weave_right"];
const REMOVABLE = new Set(["bomb", "obstacle", ...boxingWalls]);

/** What Root still reads from a song package's response. Workers get the original text.
 * Anything that is not a chart family (a service error) is returned whole.
 * @param {any} body */
export function bundleSummary(body) {
  if (!body || !Array.isArray(body.packages) || !body.packages.every((/** @type {any} */ entry) => entry?.package && Array.isArray(entry.package.charts))) return body;
  return { ...body, packages: body.packages.map((/** @type {any} */ entry) => {
    const summary = packageSummary(entry.package);
    return { ...entry, package: { ...summary, charts: summary.charts?.map((chart, index) => {
      const beats = entry.package.charts[index]?.beats;
      return Array.isArray(beats) ? { ...chart, beats: beats.filter(beat => REMOVABLE.has(beat?.type)).map(({ type, start }) => ({ type, start })) } : chart;
    }) } };
  }) };
}
