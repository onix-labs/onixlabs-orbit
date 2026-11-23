import type { CookieSite } from '@shared/browser/cookie-site';

import { siteOf } from './site-of';

/** What a cookie says about where it belongs, as Electron lists it. */
export interface CookieLocation {
  readonly name: string;
  readonly domain?: string | undefined;
  readonly path?: string | undefined;
  readonly secure?: boolean | undefined;
}

/**
 * The sites the cookies belong to, each with how many it has, most first (then by name).
 * @param cookies The cookies.
 */
export function cookieSites(cookies: ReadonlyArray<CookieLocation>): ReadonlyArray<CookieSite> {
  const counts: Map<string, number> = new Map<string, number>();
  for (const cookie of cookies) {
    const url: string | undefined = cookieUrl(cookie);
    const site: string | undefined = url === undefined ? undefined : siteOf(url);
    if (site !== undefined) {
      counts.set(site, (counts.get(site) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([site, count]: [string, number]): CookieSite => ({ site, cookies: count }))
    .sort(
      (left: CookieSite, right: CookieSite): number =>
        right.cookies - left.cookies || left.site.localeCompare(right.site),
    );
}

/**
 * The address a cookie is removed by: its scheme, its domain (without the leading dot that lets
 * subdomains see it) and its path.
 * @param cookie The cookie.
 * @returns Returns the address, or `undefined` for a cookie without a domain.
 */
export function cookieUrl(cookie: CookieLocation): string | undefined {
  const domain: string = (cookie.domain ?? '').replace(/^\./, '');
  if (domain === '') {
    return undefined;
  }
  return `${cookie.secure === true ? 'https' : 'http'}://${domain}${cookie.path ?? '/'}`;
}
