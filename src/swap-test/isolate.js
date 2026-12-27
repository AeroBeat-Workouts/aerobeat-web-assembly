// @ts-check
// Imported FIRST. The page shares an origin with the real game: keep saved game
// settings, recordings and accounts out of reach, and refuse off-site requests.
const values = new Map([["aerobeat.captureOptOut", "true"]]);
// The only saved keys: where the panel was dragged (flat) and placed (VR). They go to the real localStorage.
const KEPT = new Set(["aerobeat.swapTestPanelFlatOffset", "aerobeat.swapTestPanelPose"]), real = globalThis.localStorage;
const memory = {
  get length() { return values.size; }, key: (/** @type {number} */ index) => [...values.keys()][index] ?? null,
  getItem: (/** @type {string} */ key) => KEPT.has(String(key)) ? real.getItem(String(key)) : values.get(String(key)) ?? null,
  setItem: (/** @type {string} */ key, /** @type {unknown} */ value) => { if (KEPT.has(String(key))) real.setItem(String(key), String(value)); else values.set(String(key), String(value)); },
  removeItem: (/** @type {string} */ key) => { if (KEPT.has(String(key))) real.removeItem(String(key)); else values.delete(String(key)); }, clear: () => values.clear()
};
for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, name, { configurable: true, value: memory });
const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), document.baseURI);
  if (url.origin !== location.origin && !["blob:", "data:"].includes(url.protocol)) return Promise.reject(new TypeError(`Swap test page blocks ${url.origin}`));
  return realFetch(input, init);
};
export {};
