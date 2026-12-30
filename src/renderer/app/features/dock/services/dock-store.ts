import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { type Event, NavigationEnd, Router } from '@angular/router';
import type { BrowserState } from '@shared/browser/browser-state';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import type { DockState } from '@shared/dock/dock-state';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';

import { AppPath } from '../../../app-path';
import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { dockAppIdFromUrl } from './dock-app-id-from-url';
import type { DockTabCandidate } from './dock-tab-candidate';

const emptyState: DockState = { apps: [], totalUnread: 0 };

/**
 * The docked apps, as the main process reports them, and which mode the window is in: app mode
 * while it shows a docked app (`/apps/<id>`), browser mode otherwise. Shared by the shell's side
 * strip and the dock's pages, so it lives for the window.
 */
@Injectable({ providedIn: 'root' })
export class DockStore {
  public readonly apps: Signal<ReadonlyArray<DockAppState>>;
  public readonly totalUnread: Signal<number>;
  /** The app the window is showing, in app mode. */
  public readonly shownAppId: Signal<DockAppId | undefined>;
  public readonly isAppMode: Signal<boolean>;
  /** Whether the dock has been read from the main process yet. */
  public readonly isLoaded: Signal<boolean>;

  private readonly current: WritableSignal<DockState> = signal<DockState>(emptyState);
  private readonly url: WritableSignal<string> = signal<string>('');
  private readonly loaded: WritableSignal<boolean> = signal<boolean>(false);
  private readonly lastShownId: WritableSignal<DockAppId | undefined> = signal<DockAppId | undefined>(undefined);
  private isStarted: boolean = false;
  /** The icons each app's site offered when its settings last asked, so they show at once next time. */
  private readonly iconOptionsByApp: Map<DockAppId, DockIconOptions> = new Map<DockAppId, DockIconOptions>();

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
  ) {
    this.apps = computed<ReadonlyArray<DockAppState>>((): ReadonlyArray<DockAppState> => this.current().apps);
    this.totalUnread = computed<number>((): number => this.current().totalUnread);
    this.shownAppId = computed<DockAppId | undefined>((): DockAppId | undefined => dockAppIdFromUrl(this.url()));
    this.isAppMode = computed<boolean>((): boolean => this.shownAppId() !== undefined);
    this.isLoaded = this.loaded.asReadonly();
  }

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.followRoute(this.router.url);
    this.router.events.subscribe((event: Event): void => {
      if (event instanceof NavigationEnd) {
        this.followRoute(event.urlAfterRedirects);
      }
    });
    this.bridge.dock.onStateChanged((state: DockState): void => {
      this.current.set(state);
    });
    this.bridge.dock.onAppRequested((request: DockAppRequest): void => {
      void this.show(request.appId);
    });
    this.current.set(await this.bridge.dock.getState());
    this.loaded.set(true);
  }

  public find(appId: string): DockAppState | undefined {
    return this.apps().find((app: DockAppState): boolean => app.id === appId);
  }

  /** Shows an app: app mode. */
  public async show(appId: DockAppId): Promise<void> {
    await this.router.navigate(['/', AppPath.Apps, appId]);
  }

  /**
   * Switches between browser mode and app mode, as the pilot's one button did: from the browser to
   * the app shown last (or the first), and from an app back to the browser. With no apps, it opens
   * the dock's page so one can be added.
   */
  public async toggleMode(): Promise<void> {
    if (this.isAppMode()) {
      await this.router.navigate(['/', AppPath.Browser]);
      return;
    }
    const last: DockAppId | undefined = this.lastShownId();
    const target: DockAppState | undefined = (last === undefined ? undefined : this.find(last)) ?? this.apps()[0];
    if (target === undefined) {
      await this.router.navigate(['/', AppPath.Apps]);
    } else {
      await this.show(target.id);
    }
  }

  public async add(request: AddDockAppRequest): Promise<DockAppState> {
    const app: DockAppState = await this.bridge.dock.addApp(request);
    this.current.set(await this.bridge.dock.getState());
    return app;
  }

  public async update(request: UpdateDockAppRequest): Promise<void> {
    this.current.set(await this.bridge.dock.updateApp(request));
  }

  public async move(request: MoveDockAppRequest): Promise<void> {
    // Shown in its new place at once, so a dropped app doesn't jump back while the move is kept.
    const state: DockState = this.current();
    const moving: DockAppState | undefined = state.apps.find((app: DockAppState): boolean => app.id === request.appId);
    if (moving !== undefined) {
      const others: Array<DockAppState> = state.apps.filter((app: DockAppState): boolean => app !== moving);
      others.splice(Math.min(request.toIndex, others.length), 0, moving);
      this.current.set({ ...state, apps: others });
    }
    this.current.set(await this.bridge.dock.moveApp(request));
  }

  public async signOut(appId: DockAppId): Promise<void> {
    this.current.set(await this.bridge.dock.signOutApp({ appId }));
  }

  public async remove(appId: DockAppId): Promise<void> {
    this.current.set(await this.bridge.dock.removeApp({ appId }));
  }

  public async run(appId: DockAppId, command: DockAppCommand): Promise<void> {
    this.current.set(await this.bridge.dock.runCommand({ appId, command }));
  }

  /**
   * The icons an app's site offered when its settings last asked this window, if they have.
   * @param appId The app.
   * @returns Returns them, or `undefined` before they were first fetched.
   */
  public cachedIconOptions(appId: DockAppId): DockIconOptions | undefined {
    return this.iconOptionsByApp.get(appId);
  }

  /**
   * Fetches the icons an app's site offers now, for its settings, and keeps them for next time.
   * @param appId The app.
   * @returns Returns its sharp icon and its favicon, as far as the site offers them.
   */
  public async iconOptions(appId: DockAppId): Promise<DockIconOptions> {
    const options: DockIconOptions = await this.bridge.dock.getIconOptions({ appId });
    this.iconOptionsByApp.set(appId, options);
    return options;
  }

  /** Shows an app's menu over the page; answers with what was chosen. */
  public async showMenu(appId: DockAppId): Promise<DockAppMenuCommand | undefined> {
    return this.bridge.dock.showAppMenu({ appId });
  }

  /** Opens the page an app shows in a browser tab of this window, and shows the browser. */
  public async openInBrowser(app: DockAppState): Promise<void> {
    await this.bridge.browser.newTab({ input: app.url === '' ? app.homeUrl : app.url });
    await this.router.navigate(['/', AppPath.Browser]);
  }

  public async placePage(appId: DockAppId, bounds: PageBounds): Promise<void> {
    this.current.set(await this.bridge.dock.setPageBounds({ appId, bounds }));
  }

  /**
   * One of the window's browser tabs, when it shows a web page that could be docked.
   * @param tabId The tab; the current one when left out.
   */
  public async tabToDock(tabId?: TabId): Promise<DockTabCandidate | undefined> {
    const state: BrowserState = await this.bridge.browser.getState();
    const wanted: TabId | undefined = tabId ?? state.activeTabId;
    const tab: TabState | undefined = state.tabs.find((candidate: TabState): boolean => candidate.id === wanted);
    if (tab === undefined || !/^https?:\/\//.test(tab.url)) {
      return undefined;
    }
    const name: string = tab.title.trim() === '' || tab.title === tab.url ? new URL(tab.url).hostname : tab.title;
    return { name: name.slice(0, 80), url: tab.url, iconUrl: tab.faviconUrl };
  }

  private followRoute(url: string): void {
    this.url.set(url);
    const shown: DockAppId | undefined = dockAppIdFromUrl(url);
    if (shown !== undefined) {
      this.lastShownId.set(shown);
    }
  }
}
