/**
 * The part of an address a user should check before signing in: its scheme and host, with the
 * port when it is not the usual one. Credentials in an address are never shown.
 * @param url The address.
 * @returns Returns the origin, or the address itself when it is not a web address.
 */
export function describeOrigin(url: string): string {
  try {
    const parsed: URL = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return parsed.protocol === 'about:' ? url : parsed.protocol;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return url;
  }
}
