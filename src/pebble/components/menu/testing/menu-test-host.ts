import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';

import { MenuDivider } from '../../menu-divider/menu-divider';
import { MenuHeader } from '../../menu-header/menu-header';
import { MenuItem } from '../../menu-item/menu-item';
import { MenuTrigger } from '../../menu-trigger/menu-trigger';
import { Menu } from '../menu';

/**
 * A message menu (one item unavailable) for the menu's spec.
 */
@Component({
  selector: 'pebble-menu-test-host',
  imports: [Menu, MenuItem, MenuHeader, MenuDivider, MenuTrigger],
  templateUrl: './menu-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuTestHost {
  public readonly picked: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>([]);

  public pick(action: string): void {
    this.picked.update((picked: ReadonlyArray<string>): ReadonlyArray<string> => [...picked, action]);
  }
}
