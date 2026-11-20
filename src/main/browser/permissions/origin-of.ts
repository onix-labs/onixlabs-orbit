/**
 * The origin of a web address, as permissions are remembered by.
 * @param url The address.
 * @returns Returns the origin, or `undefined` when the address is not a web address.
 */
export function originOf(url: string): string | undefined {
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : undefined;
  } catch {
    return undefined;
  }
}
