import { type BrowserWindow, type Session, type WebContents, WebContentsView } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import { isWebUrl } from './is-web-url';
import type { OpenRequestListener } from './open-request-listener';
import { PageView } from './page-view';
import type { PageViewListener } from './page-view-listener';
import type { ViewBounds } from './view-bounds';

const cornerRadius: number = 14;

/**
 * {@link PageView} over a `WebContentsView` laid into the window. Pages run sandboxed in the
 * browser's own session, with no preload, so a page can never reach Orbit's bridge.
 */
export class ElectronPageView extends PageView {
  private readonly view: WebContentsView;
  private readonly contents: WebContents;
  private changeListener: PageViewListener | undefined = undefined;
  private openListener: OpenRequestListener | undefined = undefined;
  private faviconUrl: string | undefined = undefined;
  private isClosed: boolean = false;

  public constructor(
    private readonly window: BrowserWindow,
    session: Session,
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
    this.contents.loadURL(url).catch((error: unknown): void => {
      // Aborted loads (a newer navigation replaced this one) are normal; others show in the page.
      this.logger.debug('browser', `A load did not finish: ${error instanceof Error ? error.message : 'unknown'}`);
    });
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

  public reload(): void {
    this.contents.reload();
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

  public onChange(listener: PageViewListener): void {
    this.changeListener = listener;
  }

  public onOpenRequest(listener: OpenRequestListener): void {
    this.openListener = listener;
  }

  private watch(): void {
    const report: () => void = (): void => {
      this.report();
    };
    this.contents.on('did-start-loading', report);
    this.contents.on('did-stop-loading', report);
    this.contents.on('page-title-updated', report);
    this.contents.on('did-navigate', (): void => {
      this.faviconUrl = undefined;
      this.report();
    });
    this.contents.on('did-navigate-in-page', report);
    this.contents.on('page-favicon-updated', (_event: Electron.Event, favicons: Array<string>): void => {
      this.faviconUrl = favicons.find((icon: string): boolean => icon.startsWith('https:'));
      this.report();
    });
    this.contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      if (!isWebUrl(event.url)) {
        this.logger.warn('browser', `Stopped a page navigating to ${event.url}.`);
        event.preventDefault();
      }
    });
    // Sign-in pop-ups need real windows with an address bar; that is feature 3.3. Until then, every
    // new window a page asks for opens as a tab.
    this.contents.setWindowOpenHandler((details: Electron.HandlerDetails): Electron.WindowOpenHandlerResponse => {
      if (isWebUrl(details.url)) {
        this.openListener?.(details.url);
      }
      return { action: 'deny' };
    });
  }

  private report(): void {
    if (this.contents.isDestroyed()) {
      return;
    }
    const url: string = this.contents.getURL();
    this.changeListener?.({
      url,
      title: this.contents.getTitle() || url,
      faviconUrl: this.faviconUrl,
      isLoading: this.contents.isLoading(),
      canGoBack: this.contents.navigationHistory.canGoBack(),
      canGoForward: this.contents.navigationHistory.canGoForward(),
    });
  }
}
