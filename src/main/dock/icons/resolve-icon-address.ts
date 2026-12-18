import { isPrivateHost } from '../../net/is-private-host';

const maximumLength: number = 2048;

/**
 * Checks an icon's or a manifest's address that a site gave, before Orbit downloads it. It must be
 * `https:`, carry no user name or password, and be of sensible length. A site on the internet may
 * not point Orbit at this computer or the local network; a site that is itself there (an intranet
 * app) may.
 * @param address The address as the site wrote it, perhaps relative.
 * @param base What a relative address is relative to: the page, or the manifest.
 * @param siteUrl The docked page that named it.
 * @returns Returns the absolute address, or `undefined` when it is refused.
 */
export function resolveIconAddress(address: string, base: string, siteUrl: string): string | undefined {
  if (address.length > maximumLength || !URL.canParse(address, base) || !URL.canParse(siteUrl)) {
    return undefined;
  }
  const url: URL = new URL(address, base);
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || url.href.length > maximumLength) {
    return undefined;
  }
  if (isPrivateHost(url.hostname) && !isPrivateHost(new URL(siteUrl).hostname)) {
    return undefined;
  }
  return url.href;
}
