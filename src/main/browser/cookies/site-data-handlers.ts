import type { BlockingExceptionRequest } from '@shared/browser/blocking-exception-request';
import type { CookieSite } from '@shared/browser/cookie-site';
import type { CookieSiteRequest } from '@shared/browser/cookie-site-request';
import { clearCookieSiteContract } from '@shared/ipc/contracts/clear-cookie-site-contract';
import { listCookieExceptionsContract } from '@shared/ipc/contracts/list-cookie-exceptions-contract';
import { listCookieSitesContract } from '@shared/ipc/contracts/list-cookie-sites-contract';
import { removeCookieExceptionContract } from '@shared/ipc/contracts/remove-cookie-exception-contract';
import type { Session } from 'electron';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CookieExceptionStore } from './cookie-exception-store';
import { cookieSites } from './cookie-sites';
import type { SiteControls } from './site-controls';

/**
 * Settings › Browser › Privacy: the sites the browser keeps cookies for (and clearing one), and
 * the sites other sites' cookies are let through on. Ordinary windows only; a private window's
 * cookies go when it closes.
 */
export class SiteDataHandlers {
  /**
   * @param session The browser's own session.
   * @param controls The browser session's site controls, which clear a site.
   * @param exceptions The sites other sites' cookies are let through on.
   */
  public constructor(
    private readonly session: Session,
    private readonly controls: SiteControls,
    private readonly exceptions: CookieExceptionStore,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listCookieSitesContract, async (): Promise<ReadonlyArray<CookieSite>> => this.sites());
    registry.handle(clearCookieSiteContract, async (request: CookieSiteRequest): Promise<ReadonlyArray<CookieSite>> => {
      const site: string = request.site.toLowerCase();
      // Its stored data goes from its usual addresses; cookies from every subdomain.
      await this.controls.clearSite(site, [
        `https://${site}`,
        `https://www.${site}`,
        `http://${site}`,
        `http://www.${site}`,
      ]);
      return this.sites();
    });
    registry.handle(listCookieExceptionsContract, async (): Promise<ReadonlyArray<string>> =>
      Promise.resolve(this.exceptions.sites),
    );
    registry.handle(
      removeCookieExceptionContract,
      async (request: BlockingExceptionRequest): Promise<ReadonlyArray<string>> => {
        await this.exceptions.set(request.host, false);
        return this.exceptions.sites;
      },
    );
  }

  private async sites(): Promise<ReadonlyArray<CookieSite>> {
    return cookieSites(await this.session.cookies.get({}));
  }
}
