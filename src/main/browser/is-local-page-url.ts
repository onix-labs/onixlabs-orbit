import { posix } from 'node:path';

import { localPageExtensions } from './local-page-extensions';

/** Longer than any real file address; a longer one is refused. */
const longestLocalPageUrl: number = 8192;

/**
 * Checks that an address is a web page on the Mac's own disk, as a tab opens when the user opens an
 * `.html` file with Orbit: a `file:` address on this computer (never another's share), ending in a
 * page's extension. Only that one way in opens these; a web page, an agent or the address bar
 * still can't.
 * @param url The address.
 * @returns Returns `true` when it is.
 */
export function isLocalPageUrl(url: string): boolean {
  if (url.length > longestLocalPageUrl) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return (
    parsed.protocol === 'file:' &&
    parsed.host === '' &&
    parsed.search === '' &&
    !parsed.pathname.endsWith('/') &&
    localPageExtensions.includes(posix.extname(parsed.pathname).toLowerCase())
  );
}
