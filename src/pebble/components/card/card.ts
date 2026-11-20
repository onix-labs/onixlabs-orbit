import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A raised Pebble surface that groups related content.
 */
@Component({
  selector: 'pebble-card',
  templateUrl: './card.html',
  styleUrl: './card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Card {}
