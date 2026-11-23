/**
 * The exact origin a sign-in belongs to: scheme, host and port, as the page's address has them. A
 * sign-in saved on `https://example.com` is never offered on `http://example.com`,
 * `https://www.example.com` or `https://examp1e.com`.
 * @param url The page's address.
 * @returns Returns the origin, or `undefined` for anything but a web page.
 */
export function loginOriginOf(url: string): string | undefined {
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : undefined;
  } catch {
    return undefined;
  }
}
