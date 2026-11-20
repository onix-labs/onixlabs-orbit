import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
} from '@angular/core';

import { Intent } from '../../core/intent';
import { Badge } from '../badge/badge';
import { Icon } from '../icon/icon';

/**
 * A sidebar entry (a mail folder, a calendar, a note book) on a native link or button, with an icon,
 * its label as projected content and an optional count. The active entry is raised and marked
 * `aria-current="page"`. With the router:
 *
 * ```html
 * <a pebble-nav-item icon="inbox" [count]="unread()" routerLink="inbox"
 *    routerLinkActive #rla="routerLinkActive" [active]="rla.isActive">Inbox</a>
 * ```
 */
@Component({
  selector: 'a[pebble-nav-item], button[pebble-nav-item]',
  imports: [Badge, Icon],
  templateUrl: './nav-item.html',
  styleUrl: './nav-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-current]': 'active() ? "page" : null',
    '[attr.data-active]': 'active() ? "" : null',
  },
})
export class NavItem {
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly count: InputSignal<number | undefined> = input<number | undefined>(undefined);
  public readonly countIntent: InputSignal<Intent> = input<Intent>(Intent.Neutral);
  public readonly active: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
}
