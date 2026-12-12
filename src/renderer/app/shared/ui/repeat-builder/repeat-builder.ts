import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { weekdayIndex } from '@shared/calendar/time/weekday-index';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';
import { weekdaysInOrder } from '@shared/calendar/time/weekdays-in-order';

import type { CustomRepeat } from './custom-repeat';
import { MonthlyRepeat } from './monthly-repeat';
import type { RepeatBuilderControls } from './repeat-builder-controls';
import type { RepeatBuilderValue } from './repeat-builder-value';
import { RepeatEndChoice } from './repeat-end-choice';
import type { WeekdayToggle } from './weekday-toggle';
import { weekdayLetters } from './weekday-letters';
import { weekdayOrdinalNames } from './weekday-ordinal-names';

const endLabels: ReadonlyMap<RepeatEndChoice, string> = new Map<RepeatEndChoice, string>([
  [RepeatEndChoice.Never, 'Never'],
  [RepeatEndChoice.After, 'After a number of times'],
  [RepeatEndChoice.OnDate, 'On a date'],
]);

/**
 * Builds a repeat: every N days, weeks (on chosen weekdays), months or years (on the day of the
 * month, or its weekday of the month such as "the first Monday"), and when it stops. Calendar
 * events and to-dos share it, so both offer the same repeats in the same words.
 */
@Component({
  selector: 'app-repeat-builder',
  imports: [ReactiveFormsModule, Select, TextField],
  templateUrl: './repeat-builder.html',
  styleUrl: './repeat-builder.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepeatBuilder {
  public readonly value: ModelSignal<RepeatBuilderValue> = model.required<RepeatBuilderValue>();
  /** The first date: the weekday and day of the month that months and years repeat on. */
  public readonly start: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly weekStart: InputSignal<Weekday> = input<Weekday>(Weekday.Monday);
  /** Shows the "every N" part; without it, only when the repeat stops. */
  public readonly showsRule: InputSignal<boolean> = input<boolean>(true);
  /** The ways it may stop, in order. */
  public readonly endChoices: InputSignal<ReadonlyArray<RepeatEndChoice>> = input<ReadonlyArray<RepeatEndChoice>>(
    Object.values(RepeatEndChoice),
  );
  /** The repeat in words, under the builder. */
  public readonly sentence: InputSignal<string> = input<string>('');
  public readonly isDisabled: InputSignal<boolean> = input<boolean>(false);

  protected readonly numberType: TextFieldType = TextFieldType.Number;
  protected readonly dateType: TextFieldType = TextFieldType.Date;
  protected readonly frequencies: ReadonlyArray<SelectOption> = [
    { value: RecurrenceFrequency.Daily, label: 'days' },
    { value: RecurrenceFrequency.Weekly, label: 'weeks' },
    { value: RecurrenceFrequency.Monthly, label: 'months' },
    { value: RecurrenceFrequency.Yearly, label: 'years' },
  ];
  protected readonly form: FormGroup<RepeatBuilderControls>;
  protected readonly frequency: Signal<RecurrenceFrequency> = computed<RecurrenceFrequency>(
    (): RecurrenceFrequency => this.value().repeat.frequency,
  );
  protected readonly weekdays: Signal<ReadonlyArray<Weekday>> = computed<ReadonlyArray<Weekday>>(
    (): ReadonlyArray<Weekday> => this.value().repeat.weekdays,
  );
  protected readonly showsCount: Signal<boolean> = computed<boolean>(
    (): boolean => this.value().end.choice === RepeatEndChoice.After,
  );
  protected readonly showsUntil: Signal<boolean> = computed<boolean>(
    (): boolean => this.value().end.choice === RepeatEndChoice.OnDate,
  );
  protected readonly endOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.endChoices().map((choice: RepeatEndChoice): SelectOption => ({
        value: choice,
        label: endLabels.get(choice) ?? choice,
      })),
  );
  protected readonly weekdayToggles: Signal<ReadonlyArray<WeekdayToggle>> = computed<ReadonlyArray<WeekdayToggle>>(
    (): ReadonlyArray<WeekdayToggle> => {
      const first: number = weekdayIndex(this.weekStart());
      return [...weekdaysInOrder.slice(first), ...weekdaysInOrder.slice(0, first)].map(
        (weekday: Weekday): WeekdayToggle => ({
          weekday,
          short: weekdayLetters.get(weekday) ?? '',
          // 22 November 2026 is a Sunday.
          label: this.format(addDays({ year: 2026, month: 11, day: 22 }, weekdayIndex(weekday)), { weekday: 'long' }),
        }),
      );
    },
  );
  protected readonly monthlyOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => {
      const date: CivilDate = this.start();
      const weekday: string = this.format(date, { weekday: 'long' });
      const ordinal: string = weekdayOrdinalNames.get(weekdayOrdinal(date)) ?? '';
      const isYearly: boolean = this.frequency() === RecurrenceFrequency.Yearly;
      const month: string = this.format(date, { month: 'long' });
      return [
        {
          value: MonthlyRepeat.DayOfMonth,
          label: isYearly ? `On ${this.format(date, { day: 'numeric', month: 'long' })}` : `On day ${String(date.day)}`,
        },
        {
          value: MonthlyRepeat.WeekdayOfMonth,
          label: isYearly ? `On the ${ordinal} ${weekday} of ${month}` : `On the ${ordinal} ${weekday}`,
        },
      ];
    },
  );

  public constructor(formBuilder: NonNullableFormBuilder, destroyRef: DestroyRef) {
    this.form = formBuilder.group<RepeatBuilderControls>({
      interval: formBuilder.control<string>('1'),
      frequency: formBuilder.control<string>(RecurrenceFrequency.Weekly),
      monthly: formBuilder.control<string>(MonthlyRepeat.DayOfMonth),
      end: formBuilder.control<string>(RepeatEndChoice.Never),
      count: formBuilder.control<string>('1'),
      until: formBuilder.control<string>(''),
    });
    // The fields follow the value the host holds, without echoing it back.
    effect((): void => {
      const value: RepeatBuilderValue = this.value();
      const fields: ReturnType<FormGroup<RepeatBuilderControls>['getRawValue']> = {
        interval: String(value.repeat.interval),
        frequency: value.repeat.frequency,
        monthly: value.repeat.monthly,
        end: value.end.choice,
        count: String(value.end.count),
        until: value.end.until,
      };
      if (JSON.stringify(this.read(fields)) !== JSON.stringify(this.read(this.form.getRawValue()))) {
        this.form.setValue(fields, { emitEvent: false });
      }
    });
    effect((): void => {
      if (this.isDisabled()) {
        this.form.disable({ emitEvent: false });
      } else {
        this.form.enable({ emitEvent: false });
      }
    });
    this.form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((): void => {
      const next: RepeatBuilderValue = this.read(this.form.getRawValue());
      if (JSON.stringify(next) !== JSON.stringify(this.value())) {
        this.value.set(next);
      }
    });
  }

  protected toggleWeekday(weekday: Weekday): void {
    if (this.isDisabled()) {
      return;
    }
    const days: ReadonlyArray<Weekday> = this.weekdays();
    const next: ReadonlyArray<Weekday> = days.includes(weekday)
      ? days.filter((day: Weekday): boolean => day !== weekday)
      : [...days, weekday];
    // A weekly repeat keeps at least one day.
    if (next.length > 0) {
      this.value.update((value: RepeatBuilderValue): RepeatBuilderValue => ({
        ...value,
        repeat: { ...value.repeat, weekdays: next },
      }));
    }
  }

  private read(fields: ReturnType<FormGroup<RepeatBuilderControls>['getRawValue']>): RepeatBuilderValue {
    const repeat: CustomRepeat = {
      frequency: this.memberOf(Object.values(RecurrenceFrequency), fields.frequency) ?? RecurrenceFrequency.Weekly,
      interval: Math.min(999, Math.max(1, Math.round(Number(fields.interval) || 1))),
      weekdays: this.value().repeat.weekdays,
      monthly: this.memberOf(Object.values(MonthlyRepeat), fields.monthly) ?? MonthlyRepeat.DayOfMonth,
    };
    return {
      repeat,
      end: {
        choice: this.memberOf(Object.values(RepeatEndChoice), fields.end) ?? RepeatEndChoice.Never,
        count: Math.max(1, Math.round(Number(fields.count) || 1)),
        until: fields.until,
      },
    };
  }

  private memberOf<TEnum extends string>(members: ReadonlyArray<TEnum>, value: string): TEnum | undefined {
    return members.find((member: TEnum): boolean => member === value);
  }

  private format(date: CivilDate, options: Intl.DateTimeFormatOptions): string {
    // A date has no zone; noon UTC names the same calendar day everywhere it is formatted.
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(
      Date.UTC(date.year, date.month - 1, date.day, 12),
    );
  }
}
