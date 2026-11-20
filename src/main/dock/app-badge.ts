/**
 * The badge on Orbit's own icon in the Dock or taskbar. An abstraction over Electron's
 * `app.setBadgeCount`.
 */
export abstract class AppBadge {
  /**
   * Shows the unread total.
   * @param count The total, `0` for none.
   * @param hasUnread Whether something is unread even without a count, shown as a dot where the
   * system can.
   */
  public abstract show(count: number, hasUnread: boolean): void;
}
