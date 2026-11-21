/**
 * The host of a web address, as site icons are kept by.
 * @param url The address.
 * @returns Returns the host in lower case, or `undefined` when it is not a web address.
 */
export function webHostOf(url: string): string | undefined {
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.hostname.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
}
