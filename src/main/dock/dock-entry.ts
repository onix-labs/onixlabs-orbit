import type { PageBounds } from '@shared/browser/page-bounds';

import type { PageViewState } from '../browser/page-view-state';
import type { DockAppRecord } from './dock-app-record';
import type { DockPage } from './dock-page';
import type { DockSession } from './dock-session';

/**
 * One running docked app, as the dock keeps it: its saved settings, its session and page, and what
 * its page has said.
 */
export interface DockEntry {
  record: DockAppRecord;
  readonly session: DockSession;
  readonly page: DockPage;
  pageState: PageViewState;
  titleCount: number;
  badgeCount: number;
  hasBadgeFlag: boolean;
  notificationCount: number;
  /** The window the page is in, if any. */
  hostWindowId: number | undefined;
  /** Where the page is drawn in its window while it shows. */
  bounds: PageBounds | undefined;
  isFetchingIcon: boolean;
  /** The icon has been taken from a page on the app's own site since it started. */
  hasSiteIcon: boolean;
}
