import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../models/calendar-event';
import type { CalendarEventId } from '../models/calendar-event-id';
import type { CalendarId } from '../models/calendar-id';
import { isCalendarEventId } from '../models/is-calendar-event-id';
import { isCalendarId } from '../models/is-calendar-id';
import type { RecurrenceRule } from '../models/recurrence-rule';
import { ResponseStatus } from '../models/response-status';
import type { IcsEventData } from '../ical/ics-event-data';
import { readIcsEvents } from '../ical/read-ics-events';
import { writeIcsCalendar } from '../ical/write-ics-calendar';
import { zonedParts } from '../time/zoned-parts';
import { expandEvents } from './expand-events';
import type { ExpandedOccurrence } from './expanded-occurrence';
import { expandRecurrence } from './expand-recurrence';
import { parseRecurrenceRule } from './parse-recurrence-rule';

const newYork: string = 'America/New_York';

function rule(text: string): RecurrenceRule {
  const parsed: RecurrenceRule | undefined = parseRecurrenceRule(text, false, newYork);
  if (parsed === undefined) {
    throw new Error(text);
  }
  return parsed;
}

/** The starts of a rule from a New York DTSTART, as wall-clock dates there (`1997-05-12 09:00`). */
function wall(text: string, dtstart: string, until: string, extras: ReadonlyArray<string> = []): ReadonlyArray<string> {
  const [date = '', time = ''] = dtstart.split(' ');
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return expandRecurrence({
    rule: rule(text),
    firstStart: { year, month, day, hour, minute, second: 0 },
    isAllDay: false,
    timeZone: newYork,
    exceptionDates: [],
    recurrenceDates: extras,
    windowStart: Date.parse('1990-01-01T00:00:00Z'),
    windowEnd: Date.parse(until),
    length: 3_600_000,
    viewTimeZone: newYork,
  }).map((start: string): string => {
    const parts: ReturnType<typeof zonedParts> = zonedParts(Date.parse(start), newYork);
    const pad: (value: number) => string = (value: number): string => String(value).padStart(2, '0');
    return `${String(parts.year)}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`;
  });
}

function eventOf(data: IcsEventData): CalendarEvent {
  const id: string = 'event-1';
  const calendarId: string = 'calendar-1';
  if (!isCalendarEventId(id) || !isCalendarId(calendarId)) {
    throw new Error('ids');
  }
  const eventId: CalendarEventId = id;
  const calendar: CalendarId = calendarId;
  return {
    ...data,
    id: eventId,
    calendarId: calendar,
    isSeriesInstance: false,
    isReadOnly: true,
    myResponse: ResponseStatus.None,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('RFC 5545 §3.8.5.3 worked examples', (): void => {
  it('Monday of week number 20, forever', (): void => {
    expect(wall('FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO', '1997-05-12 09:00', '2000-01-01T00:00:00Z')).toEqual([
      '1997-05-12 09:00',
      '1998-05-11 09:00',
      '1999-05-17 09:00',
    ]);
  });

  it('every third year on the 1st, 100th and 200th day, for 10 occurrences', (): void => {
    expect(
      wall('FREQ=YEARLY;INTERVAL=3;COUNT=10;BYYEARDAY=1,100,200', '1997-01-01 09:00', '2010-01-01T00:00:00Z'),
    ).toEqual([
      '1997-01-01 09:00',
      '1997-04-10 09:00',
      '1997-07-19 09:00',
      '2000-01-01 09:00',
      '2000-04-09 09:00',
      '2000-07-18 09:00',
      '2003-01-01 09:00',
      '2003-04-10 09:00',
      '2003-07-19 09:00',
      '2006-01-01 09:00',
    ]);
  });

  it('the last day of the year, counted from its end', (): void => {
    expect(wall('FREQ=YEARLY;COUNT=3;BYYEARDAY=-1', '1997-12-31 09:00', '2001-01-01T00:00:00Z')).toEqual([
      '1997-12-31 09:00',
      '1998-12-31 09:00',
      '1999-12-31 09:00',
    ]);
  });

  it('week 1 that starts in the year before, and the last week of a 53-week year', (): void => {
    // 1998 has 53 ISO weeks; week 1 of 2004 starts on Monday 29 December 2003.
    expect(wall('FREQ=YEARLY;COUNT=1;BYWEEKNO=-1;BYDAY=TH', '1998-12-31 09:00', '2000-01-01T00:00:00Z')).toEqual([
      '1998-12-31 09:00',
    ]);
    expect(wall('FREQ=YEARLY;COUNT=2;BYWEEKNO=1;BYDAY=MO', '2003-12-29 09:00', '2006-01-01T00:00:00Z')).toEqual([
      '2003-12-29 09:00',
      '2005-01-03 09:00',
    ]);
  });

  it('the days of a year-end week that fall in the next year, as ISO 8601 numbers them', (): void => {
    // 2 January 2039 is in week 52 of 2038, and 1 January 2040 in week 52 of 2039.
    expect(wall('FREQ=YEARLY;COUNT=4;BYWEEKNO=52;BYDAY=WE,SU', '2038-12-29 14:00', '2041-01-01T00:00:00Z')).toEqual([
      '2038-12-29 14:00',
      '2039-01-02 14:00',
      '2039-12-28 14:00',
      '2040-01-01 14:00',
    ]);
    // 2020 has 53 weeks; its 53rd runs from 28 December 2020 to 3 January 2021.
    expect(wall('FREQ=YEARLY;COUNT=3;BYWEEKNO=53;BYDAY=MO,FR,SU', '2020-12-28 09:00', '2030-01-01T00:00:00Z')).toEqual([
      '2020-12-28 09:00',
      '2021-01-01 09:00',
      '2021-01-03 09:00',
    ]);
  });

  it('months listed out of order still come in the order of the year', (): void => {
    expect(wall('FREQ=YEARLY;COUNT=4;BYMONTH=11,6', '2024-06-06 16:30', '2030-01-01T00:00:00Z')).toEqual([
      '2024-06-06 16:30',
      '2024-11-06 16:30',
      '2025-06-06 16:30',
      '2025-11-06 16:30',
    ]);
  });

  it('weeks numbered from Sunday when WKST says so', (): void => {
    // With weeks starting on Sunday, week 1 of 1998 runs 4–10 January.
    expect(wall('FREQ=YEARLY;COUNT=1;BYWEEKNO=1;BYDAY=SU;WKST=SU', '1998-01-04 09:00', '1999-01-01T00:00:00Z')).toEqual(
      ['1998-01-04 09:00'],
    );
  });

  it('extra dates beside the rule, which COUNT does not count, and an RDATE that repeats the rule', (): void => {
    expect(
      wall('FREQ=DAILY;COUNT=2', '1997-07-14 08:30', '1998-01-01T00:00:00Z', [
        '1997-07-20T12:30:00.000Z',
        '1997-07-15T12:30:00.000Z',
      ]),
    ).toEqual(['1997-07-14 08:30', '1997-07-15 08:30', '1997-07-20 08:30']);
  });
});

describe('reading repeating events from other calendars', (): void => {
  const calendarText: (lines: ReadonlyArray<string>) => string = (lines: ReadonlyArray<string>): string =>
    ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:series@example.com', ...lines, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');

  function londonTimes(text: string, from: string, to: string): ReadonlyArray<string> {
    const [data] = readIcsEvents(text, { fallbackTimeZone: 'Europe/London', ownEmails: [] }).events;
    if (data === undefined) {
      throw new Error('No event.');
    }
    return expandEvents([eventOf(data)], Date.parse(from), Date.parse(to), 'Europe/London').map(
      (occurrence: ExpandedOccurrence): string => {
        const parts: ReturnType<typeof zonedParts> = zonedParts(Date.parse(occurrence.start), 'Europe/London');
        return `${String(parts.month)}/${String(parts.day)} ${String(parts.hour)}:${String(parts.minute).padStart(2, '0')}`;
      },
    );
  }

  it('keeps a weekly series written in universal time at the same universal time', (): void => {
    // 09:00 UTC is 09:00 in London until the clocks go forward on 29 March, then 10:00.
    const text: string = calendarText([
      'DTSTART:20260316T090000Z',
      'DTEND:20260316T093000Z',
      'RRULE:FREQ=WEEKLY;COUNT=4',
    ]);
    expect(londonTimes(text, '2026-03-01T00:00:00Z', '2026-05-01T00:00:00Z')).toEqual([
      '3/16 9:00',
      '3/23 9:00',
      '3/30 10:00',
      '4/6 10:00',
    ]);
  });

  it('adds the extra dates of RDATE, as dates, times and periods', (): void => {
    const text: string = calendarText([
      'DTSTART;TZID=Europe/London:20261102T100000',
      'DTEND;TZID=Europe/London:20261102T110000',
      'RRULE:FREQ=WEEKLY;COUNT=2',
      'RDATE;TZID=Europe/London:20261104T150000',
      'RDATE;VALUE=PERIOD:20261106T120000Z/PT2H,20261107T120000Z/20261107T130000Z',
      'EXDATE;TZID=Europe/London:20261109T100000',
    ]);
    expect(londonTimes(text, '2026-11-01T00:00:00Z', '2026-12-01T00:00:00Z')).toEqual([
      '11/2 10:00',
      '11/4 15:00',
      '11/6 12:00',
      '11/7 12:00',
    ]);
  });

  it('marks a repeat it only partly follows, and writes it back as it came', (): void => {
    const text: string = calendarText([
      'DTSTART;TZID=Europe/London:20261102T090000',
      'RRULE:FREQ=DAILY;BYHOUR=9,17;COUNT=4',
      'RDATE;TZID=Europe/London:20261120T090000',
    ]);
    const [data] = readIcsEvents(text, { fallbackTimeZone: 'Europe/London', ownEmails: [] }).events;
    expect(data?.recurrence?.original).toBe('FREQ=DAILY;BYHOUR=9,17;COUNT=4');
    const written: string = writeIcsCalendar(data === undefined ? [] : [{ event: data }], { now: 0 });
    expect(written).toContain('RRULE:FREQ=DAILY;BYHOUR=9,17;COUNT=4');
    expect(written).toContain('RDATE;TZID=Europe/London:20261120T090000');
  });
});
