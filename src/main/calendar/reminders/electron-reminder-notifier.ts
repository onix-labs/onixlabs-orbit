import { Notification } from 'electron';

import type { ReminderNotice } from './reminder-notice';
import { ReminderNotifier } from './reminder-notifier';

const timeFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/**
 * Shows reminders as desktop notifications, with snooze buttons where the system offers them
 * (macOS). Notifications are kept until closed, or the system could collect them and lose their
 * buttons' handlers.
 */
export class ElectronReminderNotifier extends ReminderNotifier {
  private readonly showing: Set<Notification> = new Set<Notification>();

  public constructor(private readonly openCalendar: () => void) {
    super();
  }

  public show(notice: ReminderNotice, snooze: (minutes: number) => void): void {
    if (!Notification.isSupported()) {
      return;
    }
    const when: string = notice.isAllDay
      ? 'Today'
      : notice.minutesUntil <= 0
        ? `Now (${timeFormat.format(new Date(notice.start))})`
        : `In ${String(notice.minutesUntil)} min, at ${timeFormat.format(new Date(notice.start))}`;
    const notification: Notification = new Notification({
      title: notice.title === '' ? 'Event' : notice.title,
      body: notice.location === '' ? when : `${when} · ${notice.location}`,
      actions: [
        { type: 'button', text: 'Snooze 5 minutes' },
        { type: 'button', text: 'Snooze 15 minutes' },
      ],
      closeButtonText: 'Dismiss',
    });
    this.showing.add(notification);
    notification.on('action', (_event: Electron.Event, index: number): void => {
      snooze(index === 0 ? 5 : 15);
    });
    notification.on('click', (): void => {
      this.openCalendar();
    });
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    notification.show();
  }
}
