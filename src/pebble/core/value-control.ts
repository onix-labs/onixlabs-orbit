import { Directive, model, type ModelSignal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';

import type { ChangeCallback } from './change-callback';
import type { TouchCallback } from './touch-callback';

/**
 * What every Pebble value control shares: a two-way `value`, a `disabled` state, and the
 * ControlValueAccessor wiring that lets it take part in typed reactive forms. Use the control on its
 * own with `[(value)]`, or in a form with `[formControl]` / `formControlName`.
 */
@Directive()
export abstract class ValueControl<TValue> implements ControlValueAccessor {
  public abstract readonly value: ModelSignal<TValue>;
  public readonly disabled: ModelSignal<boolean> = model<boolean>(false);

  /** The value a form's `null` stands for (an empty string, `false`, the minimum). */
  protected abstract readonly emptyValue: TValue;

  private changed: ChangeCallback<TValue> = (_value: TValue): void => undefined;
  private touched: TouchCallback = (): void => undefined;

  public writeValue(value: TValue | null | undefined): void {
    this.value.set(value ?? this.emptyValue);
  }

  public registerOnChange(callback: ChangeCallback<TValue>): void {
    this.changed = callback;
  }

  public registerOnTouched(callback: TouchCallback): void {
    this.touched = callback;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  /**
   * Takes a value the user chose: shows it, and tells the form and any `(valueChange)` listener.
   * @param value The new value.
   */
  protected update(value: TValue): void {
    this.value.set(value);
    this.changed(value);
  }

  /** Tells the form the user has left the control. */
  protected markTouched(): void {
    this.touched();
  }
}
