import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

/**
 * Trims an event to the limits its schema allows. Servers and .ics files can send anything; an
 * event that broke its schema would be dropped every time it is read, so it is cut down once, when
 * it is stored, instead.
 * @param event The event.
 * @returns Returns the event within its limits.
 */
export function fitEvent(event: CalendarEvent): CalendarEvent {
  return {
    ...event,
    uid: event.uid.slice(0, 1024),
    title: event.title.slice(0, 1024),
    location: event.location.slice(0, 2048),
    notes: event.notes.slice(0, 100_000),
    onlineMeetingUrl: event.onlineMeetingUrl.length > 4096 ? '' : event.onlineMeetingUrl,
    exceptionDates: event.exceptionDates.slice(0, 5000),
    recurrenceDates: event.recurrenceDates?.slice(0, 5000),
    attendees: event.attendees.slice(0, 1000).map((attendee: CalendarAttendee): CalendarAttendee => ({
      ...attendee,
      email: attendee.email.slice(0, 320),
      name: attendee.name.slice(0, 200),
    })),
    organizer:
      event.organizer === undefined
        ? undefined
        : { email: event.organizer.email.slice(0, 320), name: event.organizer.name.slice(0, 200) },
  };
}
