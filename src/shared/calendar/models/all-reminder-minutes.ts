import type { ReminderLeads } from './reminder-leads';

/**
 * Every reminder of an event, each once, earliest (longest before the start) first.
 * @param leads The event's reminders.
 * @returns Returns the minutes before the start of each.
 */
export function allReminderMinutes(leads: ReminderLeads): ReadonlyArray<number> {
  if (leads.reminderMinutes === undefined) {
    return [];
  }
  return [...new Set<number>([leads.reminderMinutes, ...(leads.moreReminderMinutes ?? [])])].sort(
    (left: number, right: number): number => right - left,
  );
}
