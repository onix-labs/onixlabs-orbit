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

/**
 * A labelled slider for a number in a range, on a native range input so the arrow keys, Page Up/Down
 * and Home/End step it: `<pebble-range label="Zoom" [min]="50" [max]="200" [step]="10" [formControl]="zoom" />`.
 */
@Component({
  selector: 'pebble-range',
  templateUrl: './range.html',
  styleUrl: './range.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof Range => Range), multi: true }],
})
export class Range extends ValueControl<number> {
  public readonly value: ModelSignal<number> = model<number>(0);
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly hideLabel: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly min: InputSignal<number> = input<number>(0);
  public readonly max: InputSignal<number> = input<number>(100);
  public readonly step: InputSignal<number> = input<number>(1);
  /** Shows the current value beside the label. */
  public readonly showValue: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  /** How the value reads, for screen readers and `showValue` (`'75%'`, `'1.5×'`). */
  public readonly valueText: InputSignal<string | undefined> = input<string | undefined>(undefined);

  protected readonly emptyValue: number = 0;
  protected readonly inputId: string = nextId('pebble-range');
  protected readonly percent: Signal<string> = computed<string>((): string => {
    const span: number = this.max() - this.min();
    const ratio: number = span <= 0 ? 0 : (this.value() - this.min()) / span;
    return `${String(Math.min(1, Math.max(0, ratio)) * 100)}%`;
  });
  protected readonly shownValue: Signal<string> = computed<string>(
    (): string => this.valueText() ?? String(this.value()),
  );

  protected onInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.update(event.target.valueAsNumber);
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
