import type { Weekday } from '@shared/calendar/time/weekday';

import type { BusyInterval } from './busy-interval';

/**
 * What {@link findFreeSlots} looks for.
 */
export interface FreeTimeQuery {
  readonly busy: ReadonlyArray<BusyInterval>;
  readonly start: number;
  readonly end: number;
  readonly durationMinutes: number;
  /** Only look inside working hours on working days. */
  readonly workingHoursOnly: boolean;
  readonly workingDays: ReadonlyArray<Weekday>;
  /** Minutes after midnight. */
  readonly workingHoursStart: number;
  readonly workingHoursEnd: number;
  readonly timeZone: string;
  readonly limit: number;
}
