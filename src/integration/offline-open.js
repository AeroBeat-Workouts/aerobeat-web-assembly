// @ts-check
// Page side of opening the game with no internet: src/offline-worker.js keeps the files.

/** Leaves the network to the menu first. */
const STORE_DELAY_MS = 10_000;

/** `store` while the menu is open, `pause` before a workout: nothing is stored during one.
 * @param {{mayStore: () => boolean}} options */
export function createOfflineOpening({ mayStore }) {
  const workers = globalThis.navigator?.serviceWorker, base = globalThis.document?.baseURI;
  const script = /** @type {HTMLScriptElement|null} */ (globalThis.document?.querySelector('script[type="module"][src*="assets/integration-"]') ?? null);
  // The dev server has no build to store; a data-saving device is left alone.
  if (!workers || !base || !script || /** @type {any} */ (navigator).connection?.saveData) return { store() {}, pause() {} };
  const root = new URL('./', base).href, build = script.src.slice(root.length);
  /** Files of the game this page used: the player's theme and equipment. @type {Set<string>} */
  const loaded = new Set();
  try {
    new PerformanceObserver(list => {
      for (const { name } of list.getEntries()) if (name.startsWith(root)) loaded.add(name.slice(root.length).split(/[?#]/u)[0]);
    }).observe({ type: 'resource', buffered: true });
  } catch { /* The list of needed files is still stored. */ }
  /** @type {ReturnType<typeof setTimeout>|undefined} */
  let timer;
  /** @type {Promise<ServiceWorkerRegistration>|undefined} */
  let registered;
  // A full device or a bad file would only download everything again: wait for the next launch.
  let gaveUp = false;
  workers.addEventListener('message', event => { if (event.data?.type === 'offline-gave-up') gaveUp = true; });
  /** @param {any} message */
  const send = async message => {
    registered ??= workers.register(new URL('offline-worker.js', root), { updateViaCache: 'none' });
    await registered;
    (await workers.ready).active?.postMessage(message);
  };
  return {
    store() {
      clearTimeout(timer);
      if (navigator.onLine === false || gaveUp) return;
      timer = setTimeout(() => {
        if (!mayStore() || gaveUp) return;
        // A headset tracks its controllers, so it does not need the camera files.
        void send({ type: 'store', build, loaded: [...loaded], camera: !/OculusBrowser/u.test(navigator.userAgent) }).catch(() => { registered = undefined; });
      }, STORE_DELAY_MS);
    },
    pause() {
      clearTimeout(timer);
      if (registered) void send({ type: 'pause' }).catch(() => {});
    }
  };
}
