import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  type Signal,
} from '@angular/core';

/**
 * A label, hint and error around a control Pebble doesn't draw itself (a custom picker, a native
 * input styled with the `field` mixin). Give the control an id and pass it as `for`; describe the
 * control with the field's `describedBy()` so its hint or error is read with it:
 *
 * ```html
 * <pebble-form-field #field label="Colour" for="tag-colour" hint="Shown beside the tag.">
 *   <input id="tag-colour" type="color" [attr.aria-describedby]="field.describedBy()" />
 * </pebble-form-field>
 * ```
 */
@Component({
  selector: 'pebble-form-field',
  templateUrl: './form-field.html',
  styleUrl: './form-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormField {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly for: InputSignal<string> = input.required<string>();
  public readonly hint: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly required: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  public readonly hintId: Signal<string> = computed<string>((): string => `${this.for()}-hint`);
  public readonly errorId: Signal<string> = computed<string>((): string => `${this.for()}-error`);

  /** The id of the text that describes the control now: the error if there is one, else the hint. */
  public readonly describedBy: Signal<string | null> = computed<string | null>((): string | null => {
    if (this.error()) {
      return this.errorId();
    }
    return this.hint() === undefined ? null : this.hintId();
  });
}
