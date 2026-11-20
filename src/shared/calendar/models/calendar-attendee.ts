import type { CalendarPerson } from './calendar-person';
import type { ResponseStatus } from './response-status';

/**
 * Someone invited to an event, and how they answered.
 */
export interface CalendarAttendee extends CalendarPerson {
  readonly response: ResponseStatus;
  readonly isOptional: boolean;
}
