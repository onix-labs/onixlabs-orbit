import type { CalendarColor } from '@shared/calendar/models/calendar-color';

/**
 * A calendar as a provider lists it.
 */
export interface RemoteCalendar {
  readonly remoteId: string;
  readonly name: string;
  readonly color?: CalendarColor | undefined;
  readonly isReadOnly: boolean;
  /** CalDAV's ctag: changes whenever anything in the calendar does. */
  readonly syncToken?: string | undefined;
}
