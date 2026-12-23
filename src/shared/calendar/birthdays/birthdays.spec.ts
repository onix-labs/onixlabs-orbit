import { describe, expect, it } from 'vitest';

import type { IcsEventData } from '../ical/ics-event-data';
import { readIcsEvents } from '../ical/read-ics-events';
import { expandRecurrence } from '../recurrence/expand-recurrence';
import type { Birthday } from './birthday';
import { readBirthdays } from './read-birthdays';
import { writeBirthdaysCalendar } from './write-birthdays-calendar';

function card(...lines: ReadonlyArray<string>): string {
  return ['BEGIN:VCARD', 'VERSION:3.0', ...lines, 'END:VCARD', ''].join('\r\n');
}

function eventsOf(birthdays: ReadonlyArray<Birthday>): ReadonlyArray<IcsEventData> {
  return readIcsEvents(writeBirthdaysCalendar(birthdays), { fallbackTimeZone: 'Europe/London', ownEmails: [] }).events;
}

describe('readBirthdays', (): void => {
  it('reads each way contacts apps write a birthday', (): void => {
    const text: string = [
      card('N:Lovelace;Ada;;;', 'FN:Ada Lovelace', 'BDAY:1815-12-10'),
      card('FN:Grace Hopper', 'BDAY;VALUE=date:19061209'),
      card('FN:Alan\\, Turing', 'BDAY;X-APPLE-OMIT-YEAR=1604:1604-06-23'),
      card('FN:Leap Day', 'BDAY:--0229'),
      card('FN:Katherine Johnson', 'item1.BDAY:1918-08-26T00:00:00Z'),
      card('N:Hamilton;Margaret;Heafield;;', 'PHOTO;ENCODING=b;TYPE=JPEG:AAAA', ' BBBB==', 'BDAY:--08-17'),
      card('N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:G=C3=B6del;=', 'Kurt;;;', 'BDAY:1906-04-28'),
    ].join('');
    expect(readBirthdays(text)).toEqual([
      { name: 'Ada Lovelace', year: 1815, month: 12, day: 10 },
      { name: 'Grace Hopper', year: 1906, month: 12, day: 9 },
      { name: 'Alan, Turing', month: 6, day: 23 },
      { name: 'Leap Day', month: 2, day: 29 },
      { name: 'Katherine Johnson', year: 1918, month: 8, day: 26 },
      { name: 'Margaret Heafield Hamilton', month: 8, day: 17 },
      { name: 'Kurt Gödel', year: 1906, month: 4, day: 28 },
    ]);
  });

  it('passes over people with no birthday, impossible dates and copies', (): void => {
    const text: string = [
      card('FN:No Birthday'),
      card('BDAY:1990-01-01'),
      card('FN:Impossible', 'BDAY:1991-02-29'),
      card('FN:Words', 'BDAY;VALUE=text:circa 1800'),
      card('FN:Twice', 'BDAY:1990-01-01'),
      card('FN:Twice', 'BDAY:1990-01-01'),
    ].join('');
    expect(readBirthdays(text)).toEqual([{ name: 'Twice', year: 1990, month: 1, day: 1 }]);
    expect(readBirthdays('not a contacts file')).toEqual([]);
  });
});

describe('writeBirthdaysCalendar', (): void => {
  it('writes an all-day event that repeats every year', (): void => {
    const [event]: ReadonlyArray<IcsEventData> = eventsOf([{ name: 'Ada; Lovelace', year: 1815, month: 12, day: 10 }]);
    expect(event).toMatchObject({
      title: 'Ada; Lovelace’s birthday',
      isAllDay: true,
      start: '1815-12-10',
      end: '1815-12-11',
      notes: 'Born in 1815.',
    });
    expect(event?.recurrence).toBeDefined();
  });

  it('keeps a 29 February birthday in every year', (): void => {
    const [event]: ReadonlyArray<IcsEventData> = eventsOf([{ name: 'Leap', month: 2, day: 29 }]);
    if (event?.recurrence === undefined) {
      throw new Error('The birthday does not repeat.');
    }
    expect(
      expandRecurrence({
        rule: event.recurrence,
        firstStart: { year: 2000, month: 2, day: 29, hour: 0, minute: 0, second: 0 },
        isAllDay: true,
        length: 1,
        viewTimeZone: 'UTC',
        timeZone: 'UTC',
        windowStart: Date.UTC(2026, 0, 1),
        windowEnd: Date.UTC(2029, 0, 1),
        exceptionDates: [],
      }),
    ).toEqual(['2026-02-28', '2027-02-28', '2028-02-29']);
  });
});
