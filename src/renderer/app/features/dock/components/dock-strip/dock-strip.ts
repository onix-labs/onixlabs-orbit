import { ChangeDetectionStrategy, Component, computed, type OnInit, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '@pebble/components/icon/icon';
import type { DockAppState } from '@shared/dock/dock-app-state';

import { AppPath } from '../../../../app-path';
import { DockDialogs } from '../../services/dock-dialogs';
import { DockStore } from '../../services/dock-store';
import { DockAppIcon } from '../dock-app-icon/dock-app-icon';

/**
 * The dock's section of the shell's side strip: the docked apps with their unread counts, a button
 * to add one, and the one button that switches between browser mode and app mode (also ⇧⌘M).
 */
@Component({
  selector: 'app-dock-strip',
  imports: [RouterLink, RouterLinkActive, Icon, DockAppIcon],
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
  protected readonly isAppMode: Signal<boolean>;
  protected readonly modeLabel: Signal<string>;

  public constructor(
    private readonly store: DockStore,
    private readonly dialogs: DockDialogs,
  ) {
    this.apps = store.apps;
    this.isAppMode = store.isAppMode;
    this.modeLabel = computed<string>((): string =>
      this.isAppMode() ? 'Switch to browser mode (⇧⌘M)' : 'Switch to app mode (⇧⌘M)',
    );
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

  protected async add(): Promise<void> {
    await this.dialogs.add();
  }

  protected async toggleMode(): Promise<void> {
    await this.store.toggleMode();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'm') {
      event.preventDefault();
      void this.store.toggleMode();
    }
  }
}
