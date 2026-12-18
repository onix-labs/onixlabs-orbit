import type { PageBounds } from '@shared/browser/page-bounds';
import { TabCommand } from '@shared/browser/tab-command';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import type { DockState } from '@shared/dock/dock-state';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import type { Cookie, CookiesGetFilter, CookiesSetDetails } from 'electron';
import { beforeEach, describe, expect, it } from 'vitest';

import type { PageViewObserver } from '../browser/page-view-observer';
import type { PageViewState } from '../browser/page-view-state';
import type { TabHistory } from '../browser/tab-history';
import type { ViewBounds } from '../browser/view-bounds';
import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { AppBadge } from './app-badge';
import type { CookieJar } from './cookie-jar';
import type { CookieStore } from './cookie-store';
import type { DesktopNotification } from './desktop-notification';
import { DesktopNotifier } from './desktop-notifier';
import { DockAppIdSource } from './dock-app-id-source';
import { DockAppNotFoundError } from './dock-app-not-found-error';
import { DockAppStore } from './dock-app-store';
import { DockManager } from './dock-manager';
import { dockMigrations } from './dock-migrations';
import { DockPage } from './dock-page';
import { DockRuntime } from './dock-runtime';
import { DockSession } from './dock-session';
import { DockWindowHost } from './dock-window-host';
import { LinkOpener } from './link-opener';

class MemoryCookieJar implements CookieJar {
  public readonly written: Array<CookiesSetDetails> = [];

  public constructor(private readonly stored: Array<Cookie> = []) {}

  public async get(_filter: CookiesGetFilter): Promise<Array<Cookie>> {
    return Promise.resolve(this.stored);
  }

  public async set(details: CookiesSetDetails): Promise<void> {
    this.written.push(details);
    return Promise.resolve();
  }
}

class FakeDockSession extends DockSession {
  public readonly cookies: MemoryCookieJar = new MemoryCookieJar();
  public readonly userAgents: Array<DockUserAgent> = [];
  public clears: number = 0;
  public icon: string | undefined = 'data:image/png;base64,AQID';
  public readonly fetchedIcons: Array<string> = [];
  /** Icons by address, for those that differ from `icon`. */
  public readonly icons: Map<string, string | undefined> = new Map<string, string | undefined>();
  public readonly manifests: Map<string, string> = new Map<string, string>();
  public readonly fetchedManifests: Array<string> = [];

  public constructor(
    public readonly partition: string,
    userAgent: DockUserAgent,
  ) {
    super();
    this.userAgents.push(userAgent);
  }

  public setUserAgent(userAgent: DockUserAgent): void {
    this.userAgents.push(userAgent);
  }

  public async clear(): Promise<void> {
    this.clears++;
    return Promise.resolve();
  }

  public async fetchIcon(url: string): Promise<string | undefined> {
    this.fetchedIcons.push(url);
    return Promise.resolve(this.icons.has(url) ? this.icons.get(url) : this.icon);
  }

  public async fetchManifest(url: string): Promise<string | undefined> {
    this.fetchedManifests.push(url);
    return Promise.resolve(this.manifests.get(url));
  }
}

class FakeDockPage extends DockPage {
  private static nextContentsId: number = 100;

  public readonly contentsId: number = FakeDockPage.nextContentsId++;
  public readonly loaded: Array<string> = [];
  public readonly commands: Array<string> = [];
  public readonly clickedNotifications: Array<string> = [];
  public windowId: number | undefined = undefined;
  public visibleAt: ViewBounds | undefined = undefined;
  public isClosed: boolean = false;
  public cookiesWhenLoaded: number = -1;
  public observer: PageViewObserver | undefined = undefined;
  /** What the page answers when its icon links are read; by default, nothing in time. */
  public iconLinks: unknown = undefined;
  public iconLinkReads: number = 0;

  public constructor(public readonly session: FakeDockSession) {
    super();
  }

  public load(url: string): void {
    this.loaded.push(url);
    this.cookiesWhenLoaded = this.session.cookies.written.length;
  }

  public goBack(): void {
    this.commands.push('back');
  }

  public goForward(): void {
    this.commands.push('forward');
  }

  public reload(ignoreCache: boolean): void {
    this.commands.push(ignoreCache ? 'reload-ignoring-cache' : 'reload');
  }

  public stop(): void {
    this.commands.push('stop');
  }

  public show(bounds: ViewBounds): void {
    this.visibleAt = bounds;
  }

  public hide(): void {
    this.visibleAt = undefined;
  }

  public focus(): void {
    this.commands.push('focus');
  }

  public close(): void {
    this.isClosed = true;
  }

  public confirmClose(onClosable: () => void, _onStayed: () => void): void {
    onClosable();
  }

  public history(): TabHistory | undefined {
    return undefined;
  }

  public restoreHistory(_history: TabHistory): void {
    // Docked apps keep no history between runs.
  }

  public setMuted(isMuted: boolean): void {
    this.commands.push(isMuted ? 'mute' : 'unmute');
  }

  public setZoomFactor(factor: number): void {
    this.commands.push(`zoom:${String(factor)}`);
  }

  public find(text: string): void {
    this.commands.push(`find:${text}`);
  }

  public stopFinding(): void {
    this.commands.push('stop-finding');
  }

  public print(): void {
    this.commands.push('print');
  }

  public copy(): void {
    this.commands.push('copy');
  }

  public paste(): void {
    this.commands.push('paste');
  }

  public undo(): void {
    this.commands.push('undo');
  }

  public redo(): void {
    this.commands.push('redo');
  }

  public cut(): void {
    this.commands.push('cut');
  }

  public pasteAndMatchStyle(): void {
    this.commands.push('paste-and-match-style');
  }

  public selectAll(): void {
    this.commands.push('select-all');
  }

  public copyImageAt(): void {
    this.commands.push('copy-image');
  }

  public replaceMisspelling(word: string): void {
    this.commands.push(`replace:${word}`);
  }

  public addToDictionary(word: string): void {
    this.commands.push(`add-word:${word}`);
  }

  public download(url: string): void {
    this.commands.push(`download:${url}`);
  }

  public inspect(): void {
    this.commands.push('inspect');
  }

  public observe(observer: PageViewObserver): void {
    this.observer = observer;
  }

  public moveTo(windowId: number | undefined): void {
    this.visibleAt = undefined;
    this.windowId = windowId;
  }

  public clickNotification(notificationId: string): void {
    this.clickedNotifications.push(notificationId);
  }

  public async readIconLinks(): Promise<unknown> {
    this.iconLinkReads++;
    return Promise.resolve(this.iconLinks);
  }

  public report(state: Partial<PageViewState>): void {
    this.observer?.changed({
      url: 'https://web.whatsapp.com/',
      title: 'WhatsApp',
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      isAudible: false,
      ...state,
    });
  }
}

class FakeDockRuntime extends DockRuntime {
  public readonly pages: Array<FakeDockPage> = [];
  public readonly released: Array<string> = [];

  public releaseSession(session: DockSession): void {
    if (session instanceof FakeDockSession) {
      this.released.push(session.partition);
    }
  }

  public createSession(partition: string, _label: string, userAgent: DockUserAgent): FakeDockSession {
    return new FakeDockSession(partition, userAgent);
  }

  public createPage(session: DockSession): FakeDockPage {
    if (!(session instanceof FakeDockSession)) {
      throw new Error('Not a fake session.');
    }
    const page: FakeDockPage = new FakeDockPage(session);
    this.pages.push(page);
    return page;
  }
}

class FakeNotifier extends DesktopNotifier {
  public readonly shown: Array<DesktopNotification> = [];

  public show(notification: DesktopNotification): void {
    this.shown.push(notification);
  }
}

class FakeBadge extends AppBadge {
  public count: number = 0;
  public hasUnread: boolean = false;

  public show(count: number, hasUnread: boolean): void {
    this.count = count;
    this.hasUnread = hasUnread;
  }
}

class FakeWindowHost extends DockWindowHost {
  public readonly requests: Array<string> = [];

  public async bringForward(appId: DockAppId, windowId: number | undefined): Promise<void> {
    this.requests.push(`${appId}@${String(windowId)}`);
    return Promise.resolve();
  }
}

class FakeLinks extends LinkOpener {
  public readonly opened: Array<string> = [];

  public async open(url: string): Promise<void> {
    this.opened.push(url);
    return Promise.resolve();
  }
}

const shown: PageBounds = { x: 64, y: 100, width: 800, height: 600, isVisible: true };
const hidden: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };
const browserCookie: Cookie = {
  name: 'SID',
  value: 'secret',
  domain: '.whatsapp.com',
  hostOnly: false,
  path: '/',
  secure: true,
  httpOnly: true,
  session: true,
  sameSite: 'lax',
};

describe('DockManager', (): void => {
  let database: InProcessDatabase;
  let runtime: FakeDockRuntime;
  let notifier: FakeNotifier;
  let badge: FakeBadge;
  let windows: FakeWindowHost;
  let links: FakeLinks;
  let browser: CookieStore;
  let published: Array<DockState>;
  let dock: DockManager;

  function createDock(): DockManager {
    return new DockManager({
      store: new DockAppStore(database),
      runtime,
      ids: new DockAppIdSource(),
      notifier,
      badge,
      windows,
      links,
      browserCookies: (): CookieStore => browser,
      logger: new AppLogger([], LogLevel.Error),
      onChanged: (state: DockState): void => {
        published.push(state);
      },
    });
  }

  async function addWhatsApp(copyBrowserSignIn: boolean = false): Promise<DockAppState> {
    return dock.add({ name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', copyBrowserSignIn });
  }

  function pageOf(index: number): FakeDockPage {
    const page: FakeDockPage | undefined = runtime.pages[index];
    if (page === undefined) {
      throw new Error(`No page ${String(index)}.`);
    }
    return page;
  }

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...dockMigrations]).migrate();
    runtime = new FakeDockRuntime();
    notifier = new FakeNotifier();
    badge = new FakeBadge();
    windows = new FakeWindowHost();
    links = new FakeLinks();
    browser = { cookies: new MemoryCookieJar([browserCookie]) };
    published = [];
    dock = createDock();
    await dock.start();
  });

  it('docks a site in its own session and starts it in no window', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    expect(app.name).toBe('WhatsApp');
    expect(pageOf(0).session.partition).toBe(`persist:dock-${app.id}`);
    expect(pageOf(0).loaded).toEqual(['https://web.whatsapp.com/']);
    expect(pageOf(0).windowId).toBeUndefined();
    expect(published.at(-1)?.apps).toHaveLength(1);
  });

  it('runs the window’s page commands on the app it shows, and on nothing when it shows none', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    expect(dock.runPageCommand(1, TabCommand.Reload)).toBeUndefined();
    dock.place(1, app.id, shown);
    expect(dock.shownIn(1)).toEqual(shown);
    expect(dock.runPageCommand(1, TabCommand.Reload)).toBe(1);
    expect(pageOf(0).commands).toContain('reload');
    dock.place(1, app.id, hidden);
    expect(dock.shownIn(1)).toBeUndefined();
  });

  it('zooms an app, keeps its zoom across a restart, and applies it on each page it opens', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    dock.place(1, app.id, shown);
    expect(dock.runPageCommand(1, TabCommand.ZoomIn)).toBe(1.1);
    expect(pageOf(0).commands).toContain('zoom:1.1');
    // The zoom is saved without waiting; let it reach the database.
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    dock.dispose();
    runtime = new FakeDockRuntime();
    dock = createDock();
    await dock.start();
    pageOf(0).observer?.navigated('https://web.whatsapp.com/');
    expect(pageOf(0).commands).toContain('zoom:1.1');
  });

  it('starts a docked tab signed in, by copying the browser cookies before it loads', async (): Promise<void> => {
    await addWhatsApp(true);
    expect(
      pageOf(0).session.cookies.written.map((cookie: CookiesSetDetails): string | undefined => cookie.name),
    ).toEqual(['SID']);
    expect(pageOf(0).cookiesWhenLoaded).toBe(1);
  });

  it('does not copy the browser sign-in for a site docked by address', async (): Promise<void> => {
    await addWhatsApp(false);
    expect(pageOf(0).session.cookies.written).toEqual([]);
  });

  it('starts saved apps at launch with the same session', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    runtime = new FakeDockRuntime();
    const restarted: DockManager = createDock();
    await restarted.start();
    expect(restarted.state.apps.map((candidate: DockAppState): DockAppId => candidate.id)).toEqual([app.id]);
    expect(pageOf(0).session.partition).toBe(`persist:dock-${app.id}`);
    expect(pageOf(0).loaded).toEqual(['https://web.whatsapp.com/']);
  });

  it('reads unread counts from titles, and totals the apps that are not muted', async (): Promise<void> => {
    await addWhatsApp();
    const slack: DockAppState = await dock.add({
      name: 'Slack',
      homeUrl: 'https://app.slack.com/',
      copyBrowserSignIn: false,
    });
    pageOf(0).report({ title: '(3) WhatsApp' });
    pageOf(1).report({ title: '(2) Slack' });
    expect(dock.state.totalUnread).toBe(5);
    expect(badge.count).toBe(5);
    await dock.update({ appId: slack.id, isMuted: true });
    expect(dock.state.totalUnread).toBe(3);
    expect(dock.state.apps[1]?.unreadCount).toBe(2);
    expect(badge.count).toBe(3);
  });

  it('reads the app badge a site sets, with or without a number', async (): Promise<void> => {
    await addWhatsApp();
    dock.setBadge(pageOf(0).contentsId, { count: 7 });
    expect(dock.state.apps[0]?.unreadCount).toBe(7);
    dock.setBadge(pageOf(0).contentsId, { count: undefined });
    expect(dock.state.apps[0]).toMatchObject({ unreadCount: 0, hasUnread: true });
    expect(badge.hasUnread).toBe(true);
    dock.setBadge(pageOf(0).contentsId, { count: 0 });
    expect(dock.state.apps[0]?.hasUnread).toBe(false);
  });

  it('follows the unread signal chosen for each app, in its count and the total, across a restart', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    expect(app.unreadSource).toBe(DockUnreadSource.Automatic);
    pageOf(0).report({ title: '(99+) WhatsApp' });
    dock.setBadge(pageOf(0).contentsId, { count: 2 });
    expect(dock.state.apps[0]?.unreadCount).toBe(99);

    await dock.update({ appId: app.id, unreadSource: DockUnreadSource.Badge });
    expect(dock.state.apps[0]).toMatchObject({ unreadSource: DockUnreadSource.Badge, unreadCount: 2 });
    expect(dock.state.totalUnread).toBe(2);
    expect(badge.count).toBe(2);

    await dock.update({ appId: app.id, unreadSource: DockUnreadSource.None });
    expect(dock.state.apps[0]).toMatchObject({ unreadCount: 0, hasUnread: false });
    expect(dock.state.totalUnread).toBe(0);
    expect(badge.hasUnread).toBe(false);

    dock.notify(pageOf(0).contentsId, { id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false });
    expect(notifier.shown).toHaveLength(1);
    await dock.update({ appId: app.id, unreadSource: DockUnreadSource.Notifications });
    expect(dock.state.apps[0]?.unreadCount).toBe(1);

    runtime = new FakeDockRuntime();
    const restarted: DockManager = createDock();
    await restarted.start();
    expect(restarted.state.apps[0]?.unreadSource).toBe(DockUnreadSource.Notifications);
  });

  it('shows notifications, counts them until the app is looked at, and brings the app forward on a click', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    dock.place(1, app.id, shown);
    dock.place(1, app.id, hidden);
    dock.notify(pageOf(0).contentsId, { id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false });
    expect(notifier.shown.map((notification: DesktopNotification): string => notification.body)).toEqual(['Lunch?']);
    expect(dock.state.apps[0]?.unreadCount).toBe(1);

    notifier.shown[0]?.onClick();
    await Promise.resolve();
    expect(pageOf(0).clickedNotifications).toEqual(['n-1']);
    expect(windows.requests).toEqual([`${app.id}@1`]);

    dock.place(1, app.id, shown);
    expect(dock.state.apps[0]?.unreadCount).toBe(0);
  });

  it('does not notify for a muted app', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    await dock.update({ appId: app.id, isMuted: true });
    dock.notify(pageOf(0).contentsId, { id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false });
    expect(notifier.shown).toEqual([]);
  });

  it('ignores messages from pages that are not docked apps', async (): Promise<void> => {
    await addWhatsApp();
    expect(dock.isDockPage(pageOf(0).contentsId)).toBe(true);
    expect(dock.isDockPage(9999)).toBe(false);
    dock.notify(9999, { id: 'n-1', title: 'Spoof', body: '', isSilent: false });
    expect(notifier.shown).toEqual([]);
  });

  it('shows an app in the window that asks, and moves it to the next window that does', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    dock.place(1, app.id, shown);
    expect(pageOf(0)).toMatchObject({ windowId: 1, visibleAt: shown });
    dock.place(2, app.id, shown);
    expect(pageOf(0)).toMatchObject({ windowId: 2, visibleAt: shown });
    // The first window letting go afterwards does not hide it from the second.
    dock.place(1, app.id, hidden);
    expect(pageOf(0).visibleAt).toEqual(shown);
    dock.place(2, app.id, hidden);
    expect(pageOf(0).visibleAt).toBeUndefined();
  });

  it('hides the app a window showed before when it shows another', async (): Promise<void> => {
    const first: DockAppState = await addWhatsApp();
    const second: DockAppState = await dock.add({
      name: 'Notion',
      homeUrl: 'https://www.notion.so/',
      copyBrowserSignIn: false,
    });
    dock.place(1, first.id, shown);
    dock.place(1, second.id, shown);
    expect(pageOf(0).visibleAt).toBeUndefined();
    expect(pageOf(1).visibleAt).toEqual(shown);
  });

  it('keeps an app running in no window when its window closes', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    dock.place(1, app.id, shown);
    dock.windowClosing(1);
    expect(pageOf(0)).toMatchObject({ windowId: undefined, isClosed: false });
  });

  it('renames an app, changes its identity, and keeps its session', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    const state: DockState = await dock.update({
      appId: app.id,
      name: 'Family',
      userAgent: DockUserAgent.Safari,
      homeUrl: 'https://web.whatsapp.com/home',
    });
    expect(state.apps[0]).toMatchObject({ name: 'Family', userAgent: DockUserAgent.Safari });
    // Docked WhatsApp starts with Chrome's identity, from Orbit's built-in site rules.
    expect(pageOf(0).session.userAgents).toEqual([DockUserAgent.Chrome, DockUserAgent.Safari]);
    expect(pageOf(0).commands).toEqual(['reload']);
    dock.run(app.id, DockAppCommand.Home);
    expect(pageOf(0).loaded.at(-1)).toBe('https://web.whatsapp.com/home');
  });

  it('keeps the site icon, and a chosen one in its place until the site’s is chosen again', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/favicon.png' });
    await Promise.resolve();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(dock.state.apps[0]).toMatchObject({
      iconUrl: 'data:image/png;base64,AQID',
      iconSource: DockIconSource.AppIcon,
    });

    await dock.update({
      appId: app.id,
      iconSource: DockIconSource.Chosen,
      chosenIconUrl: 'data:image/png;base64,BBBB',
    });
    pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/other.png' });
    expect(dock.state.apps[0]).toMatchObject({
      iconUrl: 'data:image/png;base64,BBBB',
      iconSource: DockIconSource.Chosen,
    });

    await dock.update({ appId: app.id, iconSource: DockIconSource.AppIcon });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(pageOf(0).session.fetchedIcons.at(-1)).toBe('https://web.whatsapp.com/other.png');
  });

  it('replaces an icon caught from another site with its own site’s, once a page there shows', async (): Promise<void> => {
    const settle: () => Promise<void> = async (): Promise<void> =>
      new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 0);
      });
    await dock.add({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
      iconUrl: 'https://www.google.com/favicon.ico',
    });
    await settle();
    expect(pageOf(0).session.fetchedIcons).toEqual(['https://www.google.com/favicon.ico']);

    // A sign-in page on another site doesn't count; the app's own page does, once.
    pageOf(0).report({
      url: 'https://accounts.google.com/signin',
      faviconUrl: 'https://accounts.google.com/favicon.ico',
    });
    await settle();
    pageOf(0).session.icon = 'data:image/png;base64,V0hB';
    pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/favicon.png' });
    await settle();
    pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/favicon-unread.png' });
    await settle();

    expect(pageOf(0).session.fetchedIcons).toEqual([
      'https://www.google.com/favicon.ico',
      'https://web.whatsapp.com/favicon.png',
    ]);
    expect(dock.state.apps[0]).toMatchObject({
      iconUrl: 'data:image/png;base64,V0hB',
      iconSource: DockIconSource.AppIcon,
    });
  });

  it('fetches the site icon again when asked, even when none was chosen', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/favicon.png' });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });

    await dock.update({ appId: app.id, iconSource: DockIconSource.AppIcon });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(pageOf(0).session.fetchedIcons).toEqual([
      'https://web.whatsapp.com/favicon.png',
      'https://web.whatsapp.com/favicon.png',
    ]);
  });

  describe('sharper icons', (): void => {
    const favicon: string = 'https://web.whatsapp.com/favicon.ico';
    const manifest: string = 'https://web.whatsapp.com/manifest.json';
    const settle: () => Promise<void> = async (): Promise<void> =>
      new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 0);
      });

    function offerIcons(page: FakeDockPage, url: string = 'https://web.whatsapp.com/'): void {
      page.iconLinks = {
        url,
        links: [
          { rel: 'icon', href: favicon, sizes: '16x16', type: '' },
          { rel: 'manifest', href: manifest, sizes: '', type: '' },
        ],
      };
      page.session.manifests.set(
        manifest,
        JSON.stringify({
          icons: [
            { src: '/icon-192-maskable.png', sizes: '192x192', purpose: 'maskable' },
            { src: '/icon-512.png', sizes: '512x512' },
            { src: '/icon-192.png', sizes: '192x192', purpose: 'any' },
          ],
        }),
      );
      page.session.icons.set('https://web.whatsapp.com/icon-192.png', 'data:image/png;base64,MTky');
    }

    it('takes the manifest’s icon nearest the wanted size over the favicon', async (): Promise<void> => {
      await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(pageOf(0).session.fetchedManifests).toEqual([manifest]);
      expect(pageOf(0).session.fetchedIcons).toEqual(['https://web.whatsapp.com/icon-192.png']);
      expect(dock.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTky',
        iconSource: DockIconSource.AppIcon,
      });
    });

    it('tries the next icon when one fails, and the favicon last', async (): Promise<void> => {
      await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set('https://web.whatsapp.com/icon-192.png', undefined);
      pageOf(0).session.icons.set('https://web.whatsapp.com/icon-512.png', undefined);
      pageOf(0).session.icons.set('https://web.whatsapp.com/icon-192-maskable.png', undefined);
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(pageOf(0).session.fetchedIcons).toEqual([
        'https://web.whatsapp.com/icon-192.png',
        'https://web.whatsapp.com/icon-512.png',
        'https://web.whatsapp.com/icon-192-maskable.png',
        favicon,
      ]);
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,AQID');
    });

    it('keeps to the favicon when the page has left the app’s site or does not answer', async (): Promise<void> => {
      await addWhatsApp();
      offerIcons(pageOf(0), 'https://accounts.google.com/signin');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(pageOf(0).session.fetchedManifests).toEqual([]);
      expect(pageOf(0).session.fetchedIcons).toEqual([favicon]);
    });

    it('upgrades a kept icon on the next launch, once', async (): Promise<void> => {
      await addWhatsApp();
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,AQID');

      runtime = new FakeDockRuntime();
      const restarted: DockManager = createDock();
      await restarted.start();
      offerIcons(pageOf(0));
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      pageOf(0).report({ faviconUrl: 'https://web.whatsapp.com/favicon-unread.ico' });
      await settle();
      expect(pageOf(0).iconLinkReads).toBe(1);
      expect(restarted.state.apps[0]?.iconUrl).toBe('data:image/png;base64,MTky');
      expect(await new DockAppStore(database).list()).toMatchObject([{ iconUrl: 'data:image/png;base64,MTky' }]);
    });

    it('never replaces a chosen icon, and finds the sharp one when the app icon is chosen', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      await dock.update({
        appId: app.id,
        iconSource: DockIconSource.Chosen,
        chosenIconUrl: 'data:image/png;base64,BBBB',
      });
      offerIcons(pageOf(0));
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(pageOf(0).iconLinkReads).toBe(0);
      expect(pageOf(0).session.fetchedIcons).toEqual([]);

      await dock.update({ appId: app.id, iconSource: DockIconSource.AppIcon });
      await settle();
      expect(dock.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTky',
        iconSource: DockIconSource.AppIcon,
      });
    });

    it('takes only the favicon when the favicon is chosen, now and on the next launch', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,MTky');

      await dock.update({ appId: app.id, iconSource: DockIconSource.Favicon });
      await settle();
      expect(dock.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTY=',
        iconSource: DockIconSource.Favicon,
      });

      runtime = new FakeDockRuntime();
      const restarted: DockManager = createDock();
      await restarted.start();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(pageOf(0).iconLinkReads).toBe(0);
      expect(pageOf(0).session.fetchedIcons).toEqual([favicon]);
      expect(restarted.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTY=',
        iconSource: DockIconSource.Favicon,
      });
    });

    it('goes back to the sharp icon at once when the app icon is chosen again', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      await dock.update({ appId: app.id, iconSource: DockIconSource.Favicon });
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,MTY=');

      await dock.update({ appId: app.id, iconSource: DockIconSource.AppIcon });
      await settle();
      expect(dock.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTky',
        iconSource: DockIconSource.AppIcon,
      });
    });

    it('keeps the old icon after a switch until a page on the app’s own site shows', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      pageOf(0).report({ url: 'https://accounts.google.com/signin', faviconUrl: 'https://accounts.google.com/a.ico' });
      await settle();

      await dock.update({ appId: app.id, iconSource: DockIconSource.Favicon });
      await settle();
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,MTky');

      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(dock.state.apps[0]?.iconUrl).toBe('data:image/png;base64,MTY=');
    });

    it('fetches the icon chosen while another was downloading', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      // Chosen before the sharp icon has come.
      await dock.update({ appId: app.id, iconSource: DockIconSource.Favicon });
      await settle();
      expect(dock.state.apps[0]).toMatchObject({
        iconUrl: 'data:image/png;base64,MTY=',
        iconSource: DockIconSource.Favicon,
      });
    });

    it('offers both of the site’s icons for the app’s settings, fetched once', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      const fetched: number = pageOf(0).session.fetchedIcons.length;

      const options: DockIconOptions = await dock.iconOptions(app.id);
      expect(options).toEqual({ appIcon: 'data:image/png;base64,MTky', favicon: 'data:image/png;base64,MTY=' });
      const fetchedForOptions: number = pageOf(0).session.fetchedIcons.length - fetched;
      expect(await dock.iconOptions(app.id)).toEqual(options);
      expect(pageOf(0).session.fetchedIcons.length - fetched).toBe(fetchedForOptions);
    });

    it('offers no app icon when the site has nothing larger than its favicon', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      pageOf(0).iconLinks = {
        url: 'https://web.whatsapp.com/',
        links: [{ rel: 'icon', href: favicon, sizes: '16x16', type: '' }],
      };
      pageOf(0).session.icon = undefined;
      pageOf(0).session.icons.set(favicon, 'data:image/png;base64,MTY=');
      pageOf(0).report({ faviconUrl: favicon });
      await settle();
      expect(await dock.iconOptions(app.id)).toEqual({ favicon: 'data:image/png;base64,MTY=' });
    });

    it('offers nothing while the app shows a page on another site', async (): Promise<void> => {
      const app: DockAppState = await addWhatsApp();
      offerIcons(pageOf(0));
      pageOf(0).report({ url: 'https://accounts.google.com/signin', faviconUrl: 'https://accounts.google.com/a.ico' });
      await settle();
      expect(await dock.iconOptions(app.id)).toEqual({});
    });
  });

  it('reorders apps and keeps the order across a restart', async (): Promise<void> => {
    await addWhatsApp();
    const notion: DockAppState = await dock.add({
      name: 'Notion',
      homeUrl: 'https://www.notion.so/',
      copyBrowserSignIn: false,
    });
    await dock.move({ appId: notion.id, toIndex: 0 });
    runtime = new FakeDockRuntime();
    const restarted: DockManager = createDock();
    await restarted.start();
    expect(restarted.state.apps.map((candidate: DockAppState): string => candidate.name)).toEqual([
      'Notion',
      'WhatsApp',
    ]);
  });

  it('signs an app out by clearing its session and opening its home page', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    pageOf(0).report({ title: '(4) WhatsApp' });
    const state: DockState = await dock.signOut(app.id);
    expect(pageOf(0).session.clears).toBe(1);
    expect(pageOf(0).loaded).toEqual(['https://web.whatsapp.com/', 'https://web.whatsapp.com/']);
    expect(state.apps[0]?.unreadCount).toBe(0);
  });

  it('removes an app, its page and its stored data', async (): Promise<void> => {
    const app: DockAppState = await addWhatsApp();
    dock.place(1, app.id, shown);
    const state: DockState = await dock.remove(app.id);
    expect(state.apps).toEqual([]);
    expect(pageOf(0).isClosed).toBe(true);
    expect(pageOf(0).session.clears).toBe(1);
    expect(runtime.released).toEqual([`persist:dock-${app.id}`]);
    expect(await new DockAppStore(database).list()).toEqual([]);
  });

  it('refuses a request for an app that is not docked', async (): Promise<void> => {
    await addWhatsApp();
    const missing: DockAppId = new DockAppIdSource().take();
    await expect(dock.remove(missing)).rejects.toBeInstanceOf(DockAppNotFoundError);
    expect((): DockState => dock.run(missing, DockAppCommand.Reload)).toThrow(DockAppNotFoundError);
  });

  it('opens the links an app opens in a new window elsewhere', async (): Promise<void> => {
    await addWhatsApp();
    pageOf(0).observer?.openRequested({ url: 'https://example.com/shared', inBackground: false });
    expect(links.opened).toEqual(['https://example.com/shared']);
  });
});
