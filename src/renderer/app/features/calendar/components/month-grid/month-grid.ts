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
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

import { calendarColorClass } from '../../calendar-color-class';
import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import type { MonthCell } from '../../layout/month-cell';
import { monthWeeks } from '../../layout/month-weeks';
import { weekNumberOfRow } from '../../layout/week-number-of-row';
import { weekdayLabels } from '../../layout/weekday-labels';
import type { WeekdayLabel } from '../mini-month/weekday-label';
import type { MonthChip } from './month-chip';
import type { MonthDay } from './month-day';

const shown: number = 3;

/**
 * The month view: six weeks of days, each with its first few events, and the week numbers when the
 * user asks for them.
 */
@Component({
  selector: 'app-month-grid',
  templateUrl: './month-grid.html',
  styleUrl: './month-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthGrid {
  public readonly days: InputSignal<ReadonlyArray<CivilDate>> = input.required<ReadonlyArray<CivilDate>>();
  public readonly focus: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly weekStart: InputSignal<Weekday> = input.required<Weekday>();
  public readonly occurrences: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly showWeekNumbers: InputSignal<boolean> = input<boolean>(false);
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly pickDay: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly create: OutputEmitterRef<CivilDate> = output<CivilDate>();

  protected readonly weekdays: Signal<ReadonlyArray<WeekdayLabel>> = computed<ReadonlyArray<WeekdayLabel>>(
    (): ReadonlyArray<WeekdayLabel> => weekdayLabels(this.weekStart(), 'short'),
  );
  /** The number of each row's week, by row. */
  protected readonly weekNumbers: Signal<ReadonlyArray<string>> = computed<ReadonlyArray<string>>(
    (): ReadonlyArray<string> => {
      const days: ReadonlyArray<CivilDate> = this.days();
      const numbers: Array<string> = [];
      for (let index: number = 0; index < days.length; index += 7) {
        const first: CivilDate | undefined = days[index];
        numbers.push(first === undefined ? '' : String(weekNumberOfRow(first)));
      }
      return numbers;
    },
  );
  protected readonly weeks: Signal<ReadonlyArray<ReadonlyArray<MonthDay>>> = computed<
    ReadonlyArray<ReadonlyArray<MonthDay>>
  >((): ReadonlyArray<ReadonlyArray<MonthDay>> => {
    const zone: string = this.timeZone();
    return monthWeeks(this.days(), this.focus(), this.today(), this.occurrences(), zone).map(
      (week: ReadonlyArray<MonthCell>): ReadonlyArray<MonthDay> =>
        week.map((cell: MonthCell): MonthDay => ({
          key: cell.key,
          date: cell.date,
          label:
            cell.date.day === 1 ? formatDate(cell.date, { day: 'numeric', month: 'short' }) : String(cell.date.day),
          ariaLabel: formatDate(cell.date, { weekday: 'long', day: 'numeric', month: 'long' }),
          isInMonth: cell.isInMonth,
          isToday: cell.isToday,
          chips: cell.occurrences.slice(0, shown).map((occurrence: CalendarOccurrence): MonthChip => ({
            key: `${occurrence.eventId}|${occurrence.start}`,
            occurrence,
            label: occurrence.isAllDay
              ? occurrence.title
              : `${formatTime(eventTimeRange(occurrence.start, zone), zone)} ${occurrence.title}`,
            colorClass: calendarColorClass('month-chip', occurrence.color),
            isTentative:
              occurrence.myResponse === ResponseStatus.Tentative ||
              occurrence.myResponse === ResponseStatus.NeedsAction,
          })),
          more: cell.occurrences.length > shown ? `+${String(cell.occurrences.length - shown)} more` : '',
        })),
    );
  });
}
