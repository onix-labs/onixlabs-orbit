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
import { Icon } from '../icon/icon';
import { TextFieldType } from './text-field-type';

/**
 * A labelled single-line text input, with an optional hint, error and leading icon:
 * `<pebble-text-field label="Email" [type]="email" [formControl]="form.controls.email" />`.
 *
 * The value is always a string, even for `TextFieldType.Number`. The label is required for screen
 * readers; set `hideLabel` to keep it off screen.
 */
@Component({
  selector: 'pebble-text-field',
  imports: [Icon],
  templateUrl: './text-field.html',
  styleUrl: './text-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof TextField => TextField), multi: true }],
  host: {
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
})
export class TextField extends ValueControl<string> {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly hideLabel: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly type: InputSignal<TextFieldType> = input<TextFieldType>(TextFieldType.Text);
  public readonly placeholder: InputSignal<string> = input<string>('');
  public readonly hint: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly autocomplete: InputSignal<string> = input<string>('off');
  public readonly required: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  protected readonly emptyValue: string = '';
  protected readonly inputId: string = nextId('pebble-text-field');
  protected readonly hintId: string = `${this.inputId}-hint`;
  protected readonly errorId: string = `${this.inputId}-error`;
  protected readonly invalid: Signal<boolean> = computed<boolean>((): boolean => Boolean(this.error()));
  protected readonly describedBy: Signal<string | null> = computed<string | null>((): string | null => {
    if (this.invalid()) {
      return this.errorId;
    }
    return this.hint() === undefined ? null : this.hintId;
  });
  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');

  /**
   * Shows a value the form writes, straight away. The field's binding only writes what changed since
   * the screen last updated, so text typed and then cleared by the form before the next update (an
   * Enter pressed quickly after typing) would otherwise stay showing while the form holds nothing.
   * @param value The value.
   */
  public override writeValue(value: string | null | undefined): void {
    super.writeValue(value);
    const element: HTMLInputElement | undefined = this.field()?.nativeElement;
    if (element !== undefined && element.value !== this.value()) {
      element.value = this.value();
    }
  }

  protected onInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.update(event.target.value);
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }
}
