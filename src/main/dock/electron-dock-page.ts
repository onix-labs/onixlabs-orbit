import { dockPageNotificationClickedContract } from '@shared/ipc/contracts/dock-page-notification-clicked-contract';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import { BrowserWindow, type Session, type WebContents, webContents } from 'electron';

import type { PageDelegates } from '../browser/page-delegates';
import { ElectronPageView } from '../browser/electron-page-view';
import type { TabHistory } from '../browser/tab-history';
import type { UserAgentSource } from '../browser/identity/user-agent-source';
import type { PageViewObserver } from '../browser/page-view-observer';
import type { SignInWindowOpener } from '../browser/sign-in-window-opener';
import type { ViewBounds } from '../browser/view-bounds';
import type { AppLogger } from '../logging/app-logger';
import type { NowPlaying } from '../media/now-playing';
import { AppNowPlayingControls, type DockPageShower } from './app-now-playing-controls';
import { DockPage } from './dock-page';
import { iconLinksWorldId, readIconLinksScript } from './icons/read-icon-links-script';

/** A page that has not answered by now is left with its favicon. */
const readIconLinksTimeoutMs: number = 3000;

/**
 * {@link DockPage} over the browser's {@link ElectronPageView}: sandboxed, in the app's own session,
 * with only the small dock-page preload (never Orbit's own), and able to move between windows. Its
 * sign-in pop-ups open in the browser's sign-in windows.
 */
export class ElectronDockPage extends DockPage {
  private readonly view: ElectronPageView;

  public constructor(
    session: Session,
    userAgent: UserAgentSource,
    signInWindows: SignInWindowOpener,
    delegates: PageDelegates,
    preloadPath: string,
    logger: AppLogger,
  ) {
    super();
    this.view = new ElectronPageView(undefined, session, userAgent, signInWindows, delegates, logger, preloadPath);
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

  public reload(ignoreCache: boolean): void {
    this.view.reload(ignoreCache);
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

  public focus(): void {
    this.view.focus();
  }

  public close(): void {
    this.view.close();
  }

  public history(): TabHistory | undefined {
    return this.view.history();
  }

  public restoreHistory(history: TabHistory): void {
    this.view.restoreHistory(history);
  }

  public confirmClose(onClosable: () => void, onStayed: () => void): void {
    this.view.confirmClose(onClosable, onStayed);
  }

  public setMuted(isMuted: boolean): void {
    this.view.setMuted(isMuted);
  }

  /**
   * Tells every window's media player about the page's sound. A docked app's page may show in any
   * window, so every window's player may show it.
   * @param media The media player's record of every page.
   * @param showPage Brings the app forward in the window whose player asked.
   */
  public followMedia(media: NowPlaying, showPage: DockPageShower): void {
    media.register({
      contentsId: this.view.contentsId,
      kind: NowPlayingSourceKind.App,
      privateWindowId: undefined,
      controls: new AppNowPlayingControls(this.view, showPage),
    });
    this.view.followMedia(media);
  }

  public setZoomFactor(factor: number): void {
    this.view.setZoomFactor(factor);
  }

  public find(text: string, forward: boolean, findNext: boolean): void {
    this.view.find(text, forward, findNext);
  }

  public stopFinding(): void {
    this.view.stopFinding();
  }

  public print(): void {
    this.view.print();
  }

  public copy(): void {
    this.view.copy();
  }

  public paste(): void {
    this.view.paste();
  }

  public undo(): void {
    this.view.undo();
  }

  public redo(): void {
    this.view.redo();
  }

  public cut(): void {
    this.view.cut();
  }

  public pasteAndMatchStyle(): void {
    this.view.pasteAndMatchStyle();
  }

  public selectAll(): void {
    this.view.selectAll();
  }

  public copyImageAt(x: number, y: number): void {
    this.view.copyImageAt(x, y);
  }

  public replaceMisspelling(word: string): void {
    this.view.replaceMisspelling(word);
  }

  public addToDictionary(word: string): void {
    this.view.addToDictionary(word);
  }

  public download(url: string): void {
    this.view.download(url);
  }

  public inspect(): void {
    this.view.inspect();
  }

  public observe(observer: PageViewObserver): void {
    this.view.observe(observer);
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

  public async readIconLinks(): Promise<unknown> {
    const contents: WebContents | undefined = webContents.fromId(this.contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | undefined = undefined;
    const timedOut: Promise<undefined> = new Promise<undefined>((resolve: (value: undefined) => void): void => {
      timer = setTimeout((): void => {
        resolve(undefined);
      }, readIconLinksTimeoutMs);
    });
    try {
      // A busy or hung page must not hold the icon up: it falls back to the favicon.
      return await Promise.race([
        contents.executeJavaScriptInIsolatedWorld(iconLinksWorldId, [{ code: readIconLinksScript }]),
        timedOut,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  // Windows are known by their own page's id, the sender id of their requests.
  private findWindow(windowId: number): BrowserWindow | undefined {
    const contents: WebContents | undefined = webContents.fromId(windowId);
    return contents === undefined ? undefined : (BrowserWindow.fromWebContents(contents) ?? undefined);
  }
}
