import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Icon } from '../icon/icon';

/**
 * The small "×" that closes or removes what it sits in (notices, chips, dialogs, toasts), applied to
 * a native button: `<button type="button" pebble-close-button label="Dismiss" (click)="..."></button>`.
 */
@Component({
  selector: 'button[pebble-close-button]',
  imports: [Icon],
  templateUrl: './close-button.html',
  styleUrl: './close-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()',
  },
})
export class CloseButton {
  public readonly label: InputSignal<string> = input<string>('Close');
}
