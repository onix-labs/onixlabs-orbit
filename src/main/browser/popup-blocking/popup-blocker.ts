import type { AppLogger } from '../../logging/app-logger';
import type { UserActivations } from '../app-links/user-activations';
import { hostOf } from '../host-of';
import type { PopupNotifier } from './popup-notifier';
import type { PopupSites } from './popup-sites';

/**
 * Blocks the new windows and tabs a page opens without the user's say: a pop-up opens only when it
 * follows a key or pointer press in the page (a link with a target, a sign-in button), or on a site
 * the user allowed. A blocked pop-up is told of over the page, once at a time, with "Always allow"
 * for the site, which opens it.
 */
export class PopupBlocker {
  private readonly telling: Set<number> = new Set<number>();

  public constructor(
    private readonly activations: UserActivations,
    private readonly sites: PopupSites,
    private readonly notifier: PopupNotifier,
    private readonly logger: AppLogger,
  ) {}

  /**
   * Whether a page may open a pop-up now.
   * @param contentsId The page.
   * @param pageUrl The page's address.
   * @param url What it wants to open.
   */
  public mayOpen(contentsId: number, pageUrl: string, url: string): boolean {
    const host: string | undefined = hostOf(pageUrl);
    if (this.activations.wasRecent(contentsId) || (host !== undefined && this.sites.isAllowed(host))) {
      return true;
    }
    this.logger.info('browser', `Blocked a pop-up from ${host ?? 'a page'}.`);
    if (host !== undefined && !this.telling.has(contentsId)) {
      void this.tell(contentsId, host, url);
    }
    return false;
  }

  private async tell(contentsId: number, host: string, url: string): Promise<void> {
    this.telling.add(contentsId);
    try {
      if (await this.notifier.blocked(contentsId, host)) {
        await this.sites.allow(host);
        this.notifier.open(contentsId, url);
      }
    } finally {
      this.telling.delete(contentsId);
    }
  }
}
