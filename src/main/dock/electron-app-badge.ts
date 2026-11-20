import { app } from 'electron';

import { AppBadge } from './app-badge';

/**
 * {@link AppBadge} over Electron's `app.setBadgeCount`, with a dot on macOS when something is unread
 * without a count.
 */
export class ElectronAppBadge extends AppBadge {
  private shown: string = '';

  public show(count: number, hasUnread: boolean): void {
    const key: string = `${String(count)}:${String(hasUnread)}`;
    if (key === this.shown) {
      return;
    }
    this.shown = key;
    app.setBadgeCount(count);
    if (count === 0 && hasUnread) {
      app.dock?.setBadge('•');
    }
  }
}
