import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, type OnInit, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppState } from '@shared/dock/dock-app-state';

import { AppPath } from '../../../../app-path';
import { DockDialogs } from '../../services/dock-dialogs';
import { DockStore } from '../../services/dock-store';
import { DockAppIcon } from '../dock-app-icon/dock-app-icon';

/**
 * The dock's section of the shell's side strip: the docked apps with their unread counts, a button
 * to add one, and the one button that switches between browser mode and app mode (also ⇧⌘M). An
 * app's right-click menu (drawn over the page by the main process) reloads it, takes it home, opens
 * its page in a browser tab or removes it. Apps are reordered by dragging them up or down the strip.
 */
@Component({
  selector: 'app-dock-strip',
  imports: [CdkDrag, CdkDropList, RouterLink, RouterLinkActive, DockAppIcon],
  templateUrl: './dock-strip.html',
  styleUrl: './dock-strip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class DockStrip implements OnInit {
  protected readonly appsPath: AppPath = AppPath.Apps;
  protected readonly apps: Signal<ReadonlyArray<DockAppState>>;

  public constructor(
    private readonly store: DockStore,
    private readonly dialogs: DockDialogs,
  ) {
    this.apps = store.apps;
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  protected labelOf(app: DockAppState): string {
    if (app.unreadCount > 0) {
      return `${app.name}, ${String(app.unreadCount)} unread`;
    }
    return app.hasUnread ? `${app.name}, unread items` : app.name;
  }

  protected async onDropped(
    event: CdkDragDrop<ReadonlyArray<DockAppState>, ReadonlyArray<DockAppState>, DockAppState>,
  ): Promise<void> {
    if (event.currentIndex !== event.previousIndex) {
      await this.store.move({ appId: event.item.data.id, toIndex: event.currentIndex });
    }
  }

  protected async showMenu(event: MouseEvent, app: DockAppState): Promise<void> {
    event.preventDefault();
    switch (await this.store.showMenu(app.id)) {
      case DockAppMenuCommand.Reload:
        await this.store.run(app.id, DockAppCommand.Reload);
        return;
      case DockAppMenuCommand.Home:
        await this.store.run(app.id, DockAppCommand.Home);
        return;
      case DockAppMenuCommand.OpenInBrowser:
        await this.store.openInBrowser(app);
        return;
      case DockAppMenuCommand.Remove:
        await this.dialogs.remove(app);
        return;
      case undefined:
        return;
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'm') {
      event.preventDefault();
      void this.store.toggleMode();
    }
  }
}
