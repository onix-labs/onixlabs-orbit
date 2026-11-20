import type { DockAppId } from '@shared/dock/dock-app-id';
import { dockAppRequestedContract } from '@shared/ipc/contracts/dock-app-requested-contract';
import { app, BrowserWindow, type WebContents, webContents } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppWindows } from '../windows/app-windows';
import { DockWindowHost } from './dock-window-host';

/**
 * {@link DockWindowHost} over Electron's windows: the window showing the app, else the focused one,
 * else any; with none open, a new window opens on the app.
 */
export class ElectronDockWindowHost extends DockWindowHost {
  public constructor(
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
  ) {
    super();
  }

  public async bringForward(appId: DockAppId, windowId: number | undefined): Promise<void> {
    const target: BrowserWindow | undefined =
      this.find(windowId) ??
      BrowserWindow.getFocusedWindow() ??
      BrowserWindow.getAllWindows().find((window: BrowserWindow): boolean => !window.isDestroyed());
    if (target === undefined) {
      await this.windows.open(`apps/${appId}`);
      return;
    }
    if (target.isMinimized()) {
      target.restore();
    }
    target.show();
    target.focus();
    app.focus({ steal: true });
    this.events.publishTo(dockAppRequestedContract, target.webContents.id, { appId });
  }

  private find(windowId: number | undefined): BrowserWindow | undefined {
    const contents: WebContents | undefined = windowId === undefined ? undefined : webContents.fromId(windowId);
    const window: BrowserWindow | null = contents === undefined ? null : BrowserWindow.fromWebContents(contents);
    return window === null || window.isDestroyed() ? undefined : window;
  }
}
