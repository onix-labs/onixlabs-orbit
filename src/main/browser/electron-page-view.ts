import { type BrowserWindow, type ContextMenuParams, type Session, type WebContents, WebContentsView } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import { chooseWindowOpening } from './choose-window-opening';
import type { UserAgentPolicy } from './identity/user-agent-policy';
import { isWebUrl } from './is-web-url';
import { PageView } from './page-view';
import type { PageViewObserver } from './page-view-observer';
import type { SignInWindowOpener } from './sign-in-window-opener';
import type { ViewBounds } from './view-bounds';
import { WindowOpening } from './window-opening';

const cornerRadius: number = 14;

/**
 * {@link PageView} over a `WebContentsView` laid into the window. Pages run sandboxed in a browser
 * session, with no Orbit preload, so a page can never reach Orbit's bridge.
 */
export class ElectronPageView extends PageView {
  public readonly contentsId: number;
  private readonly view: WebContentsView;
  private readonly contents: WebContents;
  private observer: PageViewObserver | undefined = undefined;
  private faviconUrl: string | undefined = undefined;
  private isClosed: boolean = false;

  public constructor(
    private readonly window: BrowserWindow,
    session: Session,
    private readonly userAgents: UserAgentPolicy,
    private readonly signInWindows: SignInWindowOpener,
    private readonly logger: AppLogger,
  ) {
    super();
    this.view = new WebContentsView({
      webPreferences: {
        session,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        nodeIntegrationInSubFrames: false,
        webviewTag: false,
        safeDialogs: true,
        spellcheck: true,
      },
    });
    this.contents = this.view.webContents;
    this.contentsId = this.contents.id;
    this.view.setBorderRadius(cornerRadius);
    this.view.setVisible(false);
    window.contentView.addChildView(this.view);
    this.watch();
  }

  public load(url: string): void {
    if (!isWebUrl(url)) {
      this.logger.warn('browser', `Refused to load ${url}.`);
      return;
    }
    // Loading with the site's User-Agent gives the new page the right identity from its first
    // request, without reloading anything.
    void this.loadQuietly(url);
  }

  public goBack(): void {
    if (this.contents.navigationHistory.canGoBack()) {
      this.contents.navigationHistory.goBack();
    }
  }

  public goForward(): void {
    if (this.contents.navigationHistory.canGoForward()) {
      this.contents.navigationHistory.goForward();
    }
  }

  public reload(ignoreCache: boolean): void {
    if (ignoreCache) {
      this.contents.reloadIgnoringCache();
    } else {
      this.contents.reload();
    }
  }

  public stop(): void {
    this.contents.stop();
  }

  public show(bounds: ViewBounds): void {
    this.view.setBounds({
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: Math.round(bounds.width),
      height: Math.round(bounds.height),
    });
    this.view.setVisible(true);
  }

  public hide(): void {
    this.view.setVisible(false);
  }

  public focus(): void {
    if (!this.contents.isDestroyed()) {
      this.contents.focus();
    }
  }

  public close(): void {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    if (!this.window.isDestroyed()) {
      this.window.contentView.removeChildView(this.view);
    }
    if (!this.contents.isDestroyed()) {
      this.contents.close();
    }
  }

  public setMuted(isMuted: boolean): void {
    this.contents.setAudioMuted(isMuted);
  }

  public setZoomFactor(factor: number): void {
    if (!this.contents.isDestroyed()) {
      this.contents.setZoomFactor(factor);
    }
  }

  public find(text: string, forward: boolean, findNext: boolean): void {
    this.contents.findInPage(text, { forward, findNext });
  }

  public stopFinding(): void {
    this.contents.stopFindInPage('clearSelection');
  }

  public print(): void {
    this.contents.print();
  }

  public copy(): void {
    this.contents.copy();
  }

  public paste(): void {
    this.contents.paste();
  }

  public download(url: string): void {
    if (isWebUrl(url)) {
      this.contents.downloadURL(url);
    }
  }

  public inspect(): void {
    this.contents.openDevTools({ mode: 'detach' });
  }

  public observe(observer: PageViewObserver): void {
    this.observer = observer;
  }

  private async loadQuietly(url: string): Promise<void> {
    try {
      await this.contents.loadURL(url, { userAgent: this.userAgents.userAgentFor(url) });
    } catch (error: unknown) {
      // Aborted loads (a newer navigation replaced this one) are normal; failures are reported by
      // did-fail-load and shown as Orbit's error page.
      this.logger.debug('browser', `A load did not finish: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }

  private watch(): void {
    const report: () => void = (): void => {
      this.report();
    };
    this.contents.on('did-start-loading', report);
    this.contents.on('did-stop-loading', (): void => {
      this.followIdentity();
      this.report();
    });
    this.contents.on('page-title-updated', report);
    this.contents.on('audio-state-changed', report);
    this.contents.on('did-navigate', (): void => {
      this.faviconUrl = undefined;
      this.report();
    });
    this.contents.on('did-navigate-in-page', report);
    this.contents.on('page-favicon-updated', (_event: Electron.Event, favicons: Array<string>): void => {
      this.faviconUrl = favicons.find((icon: string): boolean => icon.startsWith('https:'));
      this.report();
    });
    this.contents.on(
      'did-start-navigation',
      (details: Electron.Event<Electron.WebContentsDidStartNavigationEventParams>): void => {
        if (details.isMainFrame && !details.isSameDocument) {
          this.observer?.navigationStarted(details.url);
        }
      },
    );
    this.contents.on(
      'did-fail-load',
      (_event: Electron.Event, code: number, description: string, url: string, isMainFrame: boolean): void => {
        if (isMainFrame) {
          this.observer?.loadFailed({ code, description, url });
        }
      },
    );
    this.contents.on('found-in-page', (_event: Electron.Event, result: Electron.Result): void => {
      this.observer?.found({ activeMatch: result.activeMatchOrdinal, matches: result.matches });
    });
    this.contents.on('context-menu', (_event: Electron.Event, params: ContextMenuParams): void => {
      this.observer?.contextMenuRequested({
        x: params.x,
        y: params.y,
        linkUrl: params.linkURL,
        imageUrl: params.mediaType === 'image' ? params.srcURL : '',
        selectionText: params.selectionText,
        isEditable: params.isEditable,
        canCopy: params.editFlags.canCopy,
        canPaste: params.editFlags.canPaste,
        canGoBack: this.contents.navigationHistory.canGoBack(),
        canGoForward: this.contents.navigationHistory.canGoForward(),
      });
    });
    this.contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      if (!isWebUrl(event.url)) {
        this.logger.warn('browser', `Stopped a page navigating to ${event.url}.`);
        event.preventDefault();
      }
    });
    this.contents.setWindowOpenHandler((details: Electron.HandlerDetails): Electron.WindowOpenHandlerResponse => {
      switch (chooseWindowOpening(details.url, details.disposition)) {
        case WindowOpening.SignInWindow:
          return {
            action: 'allow',
            createWindow: (options: Electron.BrowserWindowConstructorOptions): WebContents =>
              this.signInWindows.open(this.window, options),
          };
        case WindowOpening.Tab:
        case WindowOpening.BackgroundTab:
          this.observer?.openRequested({
            url: details.url,
            inBackground: details.disposition === 'background-tab',
          });
          return { action: 'deny' };
        case WindowOpening.Refuse:
          this.logger.warn('browser', `Refused a new window for ${details.url}.`);
          return { action: 'deny' };
      }
    });
  }

  // Switches the page's own User-Agent (what its scripts read) to the site it is now on, once it has
  // stopped loading: changing it while a load is in progress would make Chromium reload the page.
  private followIdentity(): void {
    const userAgent: string = this.userAgents.userAgentFor(this.contents.getURL());
    if (this.contents.getUserAgent() !== userAgent) {
      this.contents.setUserAgent(userAgent);
    }
  }

  private report(): void {
    if (this.contents.isDestroyed()) {
      return;
    }
    const url: string = this.contents.getURL();
    this.observer?.changed({
      url,
      title: this.contents.getTitle() || url,
      faviconUrl: this.faviconUrl,
      isLoading: this.contents.isLoading(),
      canGoBack: this.contents.navigationHistory.canGoBack(),
      canGoForward: this.contents.navigationHistory.canGoForward(),
      isAudible: this.contents.isCurrentlyAudible(),
    });
  }
}
