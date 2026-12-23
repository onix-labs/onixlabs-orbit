import { join } from 'node:path';

import type { DockState } from '@shared/dock/dock-state';
import { dockStateChangedContract } from '@shared/ipc/contracts/dock-state-changed-contract';
import { app, type BrowserWindow } from 'electron';

import type { DockedAppPagesSlot } from '../browser/window/docked-app-pages-slot';
import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { PageDelegates } from '../browser/page-delegates';
import type { SignInWindowOpener } from '../browser/sign-in-window-opener';
import type { UserAgentParts } from '../browser/user-agent-parts';
import type { WindowMenus } from '../popups/window-menus';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { ShellExternalOpener } from '../security/shell-external-opener';
import type { NowPlaying } from '../media/now-playing';
import type { Migration } from '../storage/migration';
import type { WebSessionEntry } from '../web/web-session-entry';
import { WebSessionKind } from '../web/web-session-kind';
import { DockManagerPages } from './dock-manager-pages';
import type { CookieStore } from './cookie-store';
import { DockActions } from './dock-actions';
import { DockAppIdSource } from './dock-app-id-source';
import { DockAppStore } from './dock-app-store';
import { DockHandlers } from './dock-handlers';
import { DockLinkOpener } from './dock-link-opener';
import { DockManager } from './dock-manager';
import { dockMigrations } from './dock-migrations';
import { DockPageMessages } from './dock-page-messages';
import { ElectronDesktopNotifier } from './electron-desktop-notifier';
import { ElectronDockRuntime } from './electron-dock-runtime';
import { ElectronDockWindowHost } from './electron-dock-window-host';
import { ElectronPageMessagePort } from './electron-page-message-port';

/**
 * The app dock (part of the browser): websites docked as apps, each in its own session, running in
 * the background from launch.
 */
export class DockModule extends FeatureModule {
  public readonly name: string = 'dock';
  public readonly migrations: ReadonlyArray<Migration> = dockMigrations;

  private dock: DockManager | undefined = undefined;

  /**
   * @param signInWindows The browser's sign-in windows, which docked apps' sign-in pop-ups use.
   * @param menus The browser's window pop-ups, where an app's menu in the side strip opens.
   * @param shownPages Where the dock lends the browser's windows the apps they show.
   * @param pageDelegates The browser's handling of links to other apps and of page prompts, which
   * docked apps' pages use.
   * @param nowPlaying What every window's media player shows, shared with the browser.
   */
  public constructor(
    private readonly signInWindows: SignInWindowOpener,
    private readonly menus: WindowMenus,
    private readonly shownPages: DockedAppPagesSlot,
    private readonly pageDelegates: PageDelegates,
    private readonly nowPlaying: NowPlaying,
  ) {
    super();
  }

  public async start(context: FeatureContext): Promise<void> {
    let browserCookies: CookieStore | undefined = undefined;
    context.webSessions.onRegistered((entry: WebSessionEntry): void => {
      // The first browser session is the first profile's; docked apps never see another profile's.
      if (entry.kind === WebSessionKind.Browser) {
        browserCookies ??= entry.session;
      }
    });
    const identity: UserAgentParts = {
      chromiumVersion: process.versions.chrome,
      platform: process.platform,
      brandName: 'Orbit',
      brandVersion: app.getVersion(),
    };
    const dock: DockManager = new DockManager({
      store: new DockAppStore(context.database),
      runtime: new ElectronDockRuntime(
        identity,
        join(__dirname, 'dock-page-preload.js'),
        this.signInWindows,
        this.pageDelegates,
        context.webSessions,
        context.logger,
        this.nowPlaying,
        (contentsId: number, windowId: number): void => {
          void this.dock?.showPage(contentsId, windowId);
        },
      ),
      ids: new DockAppIdSource(),
      notifier: new ElectronDesktopNotifier(),
      badge: context.badges.share(),
      windows: new ElectronDockWindowHost(context.windows, context.events),
      links: new DockLinkOpener(context.actions, new ExternalUrlPolicy(), new ShellExternalOpener(), context.logger),
      browserCookies: (): CookieStore | undefined => browserCookies,
      logger: context.logger,
      onChanged: (state: DockState): void => {
        context.events.publish(dockStateChangedContract, state);
      },
    });
    this.dock = dock;
    this.shownPages.provide(new DockManagerPages((): DockManager | undefined => this.dock));
    new DockHandlers(dock, this.menus).register(context.ipc);
    new DockPageMessages(new ElectronPageMessagePort(), dock, context.logger).listen();
    new DockActions(dock).register(context.actions);
    context.windows.onOpened((window: BrowserWindow): void => {
      // The id is read now: by the time the window has closed, its page is gone.
      const windowId: number = window.webContents.id;
      window.on('close', (): void => {
        dock.windowClosing(windowId);
      });
    });
    await dock.start();
  }

  public override async stop(): Promise<void> {
    this.dock?.dispose();
    this.dock = undefined;
    await Promise.resolve();
  }
}
