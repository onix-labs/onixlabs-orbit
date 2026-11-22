import type { CalendarEventId } from './calendar-event-id';
import type { ReminderState } from './reminder-state';

/**
 * A reminder in the calendar's list: what is due, snoozed or was missed, until the user dismisses
 * it or its event ends.
 */
export interface ReminderItem {
  /** Names the occurrence and its reminder, for snoozing and dismissing. */
  readonly key: string;
  readonly state: ReminderState;
  readonly eventId: CalendarEventId;
  readonly title: string;
  /** The occurrence's start: an ISO instant, or a date for an all-day one. */
  readonly start: string;
  readonly occurrenceStart?: string | undefined;
  readonly onlineMeetingUrl: string;
  /** For a snoozed one: when it comes back, as an ISO instant. */
  readonly snoozedUntil?: string | undefined;
}
