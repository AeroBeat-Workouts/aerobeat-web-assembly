// @ts-check
// Imported first: the review page keeps saved settings in memory only and refuses off-site requests.
const values = new Map();
const memory = { get length() { return values.size; }, key: (/** @type {number} */ i) => [...values.keys()][i] ?? null,
  getItem: (/** @type {string} */ k) => values.get(String(k)) ?? null, setItem: (/** @type {string} */ k, /** @type {unknown} */ v) => { values.set(String(k), String(v)); },
  removeItem: (/** @type {string} */ k) => { values.delete(String(k)); }, clear: () => values.clear() };
for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, name, { configurable: true, value: memory });
const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), document.baseURI);
  if (url.origin !== location.origin && !["blob:", "data:"].includes(url.protocol)) return Promise.reject(new TypeError(`Review page blocks ${url.origin}`));
  return realFetch(input, init);
};
export {};
