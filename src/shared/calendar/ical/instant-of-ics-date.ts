import { ianaTimeZoneFor } from '../time/iana-time-zone-for';
import { instantFromZoned } from '../time/instant-from-zoned';
import type { IcsDateValue } from './ics-date-value';

/**
 * The instant a DATE-TIME names: UTC values directly, zoned values in their zone, and floating
 * values (and zones Orbit cannot place) in the fallback zone.
 * @param value The value.
 * @param fallbackZone The zone for floating times.
 * @returns Returns milliseconds since the epoch.
 */
export function instantOfIcsDate(value: IcsDateValue, fallbackZone: string): number {
  if (value.isUtc) {
    const wall: IcsDateValue['wall'] = value.wall;
    return Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  }
  return instantFromZoned(value.wall, ianaTimeZoneFor(value.timeZoneId) ?? fallbackZone);
}
