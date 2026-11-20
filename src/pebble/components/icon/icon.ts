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
 * A Tabler icon, by name: `<pebble-icon name="mail" />`. Decorative unless it has a label, in which
 * case screen readers announce the label.
 */
@Component({
  selector: 'pebble-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'label() === undefined ? null : "img"',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.aria-hidden]': 'label() === undefined ? "true" : null',
  },
})
export class Icon {
  public readonly name: InputSignal<string> = input.required<string>();
  public readonly filled: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly label: InputSignal<string | undefined> = input<string | undefined>(undefined);

  protected readonly glyphClass: Signal<string> = computed<string>(
    (): string => `ti ti-${this.name()}${this.filled() ? ' ti-filled' : ''}`,
  );
}
