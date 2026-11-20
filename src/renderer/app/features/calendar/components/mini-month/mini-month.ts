import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  linkedSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { addMonths } from '@shared/calendar/time/add-months';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

import { formatDate } from '../../layout/format-date';
import { viewDays } from '../../layout/view-days';
import { weekdayLabels } from '../../layout/weekday-labels';
import type { MiniMonthCell } from './mini-month-cell';
import type { WeekdayLabel } from './weekday-label';

/**
 * A small month to jump to any date from. It can show other months than the focused one without
 * moving the calendar.
 */
@Component({
  selector: 'app-mini-month',
  imports: [Button, Icon],
  templateUrl: './mini-month.html',
  styleUrl: './mini-month.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiniMonth {
  public readonly focus: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly weekStart: InputSignal<Weekday> = input.required<Weekday>();
  public readonly pick: OutputEmitterRef<CivilDate> = output<CivilDate>();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly shown: WritableSignal<CivilDate> = linkedSignal<CivilDate>((): CivilDate => ({
    ...this.focus(),
    day: 1,
  }));
  protected readonly heading: Signal<string> = computed<string>((): string =>
    formatDate(this.shown(), { month: 'long', year: 'numeric' }),
  );
  protected readonly weekdays: Signal<ReadonlyArray<WeekdayLabel>> = computed<ReadonlyArray<WeekdayLabel>>(
    (): ReadonlyArray<WeekdayLabel> => weekdayLabels(this.weekStart(), 'narrow'),
  );
  protected readonly cells: Signal<ReadonlyArray<MiniMonthCell>> = computed<ReadonlyArray<MiniMonthCell>>(
    (): ReadonlyArray<MiniMonthCell> => {
      const shown: CivilDate = this.shown();
      return viewDays(CalendarViewKind.Month, shown, { ...defaultCalendarSettings, weekStart: this.weekStart() }).map(
        (date: CivilDate): MiniMonthCell => ({
          key: formatCivilDate(date),
          date,
          label: String(date.day),
          ariaLabel: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
          isInMonth: date.month === shown.month,
          isToday: compareCivilDates(date, this.today()) === 0,
          isSelected: compareCivilDates(date, this.focus()) === 0,
        }),
      );
    },
  );

  protected previous(): void {
    this.shown.update((month: CivilDate): CivilDate => addMonths(month, -1));
  }

  protected next(): void {
    this.shown.update((month: CivilDate): CivilDate => addMonths(month, 1));
  }
}
