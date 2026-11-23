import { hostOf } from '../host-of';
import { isThirdParty } from './third-party-cookie-headers';

/**
 * "Block cookies from other sites": whether a request's cookies go, or a response's are kept. Only
 * other sites' cookies are held back (a picture, script or frame from elsewhere), never the page's
 * own, and nothing on a site the user made an exception for.
 */
export class CookiePolicy {
  /**
   * @param isOn Whether the user blocks other sites' cookies, read at every request.
   * @param isException Whether the user lets them through on a site (by host).
   */
  public constructor(
    private readonly isOn: () => boolean,
    private readonly isException: (host: string) => boolean,
  ) {}

  /**
   * @param url The request's address.
   * @param pageUrl The address of the page (the tab's top document) it is for.
   * @param resourceType Electron's kind of request.
   * @returns Returns `true` when the request's cookies are held back.
   */
  public blocks(url: string, pageUrl: string, resourceType: string): boolean {
    if (!this.isOn() || !isThirdParty(url, pageUrl, resourceType)) {
      return false;
    }
    const pageHost: string | undefined = hostOf(pageUrl);
    return pageHost === undefined || !this.isException(pageHost);
  }
}
