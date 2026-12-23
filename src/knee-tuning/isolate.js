// @ts-check
import fixture from "./never-fade-away.json" with { type: "json" };
// Imported FIRST. The page shares an origin with the real game: keep saved game
// settings, recordings and accounts out of reach, and refuse off-site requests
// except the song's BeatSaver zip.
const values = new Map([["aerobeat.captureOptOut", "true"]]);
const memory = {
  get length() { return values.size; }, key: (/** @type {number} */ index) => [...values.keys()][index] ?? null,
  getItem: (/** @type {string} */ key) => values.get(String(key)) ?? null, setItem: (/** @type {string} */ key, /** @type {unknown} */ value) => { values.set(String(key), String(value)); },
  removeItem: (/** @type {string} */ key) => { values.delete(String(key)); }, clear: () => values.clear()
};
for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, name, { configurable: true, value: memory });
// The one exception: the tuning song's own BeatSaver zip, fetched without credentials.
const songZip = fixture.audioManifest.source.sourceDownloadUrl;
const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), document.baseURI);
  if (url.origin !== location.origin && !["blob:", "data:"].includes(url.protocol) && url.href !== songZip) return Promise.reject(new TypeError(`Tuning page blocks ${url.origin}`));
  return realFetch(input, init);
};
export {};
