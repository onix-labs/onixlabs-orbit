import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';

import { reminderOptions } from '../event-dialog/reminder-options';

/** The reminder a new row starts at: a day before, the usual second one. */
const firstChoice: number = 1440;

/**
 * The event dialog's second, third and further reminders (say a day before as well as ten minutes
 * before), each with its own choice and a Remove button, and Add a reminder until the calendar's
 * limit. Shown beside the first reminder, which stays in the dialog's form.
 */
@Component({
  selector: 'app-more-reminders',
  imports: [Button, Icon, Select],
  templateUrl: './more-reminders.html',
  styleUrl: './more-reminders.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoreReminders {
  /** Minutes before the start of each further reminder. */
  public readonly minutes: ModelSignal<ReadonlyArray<number>> = model<ReadonlyArray<number>>([]);
  /** How many further reminders the calendar keeps. */
  public readonly limit: InputSignal<number> = input<number>(4);
  public readonly disabled: InputSignal<boolean> = input<boolean>(false);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  /** The choices without "No reminder": a row is removed instead. */
  protected readonly options: ReadonlyArray<SelectOption> = reminderOptions.filter(
    (option: SelectOption): boolean => option.value !== '',
  );
  protected readonly canAdd: Signal<boolean> = computed<boolean>(
    (): boolean => !this.disabled() && this.minutes().length < this.limit(),
  );

  protected valueOf(minutes: number): string {
    return String(minutes);
  }

  /** The choices for a row, with its own when it came from elsewhere and isn't among them (45 minutes). */
  protected optionsFor(minutes: number): ReadonlyArray<SelectOption> {
    return this.options.some((option: SelectOption): boolean => option.value === String(minutes))
      ? this.options
      : [...this.options, { value: String(minutes), label: `${String(minutes)} minutes before` }];
  }

  protected change(index: number, value: string): void {
    const next: Array<number> = [...this.minutes()];
    next[index] = Number(value);
    this.minutes.set(next);
  }

  protected add(): void {
    const taken: ReadonlySet<number> = new Set<number>(this.minutes());
    const choice: number =
      [firstChoice, ...this.options.map((option: SelectOption): number => Number(option.value))].find(
        (minutes: number): boolean => !taken.has(minutes),
      ) ?? firstChoice;
    this.minutes.set([...this.minutes(), choice]);
  }

  protected remove(index: number): void {
    this.minutes.set(this.minutes().filter((_: number, at: number): boolean => at !== index));
  }
}
