import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { ButtonSize } from './button-size';
import { ButtonVariant } from './button-variant';

/**
 * Pebble's button, applied to a native `<button>` or `<a>` so it keeps the element's own keyboard
 * and accessibility behaviour: `<button type="button" pebble-button variant="primary">Save</button>`.
 */
@Component({
  selector: 'button[pebble-button], a[pebble-button]',
  templateUrl: './button.html',
  styleUrl: './button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
  },
})
export class Button {
  public readonly variant: InputSignal<ButtonVariant> = input<ButtonVariant>(ButtonVariant.Secondary);
  public readonly size: InputSignal<ButtonSize> = input<ButtonSize>(ButtonSize.Medium);
}
