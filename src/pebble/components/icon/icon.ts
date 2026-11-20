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

import { phosphorNames } from './phosphor-names';

/**
 * A Phosphor icon, by Orbit's name for it: `<pebble-icon name="mail" />`. Decorative unless it has a label, in which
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

  // Phosphor draws its regular and filled icons from two fonts, picked by the first class.
  protected readonly glyphClass: Signal<string> = computed<string>((): string => {
    const glyph: string = phosphorNames.get(this.name()) ?? this.name();
    return `${this.filled() ? 'ph-fill' : 'ph'} ph-${glyph}`;
  });
}
