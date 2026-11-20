import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * The input of `calendar.update-event`: the fields to change.
 */
export interface UpdateEventInput {
  readonly eventId: CalendarEventId;
  readonly occurrenceStart?: string | undefined;
  readonly title?: string | undefined;
  readonly start?: string | undefined;
  readonly end?: string | undefined;
  readonly location?: string | undefined;
  readonly notes?: string | undefined;
  readonly reminderMinutes?: number | undefined;
}
