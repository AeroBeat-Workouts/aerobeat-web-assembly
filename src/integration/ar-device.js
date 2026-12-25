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
  let headset = HEADSET.test(agent);
  const ready = handheld && nav.userAgentData?.getHighEntropyValues
    ? nav.userAgentData.getHighEntropyValues(['formFactors']).then((/** @type {any} */ v) => { if (v?.formFactors?.includes('XR')) headset = true; }, () => {}) : Promise.resolve();
  const kind = () => headset ? 'headset' : handheld ? 'handheld' : 'desktop';
  return { ready, kind, allowed: () => kind() !== 'handheld' };
}
/** Modes the first screen offers before Show all options. Only the live XR check can add VR on a computer.
 * @param {string} kind @param {boolean} vrAvailable */
export const defaultModes = (kind, vrAvailable) => kind === 'headset' ? ['vr', 'ar']
  : kind === 'desktop' && vrAvailable ? ['webcam', 'vr', 'mouse'] : ['webcam', 'mouse'];
export const arDevice = createArDevice();
