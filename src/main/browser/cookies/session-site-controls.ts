import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { Cookie, Session } from 'electron';

import type { CookieExceptionStore } from './cookie-exception-store';
import { cookieUrl } from './cookie-sites';
import { SiteControls } from './site-controls';

/** What a page may store, cleared with its site. */
const siteStorages: NonNullable<Electron.ClearStorageDataOptions['storages']> = [
  'filesystem',
  'indexdb',
  'localstorage',
  'shadercache',
  'serviceworkers',
  'cachestorage',
];

/**
 * {@link SiteControls} over a window's session, the browser's preferences and the kept exceptions.
 */
export class SessionSiteControls extends SiteControls {
  /**
   * @param session The window's session.
   * @param preferences The browser's preferences.
   * @param exceptions The sites other sites' cookies are let through on.
   * @param canChangeExceptions `false` for a private window.
   */
  public constructor(
    private readonly session: Session,
    private readonly preferences: () => BrowserPreferences,
    private readonly exceptions: CookieExceptionStore,
    public readonly canChangeExceptions: boolean,
  ) {
    super();
  }

  public isBlockingThirdPartyCookies(): boolean {
    return this.preferences().blockThirdPartyCookies;
  }

  public allowsThirdPartyCookies(host: string): boolean {
    return this.exceptions.has(host);
  }

  public async setAllowsThirdPartyCookies(host: string, isAllowed: boolean): Promise<void> {
    if (this.canChangeExceptions) {
      await this.exceptions.set(host, isAllowed);
    }
  }

  public async countCookies(site: string): Promise<number> {
    return (await this.session.cookies.get({ domain: site })).length;
  }

  public async clearSite(site: string, origins: ReadonlyArray<string>): Promise<void> {
    const cookies: ReadonlyArray<Cookie> = await this.session.cookies.get({ domain: site });
    await Promise.all([
      ...cookies.map(async (cookie: Cookie): Promise<void> => {
        const url: string | undefined = cookieUrl(cookie);
        if (url !== undefined) {
          await this.session.cookies.remove(url, cookie.name);
        }
      }),
      ...origins.map(async (origin: string): Promise<void> =>
        this.session.clearStorageData({ origin, storages: siteStorages }),
      ),
    ]);
  }
}
