import { CdkMenu } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A drop-down menu of {@link MenuItem}s, with optional {@link MenuHeader}s and
 * {@link MenuDivider}s, opened by a {@link MenuTrigger}. Built on the CDK menu, so the arrow keys,
 * Home, End and type-ahead move between items, Escape and a click outside close it, and it flips
 * above its trigger when there is no room below. Put it in an `ng-template`:
 *
 * ```html
 * <button pebble-button type="button" [pebbleMenuTrigger]="actions">More</button>
 * <ng-template #actions>
 *   <pebble-menu>
 *     <pebble-menu-header>Message</pebble-menu-header>
 *     <button pebble-menu-item icon="archive" (triggered)="archive()">Archive</button>
 *     <pebble-menu-divider />
 *     <button pebble-menu-item icon="trash" destructive (triggered)="delete()">Delete</button>
 *   </pebble-menu>
 * </ng-template>
 * ```
 */
@Component({
  selector: 'pebble-menu',
  hostDirectives: [CdkMenu],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Menu {}
