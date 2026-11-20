import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  type InputSignalWithTransform,
  model,
  type ModelSignal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueControl } from '../../core/value-control';
import { Icon } from '../icon/icon';

/**
 * A labelled checkbox on a native input, so Space toggles it and screen readers announce it as a
 * checkbox. The projected content is its label: `<pebble-checkbox [formControl]="remember">Remember me</pebble-checkbox>`.
 */
@Component({
  selector: 'pebble-checkbox',
  imports: [Icon],
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof Checkbox => Checkbox), multi: true }],
})
export class Checkbox extends ValueControl<boolean> {
  public readonly value: ModelSignal<boolean> = model<boolean>(false);
  /** Shows a dash for "some of these", as a parent of a partly checked group does. */
  public readonly indeterminate: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  protected readonly emptyValue: boolean = false;

  protected onChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.update(event.target.checked);
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
