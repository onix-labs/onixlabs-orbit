import type { CalendarAttendee } from '../models/calendar-attendee';
import type { CalendarPerson } from '../models/calendar-person';
import { ResponseStatus } from '../models/response-status';
import { ShowAs } from '../models/show-as';
import type { RecurrenceRule } from '../models/recurrence-rule';
import type { ReminderLeads } from '../models/reminder-leads';
import { reminderLeadsOf } from '../models/reminder-leads-of';
import { parseRecurrenceRule } from '../recurrence/parse-recurrence-rule';
import { addDays } from '../time/add-days';
import { formatCivilDate } from '../time/format-civil-date';
import { formatInstant } from '../time/format-instant';
import { ianaTimeZoneFor } from '../time/iana-time-zone-for';
import { alarmMinutes } from './alarm-minutes';
import { formattedNotesOf } from '../text/formatted-notes-of';
import { findMeetingLink } from './find-meeting-link';
import { icsAttachmentsOf } from './ics-attachments';
import { calendarColorOfIcs } from './ics-event-colors';
import type { IcsComponent } from './ics-component';
import type { IcsDateValue } from './ics-date-value';
import type { IcsEventData } from './ics-event-data';
import type { IcsProperty } from './ics-property';
import type { IcsReadOptions } from './ics-read-options';
import type { IcsReadResult } from './ics-read-result';
import { isHtmlNotes } from './is-html-notes';
import { instantOfIcsDate } from './instant-of-ics-date';
import { parseIcs } from './parse-ics';
import { parseIcsDateValue } from './parse-ics-date-value';
import { parseIcsDuration } from './parse-ics-duration';
import { responseStatusOfPartStat } from './response-status-of-part-stat';
import { unescapeIcsText } from './unescape-ics-text';

const icsShowAs: ReadonlyMap<string, ShowAs> = new Map<string, ShowAs>([
  ['FREE', ShowAs.Free],
  ['TENTATIVE', ShowAs.Tentative],
  ['BUSY', ShowAs.Busy],
  ['OOF', ShowAs.Away],
]);

function first(component: IcsComponent, name: string): IcsProperty | undefined {
  return component.properties.find((property: IcsProperty): boolean => property.name === name);
}

function text(component: IcsComponent, name: string): string {
  const property: IcsProperty | undefined = first(component, name);
  return property === undefined ? '' : unescapeIcsText(property.value).trim();
}

function categoriesOf(component: IcsComponent): ReadonlyArray<string> | undefined {
  const names: ReadonlyArray<string> = component.properties
    .filter((property: IcsProperty): boolean => property.name === 'CATEGORIES')
    .flatMap((property: IcsProperty): ReadonlyArray<string> => property.value.split(/(?<!\\),/))
    .map((name: string): string => unescapeIcsText(name).trim())
    .filter((name: string): boolean => name !== '');
  return names.length === 0 ? undefined : [...new Set<string>(names)];
}

/** The formatted notes Outlook (X-ALT-DESC) or RFC 9073 (STYLED-DESCRIPTION) keep beside the text. */
function notesHtmlOf(component: IcsComponent): string | undefined {
  const property: IcsProperty | undefined = component.properties.find((candidate: IcsProperty): boolean =>
    isHtmlNotes(candidate),
  );
  return property === undefined ? undefined : formattedNotesOf(unescapeIcsText(property.value));
}

function emailOf(value: string): string {
  return value
    .replace(/^mailto:/i, '')
    .trim()
    .toLowerCase();
}

function person(property: IcsProperty): CalendarPerson {
  return { email: emailOf(property.value), name: unescapeIcsText(property.parameters['CN'] ?? '').trim() };
}

function eventTime(value: IcsDateValue, fallbackZone: string): string {
  return value.isDate ? formatCivilDate(value.wall) : formatInstant(instantOfIcsDate(value, fallbackZone));
}

function remindersOf(component: IcsComponent): ReminderLeads {
  return reminderLeadsOf(
    component.components.flatMap((alarm: IcsComponent): ReadonlyArray<number> => {
      const minutes: number | undefined = alarmMinutes(alarm);
      return minutes === undefined ? [] : [minutes];
    }),
  );
}

function readEvent(
  component: IcsComponent,
  options: IcsReadOptions,
  method: string | undefined,
): IcsEventData | undefined {
  const startProperty: IcsProperty | undefined = first(component, 'DTSTART');
  const start: IcsDateValue | undefined =
    startProperty === undefined ? undefined : parseIcsDateValue(startProperty.value, startProperty.parameters);
  const uid: string = text(component, 'UID');
  if (start === undefined || uid === '') {
    return undefined;
  }
  const rruleProperty: IcsProperty | undefined = first(component, 'RRULE');
  const repeats: boolean =
    rruleProperty !== undefined ||
    component.properties.some((property: IcsProperty): boolean => property.name === 'RDATE');
  // A series written in universal time repeats at the same universal time, so its wall-clock time
  // moves when the viewer's clocks change; a one-off is shown in the viewer's zone either way.
  const timeZone: string = start.isDate
    ? options.fallbackTimeZone
    : start.isUtc
      ? repeats
        ? 'UTC'
        : options.fallbackTimeZone
      : (ianaTimeZoneFor(start.timeZoneId) ?? options.fallbackTimeZone);
  const endProperty: IcsProperty | undefined = first(component, 'DTEND');
  const end: IcsDateValue | undefined =
    endProperty === undefined ? undefined : parseIcsDateValue(endProperty.value, endProperty.parameters);
  const durationProperty: IcsProperty | undefined = first(component, 'DURATION');
  const duration: number | undefined =
    durationProperty === undefined ? undefined : parseIcsDuration(durationProperty.value);
  const endZone: string | undefined =
    end === undefined || end.isDate || start.isDate || end.isUtc ? undefined : ianaTimeZoneFor(end.timeZoneId);
  const startText: string = eventTime(start, options.fallbackTimeZone);
  let endText: string;
  if (end?.isDate === start.isDate) {
    endText = eventTime(end, options.fallbackTimeZone);
  } else if (start.isDate) {
    // An all-day event with no end lasts one day, or as many whole days as its DURATION says.
    endText = formatCivilDate(addDays(start.wall, Math.max(1, Math.round((duration ?? 86_400) / 86_400))));
  } else {
    endText = formatInstant(Date.parse(startText) + Math.max(0, duration ?? 0) * 1000);
  }
  if (start.isDate ? endText <= startText : Date.parse(endText) < Date.parse(startText)) {
    endText = start.isDate ? formatCivilDate(addDays(start.wall, 1)) : startText;
  }
  const recurrence: RecurrenceRule | undefined =
    rruleProperty === undefined ? undefined : parseRecurrenceRule(rruleProperty.value, start.isDate, timeZone);
  const exceptionDates: Array<string> = [];
  for (const property of component.properties) {
    if (property.name !== 'EXDATE') {
      continue;
    }
    for (const value of property.value.split(',')) {
      const parsed: IcsDateValue | undefined = parseIcsDateValue(value, property.parameters);
      if (parsed !== undefined) {
        exceptionDates.push(start.isDate ? formatCivilDate(parsed.wall) : eventTime(parsed, timeZone));
      }
    }
  }
  const recurrenceDates: Array<string> = [];
  for (const property of component.properties) {
    if (property.name !== 'RDATE') {
      continue;
    }
    // A PERIOD gives its start (start/end or start/duration); Orbit keeps the series' length.
    const isPeriod: boolean = property.parameters['VALUE']?.toUpperCase() === 'PERIOD';
    const parameters: Readonly<Record<string, string>> = isPeriod
      ? Object.fromEntries(
          Object.entries(property.parameters).filter(([name]: [string, string]): boolean => name !== 'VALUE'),
        )
      : property.parameters;
    for (const value of property.value.split(',')) {
      const parsed: IcsDateValue | undefined = parseIcsDateValue(
        isPeriod ? (value.split('/')[0] ?? '') : value,
        parameters,
      );
      if (parsed !== undefined) {
        recurrenceDates.push(start.isDate ? formatCivilDate(parsed.wall) : eventTime(parsed, timeZone));
      }
    }
  }
  const recurrenceIdProperty: IcsProperty | undefined = first(component, 'RECURRENCE-ID');
  const recurrenceIdValue: IcsDateValue | undefined =
    recurrenceIdProperty === undefined
      ? undefined
      : parseIcsDateValue(recurrenceIdProperty.value, recurrenceIdProperty.parameters);
  const own: ReadonlySet<string> = new Set<string>(
    options.ownEmails.map((email: string): string => email.toLowerCase()),
  );
  const organizerProperty: IcsProperty | undefined = first(component, 'ORGANIZER');
  const organizer: CalendarPerson | undefined = organizerProperty === undefined ? undefined : person(organizerProperty);
  const attendees: ReadonlyArray<CalendarAttendee> = component.properties
    .filter((property: IcsProperty): boolean => property.name === 'ATTENDEE')
    .map((property: IcsProperty): CalendarAttendee => ({
      ...person(property),
      response: responseStatusOfPartStat(property.parameters['PARTSTAT']),
      isOptional: property.parameters['ROLE']?.toUpperCase() === 'OPT-PARTICIPANT',
    }));
  const isOrganizedByOther: boolean = organizer !== undefined && !own.has(organizer.email);
  const mine: CalendarAttendee | undefined = attendees.find((attendee: CalendarAttendee): boolean =>
    own.has(attendee.email),
  );
  const isInvitation: boolean =
    isOrganizedByOther && (mine !== undefined || (own.size === 0 && (method ?? '').toUpperCase() === 'REQUEST'));
  const notes: string = text(component, 'DESCRIPTION');
  const notesHtml: string | undefined = notesHtmlOf(component);
  const location: string = text(component, 'LOCATION');
  const url: string = text(component, 'URL');
  const teams: string = text(component, 'X-MICROSOFT-SKYPETEAMSMEETINGURL');
  const google: string = text(component, 'X-GOOGLE-CONFERENCE');
  const onlineMeetingUrl: string =
    [teams, google, /^https:\/\//i.test(url) ? url : ''].find((link: string): boolean => link !== '') ??
    findMeetingLink(`${location}\n${notes}`) ??
    '';
  const sequence: number = Number(text(component, 'SEQUENCE') || '0');
  const busyStatus: string = text(component, 'X-MICROSOFT-CDO-BUSYSTATUS').toUpperCase();
  const transparency: string = text(component, 'TRANSP').toUpperCase();
  const showAs: ShowAs | undefined =
    icsShowAs.get(busyStatus) ??
    (transparency === 'TRANSPARENT' ? ShowAs.Free : transparency === 'OPAQUE' ? ShowAs.Busy : undefined);
  const privacy: string = text(component, 'CLASS').toUpperCase();
  return {
    uid,
    title: text(component, 'SUMMARY'),
    location,
    notes,
    notesHtml,
    onlineMeetingUrl,
    isAllDay: start.isDate,
    start: startText,
    end: endText,
    timeZone,
    endTimeZone: endZone === undefined || endZone === timeZone ? undefined : endZone,
    recurrence,
    exceptionDates,
    // As many as Orbit keeps of a series' extra dates; a feed can't make it hold more.
    recurrenceDates: recurrenceDates.length > 0 ? recurrenceDates.slice(0, 5000) : undefined,
    recurrenceId: recurrenceIdValue === undefined ? undefined : eventTime(recurrenceIdValue, timeZone),
    attendees,
    organizer,
    ...remindersOf(component),
    showAs,
    isPrivate: privacy === 'PRIVATE' || privacy === 'CONFIDENTIAL' ? true : undefined,
    categories: categoriesOf(component),
    attachments: icsAttachmentsOf(component),
    color: calendarColorOfIcs(text(component, 'COLOR')),
    sequence: Number.isInteger(sequence) ? sequence : 0,
    isCancelled: text(component, 'STATUS').toUpperCase() === 'CANCELLED',
    myResponse: isInvitation ? (mine?.response ?? ResponseStatus.NeedsAction) : ResponseStatus.None,
    isInvitation,
  };
}

/**
 * Reads the events of an iCalendar file (an .ics export, a subscription, a CalDAV object or an
 * invitation from an email). Events Orbit cannot place (no UID or no start) are skipped.
 * @param text The file's text.
 * @param options How to read it.
 * @returns Returns the events, the file's METHOD, and each event's VEVENT.
 * @throws IcsParseError when the text is not iCalendar.
 */
export function readIcsEvents(text: string, options: IcsReadOptions): IcsReadResult {
  const events: Array<IcsEventData> = [];
  const components: Array<IcsComponent> = [];
  let method: string | undefined;
  for (const root of parseIcs(text)) {
    const calendars: ReadonlyArray<IcsComponent> = root.name === 'VCALENDAR' ? [root] : [];
    for (const calendar of calendars) {
      method ??= first(calendar, 'METHOD')?.value.trim().toUpperCase();
      for (const component of calendar.components) {
        if (component.name !== 'VEVENT') {
          continue;
        }
        const event: IcsEventData | undefined = readEvent(component, options, method);
        if (event !== undefined) {
          events.push(event);
          components.push(component);
        }
      }
    }
  }
  return { method, events, components };
}
