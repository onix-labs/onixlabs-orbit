import type { CivilDateTime } from '../time/civil-date-time';

/**
 * A DATE or DATE-TIME value as written: a wall-clock time that is UTC, in a named zone, or
 * floating (no zone at all).
 */
export interface IcsDateValue {
  readonly isDate: boolean;
  readonly wall: CivilDateTime;
  readonly isUtc: boolean;
  /** The TZID parameter, as written (not always an IANA name). */
  readonly timeZoneId?: string | undefined;
}
