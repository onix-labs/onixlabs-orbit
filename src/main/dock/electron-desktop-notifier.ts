import { nativeImage, Notification } from 'electron';

import type { DesktopNotification } from './desktop-notification';
import { DesktopNotifier } from './desktop-notifier';

// Notifications that are garbage-collected lose their click handlers, so the latest are kept.
const keptAtMost: number = 50;

/**
 * {@link DesktopNotifier} over Electron's `Notification`.
 */
export class ElectronDesktopNotifier extends DesktopNotifier {
  private readonly showing: Array<Notification> = [];

  public show(notification: DesktopNotification): void {
    if (!Notification.isSupported()) {
      return;
    }
    const shown: Notification = new Notification({
      title: notification.title,
      body: notification.body,
      silent: notification.isSilent,
      ...(notification.iconUrl === undefined ? {} : { icon: nativeImage.createFromDataURL(notification.iconUrl) }),
    });
    const forget: () => void = (): void => {
      const index: number = this.showing.indexOf(shown);
      if (index !== -1) {
        this.showing.splice(index, 1);
      }
    };
    shown.on('click', (): void => {
      forget();
      notification.onClick();
    });
    shown.on('close', forget);
    this.showing.push(shown);
    if (this.showing.length > keptAtMost) {
      this.showing.shift();
    }
    shown.show();
  }
}
