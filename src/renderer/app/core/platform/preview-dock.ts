import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppCommandRequest } from '@shared/dock/dock-app-command-request';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppRequestedListener } from '@shared/dock/dock-app-requested-listener';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import type { DockPageBoundsRequest } from '@shared/dock/dock-page-bounds-request';
import type { DockState } from '@shared/dock/dock-state';
import type { DockStateListener } from '@shared/dock/dock-state-listener';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import type { DockApi } from '@shared/ipc/dock-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * In-memory docked apps for {@link PreviewOrbitBridge}: no pages are drawn, but the dock, its
 * badges and its management page behave as they do in the app.
 */
export class PreviewDock implements DockApi {
  public lastBounds: DockPageBoundsRequest | undefined = undefined;
  public readonly signedOut: Array<DockAppId> = [];
  public readonly commands: Array<string> = [];
  /** Every app whose icon options were asked for, in order. */
  public readonly iconOptionRequests: Array<DockAppId> = [];
  /** What the next app menu answers, as if the user chose it. */
  public menuAnswer: DockAppMenuCommand | undefined = undefined;

  private apps: Array<DockAppState> = [];
  private nextId: number = 1;
  private readonly stateListeners: Set<DockStateListener> = new Set<DockStateListener>();
  private readonly requestListeners: Set<DockAppRequestedListener> = new Set<DockAppRequestedListener>();
  private readonly iconOptionsByApp: Map<DockAppId, DockIconOptions> = new Map<DockAppId, DockIconOptions>();

  public async getState(): Promise<DockState> {
    return Promise.resolve(this.state());
  }

  public async addApp(request: AddDockAppRequest): Promise<DockAppState> {
    const id: string = `00000000-0000-4000-8000-${String(this.nextId++).padStart(12, '0')}`;
    if (!isDockAppId(id)) {
      throw new Error(`${id} is not a docked app id.`);
    }
    const app: DockAppState = {
      id,
      name: request.name.trim(),
      homeUrl: request.homeUrl,
      iconUrl: request.iconUrl,
      iconSource: DockIconSource.AppIcon,
      isMuted: false,
      userAgent: request.userAgent ?? DockUserAgent.Orbit,
      unreadSource: DockUnreadSource.Automatic,
      unreadCount: 0,
      hasUnread: false,
      url: request.homeUrl,
      title: request.name,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
    };
    this.apps.push(app);
    this.changed();
    return Promise.resolve(app);
  }

  public async updateApp(request: UpdateDockAppRequest): Promise<DockState> {
    this.apps = this.apps.map((app: DockAppState): DockAppState => {
      if (app.id !== request.appId) {
        return app;
      }
      return {
        ...app,
        name: request.name ?? app.name,
        homeUrl: request.homeUrl ?? app.homeUrl,
        isMuted: request.isMuted ?? app.isMuted,
        userAgent: request.userAgent ?? app.userAgent,
        unreadSource: request.unreadSource ?? app.unreadSource,
        iconSource: request.iconSource ?? app.iconSource,
        iconUrl: this.iconUrlAfter(app, request),
      };
    });
    return Promise.resolve(this.changed());
  }

  public async moveApp(request: MoveDockAppRequest): Promise<DockState> {
    const app: DockAppState | undefined = this.apps.find(
      (candidate: DockAppState): boolean => candidate.id === request.appId,
    );
    if (app !== undefined) {
      const others: Array<DockAppState> = this.apps.filter((candidate: DockAppState): boolean => candidate !== app);
      others.splice(Math.min(request.toIndex, others.length), 0, app);
      this.apps = others;
    }
    return Promise.resolve(this.changed());
  }

  public async signOutApp(request: DockAppRequest): Promise<DockState> {
    this.signedOut.push(request.appId);
    return Promise.resolve(this.state());
  }

  public async removeApp(request: DockAppRequest): Promise<DockState> {
    this.apps = this.apps.filter((app: DockAppState): boolean => app.id !== request.appId);
    return Promise.resolve(this.changed());
  }

  public async runCommand(request: DockAppCommandRequest): Promise<DockState> {
    this.commands.push(`${request.command} ${request.appId}`);
    return Promise.resolve(this.state());
  }

  public async showAppMenu(_request: DockAppRequest): Promise<DockAppMenuCommand | undefined> {
    return Promise.resolve(this.menuAnswer);
  }

  public async getIconOptions(request: DockAppRequest): Promise<DockIconOptions> {
    this.iconOptionRequests.push(request.appId);
    return Promise.resolve(this.iconOptionsByApp.get(request.appId) ?? {});
  }

  public async setPageBounds(request: DockPageBoundsRequest): Promise<DockState> {
    this.lastBounds = request;
    return Promise.resolve(this.state());
  }

  public onStateChanged(listener: DockStateListener): Unsubscribe {
    this.stateListeners.add(listener);
    return (): void => {
      this.stateListeners.delete(listener);
    };
  }

  public onAppRequested(listener: DockAppRequestedListener): Unsubscribe {
    this.requestListeners.add(listener);
    return (): void => {
      this.requestListeners.delete(listener);
    };
  }

  /** Stands in for a site reporting an unread count, for tests and the preview. */
  public setUnread(appId: DockAppId, unreadCount: number): void {
    this.apps = this.apps.map((app: DockAppState): DockAppState =>
      app.id === appId ? { ...app, unreadCount, hasUnread: unreadCount > 0 } : app,
    );
    this.changed();
  }

  /** Stands in for the icons an app's site offers, for tests and the preview. */
  public setIconOptions(appId: DockAppId, options: DockIconOptions): void {
    this.iconOptionsByApp.set(appId, options);
  }

  /** Stands in for the main process asking the window to show an app. */
  public request(appId: DockAppId): void {
    for (const listener of this.requestListeners) {
      listener({ appId });
    }
  }

  // As the dock does: the chosen picture, or the site's icon of the kind chosen, as far as it's known.
  private iconUrlAfter(app: DockAppState, request: UpdateDockAppRequest): string | undefined {
    if (request.iconSource === undefined) {
      return app.iconUrl;
    }
    if (request.iconSource === DockIconSource.Chosen) {
      return request.chosenIconUrl ?? app.iconUrl;
    }
    const options: DockIconOptions = this.iconOptionsByApp.get(app.id) ?? {};
    const siteIcon: string | undefined =
      request.iconSource === DockIconSource.Favicon ? options.favicon : (options.appIcon ?? options.favicon);
    return siteIcon ?? (app.iconSource === DockIconSource.Chosen ? undefined : app.iconUrl);
  }

  private state(): DockState {
    return {
      apps: [...this.apps],
      totalUnread: this.apps
        .filter((app: DockAppState): boolean => !app.isMuted)
        .reduce((total: number, app: DockAppState): number => total + app.unreadCount, 0),
    };
  }

  private changed(): DockState {
    const state: DockState = this.state();
    for (const listener of this.stateListeners) {
      listener(state);
    }
    return state;
  }
}
