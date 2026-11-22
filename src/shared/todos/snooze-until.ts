import { addDays } from './add-days';
import { allDayDueTime } from './all-day-due-time';
import { localDateOf } from './local-date-of';
import { SnoozeChoice } from './snooze-choice';
import type { TodoReminderSettings } from './todo-reminder-settings';
import { zonedTimeToInstant } from './zoned-time-to-instant';

const evening: string = '18:00';
/** After this, "this evening" is too close to offer. */
const lastEveningOffer: string = '17:00';

/**
 * The Snooze choices to offer at `now`, soonest first.
 * @param now The current instant.
 * @returns Returns the choices.
 */
export function snoozeChoicesAt(now: Date): ReadonlyArray<SnoozeChoice> {
  const clock: string = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return clock < lastEveningOffer
    ? [SnoozeChoice.TenMinutes, SnoozeChoice.OneHour, SnoozeChoice.ThisEvening, SnoozeChoice.Tomorrow]
    : [SnoozeChoice.TenMinutes, SnoozeChoice.OneHour, SnoozeChoice.Tomorrow];
}

/**
 * When a snoozed reminder comes back, on this computer's clock.
 * @param choice The Snooze chosen.
 * @param now The current instant.
 * @param settings The default reminders, for the morning time "tomorrow" means.
 * @returns Returns the instant.
 */
export function snoozeUntil(choice: SnoozeChoice, now: Date, settings: TodoReminderSettings): Date {
  const today: string = localDateOf(now);
  switch (choice) {
    case SnoozeChoice.TenMinutes:
      return new Date(now.getTime() + 10 * 60_000);
    case SnoozeChoice.OneHour:
      return new Date(now.getTime() + 60 * 60_000);
    case SnoozeChoice.ThisEvening: {
      const tonight: Date = zonedTimeToInstant(today, evening, undefined);
      return tonight.getTime() > now.getTime() ? tonight : new Date(now.getTime() + 60 * 60_000);
    }
    case SnoozeChoice.Tomorrow:
      return zonedTimeToInstant(addDays(today, 1), settings.allDayTime ?? allDayDueTime, undefined);
  }
}
