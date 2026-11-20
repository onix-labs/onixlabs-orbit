import type { UnreadSignals } from './unread-signals';
import type { UnreadSummary } from './unread-summary';

/**
 * Decides a docked app's unread count. The site's own counts (title and badge) are the most
 * reliable, so the larger of them wins; the count of notifications since the user last looked is
 * only used when the site gives no count of its own.
 * @param signals What the page has said.
 * @returns Returns the count, and whether anything is unread at all.
 */
export function summariseUnread(signals: UnreadSignals): UnreadSummary {
  const siteCount: number = Math.max(signals.titleCount, signals.badgeCount);
  const count: number = siteCount > 0 ? siteCount : signals.notificationCount;
  return { count, hasUnread: count > 0 || signals.hasBadgeFlag };
}
