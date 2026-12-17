import type { CalendarId } from '@shared/calendar/models/calendar-id';

import type { EventRecord } from './event-record';

/**
 * A series as it was before a change, kept so that ⌘Z can put it back exactly: the series itself,
 * its deleted dates, and every changed occurrence, under the ids they had.
 */
export interface KeptSeries {
  readonly calendarId: CalendarId;
  readonly uid: string;
  readonly records: ReadonlyArray<EventRecord>;
}
