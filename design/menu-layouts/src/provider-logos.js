// Host-owned decoded provider art; the shared presenter owns its slot and body font.
import { BRAND_PROVIDER_LOGO_URL } from '@aerobeat/web-ui/brand';

const logos = new Map();
export const providerLogosReady = Promise.all(Object.entries({
  aerobeat: BRAND_PROVIDER_LOGO_URL,
  beatsaver: new URL('./art/beatsaver.png', import.meta.url).href,
}).map(async ([provider, url]) => {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (image.naturalWidth > 0) logos.set(provider, image);
  } catch { /* Keep the existing provider text if an asset cannot decode. */ }
}));

/** Only decoded CanvasImageSources enter the shared screen model. */
export const providerLogo = provider => logos.get(provider) ?? null;
