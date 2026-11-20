import type { CivilDate } from '@shared/calendar/time/civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import type { WallText } from './wall-text';

/**
 * The instant a date and time on a zone's wall clock names.
 * @param text The field values.
 * @param timeZone The zone.
 * @returns Returns milliseconds since the epoch, or `undefined` when the fields are not a time.
 */
export function instantOfWallText(text: WallText, timeZone: string): number | undefined {
  const date: CivilDate | undefined = parseCivilDate(text.date);
  const match: RegExpExecArray | null = /^(\d{1,2}):(\d{2})$/.exec(text.time);
  if (date === undefined || match === null) {
    return undefined;
  }
  const hour: number = Number(match[1]);
  const minute: number = Number(match[2]);
  if (hour > 23 || minute > 59) {
    return undefined;
  }
  return instantFromZoned({ ...date, hour, minute, second: 0 }, timeZone);
}
