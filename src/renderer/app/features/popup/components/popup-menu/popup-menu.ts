import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type Signal,
  viewChild,
} from '@angular/core';
import { CdkMenu } from '@angular/cdk/menu';
import { Icon } from '@pebble/components/icon/icon';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuHeader } from '@pebble/components/menu-header/menu-header';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuPopupContent } from '@shared/popups/menu-popup-content';

import { PopupSession } from '../../services/popup-session';

/**
 * A menu in a pop-up window, drawn with Pebble's menu. The first item takes the keyboard when it
 * opens, as native menus do; the arrow keys move between items. An item may show a picture (a
 * favicon) and have a second button at its end (a tab's close), which Delete also presses.
 */
@Component({
  selector: 'app-popup-menu',
  imports: [Icon, Menu, MenuItem, MenuDivider, MenuHeader],
  templateUrl: './popup-menu.html',
  styleUrl: './popup-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupMenu {
  public readonly content: InputSignal<MenuPopupContent> = input.required<MenuPopupContent>();

  protected readonly kinds: typeof MenuEntryKind = MenuEntryKind;
  protected readonly entries: Signal<ReadonlyArray<MenuEntry>> = computed<ReadonlyArray<MenuEntry>>(
    (): ReadonlyArray<MenuEntry> => this.content().entries,
  );
  private readonly menu: Signal<CdkMenu | undefined> = viewChild(Menu, { read: CdkMenu });

  public constructor(private readonly session: PopupSession) {
    afterRenderEffect((): void => {
      this.content();
      this.menu()?.focusFirstItem('keyboard');
    });
  }

  protected iconFor(entry: MenuEntry): string | undefined {
    return entry.checked === true ? 'check' : entry.icon;
  }

  // A tick says more than a picture, so a checked item shows the tick.
  protected imageFor(entry: MenuEntry): string | undefined {
    return entry.checked === true ? undefined : entry.imageUrl;
  }

  protected chooseAction(entry: MenuEntry): void {
    if (entry.action !== undefined) {
      this.session.choose(entry.action.id);
    }
  }

  protected onItemKeydown(event: KeyboardEvent, entry: MenuEntry): void {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.chooseAction(entry);
    }
  }

  protected choose(entry: MenuEntry): void {
    if (entry.disabled !== true) {
      this.session.choose(entry.id);
    }
  }
}
