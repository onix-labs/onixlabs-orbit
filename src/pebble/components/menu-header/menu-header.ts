import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A small heading over a group of items in a {@link Menu}: `<pebble-menu-header>Sort by</pebble-menu-header>`.
 */
@Component({
  selector: 'pebble-menu-header',
  templateUrl: './menu-header.html',
  styleUrl: './menu-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'presentation',
  },
})
export class MenuHeader {}
