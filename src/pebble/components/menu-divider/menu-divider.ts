import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A rule between groups of items in a {@link Menu}: `<pebble-menu-divider />`.
 */
@Component({
  selector: 'pebble-menu-divider',
  templateUrl: './menu-divider.html',
  styleUrl: './menu-divider.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
  },
})
export class MenuDivider {}
