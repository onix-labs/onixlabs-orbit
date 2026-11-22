import type { ReminderNotice } from '../reminders/reminder-notice';
import { ReminderNotifier } from '../reminders/reminder-notifier';

/**
 * A {@link ReminderNotifier} that keeps what it was asked to show, and the snooze it was given.
 */
export class RecordingNotifier extends ReminderNotifier {
  public readonly shown: Array<ReminderNotice> = [];
  public snoozeLast: (minutes: number) => void = (): void => undefined;

  public readonly missed: Array<ReadonlyArray<ReminderNotice>> = [];

  public show(notice: ReminderNotice, snooze: (minutes: number) => void): void {
    this.shown.push(notice);
    this.snoozeLast = snooze;
  }

  public showMissed(notices: ReadonlyArray<ReminderNotice>): void {
    this.missed.push(notices);
  }
}
