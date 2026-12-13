import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  model,
  type ModelSignal,
  type Signal,
  viewChild,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { nextId } from '../../core/next-id';
import { ValueControl } from '../../core/value-control';

/**
 * A labelled multi-line text input, with an optional hint and error:
 * `<pebble-text-area label="Notes" [rows]="4" autoGrow [formControl]="notes" />`.
 *
 * With `autoGrow` the field grows with its text (from `rows` up to the
 * `--pebble-text-area-max-height` custom property, 20rem by default) instead of scrolling.
 */
@Component({
  selector: 'pebble-text-area',
  templateUrl: './text-area.html',
  styleUrl: './text-area.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof TextArea => TextArea), multi: true }],
  host: {
    '[style.--pebble-text-area-min-rows]': 'rows()',
  },
})
export class TextArea extends ValueControl<string> {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly hideLabel: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly placeholder: InputSignal<string> = input<string>('');
  public readonly hint: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly rows: InputSignal<number> = input<number>(3);
  public readonly autoGrow: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly required: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  protected readonly emptyValue: string = '';
  protected readonly inputId: string = nextId('pebble-text-area');
  protected readonly hintId: string = `${this.inputId}-hint`;
  protected readonly errorId: string = `${this.inputId}-error`;
  protected readonly invalid: Signal<boolean> = computed<boolean>((): boolean => Boolean(this.error()));
  protected readonly describedBy: Signal<string | null> = computed<string | null>((): string | null => {
    if (this.invalid()) {
      return this.errorId;
    }
    return this.hint() === undefined ? null : this.hintId;
  });
  private readonly field: Signal<ElementRef<HTMLTextAreaElement> | undefined> =
    viewChild<ElementRef<HTMLTextAreaElement>>('field');

  /**
   * Shows a value the form writes, straight away. The field's binding only writes what changed since
   * the screen last updated, so text typed and then cleared by the form before the next update (an
   * Enter pressed quickly after typing) would otherwise stay showing while the form holds nothing.
   * @param value The value.
   */
  public override writeValue(value: string | null | undefined): void {
    super.writeValue(value);
    const element: HTMLTextAreaElement | undefined = this.field()?.nativeElement;
    if (element !== undefined && element.value !== this.value()) {
      element.value = this.value();
    }
  }

  protected onInput(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.update(event.target.value);
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
