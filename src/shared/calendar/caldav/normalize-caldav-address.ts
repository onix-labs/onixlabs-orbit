const maximumLength: number = 2048;
const scheme: RegExp = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Reads a calendar server's address as a person types it (`caldav.fastmail.com`,
 * `https://cloud.example.com/remote.php/dav`) into a full address. Only `https:` and `http:` are
 * accepted, without a user name or password in it; `https:` is assumed when no scheme is given.
 * @param typed What the user typed.
 * @returns Returns the address, or `undefined` when it isn't one.
 */
export function normalizeCalDavAddress(typed: string): string | undefined {
  const trimmed: string = typed.trim();
  if (trimmed === '' || trimmed.length > maximumLength || /\s/.test(trimmed)) {
    return undefined;
  }
  const withScheme: string = scheme.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(withScheme)) {
    return undefined;
  }
  const url: URL = new URL(withScheme);
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.hostname === '') {
    return undefined;
  }
  if (url.username !== '' || url.password !== '') {
    return undefined;
  }
  url.hash = '';
  return url.toString();
}
