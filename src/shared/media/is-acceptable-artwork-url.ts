import { maxArtworkDataLength, maxArtworkUrlLength } from './media-text-limits';

// Raster pictures only: an SVG may carry script, and nothing else is a picture.
const dataImage: RegExp = /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * Whether a page's artwork address may be shown: an `https:` address, or a small `data:` picture.
 * Anything else (`javascript:`, `http:`, `file:`, `blob:`, an SVG) is refused.
 * @param url The address, as the page gave it.
 * @returns Returns `true` when Orbit may show it.
 */
export function isAcceptableArtworkUrl(url: string): boolean {
  if (url.startsWith('data:')) {
    return url.length <= maxArtworkDataLength && dataImage.test(url);
  }
  if (url.length > maxArtworkUrlLength) {
    return false;
  }
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' && parsed.username === '' && parsed.password === '';
  } catch {
    return false;
  }
}
