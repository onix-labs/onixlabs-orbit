import type { SearchShortcut } from '@shared/browser/search-shortcut';

import type { CertificateGate } from './certificates/certificate-gate';
import type { HttpsUpgrades } from './https-first/https-upgrades';
import type { HistoryRecorder } from './history-recorder';
import type { PageViewFactory } from './page-view-factory';
import type { TabEvents } from './tab-events';
import type { TabIdSource } from './tab-id-source';
import type { ZoomLevels } from './zoom-levels';
import type { SiteIconRecorder } from './icons/site-icon-recorder';

/**
 * What a window's tab manager works with.
 */
export interface TabManagerDependencies {
  readonly views: PageViewFactory;
  readonly ids: TabIdSource;
  readonly homePage: () => string;
  /** The address a new tab opens, or `undefined` for Orbit's new tab page. */
  readonly newTabUrl: () => string | undefined;
  /** The search page in use, with `%s` where the words go; the user can change it at any time. */
  readonly searchUrl: () => string;
  readonly events: TabEvents;
  readonly history: HistoryRecorder;
  readonly zoom: ZoomLevels;
  /** Learns sites' icons from the pages shown, for bookmarks. */
  readonly siteIcons: SiteIconRecorder;
  readonly isPrivate: boolean;
  /** The certificates the user chose to trust, for this window's kind (ordinary or this private one). */
  readonly certificates: CertificateGate;
  /** "Always use secure connections": the plain addresses tried securely, for this window's kind. */
  readonly upgrades: HttpsUpgrades;
  /** The clock, for putting tabs not looked at to sleep. */
  readonly now: () => number;
  /** The search shortcuts typed in the address bar (`w cats`); the user can change them at any time. */
  readonly searchShortcuts: () => ReadonlyArray<SearchShortcut>;
}
