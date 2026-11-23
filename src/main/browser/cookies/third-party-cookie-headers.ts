import { siteOf } from './site-of';

/**
 * Whether a request is from another site than the page it is for, so its cookies are another
 * site's: a picture, script or frame from elsewhere. The page's own request never is.
 * @param url The request's address.
 * @param pageUrl The address of the page (the tab's top document) it is for.
 * @param resourceType Electron's kind of request.
 */
export function isThirdParty(url: string, pageUrl: string, resourceType: string): boolean {
  if (resourceType === 'mainFrame') {
    return false;
  }
  const site: string | undefined = siteOf(url);
  const pageSite: string | undefined = siteOf(pageUrl);
  return site !== undefined && pageSite !== undefined && site !== pageSite;
}

/**
 * A request's headers without its cookies.
 * @param headers The request's headers.
 * @returns Returns the headers, `Cookie` left out.
 */
export function withoutCookies(headers: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).filter(([name]: [string, string]): boolean => name.toLowerCase() !== 'cookie'),
  );
}

/**
 * A response's headers without the cookies it sets.
 * @param headers The response's headers.
 * @returns Returns the headers, `Set-Cookie` left out, or `undefined` when there were none to drop.
 */
export function withoutSetCookies(
  headers: Readonly<Record<string, ReadonlyArray<string>>> | undefined,
): Record<string, Array<string>> | undefined {
  const entries: Array<[string, ReadonlyArray<string>]> = Object.entries(headers ?? {});
  if (!entries.some(([name]: [string, ReadonlyArray<string>]): boolean => name.toLowerCase() === 'set-cookie')) {
    return undefined;
  }
  return Object.fromEntries(
    entries
      .filter(([name]: [string, ReadonlyArray<string>]): boolean => name.toLowerCase() !== 'set-cookie')
      .map(([name, values]: [string, ReadonlyArray<string>]): [string, Array<string>] => [name, [...values]]),
  );
}
