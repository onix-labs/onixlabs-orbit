import { addDays } from './add-days';
import { dueInstant } from './due-instant';
import { localDateOf } from './local-date-of';
import type { QuickAddReminder } from './quick-add-reminder';
import { QuickAddReminderKind } from './quick-add-reminder-kind';
import type { TodoDue } from './todo-due';
import { zonedTimeToInstant } from './zoned-time-to-instant';

/**
 * The reminder a quick-add "remind me" phrase asks for.
 * @param reminder The phrase understood, or `undefined` when there was none.
 * @param due The due day and time quick add found, if any.
 * @param now The current instant.
 * @returns Returns the instant as ISO 8601, `null` for "no reminder", or `undefined` to leave the
 * default reminder for the due day.
 */
export function quickAddReminderAt(
  reminder: QuickAddReminder | undefined,
  due: TodoDue | undefined,
  now: Date,
): string | null | undefined {
  if (reminder === undefined) {
    return undefined;
  }
  switch (reminder.kind) {
    case QuickAddReminderKind.None:
      return null;
    case QuickAddReminderKind.In:
      return new Date(now.getTime() + (reminder.minutes ?? 0) * 60_000).toISOString();
    case QuickAddReminderKind.Before:
      return due === undefined
        ? undefined
        : new Date(dueInstant(due).getTime() - (reminder.minutes ?? 0) * 60_000).toISOString();
    case QuickAddReminderKind.At: {
      const time: string = reminder.time ?? '09:00';
      if (due !== undefined) {
        return zonedTimeToInstant(due.date, time, due.timeZone).toISOString();
      }
      const today: Date = zonedTimeToInstant(localDateOf(now), time, undefined);
      return (
        today.getTime() > now.getTime() ? today : zonedTimeToInstant(addDays(localDateOf(now), 1), time, undefined)
      ).toISOString();
    }
  }
}
