import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  input,
  type InputSignal,
  type OnInit,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import type { PageBounds } from '@shared/browser/page-bounds';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';

import { AppPath } from '../../../../app-path';
import { OpenOverlays } from '../../../../shared/overlays/open-overlays';
import { PageArea } from '../../../browser/components/page-area/page-area';
import { DockAppIcon } from '../../components/dock-app-icon/dock-app-icon';
import { DockDialogs } from '../../services/dock-dialogs';
import { DockStore } from '../../services/dock-store';

const hiddenBounds: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };

/**
 * App mode: one docked app's page, drawn by the main process over the page area, under a small bar
 * with its name and its back, forward, reload and home buttons. The page is hidden while a dialog
 * or another of the window's overlays (the downloads popover) is open, since pages draw over
 * everything.
 */
@Component({
  selector: 'app-dock-app-page',
  imports: [RouterLink, Button, EmptyState, Icon, PageArea, DockAppIcon],
  templateUrl: './dock-app-page.html',
  styleUrl: './dock-app-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockAppPage implements OnInit {
  /** The app's id, from the route. */
  public readonly appId: InputSignal<string> = input.required<string>();

  protected readonly app: Signal<DockAppState | undefined>;
  protected readonly isLoaded: Signal<boolean>;
  protected readonly commands: typeof DockAppCommand = DockAppCommand;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly appsPath: AppPath = AppPath.Apps;

  private readonly isCovered: WritableSignal<boolean> = signal<boolean>(false);
  private lastBounds: PageBounds | undefined = undefined;
  private shownId: DockAppId | undefined = undefined;

  public constructor(
    private readonly store: DockStore,
    private readonly dialogs: DockDialogs,
    private readonly overlays: OpenOverlays,
    destroyRef: DestroyRef,
  ) {
    this.app = computed<DockAppState | undefined>((): DockAppState | undefined => store.find(this.appId()));
    this.isLoaded = store.isLoaded;
    // Keyed on the id alone: the app's state changes with every title, and placing the page answers
    // with a new state, so following the whole app would place it again and again.
    const shownAppId: Signal<DockAppId | undefined> = computed<DockAppId | undefined>(
      (): DockAppId | undefined => this.app()?.id,
    );
    effect((): void => {
      const appId: DockAppId | undefined = shownAppId();
      const isCovered: boolean = this.isCovered() || overlays.isOpen();
      untracked((): void => {
        this.sync(appId, isCovered);
      });
    });
    // Pages are drawn over the window, so they must be hidden explicitly when app mode ends.
    destroyRef.onDestroy((): void => {
      if (this.shownId !== undefined) {
        void store.placePage(this.shownId, hiddenBounds);
      }
    });
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  protected place(bounds: PageBounds): void {
    this.lastBounds = bounds;
    this.sync(this.app()?.id, this.isCovered() || this.overlays.isOpen());
  }

  protected async run(command: DockAppCommand): Promise<void> {
    const app: DockAppState | undefined = this.app();
    if (app !== undefined) {
      await this.store.run(app.id, command);
    }
  }

  protected async edit(): Promise<void> {
    const app: DockAppState | undefined = this.app();
    if (app === undefined) {
      return;
    }
    this.isCovered.set(true);
    try {
      await this.dialogs.edit(app);
    } finally {
      this.isCovered.set(false);
    }
  }

  private sync(appId: DockAppId | undefined, isCovered: boolean): void {
    if (this.shownId !== undefined && appId === undefined) {
      void this.store.placePage(this.shownId, hiddenBounds);
    }
    this.shownId = appId;
    if (appId !== undefined && this.lastBounds !== undefined) {
      void this.store.placePage(appId, isCovered ? hiddenBounds : this.lastBounds);
    }
  }
}
