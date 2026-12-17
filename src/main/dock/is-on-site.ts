/**
 * Whether a page is on a docked app's own site: the same host as its home address, with or without
 * "www.". A sign-in page on another host of the same company (accounts.google.com for Gmail) is not.
 * @param pageUrl The page's address.
 * @param homeUrl The app's home address.
 * @returns Returns true when the page is on the app's site.
 */
export function isOnSite(pageUrl: string, homeUrl: string): boolean {
  const page: string | undefined = hostOf(pageUrl);
  return page !== undefined && page === hostOf(homeUrl);
}

function hostOf(url: string): string | undefined {
  if (!URL.canParse(url)) {
    return undefined;
  }
  const host: string = new URL(url).hostname;
  return host === '' ? undefined : host.replace(/^www\./, '');
}
