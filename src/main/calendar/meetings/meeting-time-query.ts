import type { Weekday } from '@shared/calendar/time/weekday';

import type { BusyInterval } from '../free-time/busy-interval';

/**
 * What {@link suggestMeetingTimes} looks for.
 */
export interface MeetingTimeQuery {
  /** When anyone needed is taken, or outside their working hours. */
  readonly busy: ReadonlyArray<BusyInterval>;
  readonly start: number;
  readonly end: number;
  readonly durationMinutes: number;
  /** The user's own working days and hours, in their zone. */
  readonly workingDays: ReadonlyArray<Weekday>;
  readonly workingHoursStart: number;
  readonly workingHoursEnd: number;
  readonly timeZone: string;
  readonly limit: number;
}
