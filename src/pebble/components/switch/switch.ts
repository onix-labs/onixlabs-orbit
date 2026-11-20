import { ChangeDetectionStrategy, Component, forwardRef, model, type ModelSignal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueControl } from '../../core/value-control';

/**
 * An on/off toggle for a setting that applies at once. A native checkbox with `role="switch"`, so
 * Space toggles it and screen readers announce "on" or "off". The projected content is its label:
 * `<pebble-switch [formControl]="blockTrackers">Block trackers</pebble-switch>`.
 */
@Component({
  selector: 'pebble-switch',
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof Switch => Switch), multi: true }],
})
export class Switch extends ValueControl<boolean> {
  public readonly value: ModelSignal<boolean> = model<boolean>(false);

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
