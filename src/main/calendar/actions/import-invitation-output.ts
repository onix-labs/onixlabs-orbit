import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * The answer of `calendar.import-invitation`.
 */
export interface ImportInvitationOutput {
  readonly eventId?: CalendarEventId | undefined;
  readonly title: string;
  readonly start: string;
  readonly isNew: boolean;
  readonly isCancelled: boolean;
}
