import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import type { MenuCommandRequest } from '@shared/menus/menu-command-request';
import type { MenuCommandTarget } from '@shared/menus/menu-command-target';
import { targetOfMenuCommand } from '@shared/menus/target-of-menu-command';

import { OrbitBridge } from '../core/platform/orbit-bridge';

/**
 * Carries out the application menu items the shell and parts added (Go, Settings, New Message) by
 * going where each points. A part that needs more reads the query (mail opens a new message on
 * `compose=new`), so the shell never reaches into a part.
 */
@Injectable({ providedIn: 'root' })
export class MenuCommandRouter {
  private isStarted: boolean = false;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
  ) {}

  public start(): void {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.app.onMenuCommand((request: MenuCommandRequest): void => {
      const target: MenuCommandTarget = targetOfMenuCommand(request.command);
      void this.router.navigate(['/', target.path], { queryParams: target.query });
    });
  }
}
