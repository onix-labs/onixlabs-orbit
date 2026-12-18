import { DockUnreadSource } from '@shared/dock/dock-unread-source';

import type { UnreadSignals } from './unread-signals';
import type { UnreadSummary } from './unread-summary';

/**
 * Decides a docked app's unread count from the signal the user chose. Left to Orbit, the site's own
 * counts (title and badge) are the most reliable, so the larger of them wins; the count of
 * notifications since the user last looked is only used when the site gives no count of its own.
 * @param signals What the page has said.
 * @param source Which signal the count follows.
 * @returns Returns the count, and whether anything is unread at all.
 */
export function summariseUnread(signals: UnreadSignals, source: DockUnreadSource): UnreadSummary {
  switch (source) {
    case DockUnreadSource.Title:
      return { count: signals.titleCount, hasUnread: signals.titleCount > 0 };
    case DockUnreadSource.Badge:
      return { count: signals.badgeCount, hasUnread: signals.badgeCount > 0 || signals.hasBadgeFlag };
    case DockUnreadSource.Notifications:
      return { count: signals.notificationCount, hasUnread: signals.notificationCount > 0 };
    case DockUnreadSource.None:
      return { count: 0, hasUnread: false };
    case DockUnreadSource.Automatic: {
      const siteCount: number = Math.max(signals.titleCount, signals.badgeCount);
      const count: number = siteCount > 0 ? siteCount : signals.notificationCount;
      return { count, hasUnread: count > 0 || signals.hasBadgeFlag };
    }
  }
}
