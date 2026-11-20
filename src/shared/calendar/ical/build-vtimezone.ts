import type { CivilDate } from '../time/civil-date';
import type { CivilDateTime } from '../time/civil-date-time';
import { daysInMonth } from '../time/days-in-month';
import { weekdayOf } from '../time/weekday-of';
import { zoneOffset } from '../time/zone-offset';
import { formatIcsDateTime } from './format-ics-date-time';
import type { IcsComponent } from './ics-component';

function formatOffset(offset: number): string {
  const sign: string = offset < 0 ? '-' : '+';
  const minutes: number = Math.round(Math.abs(offset) / 60_000);
  return `${sign}${String(Math.floor(minutes / 60)).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}`;
}

function findTransition(from: number, to: number, timeZone: string): number {
  let low: number = from;
  let high: number = to;
  const lowOffset: number = zoneOffset(low, timeZone);
  while (high - low > 60_000) {
    const middle: number = Math.floor((low + high) / 2);
    if (zoneOffset(middle, timeZone) === lowOffset) {
      low = middle;
    } else {
      high = middle;
    }
  }
  // Changes happen on whole minutes, and the search ends less than a minute after one.
  return Math.floor(high / 60_000) * 60_000;
}

function yearlyRule(date: CivilDate): string {
  const isLast: boolean = date.day + 7 > daysInMonth(date.year, date.month);
  const ordinal: number = isLast ? -1 : Math.ceil(date.day / 7);
  return `FREQ=YEARLY;BYMONTH=${String(date.month)};BYDAY=${String(ordinal)}${weekdayOf(date)}`;
}

function observance(name: string, at: number, before: number, after: number): IcsComponent {
  // An observance starts at the local time of the change, read in the offset that applied before it.
  const shifted: Date = new Date(at + before);
  const wall: CivilDateTime = {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: 0,
  };
  return {
    name,
    properties: [
      { name: 'DTSTART', parameters: {}, value: formatIcsDateTime(wall, false) },
      { name: 'TZOFFSETFROM', parameters: {}, value: formatOffset(before) },
      { name: 'TZOFFSETTO', parameters: {}, value: formatOffset(after) },
      { name: 'RRULE', parameters: {}, value: yearlyRule(wall) },
    ],
    components: [],
  };
}

/**
 * Describes an IANA time zone as a VTIMEZONE, from the rules `Intl` applies in the given year, so
 * calendar servers that need the definition (iCloud) place repeating events correctly. Zones
 * without daylight saving get one STANDARD observance.
 * @param timeZone An IANA time zone.
 * @param year The year whose rules to describe.
 * @returns Returns the VTIMEZONE.
 */
export function buildVTimeZone(timeZone: string, year: number): IcsComponent {
  const january: number = Date.UTC(year, 0, 1);
  const july: number = Date.UTC(year, 6, 1);
  const nextJanuary: number = Date.UTC(year + 1, 0, 1);
  const winterOffset: number = zoneOffset(january, timeZone);
  const summerOffset: number = zoneOffset(july, timeZone);
  const properties: IcsComponent['properties'] = [{ name: 'TZID', parameters: {}, value: timeZone }];
  if (winterOffset === summerOffset) {
    return {
      name: 'VTIMEZONE',
      properties,
      components: [
        {
          name: 'STANDARD',
          properties: [
            { name: 'DTSTART', parameters: {}, value: '19700101T000000' },
            { name: 'TZOFFSETFROM', parameters: {}, value: formatOffset(winterOffset) },
            { name: 'TZOFFSETTO', parameters: {}, value: formatOffset(winterOffset) },
          ],
          components: [],
        },
      ],
    };
  }
  const first: number = findTransition(january, july, timeZone);
  const second: number = findTransition(july, nextJanuary, timeZone);
  // In the north the first change of the year starts daylight saving; in the south it ends it.
  const firstTo: number = zoneOffset(first, timeZone);
  const firstFrom: number = zoneOffset(first - 60_000, timeZone);
  const secondTo: number = zoneOffset(second, timeZone);
  const secondFrom: number = zoneOffset(second - 60_000, timeZone);
  const firstIsDaylight: boolean = firstTo > firstFrom;
  return {
    name: 'VTIMEZONE',
    properties,
    components: [
      observance(firstIsDaylight ? 'DAYLIGHT' : 'STANDARD', first, firstFrom, firstTo),
      observance(firstIsDaylight ? 'STANDARD' : 'DAYLIGHT', second, secondFrom, secondTo),
    ],
  };
}
