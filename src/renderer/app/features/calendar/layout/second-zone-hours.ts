import type { CivilDate } from '@shared/calendar/time/civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import type { HourLabel } from '../components/time-grid/hour-label';
import { formatTime } from './format-time';

const hourFormats: Map<string, Intl.DateTimeFormat> = new Map<string, Intl.DateTimeFormat>();

function hourOnly(instant: number, timeZone: string): string {
  let format: Intl.DateTimeFormat | undefined = hourFormats.get(timeZone);
  if (format === undefined) {
    format = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone });
    hourFormats.set(timeZone, format);
  }
  return format.format(instant);
}

/**
 * What a second zone's clock reads beside each hour mark of the day and week views. The marks are
 * the hours of `date` in the user's zone; a zone a half or quarter hour apart shows its minutes.
 * The offset is the one in force on `date`, so a week that crosses a change of clocks in either
 * zone is labelled by its first day.
 * @param date The day the labels are worked out for (the view's first day).
 * @param timeZone The user's zone.
 * @param secondTimeZone The second zone.
 * @returns Returns 24 labels, the first (midnight) left empty as the user's own is.
 */
export function secondZoneHours(date: CivilDate, timeZone: string, secondTimeZone: string): ReadonlyArray<HourLabel> {
  return Array.from({ length: 24 }, (_value: unknown, hour: number): HourLabel => {
    const instant: number = instantFromZoned({ ...date, hour, minute: 0, second: 0 }, timeZone);
    const label: string =
      zonedParts(instant, secondTimeZone).minute === 0
        ? hourOnly(instant, secondTimeZone)
        : formatTime(instant, secondTimeZone);
    return { key: String(hour), label: hour === 0 ? '' : label, top: `${String((hour / 24) * 100)}%` };
  });
}
