import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { MenuCommand } from '@shared/menus/menu-command';
import type { MenuCommandRequest } from '@shared/menus/menu-command-request';
import type { MenuCommandTarget } from '@shared/menus/menu-command-target';
import { targetOfMenuCommand } from '@shared/menus/target-of-menu-command';

import { OrbitBridge } from '../core/platform/orbit-bridge';
import { AssistantPanelLayout } from './assistant-panel-layout';
import { newItemTarget } from './new-item-target';

/**
 * Carries out the application menu items the shell and parts added (Go, Settings, New Message, New)
 * by going where each points. A part that needs more reads the query (mail opens a new message on
 * `compose=new`, the calendar a new event on `new=1`), so the shell never reaches into a part. New
 * (⌘N) depends on the part showing: where there is nothing to make, it opens a new window. Show
 * Assistant Panel shows or hides the assistant beside the part, staying where it is.
 */
@Injectable({ providedIn: 'root' })
export class MenuCommandRouter {
  private isStarted: boolean = false;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly assistantPanel: AssistantPanelLayout,
  ) {}

  public start(): void {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.app.onMenuCommand((request: MenuCommandRequest): void => {
      if (request.command === MenuCommand.NewItem) {
        this.newItem();
        return;
      }
      if (request.command === MenuCommand.QuickAddTodo) {
        void this.bridge.todos.showQuickAdd();
        return;
      }
      if (request.command === MenuCommand.ToggleAssistantPanel) {
        void this.assistantPanel.toggle();
        return;
      }
      this.go(targetOfMenuCommand(request.command, request.mailto));
    });
  }

  private newItem(): void {
    const target: MenuCommandTarget | undefined = newItemTarget(this.router.url);
    if (target === undefined) {
      void this.bridge.browser.openWindow({ isPrivate: false });
    } else {
      this.go(target);
    }
  }

  private go(target: MenuCommandTarget): void {
    // A path may be nested (`assistant/usage`); each part is a segment of its own.
    void this.router.navigate(['/', ...target.path.split('/')], { queryParams: target.query });
  }
}
