import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

import type { EventRecord } from '../storage/event-record';

/**
 * The changed and deleted occurrences of a series Orbit made, carried over to the occurrences the
 * provider expanded once the series reached it.
 */
export interface AdoptedExceptions {
  /** Fetched occurrences not to save as fetched: deleted, or replaced by the user's change. */
  readonly skipped: ReadonlySet<string>;
  /** The user's changed occurrences, now on the provider's occurrences and waiting to be sent. */
  readonly saved: ReadonlyArray<EventRecord>;
  /** Orbit's rows that were carried over. */
  readonly adopted: ReadonlySet<CalendarEventId>;
}
