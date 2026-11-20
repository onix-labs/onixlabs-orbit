import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  model,
  type ModelSignal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { nextId } from '../../core/next-id';
import { Orientation } from '../../core/orientation';
import { ValueControl } from '../../core/value-control';
import type { RadioOption } from './radio-option';

/**
 * A labelled set of mutually exclusive choices, on native radio buttons so the arrow keys move
 * between them: `<pebble-radio-group label="Reading pane" [options]="panes" [formControl]="pane" />`.
 */
@Component({
  selector: 'pebble-radio-group',
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof RadioGroup => RadioGroup), multi: true },
  ],
  host: {
    '[attr.data-orientation]': 'orientation()',
  },
})
export class RadioGroup extends ValueControl<string> {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly options: InputSignal<ReadonlyArray<RadioOption>> = input.required<ReadonlyArray<RadioOption>>();
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly hideLabel: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly orientation: InputSignal<Orientation> = input<Orientation>(Orientation.Vertical);

  protected readonly emptyValue: string = '';
  protected readonly groupName: string = nextId('pebble-radio-group');
  protected readonly labelId: string = `${this.groupName}-label`;

  protected choose(option: RadioOption): void {
    this.update(option.value);
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
