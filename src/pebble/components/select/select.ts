import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  model,
  type ModelSignal,
  type Signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { nextId } from '../../core/next-id';
import { ValueControl } from '../../core/value-control';
import type { SelectOption } from './select-option';

/**
 * A labelled drop-down choice, drawn on a native `<select>` so the keyboard, type-ahead and screen
 * readers work as usual: `<pebble-select label="Account" [options]="accounts" [formControl]="account" />`.
 *
 * With a `placeholder`, an empty first option stands for "nothing chosen" (value `''`).
 */
@Component({
  selector: 'pebble-select',
  templateUrl: './select.html',
  styleUrl: './select.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof Select => Select), multi: true }],
})
export class Select extends ValueControl<string> {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly options: InputSignal<ReadonlyArray<SelectOption>> = input.required<ReadonlyArray<SelectOption>>();
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly hideLabel: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly placeholder: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly hint: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly required: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  protected readonly emptyValue: string = '';
  protected readonly selectId: string = nextId('pebble-select');
  protected readonly hintId: string = `${this.selectId}-hint`;
  protected readonly errorId: string = `${this.selectId}-error`;
  protected readonly invalid: Signal<boolean> = computed<boolean>((): boolean => Boolean(this.error()));
  protected readonly describedBy: Signal<string | null> = computed<string | null>((): string | null => {
    if (this.invalid()) {
      return this.errorId;
    }
    return this.hint() === undefined ? null : this.hintId;
  });

  protected onChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.update(event.target.value);
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
