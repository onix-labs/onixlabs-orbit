/**
 * Which of a docked app's signals its unread count follows, as the user chose in its settings.
 * Sites report what is unread in different ways, and some (as YouTube's title) count things the
 * user doesn't care about.
 */
export enum DockUnreadSource {
  /** The larger of the page title's count and the site's badge; when both are 0, its notifications. */
  Automatic = 'automatic',
  /** Only the count in the page's title, as "(3) WhatsApp". */
  Title = 'title',
  /** Only the badge the site set with `navigator.setAppBadge`, a number or a dot. */
  Badge = 'badge',
  /** Only the desktop notifications the site sent since the user last looked at it. */
  Notifications = 'notifications',
  /** No count at all; unlike muting, the app's notifications still show. */
  None = 'none',
}
