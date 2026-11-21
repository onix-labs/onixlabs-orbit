import { ChangeDetectionStrategy, Component, computed, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type Event as RouterEvent, NavigationEnd, Router } from '@angular/router';
import { Icon } from '@pebble/components/icon/icon';
import { PopupPlacement } from '@shared/popups/popup-placement';
import { filter, map } from 'rxjs';

import { AppPath } from '../../app-path';
import { OrbitBridge } from '../../core/platform/orbit-bridge';
import { DockDialogs } from '../../features/dock/services/dock-dialogs';
import { DownloadsStore } from '../../features/downloads/services/downloads-store';
import { buildSidebarMenu } from './build-sidebar-menu';
import { SidebarMenuItem } from './sidebar-menu-item';

// The pages this menu leads to; while one shows, the button looks active.
const menuPaths: ReadonlyArray<string> = [`/${AppPath.Settings}`, `/${AppPath.Apps}`, `/${AppPath.Downloads}`];

// The gap between the side strip's button and the menu: the gap between the strip and its panels.
const menuGap: number = 8;

/**
 * The side strip's last button: a menu of what used to be buttons of their own (adding a docked app,
 * the apps' settings, downloads and Orbit's settings), so the strip stays uncluttered. The menu opens
 * in the window's pop-up, over any web page, rather than hiding the page. A dot on the button says a
 * download is running.
 */
@Component({
  selector: 'app-sidebar-menu',
  imports: [Icon],
  templateUrl: './sidebar-menu.html',
  styleUrl: './sidebar-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarMenu {
  protected readonly isActive: Signal<boolean>;
  protected readonly isDownloading: Signal<boolean>;

  public constructor(
    private readonly router: Router,
    private readonly bridge: OrbitBridge,
    private readonly dock: DockDialogs,
    downloads: DownloadsStore,
  ) {
    const url: Signal<string> = toSignal(
      router.events.pipe(
        filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd),
        map((event: NavigationEnd): string => event.urlAfterRedirects),
      ),
      { initialValue: router.url },
    );
    this.isActive = computed<boolean>((): boolean => menuPaths.includes(url().split(/[?#]/)[0] ?? ''));
    this.isDownloading = computed<boolean>((): boolean => downloads.active().length > 0);
    void downloads.start();
  }

  protected async open(event: MouseEvent): Promise<void> {
    if (!(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    const button: DOMRect = event.currentTarget.getBoundingClientRect();
    const choice: string | undefined = await this.bridge.app.showMenu({
      anchor: { x: button.x, y: button.y, width: button.width + menuGap, height: button.height },
      placement: PopupPlacement.EndBottom,
      label: 'More',
      entries: buildSidebarMenu(this.isDownloading()),
    });
    await this.choose(choice);
  }

  private async choose(choice: string | undefined): Promise<void> {
    switch (choice) {
      case SidebarMenuItem.AddApp:
        await this.dock.add();
        return;
      case SidebarMenuItem.AppSettings:
        await this.router.navigate(['/', AppPath.Apps]);
        return;
      case SidebarMenuItem.Downloads:
        await this.router.navigate(['/', AppPath.Downloads]);
        return;
      case SidebarMenuItem.Settings:
        await this.router.navigate(['/', AppPath.Settings]);
        return;
      default:
        return;
    }
  }
}
