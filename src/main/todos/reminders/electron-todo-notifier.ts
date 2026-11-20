import { type Event, Notification } from 'electron';

import type { TodoNoticeActions } from './todo-notice-actions';
import { TodoNotifier } from './todo-notifier';
import type { TodoReminderNotice } from './todo-reminder-notice';

/**
 * {@link TodoNotifier} through Electron's desktop notifications, with Complete and Snooze buttons
 * (macOS shows them once Orbit is signed). Shown notifications are kept referenced until they
 * close: Electron drops the handlers of one that is garbage-collected.
 */
export class ElectronTodoNotifier extends TodoNotifier {
  private readonly showing: Set<Notification> = new Set<Notification>();

  public show(notice: TodoReminderNotice, actions: TodoNoticeActions): void {
    if (!Notification.isSupported()) {
      return;
    }
    const notification: Notification = new Notification({
      title: notice.title,
      body: notice.body === '' ? 'To-do reminder' : notice.body,
      actions: [
        { type: 'button', text: 'Complete' },
        { type: 'button', text: 'Snooze 10 minutes' },
      ],
      closeButtonText: 'Dismiss',
    });
    notification.on('action', (_event: Event, index: number): void => {
      if (index === 0) {
        actions.complete();
      } else {
        actions.snooze();
      }
    });
    notification.on('click', (): void => {
      actions.open();
    });
    notification.on('close', (): void => {
      this.showing.delete(notification);
    });
    this.showing.add(notification);
    notification.show();
  }
}
