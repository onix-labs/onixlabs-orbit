import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Intent } from '../../core/intent';

/**
 * A short status or count marker, coloured by intent: `<pebble-badge [intent]="danger">3</pebble-badge>`.
 */
@Component({
  selector: 'pebble-badge',
  templateUrl: './badge.html',
  styleUrl: './badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-intent]': 'intent()',
    '[attr.data-pill]': 'pill() ? "" : null',
  },
})
export class Badge {
  public readonly intent: InputSignal<Intent> = input<Intent>(Intent.Neutral);
  /** Fully rounded ends, as for counts. */
  public readonly pill: InputSignal<boolean> = input<boolean>(false);
}
