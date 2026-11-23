import { AppBadge } from './app-badge';

/**
 * One part's share of the badge on Orbit's icon: what it shows is added to the other parts'.
 */
class AppBadgeShare extends AppBadge {
  public count: number = 0;
  public hasUnread: boolean = false;

  public constructor(private readonly changed: () => void) {
    super();
  }

  public show(count: number, hasUnread: boolean): void {
    this.count = Math.max(0, count);
    this.hasUnread = hasUnread;
    this.changed();
  }
}

/**
 * The badge on Orbit's icon, shared between the parts that count something unread (docked apps,
 * mail): each part shows its own count, and the icon shows them added together.
 */
export class AppBadgeTotals {
  private readonly shares: Array<AppBadgeShare> = [];

  public constructor(private readonly badge: AppBadge) {}

  /**
   * A badge for one part to show its own count on.
   * @returns Returns the part's share.
   */
  public share(): AppBadge {
    const share: AppBadgeShare = new AppBadgeShare((): void => {
      this.showTotal();
    });
    this.shares.push(share);
    return share;
  }

  private showTotal(): void {
    this.badge.show(
      this.shares.reduce((total: number, share: AppBadgeShare): number => total + share.count, 0),
      this.shares.some((share: AppBadgeShare): boolean => share.hasUnread),
    );
  }
}
