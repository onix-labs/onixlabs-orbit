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
  isFetchingIcon: boolean;
}
