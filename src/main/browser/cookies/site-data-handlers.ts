import type { BlockingExceptionRequest } from '@shared/browser/blocking-exception-request';
import type { CookieSite } from '@shared/browser/cookie-site';
import type { CookieSiteRequest } from '@shared/browser/cookie-site-request';
import { clearCookieSiteContract } from '@shared/ipc/contracts/clear-cookie-site-contract';
import { listCookieExceptionsContract } from '@shared/ipc/contracts/list-cookie-exceptions-contract';
import { listCookieSitesContract } from '@shared/ipc/contracts/list-cookie-sites-contract';
import { removeCookieExceptionContract } from '@shared/ipc/contracts/remove-cookie-exception-contract';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { ProfileBrowsing } from '../profiles/profile-browsing';
import { cookieSites } from './cookie-sites';

/**
 * Settings › Browser › Privacy: the sites the browser keeps cookies for (and clearing one), and
 * the sites other sites' cookies are let through on, in the asking window's profile. Ordinary
 * windows only; a private window's cookies go when it closes.
 */
export class SiteDataHandlers {
  /**
   * @param profileOf What the profile of the window that asks (by its page's id) browses with.
   */
  public constructor(private readonly profileOf: (senderId: number) => ProfileBrowsing) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      listCookieSitesContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<CookieSite>> =>
        this.sites(this.profileOf(sender.senderId)),
    );
    registry.handle(
      clearCookieSiteContract,
      async (request: CookieSiteRequest, sender: IpcInvocation): Promise<ReadonlyArray<CookieSite>> => {
        const profile: ProfileBrowsing = this.profileOf(sender.senderId);
        const site: string = request.site.toLowerCase();
        // Its stored data goes from its usual addresses; cookies from every subdomain.
        await profile
          .siteControls(profile.session, false)
          .clearSite(site, [`https://${site}`, `https://www.${site}`, `http://${site}`, `http://www.${site}`]);
        return this.sites(profile);
      },
    );
    registry.handle(
      listCookieExceptionsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<string>> =>
        Promise.resolve(this.profileOf(sender.senderId).cookieExceptions.sites),
    );
    registry.handle(
      removeCookieExceptionContract,
      async (request: BlockingExceptionRequest, sender: IpcInvocation): Promise<ReadonlyArray<string>> => {
        const { cookieExceptions } = this.profileOf(sender.senderId);
        await cookieExceptions.set(request.host, false);
        return cookieExceptions.sites;
      },
    );
  }

  private async sites(profile: ProfileBrowsing): Promise<ReadonlyArray<CookieSite>> {
    return cookieSites(await profile.session.cookies.get({}));
  }
}
