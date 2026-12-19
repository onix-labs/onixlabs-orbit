import { getSignInWindowStateContract } from '@shared/ipc/contracts/get-sign-in-window-state-contract';
import { signInWindowStateChangedContract } from '@shared/ipc/contracts/sign-in-window-state-changed-contract';
import type { SignInWindowState } from '@shared/browser/sign-in-window-state';
import {
  type BrowserWindow,
  type BrowserWindowConstructorOptions,
  type WebContents,
  webContents,
  WebContentsView,
} from 'electron';

import type { EventPublisher } from '../../ipc/event-publisher';
import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { AppLogger } from '../../logging/app-logger';
import type { AppWindows } from '../../windows/app-windows';
import { chooseWindowOpening } from '../choose-window-opening';
import { isWebUrl } from '../is-web-url';
import { SignInWindowOpener } from '../sign-in-window-opener';
import { WindowOpening } from '../window-opening';
import { describeSignInPage } from './describe-sign-in-page';
import type { SignInWindowEntry } from './sign-in-window-entry';
import { signInWindowSize } from './sign-in-window-size';
import { keepPageUndraggable } from '../keep-page-undraggable';

// Matches the address strip's height in the sign-in window's page.
const stripHeight: number = 40;

/**
 * The sign-in windows pages open (3.3). The pilot drew them as borderless pop-ups with no address,
 * a phishing risk; Orbit draws each in a real window whose top is Orbit's own read-only address
 * strip (origin and padlock), with the page laid in below it. The page keeps `window.opener`, so
 * the sign-in can report back to the page that opened it.
 */
export class SignInWindows extends SignInWindowOpener {
  private readonly entries: Map<number, SignInWindowEntry> = new Map<number, SignInWindowEntry>();

  public constructor(
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
    private readonly openTab: (parent: BrowserWindow, url: string) => void,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public register(registry: IpcRegistry): void {
    registry.handle(
      getSignInWindowStateContract,
      async (_request: undefined, sender: IpcInvocation): Promise<SignInWindowState> => {
        const entry: SignInWindowEntry | undefined = this.entries.get(sender.senderId);
        if (entry === undefined || entry.page.isDestroyed()) {
          return Promise.resolve(describeSignInPage('about:blank', '', false));
        }
        return Promise.resolve(this.describe(entry.page));
      },
    );
  }

  /** The Orbit window that opened the sign-in window a page is in. */
  public parentOf(pageContentsId: number): BrowserWindow | undefined {
    for (const entry of this.entries.values()) {
      if (!entry.page.isDestroyed() && entry.page.id === pageContentsId) {
        return entry.parent;
      }
    }
    return undefined;
  }

  public open(parent: BrowserWindow, options: BrowserWindowConstructorOptions): WebContents {
    const page: WebContents | undefined = this.preparedPage(options);
    if (page === undefined) {
      throw new Error('Electron did not prepare the new window’s page.');
    }
    const window: BrowserWindow = this.windows.openChild(
      parent,
      'browser/sign-in-window',
      signInWindowSize(parent.getBounds(), options.width, options.height, stripHeight, this.windows.backgroundColour()),
    );
    const view: WebContentsView = new WebContentsView({ webContents: page });
    keepPageUndraggable(page);
    window.contentView.addChildView(view);
    const layout: () => void = (): void => {
      if (!window.isDestroyed()) {
        const [width, height] = window.getContentSize();
        view.setBounds({ x: 0, y: stripHeight, width: width ?? 0, height: Math.max(0, (height ?? 0) - stripHeight) });
      }
    };
    layout();
    window.on('resize', layout);
    const entry: SignInWindowEntry = { window, page, parent };
    this.entries.set(window.webContents.id, entry);
    this.watch(entry);
    return page;
  }

  private watch(entry: SignInWindowEntry): void {
    const { window, page } = entry;
    const shellId: number = window.webContents.id;
    const report: () => void = (): void => {
      if (!page.isDestroyed() && !window.isDestroyed()) {
        this.events.publishTo(signInWindowStateChangedContract, shellId, this.describe(page));
        window.setTitle(page.getTitle() || 'Sign in');
      }
    };
    page.on('did-start-loading', report);
    page.on('did-stop-loading', report);
    page.on('did-navigate', report);
    page.on('did-navigate-in-page', report);
    page.on('page-title-updated', report);
    page.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      if (!isWebUrl(event.url)) {
        this.logger.warn('browser', `Stopped a sign-in window navigating to ${event.url}.`);
        event.preventDefault();
      }
    });
    // A sign-in page that opens another pop-up gets another sign-in window; its links open as tabs
    // in the window that started it all.
    page.setWindowOpenHandler((details: Electron.HandlerDetails): Electron.WindowOpenHandlerResponse => {
      switch (chooseWindowOpening(details.url, details.disposition)) {
        case WindowOpening.SignInWindow:
          return {
            action: 'allow',
            createWindow: (options: BrowserWindowConstructorOptions): WebContents => this.open(window, options),
          };
        case WindowOpening.Tab:
        case WindowOpening.BackgroundTab:
          this.openTab(entry.parent, details.url);
          return { action: 'deny' };
        case WindowOpening.Refuse:
          return { action: 'deny' };
      }
    });
    // `window.close()` in the page closes its window; closing the window closes the page.
    page.once('destroyed', (): void => {
      if (!window.isDestroyed()) {
        window.close();
      }
    });
    window.once('closed', (): void => {
      this.entries.delete(shellId);
      if (!page.isDestroyed()) {
        page.close();
      }
    });
  }

  private describe(page: WebContents): SignInWindowState {
    return describeSignInPage(page.getURL(), page.getTitle(), page.isLoading());
  }

  // Electron passes the page it made for the new window among the options; the types don't say so.
  private preparedPage(options: BrowserWindowConstructorOptions): WebContents | undefined {
    const candidate: unknown = Reflect.get(options, 'webContents');
    if (typeof candidate !== 'object' || candidate === null) {
      return undefined;
    }
    const id: unknown = Reflect.get(candidate, 'id');
    return typeof id === 'number' ? webContents.fromId(id) : undefined;
  }
}
