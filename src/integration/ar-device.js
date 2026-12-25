// @ts-check
// Phone browsers can report WebXR AR (Android Chrome does), but AeroBeat's AR needs a headset and controllers.
const HEADSET = /OculusBrowser|Quest|Pico|Vive|Wolvic|\bVR\b/i, HANDHELD = /Android|iPhone|iPad|iPod/i;

/** Whether this device may offer AR. Android XR headsets look like phones until the browser names their form factor.
 * @param {any} [nav] */
export function createArDevice(nav = globalThis.navigator) {
  const agent = String(nav?.userAgent ?? '');
  const handheld = !HEADSET.test(agent) && (HANDHELD.test(agent) ||
    // iPads and Android tablets in desktop mode name a Mac or Linux PC, but have a touch screen.
    (/Macintosh|X11; Linux/.test(agent) && nav.maxTouchPoints > 1));
  let headset = false;
  const ready = handheld && nav.userAgentData?.getHighEntropyValues
    ? nav.userAgentData.getHighEntropyValues(['formFactors']).then((/** @type {any} */ v) => { headset = Boolean(v?.formFactors?.includes('XR')); }, () => {}) : Promise.resolve();
  return { ready, allowed: () => !handheld || headset };
}
export const arDevice = createArDevice();
