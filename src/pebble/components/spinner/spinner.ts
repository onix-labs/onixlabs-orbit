import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Intent } from '../../core/intent';

/**
 * An indeterminate loading indicator, announced as a status with its label:
 * `<pebble-spinner label="Loading mail" />`. Its size follows `--pebble-spinner-size` (1.25rem).
 */
@Component({
  selector: 'pebble-spinner',
  templateUrl: './spinner.html',
  styleUrl: './spinner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    '[attr.aria-label]': 'label()',
    '[attr.data-intent]': 'intent()',
  },
})
export class Spinner {
  public readonly label: InputSignal<string> = input<string>('Loading');
  public readonly intent: InputSignal<Intent> = input<Intent>(Intent.Primary);
}
