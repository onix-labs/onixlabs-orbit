import { type BrowserWindow, type ContextMenuParams, type Session, type WebContents, WebContentsView } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import type { AppLinkHandler } from './app-links/app-link-handler';
import { AppLinkKind } from './app-links/app-link-kind';
import { classifyAppLink } from './app-links/classify-app-link';
import { chooseWindowOpening } from './choose-window-opening';
import { findInPageOptions } from './find-in-page-options';
import { chooseFavicon } from './icons/choose-favicon';
import type { UserAgentSource } from './identity/user-agent-source';
import { isTabUrl } from './is-tab-url';
import { isWebUrl } from './is-web-url';
import { PageView } from './page-view';
import type { PageViewObserver } from './page-view-observer';
import type { SignInWindowOpener } from './sign-in-window-opener';
import type { ViewBounds } from './view-bounds';
import { WindowOpening } from './window-opening';

// The page sits inset in its tile, so its corner is the tile's curve less the inset: tight. Browser
// tabs and docked apps share it.
const cornerRadius: number = 7;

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

  /**
   * @param window The window the page is drawn in, or `undefined` for a docked app's page that runs
   * in no window yet.
   * @param session The session the page runs in.
   * @param userAgents The identity the page sends, by address.
   * @param signInWindows Where the sign-in windows the page opens are drawn.
   * @param appLinks What decides about the links the page follows to other apps (`mailto:`, Zoom).
   * @param logger Where refusals are logged.
   * @param preload A preload for the page's own world, for docked apps only; browser tabs have none.
   */
  public constructor(
    private window: BrowserWindow | undefined,
    session: Session,
    private readonly userAgents: UserAgentSource,
    private readonly signInWindows: SignInWindowOpener,
    private readonly appLinks: AppLinkHandler,
    private readonly logger: AppLogger,
    preload?: string,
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
        ...(preload === undefined ? {} : { preload }),
      },
    });
    this.contents = this.view.webContents;
    this.contentsId = this.contents.id;
    this.view.setBorderRadius(cornerRadius);
    this.view.setVisible(false);
    window?.contentView.addChildView(this.view);
    this.watch();
  }

  /**
   * Moves the page into another window, still running. Docked apps' pages outlive the windows that
   * show them.
   * @param window The window, or `undefined` to keep the page running in no window.
   */
  public moveTo(window: BrowserWindow | undefined): void {
    if (window === this.window || this.isClosed) {
      return;
    }
    this.view.setVisible(false);
    if (this.window !== undefined && !this.window.isDestroyed()) {
      this.window.contentView.removeChildView(this.view);
    }
    this.window = window;
    window?.contentView.addChildView(this.view);
  }

  public load(url: string): void {
    if (!isTabUrl(url)) {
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
    // Round each edge, not the size: rounding the size on its own can leave the right or bottom edge a
    // pixel short of the page area, so the padding round the page would differ from side to side.
    const left: number = Math.round(bounds.x);
    const top: number = Math.round(bounds.y);
    this.view.setBounds({
      x: left,
      y: top,
      width: Math.round(bounds.x + bounds.width) - left,
      height: Math.round(bounds.y + bounds.height) - top,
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
    if (this.window !== undefined && !this.window.isDestroyed()) {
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
    this.contents.findInPage(text, findInPageOptions(forward, findNext));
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

  public undo(): void {
    this.contents.undo();
  }

  public redo(): void {
    this.contents.redo();
  }

  public cut(): void {
    this.contents.cut();
  }

  public pasteAndMatchStyle(): void {
    this.contents.pasteAndMatchStyle();
  }

  public selectAll(): void {
    this.contents.selectAll();
  }

  public copyImageAt(x: number, y: number): void {
    this.contents.copyImageAt(x, y);
  }

  public replaceMisspelling(word: string): void {
    this.contents.replaceMisspelling(word);
  }

  public addToDictionary(word: string): void {
    this.contents.session.addWordToSpellCheckerDictionary(word);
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
    this.contents.on('did-navigate', (_event: Electron.Event, url: string): void => {
      this.faviconUrl = undefined;
      this.observer?.navigated(url);
      this.report();
    });
    this.contents.on('did-navigate-in-page', report);
    this.contents.on('page-favicon-updated', (_event: Electron.Event, favicons: Array<string>): void => {
      this.faviconUrl = chooseFavicon(favicons);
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
        pageUrl: params.pageURL,
        linkUrl: params.linkURL,
        imageUrl: params.mediaType === 'image' ? params.srcURL : '',
        selectionText: params.selectionText,
        isEditable: params.isEditable,
        misspelledWord: params.misspelledWord,
        dictionarySuggestions: params.dictionarySuggestions,
        canUndo: params.editFlags.canUndo,
        canRedo: params.editFlags.canRedo,
        canCut: params.editFlags.canCut,
        canCopy: params.editFlags.canCopy,
        canPaste: params.editFlags.canPaste,
        canSelectAll: params.editFlags.canSelectAll,
        canGoBack: this.contents.navigationHistory.canGoBack(),
        canGoForward: this.contents.navigationHistory.canGoForward(),
      });
    });
    this.contents.on('update-target-url', (_event: Electron.Event, url: string): void => {
      this.observer?.targetUrlChanged(url);
    });
    this.contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      // A source view's links go to other source views. Anything else a tab can't show is stopped
      // here, and a link meant for another app is passed on to be asked about.
      if (!isTabUrl(event.url)) {
        event.preventDefault();
        this.followAppLink(event.url, event.initiator?.url ?? this.contents.getURL());
      }
    });
    this.contents.on(
      'will-frame-navigate',
      (event: Electron.Event<Electron.WebContentsWillFrameNavigateEventParams>): void => {
        // A frame inside the page may load `about:`, `data:` and `blob:` documents as the web allows
        // (Chromium refuses files itself); only its links to other apps are taken over, so they are
        // asked about like the page's own, in the frame's name.
        if (!event.isMainFrame && classifyAppLink(event.url) !== AppLinkKind.Refuse) {
          event.preventDefault();
          this.followAppLink(event.url, event.initiator?.url ?? event.frame?.url ?? '');
        }
      },
    );
    this.contents.on('will-redirect', (event: Electron.Event<Electron.WebContentsWillRedirectEventParams>): void => {
      // A server may redirect to another app's link, as meeting links do.
      if (!isWebUrl(event.url) && classifyAppLink(event.url) !== AppLinkKind.Refuse) {
        event.preventDefault();
        this.followAppLink(event.url, event.frame?.url ?? this.contents.getURL());
      }
    });
    this.contents.setWindowOpenHandler((details: Electron.HandlerDetails): Electron.WindowOpenHandlerResponse => {
      if (classifyAppLink(details.url) !== AppLinkKind.Refuse) {
        // A link to another app with a target opens no window; it is asked about as any other.
        this.followAppLink(details.url, isWebUrl(details.referrer.url) ? details.referrer.url : this.contents.getURL());
        return { action: 'deny' };
      }
      switch (chooseWindowOpening(details.url, details.disposition)) {
        case WindowOpening.SignInWindow:
          return this.allowSignInWindow(details.url);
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

  private followAppLink(url: string, frameUrl: string): void {
    if (classifyAppLink(url) === AppLinkKind.Refuse) {
      this.logger.warn('browser', `Stopped a page navigating to ${url.slice(0, 200)}.`);
      return;
    }
    this.appLinks.request({ contentsId: this.contentsId, frameUrl, url });
  }

  // A sign-in window opens over the window that shows the page. A docked app's page can run in no
  // window (its windows have closed); there is nothing to open the sign-in window over then, and
  // the user is not looking at the app, so the pop-up is refused.
  private allowSignInWindow(url: string): Electron.WindowOpenHandlerResponse {
    const parent: BrowserWindow | undefined = this.window;
    if (parent === undefined || parent.isDestroyed()) {
      this.logger.warn('browser', `Refused a sign-in window for ${url} from a page in no window.`);
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      createWindow: (options: Electron.BrowserWindowConstructorOptions): WebContents =>
        this.signInWindows.open(parent, options),
    };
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
