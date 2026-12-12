import type { ReminderLeads } from './reminder-leads';

/**
 * Splits a list of reminders into the first, the earliest, and the rest.
 * @param minutes Minutes before the start of each, in any order; repeats are dropped.
 * @returns Returns the reminders as an event keeps them; `moreReminderMinutes` is left out when
 * there is only one, so events with one reminder look as they always have.
 */
export function reminderLeadsOf(minutes: ReadonlyArray<number>): ReminderLeads {
  const sorted: ReadonlyArray<number> = [...new Set<number>(minutes)].sort(
    (left: number, right: number): number => right - left,
  );
  const [first, ...rest] = sorted;
  return rest.length === 0 ? { reminderMinutes: first } : { reminderMinutes: first, moreReminderMinutes: rest };
}
