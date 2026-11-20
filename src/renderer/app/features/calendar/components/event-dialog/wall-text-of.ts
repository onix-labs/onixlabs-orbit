import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import type { WallText } from './wall-text';

/**
 * The date and time an instant shows on a zone's wall clock, as field values.
 * @param instant Milliseconds since the epoch.
 * @param timeZone The zone.
 * @returns Returns the field values.
 */
export function wallTextOf(instant: number, timeZone: string): WallText {
  const parts: CivilDateTime = zonedParts(instant, timeZone);
  return {
    date: formatCivilDate(parts),
    time: `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
  };
}
