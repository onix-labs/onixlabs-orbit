import { webSchemes } from './web-schemes';

/**
 * Checks that an address is an ordinary web page, not a local file or another app's scheme.
 * @param url The address.
 * @returns Returns `true` when it is.
 */
export function isWebUrl(url: string): boolean {
  try {
    return webSchemes.has(new URL(url).protocol);
  } catch {
    return false;
  }
}
