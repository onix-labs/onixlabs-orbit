import type { CalendarId } from '../models/calendar-id';

/**
 * Asks for the free and busy times of a meeting's people, through the service of the calendar it
 * is on, and for times that suit them all.
 */
export interface SchedulesRequest {
  readonly calendarId: CalendarId;
  readonly emails: ReadonlyArray<string>;
  /** The people who are optional: their times are shown, but don't hold a suggestion back. */
  readonly optionalEmails: ReadonlyArray<string>;
  /** The span to look over, as ISO instants. */
  readonly start: string;
  readonly end: string;
  /** How long the meeting is, for the times suggested. */
  readonly durationMinutes: number;
  /** An event being changed, whose own time doesn't count as the user's busy. */
  readonly ignoreEventId?: string | undefined;
}
