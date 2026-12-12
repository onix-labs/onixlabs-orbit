import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import type { CivilDate } from '@shared/calendar/time/civil-date';

import { formatDate } from './format-date';

/**
 * The heading above a view: "Friday 20 November 2026", "16 – 22 November 2026", "November 2026", "2026".
 * @param view The view.
 * @param days The view's days.
 * @param focus The focused date.
 * @returns Returns the heading.
 */
export function formatViewTitle(view: CalendarViewKind, days: ReadonlyArray<CivilDate>, focus: CivilDate): string {
  const first: CivilDate = days[0] ?? focus;
  const last: CivilDate = days.at(-1) ?? focus;
  switch (view) {
    case CalendarViewKind.Day:
      return formatDate(focus, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    case CalendarViewKind.Month:
      return formatDate(focus, { month: 'long', year: 'numeric' });
    case CalendarViewKind.Year:
      return formatDate(focus, { year: 'numeric' });
    case CalendarViewKind.Agenda:
      return `${formatDate(first, { day: 'numeric', month: 'long' })} – ${formatDate(last, { day: 'numeric', month: 'long', year: 'numeric' })}`;
    case CalendarViewKind.Week:
    case CalendarViewKind.WorkWeek:
      if (first.month === last.month && first.year === last.year) {
        return `${String(first.day)} – ${formatDate(last, { day: 'numeric', month: 'long', year: 'numeric' })}`;
      }
      return `${formatDate(first, { day: 'numeric', month: 'short' })} – ${formatDate(last, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }
}
