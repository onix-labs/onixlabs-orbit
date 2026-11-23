import type { ReminderItem } from '@shared/calendar/models/reminder-item';

/**
 * One reminder as {@link ReminderList} shows it.
 */
export interface ReminderRow {
  readonly reminder: ReminderItem;
  /** Now, Snoozed or Missed. */
  readonly state: string;
  readonly when: string;
  readonly canJoin: boolean;
}
