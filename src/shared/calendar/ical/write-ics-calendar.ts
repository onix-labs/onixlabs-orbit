import { allReminderMinutes } from '../models/all-reminder-minutes';
import type { CalendarAttendee } from '../models/calendar-attendee';
import { ResponseStatus } from '../models/response-status';
import { ShowAs } from '../models/show-as';
import { formatRecurrenceRule } from '../recurrence/format-recurrence-rule';
import type { CivilDate } from '../time/civil-date';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import { zonedParts } from '../time/zoned-parts';
import { buildVTimeZone } from './build-vtimezone';
import { escapeIcsText } from './escape-ics-text';
import { calendarColorOfIcs, icsColorOf } from './ics-event-colors';
import { isHtmlNotes } from './is-html-notes';
import { formatIcsDate } from './format-ics-date';
import { formatIcsDateTime } from './format-ics-date-time';
import { formatIcsDuration } from './format-ics-duration';
import type { IcsComponent } from './ics-component';
import type { IcsEventData } from './ics-event-data';
import type { IcsEventWrite } from './ics-event-write';
import type { IcsProperty } from './ics-property';
import type { IcsWriteOptions } from './ics-write-options';
import { managedIcsProperties } from './managed-ics-properties';
import { partStatOfResponseStatus } from './part-stat-of-response-status';
import { serializeIcs } from './serialize-ics';

function dateProperty(
  name: string,
  value: string,
  event: IcsEventData,
  zone: string = event.timeZone,
): IcsProperty | undefined {
  const date: CivilDate | undefined = /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseCivilDate(value) : undefined;
  if (date !== undefined) {
    return { name, parameters: { VALUE: 'DATE' }, value: formatIcsDate(date) };
  }
  const instant: number | undefined = parseInstant(value);
  if (instant === undefined) {
    return undefined;
  }
  if (zone === 'UTC') {
    return { name, parameters: {}, value: formatIcsDateTime(zonedParts(instant, 'UTC'), true) };
  }
  return {
    name,
    parameters: { TZID: zone },
    value: formatIcsDateTime(zonedParts(instant, zone), false),
  };
}

function personProperty(name: string, email: string, displayName: string, extra: Record<string, string>): IcsProperty {
  const parameters: Record<string, string> = displayName === '' ? { ...extra } : { CN: displayName, ...extra };
  return { name, parameters, value: `mailto:${email}` };
}

function attendeeProperty(attendee: CalendarAttendee): IcsProperty {
  return personProperty('ATTENDEE', attendee.email, attendee.name, {
    CUTYPE: 'INDIVIDUAL',
    ROLE: attendee.isOptional ? 'OPT-PARTICIPANT' : 'REQ-PARTICIPANT',
    PARTSTAT: partStatOfResponseStatus(
      attendee.response === ResponseStatus.None ? ResponseStatus.NeedsAction : attendee.response,
    ),
    RSVP: attendee.response === ResponseStatus.NeedsAction ? 'TRUE' : 'FALSE',
  });
}

function textProperty(name: string, value: string): ReadonlyArray<IcsProperty> {
  return value === '' ? [] : [{ name, parameters: {}, value: escapeIcsText(value) }];
}

/**
 * A COLOR the event was read with stays as written (a shade Orbit only approximates) while it is
 * still the event's colour, or one Orbit can't place and the event has no colour of its own.
 */
function keepsColor(property: IcsProperty, event: IcsEventData): boolean {
  return calendarColorOfIcs(property.value) === event.color;
}

function veventOf(write: IcsEventWrite, now: number): IcsComponent {
  const { event } = write;
  const properties: Array<IcsProperty> = [
    { name: 'UID', parameters: {}, value: event.uid },
    { name: 'DTSTAMP', parameters: {}, value: formatIcsDateTime(zonedParts(now, 'UTC'), true) },
  ];
  const start: IcsProperty | undefined = dateProperty('DTSTART', event.start, event);
  const end: IcsProperty | undefined = dateProperty('DTEND', event.end, event, event.endTimeZone ?? event.timeZone);
  if (start !== undefined) {
    properties.push(start);
  }
  if (end !== undefined) {
    properties.push(end);
  }
  if (event.recurrenceId !== undefined) {
    const recurrenceId: IcsProperty | undefined = dateProperty('RECURRENCE-ID', event.recurrenceId, event);
    if (recurrenceId !== undefined) {
      properties.push(recurrenceId);
    }
  }
  properties.push(...textProperty('SUMMARY', event.title));
  properties.push(...textProperty('LOCATION', event.location));
  properties.push(...textProperty('DESCRIPTION', event.notes));
  if (event.notesHtml !== undefined) {
    properties.push({
      name: 'X-ALT-DESC',
      parameters: { FMTTYPE: 'text/html' },
      value: escapeIcsText(event.notesHtml),
    });
  }
  if (event.onlineMeetingUrl !== '') {
    properties.push({ name: 'URL', parameters: {}, value: event.onlineMeetingUrl });
  }
  if (event.recurrence !== undefined) {
    properties.push({ name: 'RRULE', parameters: {}, value: formatRecurrenceRule(event.recurrence) });
  }
  for (const extra of event.recurrenceDates ?? []) {
    const property: IcsProperty | undefined = dateProperty('RDATE', extra, event);
    if (property !== undefined) {
      properties.push(property);
    }
  }
  for (const exception of event.exceptionDates) {
    const property: IcsProperty | undefined = dateProperty('EXDATE', exception, event);
    if (property !== undefined) {
      properties.push(property);
    }
  }
  if (event.organizer !== undefined) {
    properties.push(personProperty('ORGANIZER', event.organizer.email, event.organizer.name, {}));
  }
  properties.push(...event.attendees.map(attendeeProperty));
  properties.push({ name: 'SEQUENCE', parameters: {}, value: String(event.sequence) });
  if (event.showAs !== undefined) {
    properties.push({ name: 'TRANSP', parameters: {}, value: event.showAs === ShowAs.Free ? 'TRANSPARENT' : 'OPAQUE' });
    if (event.showAs === ShowAs.Tentative || event.showAs === ShowAs.Away) {
      properties.push({
        name: 'X-MICROSOFT-CDO-BUSYSTATUS',
        parameters: {},
        value: event.showAs === ShowAs.Away ? 'OOF' : 'TENTATIVE',
      });
    }
  }
  if (event.isPrivate === true) {
    properties.push({ name: 'CLASS', parameters: {}, value: 'PRIVATE' });
  }
  if (event.isCancelled) {
    properties.push({ name: 'STATUS', parameters: {}, value: 'CANCELLED' });
  }
  if ((event.categories ?? []).length > 0) {
    properties.push({
      name: 'CATEGORIES',
      parameters: {},
      value: (event.categories ?? []).map(escapeIcsText).join(','),
    });
  }
  for (const property of write.preserved ?? []) {
    if (
      !managedIcsProperties.has(property.name) &&
      !isHtmlNotes(property) &&
      (property.name !== 'COLOR' || keepsColor(property, event))
    ) {
      properties.push(property);
    }
  }
  const keptColor: boolean = (write.preserved ?? []).some(
    (property: IcsProperty): boolean => property.name === 'COLOR' && keepsColor(property, event),
  );
  if (event.color !== undefined && !keptColor) {
    properties.push({ name: 'COLOR', parameters: {}, value: icsColorOf(event.color) });
  }
  const components: Array<IcsComponent> = [...(write.preservedComponents ?? [])];
  if (write.keepsAlarms !== true) {
    for (const minutes of allReminderMinutes(event)) {
      components.push({
        name: 'VALARM',
        properties: [
          { name: 'ACTION', parameters: {}, value: 'DISPLAY' },
          { name: 'DESCRIPTION', parameters: {}, value: escapeIcsText(event.title === '' ? 'Reminder' : event.title) },
          { name: 'TRIGGER', parameters: {}, value: formatIcsDuration(-minutes * 60) },
        ],
        components: [],
      });
    }
  }
  return { name: 'VEVENT', properties, components };
}

/**
 * Writes events as an iCalendar file. Timed events are written on their own zone's wall clock with
 * a VTIMEZONE for each zone, so servers and other apps repeat them correctly across daylight saving.
 * @param events The events, usually one series and its changed occurrences.
 * @param options How to write the file.
 * @returns Returns the text.
 */
export function writeIcsCalendar(events: ReadonlyArray<IcsEventWrite>, options: IcsWriteOptions): string {
  const zones: Map<string, number> = new Map<string, number>();
  for (const { event } of events) {
    const instant: number | undefined = parseInstant(event.start);
    for (const zone of new Set<string>([event.timeZone, event.endTimeZone ?? event.timeZone])) {
      if (!event.isAllDay && instant !== undefined && zone !== 'UTC') {
        const year: number = zonedParts(instant, zone).year;
        zones.set(zone, Math.min(zones.get(zone) ?? year, year));
      }
    }
  }
  const properties: Array<IcsProperty> = [
    { name: 'VERSION', parameters: {}, value: '2.0' },
    { name: 'PRODID', parameters: {}, value: '-//ONIXLabs//Orbit//EN' },
    { name: 'CALSCALE', parameters: {}, value: 'GREGORIAN' },
  ];
  if (options.method !== undefined) {
    properties.push({ name: 'METHOD', parameters: {}, value: options.method });
  }
  if (options.calendarName !== undefined) {
    properties.push({ name: 'X-WR-CALNAME', parameters: {}, value: escapeIcsText(options.calendarName) });
  }
  return serializeIcs({
    name: 'VCALENDAR',
    properties,
    components: [
      ...[...zones].map(([zone, year]: [string, number]): IcsComponent => buildVTimeZone(zone, year)),
      ...events.map((write: IcsEventWrite): IcsComponent => veventOf(write, options.now)),
    ],
  });
}
