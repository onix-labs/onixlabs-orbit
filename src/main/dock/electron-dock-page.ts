import { dockPageNotificationClickedContract } from '@shared/ipc/contracts/dock-page-notification-clicked-contract';
import { BrowserWindow, type Session, type WebContents, webContents } from 'electron';

import { ElectronPageView } from '../browser/electron-page-view';
import type { OpenRequestListener } from '../browser/open-request-listener';
import type { PageViewListener } from '../browser/page-view-listener';
import type { ViewBounds } from '../browser/view-bounds';
import type { AppLogger } from '../logging/app-logger';
import { DockPage } from './dock-page';

/**
 * {@link DockPage} over the browser's {@link ElectronPageView}: sandboxed, in the app's own session,
 * with only the small dock-page preload (never Orbit's own), and able to move between windows.
 */
export class ElectronDockPage extends DockPage {
  private readonly view: ElectronPageView;

  public constructor(session: Session, preloadPath: string, logger: AppLogger) {
    super();
    this.view = new ElectronPageView(undefined, session, logger, preloadPath);
  }

  public get contentsId(): number {
    return this.view.contentsId;
  }

  public load(url: string): void {
    this.view.load(url);
  }

  public goBack(): void {
    this.view.goBack();
  }

  public goForward(): void {
    this.view.goForward();
  }

  public reload(): void {
    this.view.reload();
  }

  public stop(): void {
    this.view.stop();
  }

  public show(bounds: ViewBounds): void {
    this.view.show(bounds);
  }

  public hide(): void {
    this.view.hide();
  }

  public close(): void {
    this.view.close();
  }

  public onChange(listener: PageViewListener): void {
    this.view.onChange(listener);
  }

  public onOpenRequest(listener: OpenRequestListener): void {
    this.view.onOpenRequest(listener);
  }

  public moveTo(windowId: number | undefined): void {
    this.view.moveTo(windowId === undefined ? undefined : this.findWindow(windowId));
  }

  public clickNotification(notificationId: string): void {
    const contents: WebContents | undefined = webContents.fromId(this.contentsId);
    if (contents !== undefined && !contents.isDestroyed()) {
      contents.send(
        dockPageNotificationClickedContract.channel,
        dockPageNotificationClickedContract.payload.parse(notificationId),
      );
    }
  }

  // Windows are known by their own page's id, the sender id of their requests.
  private findWindow(windowId: number): BrowserWindow | undefined {
    const contents: WebContents | undefined = webContents.fromId(windowId);
    return contents === undefined ? undefined : (BrowserWindow.fromWebContents(contents) ?? undefined);
  }
}
