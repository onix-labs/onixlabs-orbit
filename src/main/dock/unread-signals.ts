/**
 * Everything a docked app's page has said about what is unread. Sites report it in different ways,
 * so each is kept and the most informative wins.
 */
export interface UnreadSignals {
  /** The count in the page's title, as "(3) WhatsApp". */
  readonly titleCount: number;
  /** The count the site set with `navigator.setAppBadge`. */
  readonly badgeCount: number;
  /** The site set a badge without a number. */
  readonly hasBadgeFlag: boolean;
  /** Notifications shown since the user last looked at the app. */
  readonly notificationCount: number;
}
