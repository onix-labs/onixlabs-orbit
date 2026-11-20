import type { DockPageBadge } from '@shared/dock/dock-page-badge';
import type { DockPageNotification } from '@shared/dock/dock-page-notification';

/**
 * What receives the reports of docked apps' pages: the dock.
 */
export interface DockPageReports {
  /** Whether a page is one of the dock's, so its preload's messages may be read. */
  isDockPage(contentsId: number): boolean;
  notify(contentsId: number, notification: DockPageNotification): void;
  setBadge(contentsId: number, badge: DockPageBadge): void;
}
