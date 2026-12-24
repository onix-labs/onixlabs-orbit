import { type BrowserWindow, type ContextMenuParams, type Session, type WebContents, WebContentsView } from 'electron';

import type { CertificateProblem } from '@shared/browser/certificate-problem';
import type { MediaAction } from '@shared/browser/media-action';
import { pageMediaActionContract } from '@shared/ipc/contracts/page-media-action-contract';
import { pageMediaCommandContract } from '@shared/ipc/contracts/page-media-session-contracts';
import type { PageMediaAction } from '@shared/media/page-media-action';

import type { AppLogger } from '../logging/app-logger';
import type { NowPlaying } from '../media/now-playing';
import { AppLinkKind } from './app-links/app-link-kind';
import { classifyAppLink } from './app-links/classify-app-link';
import { ArrivingPage } from './arriving-page';
import { chooseWindowOpening } from './choose-window-opening';
import { findInPageOptions } from './find-in-page-options';
import { chooseFavicon } from './icons/choose-favicon';
import { HistoryStep } from './history-step';
import type { UserAgentSource } from './identity/user-agent-source';
import { isLocalPageUrl } from './is-local-page-url';
import { isTabUrl } from './is-tab-url';
import { isWebUrl } from './is-web-url';
import type { CertificateDecision } from './certificates/certificate-decision';
import type { PageDelegates } from './page-delegates';
import { pageWebPreferences } from './page-web-preferences';
import { keepPageUndraggable } from './keep-page-undraggable';
import { keepTabHistory } from './keep-tab-history';
import { mediaMenuStateOf } from './media-menu-state-of';
import type { TabHistory } from './tab-history';
import { PageUnloadGuard } from './page-prompts/page-unload-guard';
import type { SignInCredentials } from './page-prompts/sign-in-credentials';
import { UnresponsiveChoice } from './page-prompts/unresponsive-choice';
import { PageView } from './page-view';
import type { PageViewObserver } from './page-view-observer';
import type { SignInWindowOpener } from './sign-in-window-opener';
import type { ViewBounds } from './view-bounds';
import { WindowOpening } from './window-opening';

// The page sits inset in its tile, so its corner is the tile's curve less the inset: tight. Browser
// tabs and docked apps share it.
const cornerRadius: number = 7;
// Where a hidden page waits: far beyond any window's edge, so it lies over nothing.
const putAwayAt: number = -100_000;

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
  private isUnresponsive: boolean = false;
  // Full screen, as a video's button asks: the page fills the window, and the window the screen.
  private isFullScreen: boolean = false;
  private wasWindowFullScreen: boolean = false;
  private shownBounds: ViewBounds | undefined = undefined;
  private readonly refill: () => void = (): void => {
    this.fillWindow();
  };
  // Set while the page is asked to close, until it closes or the user chooses to stay.
  private pendingClose: (() => void) | undefined = undefined;
  private pendingStayed: (() => void) | undefined = undefined;
  // The certificate the main page's last load failed on, for its error page.
  private certificateProblem: { readonly url: string; readonly problem: CertificateProblem } | undefined = undefined;
  // The document the page is on its way to, until it arrives or fails.
  private readonly arriving: ArrivingPage = new ArrivingPage();
  private readonly step: HistoryStep = new HistoryStep((task: () => void): void => {
    setImmediate((): void => {
      if (!this.contents.isDestroyed()) {
        task();
      }
    });
  });
  private readonly unload: PageUnloadGuard;
  private menuFrame: Electron.WebFrameMain | undefined = undefined;

  /**
   * @param window The window the page is drawn in, or `undefined` for a docked app's page that runs
   * in no window yet.
   * @param session The session the page runs in.
   * @param userAgents The identity the page sends, by address.
   * @param signInWindows Where the sign-in windows the page opens are drawn.
   * @param delegates What decides about the links the page follows to other apps (`mailto:`,
   * Zoom), and asks the user what the page needs them for (HTTP sign-in, leaving it).
   * @param logger Where refusals are logged.
   * @param preload A preload for the page's own world, for docked apps only; browser tabs have none.
   */
  public constructor(
    private window: BrowserWindow | undefined,
    session: Session,
    private readonly userAgents: UserAgentSource,
    private readonly signInWindows: SignInWindowOpener,
    private readonly delegates: PageDelegates,
    private readonly logger: AppLogger,
    preload?: string,
  ) {
    super();
    this.view = new WebContentsView({ webPreferences: { ...pageWebPreferences(preload), session } });
    this.contents = this.view.webContents;
    this.contentsId = this.contents.id;
    this.view.setBorderRadius(cornerRadius);
    this.putAway();
    window?.contentView.addChildView(this.view);
    this.unload = new PageUnloadGuard(async (): Promise<boolean> =>
      this.delegates.prompts.leave(this.contentsId, this.contents.getURL()),
    );
    this.watch();
    this.watchPrompts();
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
    this.putAway();
    if (this.window !== undefined && !this.window.isDestroyed()) {
      this.window.contentView.removeChildView(this.view);
    }
    this.window = window;
    window?.contentView.addChildView(this.view);
  }

  public load(url: string): void {
    // A page on the Mac's disk reaches here only from a file the user opened with Orbit (the tabs
    // let no other way through), which granted it; a private window's tabs have no grants.
    if (!isTabUrl(url) && !this.mayShowLocalPage(url)) {
      this.logger.warn('browser', `Refused to load ${url}.`);
      return;
    }
    // Loading with the site's User-Agent gives the new page the right identity from its first
    // request, without reloading anything.
    this.unload.started((): void => {
      this.load(url);
    });
    void this.loadQuietly(url);
  }

  public goBack(): void {
    if (this.contents.navigationHistory.canGoBack()) {
      this.unload.started((): void => {
        this.goBack();
      });
      this.step.take(this.isHandingOver(), (): void => {
        this.contents.navigationHistory.goBack();
      });
    }
  }

  public goForward(): void {
    if (this.contents.navigationHistory.canGoForward()) {
      this.unload.started((): void => {
        this.goForward();
      });
      this.step.take(this.isHandingOver(), (): void => {
        this.contents.navigationHistory.goForward();
      });
    }
  }

  public reload(ignoreCache: boolean): void {
    this.unload.started((): void => {
      this.reload(ignoreCache);
    });
    if (ignoreCache) {
      this.contents.reloadIgnoringCache();
    } else {
      this.contents.reload();
    }
  }

  public stop(): void {
    this.step.forget();
    this.contents.stop();
  }

  public show(bounds: ViewBounds): void {
    this.shownBounds = bounds;
    if (this.isFullScreen) {
      this.fillWindow();
      return;
    }
    this.wasWindowFullScreen = this.window?.isFullScreen() === true;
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
    this.shownBounds = undefined;
    this.putAway();
  }

  // Hidden and moved far outside the window, keeping its size so the page doesn't lay itself out
  // again. A view only made invisible stays where it was, over the page shown in its place, and on
  // macOS it can still take that page's scrolling and clicks (a docked app's page over the browser's,
  // or a background tab's over the active one).
  private putAway(): void {
    this.view.setVisible(false);
    const { width, height }: Electron.Rectangle = this.view.getBounds();
    this.view.setBounds({ x: putAwayAt, y: putAwayAt, width, height });
  }

  public focus(): void {
    if (!this.contents.isDestroyed()) {
      this.contents.focus();
    }
  }

  /**
   * Closes the page once it agrees: at once, unless it says it has unsaved changes, when the user is
   * asked whether to leave it.
   * @param onClosable Called once the page may close.
   * @param onStayed Called instead when the user chose to stay.
   */
  public confirmClose(onClosable: () => void, onStayed: () => void): void {
    if (this.isClosed || this.contents.isDestroyed()) {
      onClosable();
      return;
    }
    if (this.pendingClose !== undefined) {
      onStayed();
      return;
    }
    // The page runs its `beforeunload`; without one, or once the user chooses Leave, it closes.
    this.pendingClose = onClosable;
    this.pendingStayed = onStayed;
    this.contents.once('destroyed', onClosable);
    this.contents.close({ waitForBeforeUnload: true });
  }

  public close(): void {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    this.delegates.prompts.forget(this.contentsId);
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

  public isMuted(): boolean {
    return !this.contents.isDestroyed() && this.contents.isAudioMuted();
  }

  /**
   * Reports to the media player when the page starts and stops playing, what it is called, where
   * it goes, and when it closes. The page must already be registered with it.
   * @param media The media player's record of every page.
   */
  public followMedia(media: NowPlaying): void {
    const id: number = this.contentsId;
    this.contents.on('media-started-playing', (): void => {
      media.started(id);
    });
    this.contents.on('media-paused', (): void => {
      media.paused(id);
    });
    this.contents.on('page-title-updated', (_event: Electron.Event, title: string): void => {
      media.titled(id, title);
    });
    this.contents.on('did-navigate', (_event: Electron.Event, url: string): void => {
      media.navigated(id, url);
    });
    this.contents.on('page-favicon-updated', (_event: Electron.Event, favicons: Array<string>): void => {
      media.iconed(id, chooseFavicon(favicons));
    });
    this.contents.on('audio-state-changed', (): void => {
      media.refreshed(id);
    });
    this.contents.once('destroyed', (): void => {
      media.closed(id);
    });
  }

  /** Asks the page preload in the top frame to play, pause, or change track. */
  public sendMediaCommand(action: PageMediaAction): void {
    if (!this.contents.isDestroyed()) {
      this.contents.mainFrame.send(
        pageMediaCommandContract.channel,
        pageMediaCommandContract.payload.parse({ action }),
      );
    }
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

  public override async savePage(path: string, isComplete: boolean): Promise<void> {
    await this.contents.savePage(path, isComplete ? 'HTMLComplete' : 'HTMLOnly');
  }

  public override async printToPdf(): Promise<Uint8Array> {
    return new Uint8Array(await this.contents.printToPDF({ printBackground: true }));
  }

  public override lookUpSelection(): void {
    this.contents.showDefinitionForSelection();
  }

  public override reloadMenuFrame(): void {
    const frame: Electron.WebFrameMain | undefined = this.menuFrame;
    if (frame !== undefined && !frame.isDestroyed() && frame !== this.contents.mainFrame) {
      frame.reload();
    }
  }

  public override runMediaAction(action: MediaAction): void {
    if (this.contents.isDestroyed()) {
      return;
    }
    // The page preload in the frame right-clicked remembers which element it was.
    const frame: Electron.WebFrameMain | undefined = this.menuFrame;
    const target: Electron.WebFrameMain = frame !== undefined && !frame.isDestroyed() ? frame : this.contents.mainFrame;
    target.send(pageMediaActionContract.channel, pageMediaActionContract.payload.parse({ action }));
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

  public history(): TabHistory | undefined {
    if (this.contents.isDestroyed()) {
      return undefined;
    }
    const entries: ReadonlyArray<Electron.NavigationEntry> = this.contents.navigationHistory.getAllEntries();
    return keepTabHistory(
      entries.map((entry: Electron.NavigationEntry): { url: string; title: string } => ({
        url: entry.url,
        title: entry.title,
      })),
      this.contents.navigationHistory.getActiveIndex(),
    );
  }

  public restoreHistory(history: TabHistory): void {
    const kept: TabHistory | undefined = keepTabHistory(history.entries, history.index);
    if (kept === undefined || this.contents.isDestroyed()) {
      return;
    }
    void this.contents.navigationHistory
      .restore({
        entries: kept.entries.map((entry: { url: string; title: string }) => ({ ...entry })),
        index: kept.index,
      })
      .catch((error: unknown): void => {
        this.logger.debug(
          'browser',
          `A restored page did not load: ${error instanceof Error ? error.message : 'unknown'}`,
        );
      });
  }

  public override arrivingUrl(): string | undefined {
    return this.arriving.url;
  }

  public observe(observer: PageViewObserver): void {
    this.observer = observer;
  }

  // A page on the Mac's disk the user opened, or one beside it: always a page (`.html`), never
  // another kind of file, and only in a tab given the grants.
  private mayShowLocalPage(url: string): boolean {
    return isLocalPageUrl(url) && this.delegates.localFiles?.mayLoad(url) === true;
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

  // Whether a page has answered but isn't in the tab yet: past calling back, and about to arrive.
  private isHandingOver(): boolean {
    // Still loading, too: a download answers, and no page ever comes of it.
    return (
      this.arriving.url !== undefined && this.contents.isLoadingMainFrame() && !this.contents.isWaitingForResponse()
    );
  }

  private watch(): void {
    const report: () => void = (): void => {
      this.report();
    };
    keepPageUndraggable(this.contents);
    this.contents.on('did-start-loading', report);
    this.contents.on('did-stop-loading', (): void => {
      this.step.settled();
      this.followIdentity();
      this.report();
    });
    this.contents.on('page-title-updated', report);
    this.contents.on('audio-state-changed', report);
    this.contents.on('did-navigate', (_event: Electron.Event, url: string): void => {
      this.arriving.settled(url);
      this.step.settled();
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
        if (details.isMainFrame) {
          this.step.forget();
        }
        if (details.isMainFrame && !details.isSameDocument) {
          this.arriving.setOff(details.url);
          this.observer?.navigationStarted(details.url);
        }
      },
    );
    this.contents.on(
      'did-redirect-navigation',
      (details: Electron.Event<Electron.WebContentsDidRedirectNavigationEventParams>): void => {
        if (details.isMainFrame && !details.isSameDocument) {
          this.arriving.setOff(details.url);
        }
      },
    );
    this.contents.on(
      'did-fail-load',
      (_event: Electron.Event, code: number, description: string, url: string, isMainFrame: boolean): void => {
        if (isMainFrame) {
          this.arriving.settled(url);
          this.step.settled();
          const problem: CertificateProblem | undefined =
            this.certificateProblem?.url === url ? this.certificateProblem.problem : undefined;
          this.certificateProblem = undefined;
          this.observer?.loadFailed({ code, description, url, certificate: problem });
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
        mediaUrl: params.mediaType === 'video' || params.mediaType === 'audio' ? params.srcURL : '',
        mediaKind: params.mediaType === 'video' || params.mediaType === 'audio' ? params.mediaType : undefined,
        isInFrame: params.frame !== null && params.frame !== this.contents.mainFrame,
        frameUrl: params.frameURL,
        media:
          params.mediaType === 'video' || params.mediaType === 'audio'
            ? mediaMenuStateOf(params.mediaFlags)
            : undefined,
      });
      // The frame right-clicked, for Reload Frame.
      this.menuFrame = params.frame ?? undefined;
    });
    this.contents.on('update-target-url', (_event: Electron.Event, url: string): void => {
      this.observer?.targetUrlChanged(url);
    });
    this.contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      // A source view's links go to other source views. Anything else a tab can't show is stopped
      // here, and a link meant for another app is passed on to be asked about. A local page may
      // follow its links to the pages beside it that the user's opening it allowed; a web page
      // never reaches a file.
      const isLocalLink: boolean = isLocalPageUrl(this.contents.getURL()) && this.mayShowLocalPage(event.url);
      if (!isTabUrl(event.url) && !isLocalLink) {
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
      const opening: WindowOpening = chooseWindowOpening(details.url, details.disposition);
      if (
        opening !== WindowOpening.Refuse &&
        this.delegates.popups?.mayOpen(this.contentsId, this.contents.getURL(), details.url) === false
      ) {
        return { action: 'deny' };
      }
      switch (opening) {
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
    this.delegates.appLinks.request({ contentsId: this.contentsId, frameUrl, url });
  }

  // What the page needs a person for: HTTP sign-in, leaving a page with unsaved changes, a crash and
  // a page that has stopped responding. Each is asked about over the page, never inside it.
  private watchPrompts(): void {
    this.contents.on(
      'login',
      (
        event: Electron.Event,
        details: Electron.AuthenticationResponseDetails,
        authInfo: Electron.AuthInfo,
        callback: (username?: string, password?: string) => void,
      ): void => {
        event.preventDefault();
        void this.signIn(details, authInfo, callback);
      },
    );
    this.contents.on(
      'certificate-error',
      (
        event: Electron.Event,
        url: string,
        error: string,
        certificate: Electron.Certificate,
        callback: (isTrusted: boolean) => void,
        isMainFrame: boolean,
      ): void => {
        // Refused unless the user chose to carry on to this site with this certificate; a frame's
        // never is. The main page's is kept to show on Orbit's error page.
        const decision: CertificateDecision | undefined = this.delegates.certificates?.decide(url, error, certificate);
        if (decision?.trust === true && isMainFrame) {
          event.preventDefault();
          callback(true);
          return;
        }
        if (isMainFrame && decision !== undefined) {
          this.certificateProblem = { url, problem: decision.problem };
        }
        callback(false);
      },
    );
    this.contents.on('will-prevent-unload', (event: Electron.Event): void => {
      const closing: (() => void) | undefined = this.pendingClose;
      const closeAgain: (() => void) | undefined =
        closing === undefined
          ? undefined
          : (): void => {
              this.contents.close({ waitForBeforeUnload: true });
            };
      const stayed: () => void = (): void => {
        if (closing !== undefined) {
          this.contents.off('destroyed', closing);
          this.pendingClose = undefined;
          this.pendingStayed?.();
          this.pendingStayed = undefined;
        }
      };
      if (this.unload.blocked(closeAgain, stayed)) {
        event.preventDefault();
      }
    });
    this.contents.on(
      'render-process-gone',
      (_event: Electron.Event, details: Electron.RenderProcessGoneDetails): void => {
        this.isUnresponsive = false;
        if (details.reason !== 'clean-exit') {
          this.observer?.crashed(details.reason);
        }
      },
    );
    // Esc leaves full screen by itself (Electron handles the key), firing the event below.
    this.contents.on('enter-html-full-screen', (): void => {
      this.enterFullScreen();
    });
    this.contents.on('leave-html-full-screen', (): void => {
      this.leaveFullScreen();
    });
    this.contents.on('unresponsive', (): void => {
      this.isUnresponsive = true;
      void this.askAboutUnresponsive();
    });
    this.contents.on('responsive', (): void => {
      this.isUnresponsive = false;
    });
  }

  private async signIn(
    details: Electron.AuthenticationResponseDetails,
    authInfo: Electron.AuthInfo,
    callback: (username?: string, password?: string) => void,
  ): Promise<void> {
    try {
      const credentials: SignInCredentials | undefined = await this.delegates.prompts.signIn(this.contentsId, {
        url: details.url,
        // While the page is going somewhere new, a sign-in belongs to where it is going.
        pageUrl: this.arriving.url ?? this.contents.getURL(),
        isProxy: authInfo.isProxy,
        host: authInfo.host,
        port: authInfo.port,
        realm: authInfo.realm,
      });
      if (credentials === undefined) {
        callback();
      } else {
        callback(credentials.username, credentials.password);
      }
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not ask for a sign-in.', error);
      callback();
    }
  }

  // The page covers the whole window (tabs, side strip and all) and the window the whole screen,
  // until the page leaves full screen (Esc, or its own button).
  private enterFullScreen(): void {
    const window: BrowserWindow | undefined = this.window;
    if (this.isFullScreen || window === undefined || window.isDestroyed()) {
      return;
    }
    this.isFullScreen = true;
    window.on('resize', this.refill);
    if (!window.isFullScreen()) {
      window.setFullScreen(true);
    }
    this.fillWindow();
    this.observer?.fullScreenChanged(true);
  }

  // Everything comes back as it was: the page in its place, the window as large as it was.
  private leaveFullScreen(): void {
    if (!this.isFullScreen) {
      return;
    }
    this.isFullScreen = false;
    const window: BrowserWindow | undefined = this.window;
    if (window !== undefined && !window.isDestroyed()) {
      window.off('resize', this.refill);
      if (!this.wasWindowFullScreen && window.isFullScreen()) {
        window.setFullScreen(false);
      }
    }
    this.view.setBorderRadius(cornerRadius);
    if (this.shownBounds === undefined) {
      this.putAway();
    } else {
      this.show(this.shownBounds);
    }
    this.observer?.fullScreenChanged(false);
  }

  private fillWindow(): void {
    const window: BrowserWindow | undefined = this.window;
    if (!this.isFullScreen || window === undefined || window.isDestroyed()) {
      return;
    }
    const [width = 0, height = 0] = window.getContentSize();
    this.view.setBorderRadius(0);
    this.view.setBounds({ x: 0, y: 0, width, height });
    this.view.setVisible(true);
  }

  private async askAboutUnresponsive(): Promise<void> {
    const choice: UnresponsiveChoice = await this.delegates.prompts.unresponsive(
      this.contentsId,
      this.contents.getURL(),
    );
    // The page may have come back while the user was deciding.
    if (choice === UnresponsiveChoice.Stop && this.isUnresponsive && !this.contents.isDestroyed()) {
      this.contents.forcefullyCrashRenderer();
    }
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
