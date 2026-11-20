import { randomUUID } from 'node:crypto';

import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';

/**
 * Makes new ids for calendars, events and iCalendar UIDs.
 */
export class IdSource {
  public calendarId(): CalendarId {
    const id: string = `calendar-${randomUUID()}`;
    if (!isCalendarId(id)) {
      throw new Error('Could not make a calendar id.');
    }
    return id;
  }

  public eventId(): CalendarEventId {
    const id: string = `event-${randomUUID()}`;
    if (!isCalendarEventId(id)) {
      throw new Error('Could not make an event id.');
    }
    return id;
  }

  /** A UID for an event made in Orbit, unique everywhere it is sent. */
  public uid(): string {
    return `${randomUUID().toUpperCase()}@orbit.onixlabs.io`;
  }
}
