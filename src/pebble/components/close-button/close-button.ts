import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Icon } from '../icon/icon';

/**
 * The small "×" that closes or removes what it sits in (notices, chips, dialogs, toasts), applied to
 * a native button, which names it:
 * `<button type="button" pebble-close-button aria-label="Dismiss" (click)="..."></button>`.
 */
@Component({
  selector: 'button[pebble-close-button]',
  imports: [Icon],
  templateUrl: './close-button.html',
  styleUrl: './close-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloseButton {}
