import type { Cookie, CookiesSetDetails } from 'electron';

import type { CookieCopyResult } from './cookie-copy-result';
import type { CookieStore } from './cookie-store';
import { CookieWithoutDomainError } from './cookie-without-domain-error';

/**
 * Copies every cookie from one session to another, so a page moved between sessions (a tab being
 * docked) keeps its sign-in. Ported from Neo. All cookies are copied, not just the site's own,
 * because sign-ins usually live on separate identity domains such as accounts.google.com. Cookies
 * the target refuses are skipped rather than stopping the copy.
 * @param from The session to copy from.
 * @param to The session to copy into.
 * @returns Returns how many were copied and how many were refused.
 */
export async function copyCookies(from: CookieStore, to: CookieStore): Promise<CookieCopyResult> {
  const cookies: ReadonlyArray<Cookie> = await from.cookies.get({});
  const outcomes: ReadonlyArray<PromiseSettledResult<void>> = await Promise.allSettled(
    cookies.map(async (cookie: Cookie): Promise<void> => {
      const details: CookiesSetDetails | undefined = toDetails(cookie);
      if (details === undefined) {
        throw new CookieWithoutDomainError(cookie.name);
      }
      await to.cookies.set(details);
    }),
  );
  const failed: number = outcomes.filter(
    (outcome: PromiseSettledResult<void>): boolean => outcome.status === 'rejected',
  ).length;
  return { copied: outcomes.length - failed, failed };
}

// Electron needs an address to set a cookie against; this rebuilds one from the cookie's own scope.
function toDetails(cookie: Cookie): CookiesSetDetails | undefined {
  const host: string = (cookie.domain ?? '').replace(/^\./, '');
  if (host === '') {
    return undefined;
  }
  return {
    url: `${cookie.secure === true ? 'https' : 'http'}://${host}${cookie.path ?? '/'}`,
    name: cookie.name,
    value: cookie.value,
    // A host-only cookie must stay host-only: giving it a domain would widen it to every subdomain.
    ...(cookie.hostOnly === true || cookie.domain === undefined ? {} : { domain: cookie.domain }),
    ...(cookie.path === undefined ? {} : { path: cookie.path }),
    secure: cookie.secure ?? false,
    httpOnly: cookie.httpOnly ?? false,
    // Session cookies have no expiry and stay session cookies.
    ...(cookie.expirationDate === undefined ? {} : { expirationDate: cookie.expirationDate }),
    sameSite: cookie.sameSite,
  };
}
