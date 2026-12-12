import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

/**
 * What a printout of the calendar shows: the view the user is on, its heading and days, and the
 * occurrences of the calendars they have showing.
 */
export interface PrintableView {
  readonly view: CalendarViewKind;
  readonly title: string;
  readonly days: ReadonlyArray<CivilDate>;
  readonly focus: CivilDate;
  readonly weekStart: Weekday;
  readonly occurrences: ReadonlyArray<CalendarOccurrence>;
  readonly timeZone: string;
}
