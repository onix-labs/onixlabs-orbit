import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarId } from '@shared/calendar/models/calendar-id';

/**
 * A meeting as it was before the user changed or deleted it: who was invited, so those taken off
 * it are told it is cancelled for them.
 */
export interface MeetingBefore {
  readonly calendarId: CalendarId;
  readonly uid: string;
  readonly title: string;
  readonly attendees: ReadonlyArray<CalendarAttendee>;
}
