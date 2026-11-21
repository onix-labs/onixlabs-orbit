import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, type OnInit, type Signal } from '@angular/core';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import type { DockAppState } from '@shared/dock/dock-app-state';

import { DockAppIcon } from '../../components/dock-app-icon/dock-app-icon';
import { DockDialogs } from '../../services/dock-dialogs';
import { DockStore } from '../../services/dock-store';

/**
 * The dock's management page: every docked app, to open, edit, reorder, mute, sign out or remove,
 * and a way to add more.
 */
@Component({
  selector: 'app-dock-apps-page',
  imports: [Button, Card, CdkDrag, CdkDragHandle, CdkDropList, EmptyState, Icon, DockAppIcon],
  templateUrl: './dock-apps-page.html',
  styleUrl: './dock-apps-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockAppsPage implements OnInit {
  protected readonly apps: Signal<ReadonlyArray<DockAppState>>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly iconSize: AvatarSize = AvatarSize.Medium;

  public constructor(
    private readonly store: DockStore,
    private readonly dialogs: DockDialogs,
  ) {
    this.apps = store.apps;
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  protected async add(): Promise<void> {
    await this.dialogs.add();
  }

  protected async open(app: DockAppState): Promise<void> {
    await this.store.show(app.id);
  }

  protected async edit(app: DockAppState): Promise<void> {
    await this.dialogs.edit(app);
  }

  protected async toggleMuted(app: DockAppState): Promise<void> {
    await this.store.update({ appId: app.id, isMuted: !app.isMuted });
  }

  protected async onDropped(
    event: CdkDragDrop<ReadonlyArray<DockAppState>, ReadonlyArray<DockAppState>, DockAppState>,
  ): Promise<void> {
    if (event.currentIndex !== event.previousIndex) {
      await this.store.move({ appId: event.item.data.id, toIndex: event.currentIndex });
    }
  }

  /** The grip moves its row with the arrow keys too, so reordering never needs a pointer. */
  protected async moveByKey(event: Event, app: DockAppState, toIndex: number): Promise<void> {
    event.preventDefault();
    if (toIndex >= 0 && toIndex < this.apps().length) {
      await this.store.move({ appId: app.id, toIndex });
    }
  }

  protected async signOut(app: DockAppState): Promise<void> {
    await this.dialogs.signOut(app);
  }

  protected async remove(app: DockAppState): Promise<void> {
    await this.dialogs.remove(app);
  }
}
