import type { Session } from 'electron';

import type { AppLogger } from '../../logging/app-logger';
import type { AppLinkAnswers } from '../app-links/app-link-answers';
import type { PopupSites } from '../popup-blocking/popup-sites';
import type { HstsHosts } from '../certificates/hsts-hosts';
import type { HistoryStore } from '../history/history-store';
import type { SitePermissionStore } from '../permissions/site-permission-store';
import type { BrowsingDataChoice } from '../window/browsing-data-choice';
import type { StoredZoomLevels } from '../zoom/stored-zoom-levels';
import type { SiteIcons } from '../icons/site-icons';

/**
 * Clears what the browser keeps: history, cookies and site data, the cache (with the kept site
 * icons), permission answers (with the sites allowed to open other apps) and zoom levels, as the
 * user chose.
 */
export class BrowsingDataCleaner {
  public constructor(
    private readonly session: Session,
    private readonly history: HistoryStore,
    private readonly permissions: SitePermissionStore,
    private readonly appLinks: AppLinkAnswers,
    private readonly popupSites: PopupSites,
    private readonly hsts: HstsHosts,
    private readonly zoom: StoredZoomLevels,
    private readonly siteIcons: SiteIcons,
    private readonly logger: AppLogger,
  ) {}

  public async clear(choice: BrowsingDataChoice): Promise<void> {
    const work: Array<Promise<void>> = [];
    if (choice.history) {
      work.push(this.history.clear(choice.historySince));
    }
    if (choice.siteData) {
      // As Chrome does, the sites' requests for secure connections only go with their data.
      work.push(this.session.clearStorageData(), this.hsts.clear());
    }
    if (choice.cache) {
      work.push(this.session.clearCache(), this.siteIcons.clear());
    }
    if (choice.permissions) {
      work.push(this.permissions.clear(), this.appLinks.clear(), this.popupSites.clear());
    }
    if (choice.zoom) {
      work.push(this.zoom.clear());
    }
    await Promise.all(work);
    this.logger.info('browser', 'Cleared browsing data.');
  }
}
