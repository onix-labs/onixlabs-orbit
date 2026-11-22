import { Notification } from 'electron';

import type { ExternalOpener } from '../../security/external-opener';
import type { ExternalUrlPolicy } from '../../security/external-url-policy';
import { ReminderAction } from './reminder-action';
import { reminderActionsFor } from './reminder-actions-for';
import type { ReminderNotice } from './reminder-notice';
import { ReminderNotifier } from './reminder-notifier';

const timeFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const labels: ReadonlyMap<ReminderAction, string> = new Map<ReminderAction, string>([
  [ReminderAction.Join, 'Join'],
  [ReminderAction.SnoozeFive, 'Snooze 5 minutes'],
  [ReminderAction.SnoozeFifteen, 'Snooze 15 minutes'],
  [ReminderAction.SnoozeHour, 'Snooze 1 hour'],
  [ReminderAction.SnoozeUntilStart, 'Remind me when it starts'],
]);

/**
 * Shows reminders as desktop notifications, with Join (for a meeting with a link) and snooze
 * buttons where the system offers them (macOS). Shown from the main process, so reminders come
 * while no Orbit window is open. Notifications are kept until closed, or the system could collect
 * them and lose their buttons' handlers.
 */
export class ElectronReminderNotifier extends ReminderNotifier {
  private readonly showing: Set<Notification> = new Set<Notification>();

  public constructor(
    private readonly openCalendar: () => void,
    private readonly links: ExternalUrlPolicy,
    private readonly opener: ExternalOpener,
  ) {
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
    const actions: ReadonlyArray<ReminderAction> = reminderActionsFor(notice, this.links);
    const notification: Notification = new Notification({
      title: notice.title === '' ? 'Event' : notice.title,
      body: notice.location === '' ? when : `${when} · ${notice.location}`,
      actions: actions.map((action: ReminderAction): Electron.NotificationAction => ({
        type: 'button',
        text: labels.get(action) ?? '',
      })),
      closeButtonText: 'Dismiss',
    });
    this.showing.add(notification);
    notification.on('action', (_event: Electron.Event, index: number): void => {
      switch (actions[index]) {
        case ReminderAction.Join:
          // Checked again as it is opened: only an HTTPS link reaches the system.
          if (this.links.isAllowed(notice.onlineMeetingUrl)) {
            void this.opener.open(notice.onlineMeetingUrl);
          }
          return;
        case ReminderAction.SnoozeFive:
          snooze(5);
          return;
        case ReminderAction.SnoozeFifteen:
          snooze(15);
          return;
        case ReminderAction.SnoozeHour:
          snooze(60);
          return;
        case ReminderAction.SnoozeUntilStart:
          snooze(Math.max(1, notice.minutesUntil));
          return;
        case undefined:
          return;
      }
    });
    notification.on('click', (): void => {
      this.openCalendar();
    });
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    notification.show();
  }

  public showMissed(notices: ReadonlyArray<ReminderNotice>): void {
    if (!Notification.isSupported() || notices.length === 0) {
      return;
    }
    const lines: ReadonlyArray<string> = notices.map((notice: ReminderNotice): string =>
      notice.isAllDay
        ? `${notice.title || 'Event'} (today)`
        : `${notice.title || 'Event'}, began ${String(Math.max(1, -notice.minutesUntil))} min ago`,
    );
    const notification: Notification = new Notification({
      title:
        notices.length === 1 ? 'Missed while you were away' : `${String(notices.length)} missed while you were away`,
      body: lines.slice(0, 4).join('\n') + (lines.length > 4 ? `\nand ${String(lines.length - 4)} more` : ''),
    });
    this.showing.add(notification);
    notification.on('click', (): void => {
      this.openCalendar();
    });
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    notification.show();
  }
}
