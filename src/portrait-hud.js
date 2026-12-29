// Phone portrait HUD card scale: ?portraitHud=110|125|140 or the camTune HUD slider.
const VARIANTS = new Map([['110', 1.1], ['125', 1.25], ['140', 1.4]]);
let tuned = null;

/** URL variant scale, or 1. */
export function portraitHudVariant(search = globalThis.location?.search ?? '') {
  return VARIANTS.get(new URLSearchParams(search).get('portraitHud')) ?? 1;
}
/** Current HUD scale: the live camTune slider wins, then the URL variant. */
export function portraitHudScale(search) {
  return tuned ?? portraitHudVariant(search);
}
/** camTune publishes its slider here; null returns to the URL variant. */
export function setTunedPortraitHudScale(value) {
  tuned = Number.isFinite(value) ? Math.min(2, Math.max(.5, value)) : null;
}
/** The "HUD: name" tag text for a URL variant, or null. */
export function portraitHudLabel(search = globalThis.location?.search ?? '') {
  const name = new URLSearchParams(search).get('portraitHud');
  return VARIANTS.has(name) ? `HUD: ${name}` : null;
}
