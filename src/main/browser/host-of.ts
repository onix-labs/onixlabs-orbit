/**
 * The host of a web address, for per-site settings such as zoom.
 * @param url The address.
 * @returns Returns the host in lower case, or `undefined` when it is not a web address.
 */
export function hostOf(url: string): string | undefined {
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.hostname.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
}
