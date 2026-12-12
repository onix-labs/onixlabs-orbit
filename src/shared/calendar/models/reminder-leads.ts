/**
 * An event's reminders: the first, and any more. Kept as two fields so the one reminder everything
 * already knows stays where it was, and a second or third rides beside it.
 */
export interface ReminderLeads {
  /** Minutes before the start to remind the user; `undefined` for no reminder. */
  readonly reminderMinutes?: number | undefined;
  /** Further reminders, minutes before the start; ignored when there is no first one. */
  readonly moreReminderMinutes?: ReadonlyArray<number> | undefined;
}
