import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';

function whenOf(event: CalendarEvent): string {
  if (event.isAllDay) {
    const date: string = event.start.slice(0, 10);
    return parseCivilDate(date) === undefined
      ? date
      : new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' }).format(
          Date.parse(`${date}T00:00:00Z`),
        );
  }
  const start: number = parseInstant(event.start) ?? 0;
  const end: number = parseInstant(event.end) ?? start;
  const day: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: event.timeZone,
  });
  const time: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: event.timeZone });
  return `${day.format(start)} to ${time.format(end)} (${event.timeZone})`;
}

/**
 * The text of an invitation, update or cancellation email: what the meeting is, when and where,
 * for anyone whose mail app doesn't show the attached calendar.
 * @param event The meeting.
 * @param opening The first line, such as "You're invited".
 * @returns Returns the text.
 */
export function describeMeeting(event: CalendarEvent, opening: string): string {
  const lines: Array<string> = [opening, '', event.title, `When: ${whenOf(event)}`];
  if (event.location !== '') {
    lines.push(`Where: ${event.location}`);
  }
  if (event.onlineMeetingUrl !== '') {
    lines.push(`Join: ${event.onlineMeetingUrl}`);
  }
  if (event.organizer !== undefined) {
    lines.push(`Organiser: ${event.organizer.name === '' ? event.organizer.email : event.organizer.name}`);
  }
  if (event.notes.trim() !== '') {
    lines.push('', event.notes.trim());
  }
  return lines.join('\n');
}
