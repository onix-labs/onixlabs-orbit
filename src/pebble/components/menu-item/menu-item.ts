import { CdkMenuItem } from '@angular/cdk/menu';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
} from '@angular/core';

import { Icon } from '../icon/icon';
import { Kbd } from '../kbd/kbd';

/**
 * An action in a {@link Menu}, on a native button: an optional icon (or small picture), its label as projected content
 * and an optional shortcut hint. Choosing it (click, Enter or Space) emits `triggered` and closes the
 * menu; `[disabled]="true"` keeps it in the menu, reachable by the arrow keys, but unavailable
 * (bind it: a bare `disabled` attribute also disables the native button, which takes it out of reach); `destructive` draws it in danger red:
 * `<button type="button" pebble-menu-item icon="archive" (triggered)="archive()">Archive</button>`.
 */
@Component({
  selector: 'button[pebble-menu-item]',
  imports: [Icon, Kbd],
  hostDirectives: [
    {
      directive: CdkMenuItem,
      inputs: ['cdkMenuItemDisabled: disabled'],
      outputs: ['cdkMenuItemTriggered: triggered'],
    },
  ],
  templateUrl: './menu-item.html',
  styleUrl: './menu-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-destructive]': 'destructive() ? "" : null',
  },
})
export class MenuItem {
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** A small picture shown instead of the icon, such as a site's favicon. */
  public readonly image: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** A keyboard shortcut to show beside the label (the menu does not bind it). */
  public readonly shortcut: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly destructive: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
}
