import { describe, expect, it } from 'vitest';

import { ResponseStatus } from '../models/response-status';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import { ShowAs } from '../models/show-as';
import { recurrenceRuleSchema } from '../models/recurrence-rule-schema';
import { Weekday } from '../time/weekday';
import type { IcsEventData } from './ics-event-data';
import type { IcsReadResult } from './ics-read-result';
import { readIcsEvents } from './read-ics-events';
import { writeIcsCalendar } from './write-ics-calendar';
import { writeInvitationReply } from './write-invitation-reply';

const invitation: string = [
  'BEGIN:VCALENDAR',
  'METHOD:REQUEST',
  'PRODID:Microsoft Exchange Server 2010',
  'VERSION:2.0',
  'BEGIN:VTIMEZONE',
  'TZID:GMT Standard Time',
  'END:VTIMEZONE',
  'BEGIN:VEVENT',
  'UID:040000008200E00074C5B7101A82E008',
  'SUMMARY:Quarterly review',
  'DTSTART;TZID=GMT Standard Time:20261124T140000',
  'DTEND;TZID=GMT Standard Time:20261124T150000',
  'ORGANIZER;CN=Alex Price:mailto:alex@contoso.com',
  'ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Matthew:mailto:Matthew@example.com',
  'ATTENDEE;ROLE=OPT-PARTICIPANT;PARTSTAT=ACCEPTED;CN=Sam:mailto:sam@contoso.com',
  'LOCATION:Room 4',
  'DESCRIPTION:Join: https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc/0?context=x',
  'BEGIN:VALARM',
  'TRIGGER:-PT15M',
  'ACTION:DISPLAY',
  'END:VALARM',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('readIcsEvents', (): void => {
  it('reads an Outlook invitation, with its Windows time zone and Teams link', (): void => {
    const result: IcsReadResult = readIcsEvents(invitation, {
      fallbackTimeZone: 'UTC',
      ownEmails: ['matthew@example.com'],
    });
    const event: IcsEventData | undefined = result.events[0];
    expect(result.method).toBe('REQUEST');
    expect(event).toMatchObject({
      uid: '040000008200E00074C5B7101A82E008',
      title: 'Quarterly review',
      start: '2026-11-24T14:00:00.000Z',
      end: '2026-11-24T15:00:00.000Z',
      timeZone: 'Europe/London',
      location: 'Room 4',
      reminderMinutes: 15,
      isInvitation: true,
      myResponse: ResponseStatus.NeedsAction,
      organizer: { email: 'alex@contoso.com', name: 'Alex Price' },
    });
    expect(event?.onlineMeetingUrl).toContain('https://teams.microsoft.com/l/meetup-join/');
    expect(event?.attendees[1]).toMatchObject({ isOptional: true, response: ResponseStatus.Accepted });
  });

  it('treats a REQUEST as an invitation even without knowing the user', (): void => {
    const result: IcsReadResult = readIcsEvents(invitation, { fallbackTimeZone: 'UTC', ownEmails: [] });
    expect(result.events[0]?.isInvitation).toBe(true);
  });

  it('reads all-day events, recurrence, exceptions and overrides', (): void => {
    const text: string = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:standup',
      'DTSTART;TZID=Europe/London:20261102T093000',
      'DURATION:PT15M',
      'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20261231T235959Z',
      'EXDATE;TZID=Europe/London:20261104T093000,20261106T093000',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:standup',
      'RECURRENCE-ID;TZID=Europe/London:20261109T093000',
      'DTSTART;TZID=Europe/London:20261109T100000',
      'DTEND;TZID=Europe/London:20261109T101500',
      'SUMMARY:Standup (moved)',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:holiday',
      'DTSTART;VALUE=DATE:20261225',
      'SUMMARY:Christmas',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n');
    const result: IcsReadResult = readIcsEvents(text, { fallbackTimeZone: 'Europe/London', ownEmails: [] });
    expect(result.events).toHaveLength(3);
    expect(result.events[0]).toMatchObject({
      end: '2026-11-02T09:45:00.000Z',
      recurrence: {
        frequency: RecurrenceFrequency.Weekly,
        byDay: [{ weekday: Weekday.Monday }, { weekday: Weekday.Wednesday }, { weekday: Weekday.Friday }],
        until: '2026-12-31T23:59:59.000Z',
      },
      exceptionDates: ['2026-11-04T09:30:00.000Z', '2026-11-06T09:30:00.000Z'],
    });
    expect(result.events[1]?.recurrenceId).toBe('2026-11-09T09:30:00.000Z');
    expect(result.events[2]).toMatchObject({ isAllDay: true, start: '2026-12-25', end: '2026-12-26' });
  });

  it('writes an event that reads back the same', (): void => {
    const original: IcsEventData | undefined = readIcsEvents(invitation, {
      fallbackTimeZone: 'UTC',
      ownEmails: ['matthew@example.com'],
    }).events[0];
    if (original === undefined) {
      throw new Error('No event.');
    }
    const text: string = writeIcsCalendar([{ event: original }], { now: Date.UTC(2026, 10, 20) });
    expect(text).toContain('BEGIN:VTIMEZONE');
    expect(text).toContain('DTSTART;TZID=Europe/London:20261124T140000');
    const again: IcsEventData | undefined = readIcsEvents(text, {
      fallbackTimeZone: 'UTC',
      ownEmails: ['matthew@example.com'],
    }).events[0];
    expect(again).toMatchObject({
      uid: original.uid,
      start: original.start,
      end: original.end,
      timeZone: 'Europe/London',
      reminderMinutes: 15,
      attendees: original.attendees,
      organizer: original.organizer,
    });
  });

  it('keeps properties it does not model', (): void => {
    const result: IcsReadResult = readIcsEvents(
      'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:a\nDTSTART:20261120T090000Z\nX-APPLE-TRAVEL-ADVISORY-BEHAVIOR:AUTOMATIC\nEND:VEVENT\nEND:VCALENDAR',
      { fallbackTimeZone: 'UTC', ownEmails: [] },
    );
    const event: IcsEventData | undefined = result.events[0];
    if (event === undefined) {
      throw new Error('No event.');
    }
    const text: string = writeIcsCalendar([{ event, preserved: result.components[0]?.properties }], { now: 0 });
    expect(text).toContain('X-APPLE-TRAVEL-ADVISORY-BEHAVIOR:AUTOMATIC');
    expect(text.match(/^UID:/gm)).toHaveLength(1);
  });

  it('writes a reply with only the user and their answer', (): void => {
    const event: IcsEventData | undefined = readIcsEvents(invitation, {
      fallbackTimeZone: 'UTC',
      ownEmails: ['matthew@example.com'],
    }).events[0];
    if (event?.attendees[0] === undefined) {
      throw new Error('No event.');
    }
    const reply: string = writeInvitationReply(event, event.attendees[0], ResponseStatus.Accepted, 0).replace(
      /\r\n /g,
      '',
    );
    expect(reply).toContain('METHOD:REPLY');
    expect(reply).toContain('PARTSTAT=ACCEPTED');
    expect(reply.match(/^ATTENDEE/gm)).toHaveLength(1);
  });

  it('keeps a hostile feed’s repeat within what Orbit stores, and reads it quickly', (): void => {
    const dates: string = Array.from(
      { length: 20_000 },
      (_: unknown, index: number): string =>
        `2027${String((index % 12) + 1).padStart(2, '0')}${String((index % 28) + 1).padStart(2, '0')}T090000Z`,
    ).join(',');
    const text: string = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:flood',
      'DTSTART:20261120T090000Z',
      `RRULE:FREQ=YEARLY;BYYEARDAY=${Array.from({ length: 5000 }, (_: unknown, index: number): string => String((index % 366) + 1)).join(',')};BYWEEKNO=999999,-999999,20;BYHOUR=${'9,'.repeat(3000)}9`,
      `RDATE:${dates}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const started: number = performance.now();

    const event: IcsEventData | undefined = readIcsEvents(text, { fallbackTimeZone: 'UTC', ownEmails: [] }).events[0];

    expect(performance.now() - started).toBeLessThan(2000);
    expect(event?.recurrenceDates).toHaveLength(5000);
    expect(event?.recurrence?.byYearDay).toHaveLength(366);
    expect(event?.recurrence?.byWeekNumber).toEqual([20]);
    expect(event?.recurrence?.original).toBeUndefined();
    expect(recurrenceRuleSchema.safeParse(event?.recurrence).success).toBe(true);
  });

  it('reads and writes how an event shows its time, and whether it is private', (): void => {
    const text: string = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:away',
      'DTSTART:20261120T090000Z',
      'DTEND:20261120T170000Z',
      'TRANSP:OPAQUE',
      'X-MICROSOFT-CDO-BUSYSTATUS:OOF',
      'CLASS:CONFIDENTIAL',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:free',
      'DTSTART;VALUE=DATE:20261121',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const [away, free] = readIcsEvents(text, { fallbackTimeZone: 'UTC', ownEmails: [] }).events;
    expect(away).toMatchObject({ showAs: ShowAs.Away, isPrivate: true });
    expect(free).toMatchObject({ showAs: ShowAs.Free, isPrivate: undefined });
    const written: string = writeIcsCalendar(
      [away, free].flatMap((event: IcsEventData | undefined): ReadonlyArray<{ readonly event: IcsEventData }> =>
        event === undefined ? [] : [{ event }],
      ),
      { now: 0 },
    );
    expect(written).toContain('X-MICROSOFT-CDO-BUSYSTATUS:OOF');
    expect(written).toContain('CLASS:PRIVATE');
    expect(written).toContain('TRANSP:TRANSPARENT');
    expect(written.match(/^TRANSP:/gm)).toHaveLength(2);
  });
  it('reads and writes a flight that ends in another time zone', (): void => {
    const flight: string = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:flight@example.com',
      'SUMMARY:Flight to New York',
      'DTSTART;TZID=Europe/London:20261126T100000',
      'DTEND;TZID=America/New_York:20261126T130000',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const [event] = readIcsEvents(flight, { fallbackTimeZone: 'UTC', ownEmails: [] }).events;
    expect(event).toMatchObject({
      start: '2026-11-26T10:00:00.000Z',
      end: '2026-11-26T18:00:00.000Z',
      timeZone: 'Europe/London',
      endTimeZone: 'America/New_York',
    });
    if (event === undefined) {
      throw new Error('No event.');
    }
    const written: string = writeIcsCalendar([{ event }], { now: 0 });
    expect(written).toContain('DTSTART;TZID=Europe/London:20261126T100000');
    expect(written).toContain('DTEND;TZID=America/New_York:20261126T130000');
    expect(written).toContain('TZID:America/New_York');
    expect(written).toContain('TZID:Europe/London');
  });

  it('reads an event that starts and ends in one zone with no end zone of its own', (): void => {
    const result: IcsReadResult = readIcsEvents(invitation, { fallbackTimeZone: 'UTC', ownEmails: [] });
    expect(result.events[0]?.endTimeZone).toBeUndefined();
  });
});
