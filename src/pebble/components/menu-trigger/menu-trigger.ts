import { CdkMenuTrigger } from '@angular/cdk/menu';
import { Directive } from '@angular/core';

/**
 * Opens a {@link Menu} from a button: `[pebbleMenuTrigger]="template"`, where the template holds the
 * `<pebble-menu>`. Click, Enter, Space or the down arrow opens it; the trigger carries
 * `aria-haspopup` and `aria-expanded`, and focus returns to it when the menu closes. Optional
 * `pebbleMenuPosition` takes CDK connected positions; `(menuOpened)` and `(menuClosed)` report the
 * menu's state.
 */
@Directive({
  selector: '[pebbleMenuTrigger]',
  host: {
    class: 'pebble-menu-trigger',
  },
  hostDirectives: [
    {
      directive: CdkMenuTrigger,
      inputs: ['cdkMenuTriggerFor: pebbleMenuTrigger', 'cdkMenuPosition: pebbleMenuPosition'],
      outputs: ['cdkMenuOpened: menuOpened', 'cdkMenuClosed: menuClosed'],
    },
  ],
})
export class MenuTrigger {}
