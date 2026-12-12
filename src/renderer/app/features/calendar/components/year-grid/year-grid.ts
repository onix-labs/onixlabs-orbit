import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

import { busyDays } from '../../layout/busy-days';
import { formatDate } from '../../layout/format-date';
import { viewDays } from '../../layout/view-days';
import { weekdayLabels } from '../../layout/weekday-labels';
import type { WeekdayLabel } from '../mini-month/weekday-label';
import type { YearDay } from './year-day';
import type { YearMonth } from './year-month';

function busyLevel(count: number): number {
  if (count === 0) {
    return 0;
  }
  return count === 1 ? 1 : count <= 3 ? 2 : 3;
}

function eventCount(count: number): string {
  if (count === 0) {
    return '';
  }
  return count === 1 ? ', 1 event' : `, ${String(count)} events`;
}

/**
 * The year view: twelve small months with each busy day shaded by how full it is. A day opens the
 * day view; a month's name opens the month view.
 */
@Component({
  selector: 'app-year-grid',
  templateUrl: './year-grid.html',
  styleUrl: './year-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YearGrid {
  public readonly days: InputSignal<ReadonlyArray<CivilDate>> = input.required<ReadonlyArray<CivilDate>>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly weekStart: InputSignal<Weekday> = input.required<Weekday>();
  public readonly occurrences: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly pickDay: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly pickMonth: OutputEmitterRef<CivilDate> = output<CivilDate>();

  protected readonly weekdays: Signal<ReadonlyArray<WeekdayLabel>> = computed<ReadonlyArray<WeekdayLabel>>(
    (): ReadonlyArray<WeekdayLabel> => weekdayLabels(this.weekStart(), 'narrow'),
  );
  protected readonly months: Signal<ReadonlyArray<YearMonth>> = computed<ReadonlyArray<YearMonth>>(
    (): ReadonlyArray<YearMonth> => {
      const days: ReadonlyArray<CivilDate> = this.days();
      const first: CivilDate | undefined = days[0];
      const last: CivilDate | undefined = days.at(-1);
      if (first === undefined || last === undefined) {
        return [];
      }
      const counts: ReadonlyMap<string, number> = busyDays(this.occurrences(), first, last, this.timeZone());
      const settings: CalendarSettings = { ...defaultCalendarSettings, weekStart: this.weekStart() };
      return Array.from({ length: 12 }, (_value: unknown, index: number): YearMonth => {
        const month: CivilDate = { year: first.year, month: index + 1, day: 1 };
        return {
          key: formatCivilDate(month),
          first: month,
          heading: formatDate(month, { month: 'long' }),
          days: viewDays(CalendarViewKind.Month, month, settings).map((date: CivilDate): YearDay => {
            const key: string = formatCivilDate(date);
            const count: number = counts.get(key) ?? 0;
            return {
              key,
              date,
              label: String(date.day),
              ariaLabel: `${formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}${eventCount(count)}`,
              isInMonth: date.month === month.month,
              isToday: compareCivilDates(date, this.today()) === 0,
              busyLevel: busyLevel(count),
            };
          }),
        };
      });
    },
  );
}
