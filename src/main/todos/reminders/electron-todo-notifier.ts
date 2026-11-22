import { SnoozeChoice } from '@shared/todos/snooze-choice';
import { type Event, Notification, type NotificationAction } from 'electron';

import type { TodoNoticeActions } from './todo-notice-actions';
import { TodoNotifier } from './todo-notifier';
import type { TodoReminderNotice } from './todo-reminder-notice';
import type { TodoReminderSummary } from './todo-reminder-summary';

const snoozeLabels: ReadonlyMap<SnoozeChoice, string> = new Map<SnoozeChoice, string>([
  [SnoozeChoice.TenMinutes, 'Snooze 10 minutes'],
  [SnoozeChoice.OneHour, 'Snooze 1 hour'],
  [SnoozeChoice.ThisEvening, 'Snooze until this evening'],
  [SnoozeChoice.Tomorrow, 'Snooze until tomorrow'],
]);

/**
 * {@link TodoNotifier} through Electron's desktop notifications, with Complete and the Snooze
 * choices as buttons (macOS shows them once Orbit is signed, the second onwards under a menu).
 * Shown notifications are kept referenced until they close: Electron drops the handlers of one
 * that is garbage-collected.
 */
export class ElectronTodoNotifier extends TodoNotifier {
  private readonly showing: Set<Notification> = new Set<Notification>();

  public show(notice: TodoReminderNotice, actions: TodoNoticeActions): void {
    if (!Notification.isSupported()) {
      return;
    }
    const buttons: ReadonlyArray<NotificationAction> = [
      { type: 'button', text: 'Complete' },
      ...actions.snoozeChoices.map((choice: SnoozeChoice): NotificationAction => ({
        type: 'button',
        text: snoozeLabels.get(choice) ?? 'Snooze',
      })),
    ];
    const notification: Notification = new Notification({
      title: notice.title,
      body: notice.body === '' ? 'To-do reminder' : notice.body,
      actions: [...buttons],
      closeButtonText: 'Dismiss',
    });
    notification.on('action', (_event: Event, index: number): void => {
      const choice: SnoozeChoice | undefined = actions.snoozeChoices[index - 1];
      if (index === 0) {
        actions.complete();
      } else if (choice !== undefined) {
        actions.snooze(choice);
      }
    });
    notification.on('click', (): void => {
      actions.open();
    });
    this.keep(notification);
  }

  public showSummary(summary: TodoReminderSummary, open: () => void): void {
    if (!Notification.isSupported()) {
      return;
    }
    const more: number = summary.count - summary.titles.length;
    const notification: Notification = new Notification({
      title: `${String(summary.count)} to-do reminders while you were away`,
      body: `${summary.titles.join(', ')}${more > 0 ? `, and ${String(more)} more` : ''}`,
    });
    notification.on('click', open);
    this.keep(notification);
  }

  private keep(notification: Notification): void {
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    this.showing.add(notification);
    notification.show();
  }
}
