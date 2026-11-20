import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';
import { startOfWeek } from '@shared/calendar/time/start-of-week';

import type { WeekdayLabel } from '../components/mini-month/weekday-label';
import { formatDate } from './format-date';

/** Any week will do; this one is only used to name the days. */
const anyDay: CivilDate = { year: 2026, month: 11, day: 18 };

/**
 * The names of the weekdays, from the day weeks start on, in the user's language.
 * @param weekStart The day weeks start on.
 * @param style How short the names are.
 * @returns Returns seven labels.
 */
export function weekdayLabels(weekStart: Weekday, style: 'narrow' | 'short'): ReadonlyArray<WeekdayLabel> {
  const first: CivilDate = startOfWeek(anyDay, weekStart);
  return Array.from({ length: 7 }, (_value: unknown, index: number): WeekdayLabel => {
    const date: CivilDate = addDays(first, index);
    return {
      key: String(index),
      short: formatDate(date, { weekday: style }),
      long: formatDate(date, { weekday: 'long' }),
    };
  });
}
