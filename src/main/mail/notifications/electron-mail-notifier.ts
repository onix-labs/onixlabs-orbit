import { Notification } from 'electron';

import type { MailNotice } from './mail-notice';
import { MailNotifier } from './mail-notifier';

/**
 * {@link MailNotifier} through Electron's desktop notifications, which the system holds back in a
 * Focus mode. Shown notifications are kept referenced until they close: Electron drops the handlers
 * of one that is garbage-collected.
 */
export class ElectronMailNotifier extends MailNotifier {
  private readonly showing: Set<Notification> = new Set<Notification>();

  public show(notice: MailNotice, isSilent: boolean, onClick: () => void): void {
    if (!Notification.isSupported()) {
      return;
    }
    const notification: Notification = new Notification({
      title: notice.title,
      subtitle: notice.subtitle,
      body: notice.body,
      silent: isSilent,
    });
    notification.on('click', (): void => {
      onClick();
    });
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    this.showing.add(notification);
    notification.show();
  }
}
