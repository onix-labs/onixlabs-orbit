import { escapeIcsText } from '../ical/escape-ics-text';
import { formatIcsDate } from '../ical/format-ics-date';
import type { IcsComponent } from '../ical/ics-component';
import type { IcsProperty } from '../ical/ics-property';
import { serializeIcs } from '../ical/serialize-ics';
import { addDays } from '../time/add-days';
import type { CivilDate } from '../time/civil-date';
import type { Birthday } from './birthday';

/** Where a birthday with no year starts: a leap year, so 29 February exists in it. */
const unknownYear: number = 2000;

function property(name: string, value: string, parameters: Readonly<Record<string, string>> = {}): IcsProperty {
  return { name, parameters, value };
}

function eventOf(birthday: Birthday): IcsComponent {
  const start: CivilDate = { year: birthday.year ?? unknownYear, month: birthday.month, day: birthday.day };
  // Someone born on 29 February has a birthday every year: on the month's last day.
  const isLeapDay: boolean = birthday.month === 2 && birthday.day === 29;
  return {
    name: 'VEVENT',
    properties: [
      // The same for the same person and day, so a newer contacts file adds no second copy.
      property(
        'UID',
        escapeIcsText(`birthday-${String(birthday.month)}-${String(birthday.day)}-${birthday.name}@orbit`),
      ),
      property('SUMMARY', escapeIcsText(`${birthday.name}’s birthday`)),
      property('DTSTART', formatIcsDate(start), { VALUE: 'DATE' }),
      property('DTEND', formatIcsDate(addDays(start, 1)), { VALUE: 'DATE' }),
      property('RRULE', isLeapDay ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'FREQ=YEARLY'),
      property('TRANSP', 'TRANSPARENT'),
      ...(birthday.year === undefined ? [] : [property('DESCRIPTION', `Born in ${String(birthday.year)}.`)]),
    ],
    components: [],
  };
}

/**
 * Writes birthdays as a calendar file: an all-day event for each that repeats every year and
 * leaves the day free.
 * @param birthdays The birthdays.
 * @returns Returns the iCalendar text.
 */
export function writeBirthdaysCalendar(birthdays: ReadonlyArray<Birthday>): string {
  return serializeIcs({
    name: 'VCALENDAR',
    properties: [property('VERSION', '2.0'), property('PRODID', '-//ONIXLabs//Orbit//EN')],
    components: birthdays.map(eventOf),
  });
}
