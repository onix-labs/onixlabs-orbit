import type { BrowserState } from '@shared/browser/browser-state';
import type { CertificateProblem } from '@shared/browser/certificate-problem';
import { InternalPage } from '@shared/browser/internal-page';
import { PageErrorKind } from '@shared/browser/page-error-kind';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import { beforeEach, describe, expect, it } from 'vitest';

import { CertificateGate } from './certificates/certificate-gate';
import { HttpsUpgrades } from './https-first/https-upgrades';
import type { TabHistory } from './tab-history';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import { HstsHosts } from './certificates/hsts-hosts';
import { MemoryZoomLevels } from './memory-zoom-levels';
import type { PageBounds } from '@shared/browser/page-bounds';
import { TabIdSource } from './tab-id-source';
import { TabManager } from './tab-manager';
import { FakePageViewFactory } from './testing/fake-page-view-factory';
import { RecordingHistory } from './testing/recording-history';
import { RecordingSiteIcons } from './testing/recording-site-icons';
import { RecordingTabEvents } from './testing/recording-tab-events';

const home: string = 'https://home.example/';
const bounds: PageBounds = { x: 64, y: 100, width: 800, height: 600, isVisible: true };

describe('TabManager', (): void => {
  let views: FakePageViewFactory;
  let events: RecordingTabEvents;
  let history: RecordingHistory;
  let zoom: MemoryZoomLevels;
  let siteIcons: RecordingSiteIcons;
  let tabs: TabManager;
  let newTabUrl: string | undefined;
  let time: number;
  let upgrades: HttpsUpgrades;

  beforeEach((): void => {
    upgrades = new HttpsUpgrades();
    views = new FakePageViewFactory();
    events = new RecordingTabEvents();
    history = new RecordingHistory();
    zoom = new MemoryZoomLevels();
    siteIcons = new RecordingSiteIcons();
    newTabUrl = undefined;
    time = 0;
    tabs = new TabManager({
      views,
      ids: new TabIdSource(),
      homePage: (): string => home,
      newTabUrl: (): string | undefined => newTabUrl,
      searchUrl: (): string => 'https://search.example/?q=%s',
      events,
      history,
      zoom,
      siteIcons,
      isPrivate: false,
      certificates: new CertificateGate(new HstsHosts()),
      upgrades,
      now: (): number => time,
      searchShortcuts: (): ReadonlyArray<SearchShortcut> => [
        { keyword: 'w', name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
      ],
    });
  });

  function ids(): ReadonlyArray<TabId> {
    return tabs.state.tabs.map((tab: TabState): TabId => tab.id);
  }

  function urls(): ReadonlyArray<string> {
    return tabs.state.tabs.map((tab: TabState): string => tab.url);
  }

  function id(index: number): TabId {
    const found: TabId | undefined = ids()[index];
    if (found === undefined) {
      throw new Error(`No tab ${String(index)}.`);
    }
    return found;
  }

  describe('opening and closing', (): void => {
    it('opens the home page when a window first asks for its tabs', (): void => {
      const state: BrowserState = tabs.ensureTab();
      expect(state.tabs).toHaveLength(1);
      expect(views.at(0).loaded).toEqual([home]);
      expect(state.activeTabId).toBe(state.tabs[0]?.id);
      expect(state.isPrivate).toBe(false);
      expect(state.lock).toEqual(unlockedWindow);
    });

    it('opens the new tab page for a new tab without an address', (): void => {
      tabs.ensureTab();
      const state: BrowserState = tabs.newTab(undefined);
      expect(state.tabs[1]).toMatchObject({
        internalPage: InternalPage.NewTab,
        url: 'orbit://new-tab',
        title: 'New Tab',
      });
      expect(views.at(1).loaded).toEqual([]);
    });

    it('opens the home page in a new tab when the user chose it for new tabs', (): void => {
      tabs.ensureTab();
      newTabUrl = 'https://start.example/';
      const state: BrowserState = tabs.newTab(undefined);
      expect(state.tabs[1]).toMatchObject({ internalPage: undefined, url: 'https://start.example/' });
      expect(views.at(1).loaded).toEqual(['https://start.example/']);
    });

    it('opens a new tab next to the active one and shows it', (): void => {
      tabs.ensureTab();
      tabs.newTab('example.com');
      tabs.activate(id(0));
      tabs.newTab('another.example');
      expect(urls()).toEqual([home, 'https://another.example/', 'https://example.com/']);
    });

    it('shows the neighbour when the active tab closes', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      const state: BrowserState = tabs.close(id(1));
      expect(views.at(1).isClosed).toBe(true);
      expect(state.activeTabId).toBe(id(0));
    });

    it('keeps a tab whose page holds it up until the user chooses Leave', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      views.at(1).agreesToClose = false;
      tabs.close(id(1));
      expect(tabs.state.tabs).toHaveLength(2);
      expect(views.at(1).isClosed).toBe(false);
      views.at(1).agreeToClose();
      expect(tabs.state.tabs).toHaveLength(1);
      expect(views.at(1).isClosed).toBe(true);
      expect(events.states.at(-1)?.tabs).toHaveLength(1);
    });

    it('says whether a tab closed or its page kept it', async (): Promise<void> => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      views.at(1).agreesToClose = false;
      const kept: Promise<boolean> = tabs.closeConfirmed(id(1));
      views.at(1).stay();
      expect(await kept).toBe(false);
      expect(tabs.state.tabs).toHaveLength(2);
      views.at(1).agreesToClose = true;
      expect(await tabs.closeConfirmed(id(1))).toBe(true);
      expect(tabs.state.tabs).toHaveLength(1);
    });

    it('opens the new tab page when the last tab closes', (): void => {
      tabs.ensureTab();
      const state: BrowserState = tabs.close(id(0));
      expect(state.tabs).toHaveLength(1);
      expect(state.tabs[0]?.internalPage).toBe(InternalPage.NewTab);
    });

    it('reopens closed tabs, most recent first, where they were', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.close(id(1));
      tabs.close(id(1));
      expect(tabs.state.canReopenClosedTab).toBe(true);
      tabs.reopenClosed();
      expect(urls()).toEqual([home, 'https://c.example/']);
      tabs.reopenClosed();
      expect(urls()).toEqual([home, 'https://b.example/', 'https://c.example/']);
      expect(tabs.state.canReopenClosedTab).toBe(false);
    });

    it('opens a link a page sends in a new tab', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.openRequested({ url: 'https://linked.example/', inBackground: false });
      expect(tabs.state.tabs).toHaveLength(2);
      expect(views.at(1).loaded).toEqual(['https://linked.example/']);
      expect(tabs.state.activeTabId).toBe(id(1));
    });

    it('leaves the current tab showing for a link opened in the background', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.openRequested({ url: 'https://linked.example/', inBackground: true });
      expect(tabs.state.activeTabId).toBe(id(0));
    });

    it('refuses to open anything but a web address', (): void => {
      tabs.ensureTab();
      expect(tabs.openUrl('file:///etc/passwd', false)).toBeUndefined();
      expect(tabs.state.tabs).toHaveLength(1);
    });

    it('duplicates a tab', (): void => {
      tabs.ensureTab();
      tabs.duplicate(id(0));
      expect(urls()).toEqual([home, home]);
    });

    it('closes the other tabs but keeps the pinned ones', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.setPinned(id(0), true);
      tabs.closeOthers(id(2));
      expect(urls()).toEqual([home, 'https://c.example/']);
    });

    it('closes the tabs to the right, showing the tab whose menu it was', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.newTab('d.example');
      tabs.closeToRight(id(1));
      expect(urls()).toEqual([home, 'https://b.example/']);
      expect(tabs.state.activeTabId).toBe(id(1));
    });

    it('keeps the tab showing when it is not to the right', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.activate(id(0));
      tabs.closeToRight(id(1));
      expect(urls()).toEqual([home, 'https://b.example/']);
      expect(tabs.state.activeTabId).toBe(id(0));
    });

    it('opens the source of a web page, and nothing else', (): void => {
      tabs.ensureTab();
      expect(tabs.openUrl('view-source:https://a.example/', false)).toBeDefined();
      expect(tabs.openUrl('view-source:file:///etc/hosts', false)).toBeUndefined();
      expect(history.visits).toEqual([]);
    });
  });

  describe('order', (): void => {
    it('keeps pinned tabs first', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.setPinned(id(2), true);
      expect(urls()).toEqual(['https://c.example/', home, 'https://b.example/']);
      expect(tabs.state.tabs[0]?.isPinned).toBe(true);
    });

    it('moves a tab, within its group', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.move(id(2), 0);
      expect(urls()).toEqual(['https://c.example/', home, 'https://b.example/']);
      tabs.setPinned(id(2), true);
      tabs.move(id(0), 2);
      expect(urls()[0]).toBe('https://b.example/');
    });

    it('shows tabs by their place, 9 being the last', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.newTab('c.example');
      tabs.activateAt(1);
      expect(tabs.state.activeTabId).toBe(id(0));
      tabs.activateAt(9);
      expect(tabs.state.activeTabId).toBe(id(2));
      tabs.activateNeighbour(1);
      expect(tabs.state.activeTabId).toBe(id(0));
    });

    it('neither closes nor moves tabs while they are locked', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      tabs.setLock({ ...unlockedWindow, lockTabs: true });
      tabs.close(id(0));
      tabs.move(id(1), 0);
      expect(urls()).toEqual([home, 'https://b.example/']);
    });
  });

  describe('pages', (): void => {
    it('passes on the link under the pointer in the tab showing only, and clears it on a switch', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      views.at(1).observer?.targetUrlChanged('https://b.example/next');
      views.at(0).observer?.targetUrlChanged('https://home.example/other');
      tabs.activate(id(0));
      // Opening the second tab switched to it, which clears too.
      expect(events.targetUrls).toEqual(['', 'https://b.example/next', '']);
    });

    it('draws only the active page, at the reported bounds', (): void => {
      tabs.ensureTab();
      tabs.setBounds(bounds);
      tabs.newTab('b.example');
      expect(views.at(0).visibleAt).toBeUndefined();
      expect(views.at(1).visibleAt).toEqual(bounds);
    });

    it('hides the page when the browser is not showing', (): void => {
      tabs.ensureTab();
      tabs.setBounds(bounds);
      tabs.setBounds({ ...bounds, isVisible: false });
      expect(views.at(0).visibleAt).toBeUndefined();
    });

    it('hides the page while Orbit draws one of its own pages', (): void => {
      tabs.ensureTab();
      tabs.setBounds(bounds);
      tabs.navigate(id(0), 'orbit://history');
      expect(views.at(0).visibleAt).toBeUndefined();
      expect(tabs.state.tabs[0]?.internalPage).toBe(InternalPage.History);
      tabs.navigate(id(0), 'example.com');
      expect(views.at(0).visibleAt).toEqual(bounds);
      expect(tabs.state.tabs[0]?.internalPage).toBeUndefined();
    });

    it('switches to the tab already showing one of Orbit’s pages', (): void => {
      tabs.ensureTab();
      tabs.showInternal(InternalPage.Bookmarks);
      tabs.activate(id(0));
      tabs.showInternal(InternalPage.Bookmarks);
      expect(tabs.state.tabs).toHaveLength(2);
      expect(tabs.state.activeTabId).toBe(id(1));
    });

    it('searches for words typed in the address bar', (): void => {
      tabs.ensureTab();
      tabs.navigate(id(0), 'orbit browser');
      expect(views.at(0).loaded.at(-1)).toBe('https://search.example/?q=orbit%20browser');
    });

    it('passes navigation commands to the page', (): void => {
      tabs.ensureTab();
      tabs.run(id(0), TabCommand.Back);
      tabs.run(id(0), TabCommand.ReloadIgnoringCache);
      expect(views.at(0).commands).toEqual(['back', 'reload-ignoring-cache']);
    });

    it('passes on the icon a page shows, for bookmarks', (): void => {
      tabs.ensureTab();
      views.at(0).report({ url: 'https://home.example/welcome', faviconUrl: 'https://home.example/icon.png' });
      expect(siteIcons.seenIcons).toEqual(['https://home.example/welcome https://home.example/icon.png']);
    });

    it('reports what the page says about itself', (): void => {
      tabs.ensureTab();
      views.at(0).report({ url: 'https://home.example/welcome', title: 'Welcome', canGoBack: true, isAudible: true });
      expect(events.states.at(-1)?.tabs[0]).toMatchObject({ title: 'Welcome', canGoBack: true, isAudible: true });
    });

    it('opens a link from another app once the window has its tabs, in place of the home page', (): void => {
      tabs.openWhenReady('https://link.example/');
      tabs.openWhenReady('file:///etc/passwd');
      expect(views.views).toHaveLength(0);
      tabs.ensureTab();
      expect(urls()).toEqual(['https://link.example/']);
      tabs.openWhenReady('https://second.example/');
      expect(urls()).toEqual(['https://link.example/', 'https://second.example/']);
      expect(tabs.activeTab?.url).toBe('https://second.example/');
    });

    it('opens a page from the Mac’s disk only as a file the user opened, never as any other link', (): void => {
      tabs.ensureTab();
      expect(tabs.openUrl('file:///Users/me/page.html', false)).toBeUndefined();
      tabs.openWhenReady('file:///Users/me/page.html');
      tabs.openWhenReady('file:///etc/passwd');
      expect(urls()).toEqual(['https://home.example/', 'file:///Users/me/page.html']);
      expect(tabs.activeTab?.url).toBe('file:///Users/me/page.html');
    });

    it('never keeps a page from the Mac’s disk for the next start', (): void => {
      tabs.openWhenReady('file:///Users/ada/page.html');
      tabs.ensureTab();
      tabs.openUrl('https://after.example/', false);

      expect(tabs.snapshot()).toEqual({
        tabs: [{ url: 'https://after.example/', title: 'https://after.example/', isPinned: false }],
        activeIndex: 0,
      });
    });

    describe('sleeping tabs', (): void => {
      const history: TabHistory = {
        entries: [
          { url: 'https://a.example/', title: 'A' },
          { url: 'https://b.example/', title: 'B' },
        ],
        index: 1,
      };

      it('puts a tab not looked at to sleep, and wakes it with its history when shown', (): void => {
        tabs.ensureTab();
        views.at(0).keptHistory = history;
        tabs.newTab('b.example');
        time = 60_000;
        expect(tabs.sleepIdle(30_000)).toBe(1);
        expect(views.at(0).isClosed).toBe(true);
        expect(views.views).toHaveLength(3);
        expect(views.at(2).loaded).toEqual([]);
        tabs.activate(id(0));
        expect(views.at(2).restored).toEqual([history]);
        expect(tabs.state.tabs[0]?.url).toBe(home);
      });

      it('leaves the tab showing, pinned tabs, sound, typed text and devices alone', (): void => {
        tabs.ensureTab();
        tabs.newTab('pinned.example');
        tabs.setPinned(id(1), true);
        tabs.newTab('sound.example');
        views.at(2).report({ url: 'https://sound.example/', isAudible: true });
        tabs.newTab('typed.example');
        tabs.pageBusy(views.at(3).contentsId);
        tabs.newTab('showing.example');
        time = 60_000;
        // Only the home page's tab sleeps.
        expect(tabs.sleepIdle(30_000)).toBe(1);
        expect(views.at(0).isClosed).toBe(true);
        expect([1, 2, 3, 4].map((index: number): boolean => views.at(index).isClosed)).toEqual([
          false,
          false,
          false,
          false,
        ]);
      });

      it('lets a tab rest until it has gone unseen long enough', (): void => {
        tabs.ensureTab();
        tabs.newTab('b.example');
        time = 10_000;
        expect(tabs.sleepIdle(30_000)).toBe(0);
      });
    });

    it('reopens a closed tab with its back and forward list, and keeps that list in the session', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      const history: TabHistory = { entries: [{ url: 'https://b.example/', title: 'B' }], index: 0 };
      views.at(1).keptHistory = history;
      expect(tabs.snapshot().tabs[1]?.history).toEqual(history);
      tabs.close(id(1));
      tabs.reopenClosed();
      expect(views.at(2).restored).toEqual([history]);
    });

    it('keeps the address it is loading while the page has none yet', (): void => {
      tabs.ensureTab();
      views.at(0).report({ url: '', title: '', isLoading: true });
      expect(tabs.state.tabs[0]?.url).toBe(home);
    });

    it('mutes a tab', (): void => {
      tabs.ensureTab();
      tabs.run(id(0), TabCommand.Mute);
      expect(views.at(0).isMuted).toBe(true);
      expect(tabs.state.tabs[0]?.isMuted).toBe(true);
    });

    it('finds in the page and passes on the matches', (): void => {
      tabs.ensureTab();
      tabs.find(id(0), 'orbit', true, false);
      views.at(0).observer?.found({ activeMatch: 1, matches: 3 });
      expect(views.at(0).commands).toEqual(['find:orbit:forward:new']);
      expect(events.findResults).toEqual([{ tabId: id(0), activeMatch: 1, matches: 3 }]);
    });
  });

  describe('errors', (): void => {
    it('shows why a page failed in its place, and tries again on reload', (): void => {
      tabs.ensureTab();
      tabs.setBounds(bounds);
      views
        .at(0)
        .observer?.loadFailed({ code: -105, description: 'ERR_NAME_NOT_RESOLVED', url: 'https://nowhere.example/' });
      expect(tabs.state.tabs[0]?.error).toMatchObject({
        kind: PageErrorKind.NotFound,
        url: 'https://nowhere.example/',
      });
      expect(views.at(0).visibleAt).toBeUndefined();
      tabs.run(id(0), TabCommand.Reload);
      expect(views.at(0).loaded.at(-1)).toBe('https://nowhere.example/');
      expect(tabs.state.tabs[0]?.error).toBeUndefined();
      expect(views.at(0).visibleAt).toEqual(bounds);
    });

    it('carries on past a certificate only where its error page offered it', (): void => {
      tabs.ensureTab();
      const problem: CertificateProblem = {
        error: 'net::ERR_CERT_AUTHORITY_INVALID',
        subject: 'router.home',
        issuer: 'router.home',
        validFrom: 0,
        validUntil: 1,
        fingerprint: 'sha256/AAAA',
        canProceed: false,
      };
      views.at(0).observer?.loadFailed({
        code: -202,
        description: 'ERR_CERT_AUTHORITY_INVALID',
        url: 'https://router.home/',
        certificate: problem,
      });
      tabs.proceedPastCertificate(id(0));
      expect(views.at(0).loaded).toEqual([home]);

      views.at(0).observer?.loadFailed({
        code: -202,
        description: 'ERR_CERT_AUTHORITY_INVALID',
        url: 'https://router.home/',
        certificate: { ...problem, canProceed: true },
      });
      tabs.proceedPastCertificate(id(0));
      expect(views.at(0).loaded).toEqual([home, 'https://router.home/']);
      expect(tabs.state.tabs[0]?.error).toBeUndefined();
    });

    it('says when a plain page’s secure try failed, and carries on over http only when asked', (): void => {
      tabs.ensureTab();
      const secure: string | undefined = upgrades.upgrade('http://old.example/page');
      expect(secure).toBe('https://old.example/page');
      views.at(0).observer?.loadFailed({ code: -102, description: 'ERR_CONNECTION_REFUSED', url: secure ?? '' });
      expect(tabs.state.tabs[0]?.error).toMatchObject({
        kind: PageErrorKind.NotSecure,
        url: 'http://old.example/page',
      });
      expect(tabs.state.tabs[0]?.url).toBe('http://old.example/page');
      tabs.proceedPastCertificate(id(0));
      expect(views.at(0).loaded.at(-1)).toBe('http://old.example/page');
      expect(upgrades.upgrade('http://old.example/other')).toBeUndefined();
    });

    it('fails an ordinary secure page as itself, never offering plain http', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.loadFailed({
        code: -102,
        description: 'ERR_CONNECTION_REFUSED',
        url: 'https://bank.example/',
      });
      expect(tabs.state.tabs[0]?.error?.kind).toBe(PageErrorKind.Unreachable);
      tabs.proceedPastCertificate(id(0));
      expect(views.at(0).loaded).toEqual([home]);
      expect(upgrades.upgrade('http://bank.example/')).toBe('https://bank.example/');
    });

    it('counts what was blocked on a page, and starts again on the next', (): void => {
      tabs.ensureTab();
      tabs.pageBlocked(views.at(0).contentsId, '');
      tabs.pageBlocked(views.at(0).contentsId, '');
      tabs.pageBlocked(4242, '');
      expect(tabs.state.tabs[0]?.blockedCount).toBe(2);
      views.at(0).observer?.navigationStarted('https://next.example/');
      expect(tabs.state.tabs[0]?.blockedCount).toBe(0);
      tabs.dispose();
    });

    it('doesn’t count for a page what the one before it sent while it loaded', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.navigationStarted('https://next.example/');
      views.at(0).arriving = 'https://next.example/';
      tabs.pageBlocked(views.at(0).contentsId, 'https://left.example/');
      expect(tabs.state.tabs[0]?.blockedCount).toBe(0);
      views.at(0).arriving = undefined;
      views.at(0).observer?.navigated('https://next.example/');
      tabs.pageBlocked(views.at(0).contentsId, 'https://next.example/');
      expect(tabs.state.tabs[0]?.blockedCount).toBe(1);
      tabs.dispose();
    });

    it('counts what a page asks for before the tab hears it has arrived', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.navigationStarted('https://next.example/');
      views.at(0).arriving = 'https://next.example/';
      // The new page's first request can overtake the news that it is in place.
      tabs.pageBlocked(views.at(0).contentsId, 'https://next.example/');
      views.at(0).arriving = undefined;
      views.at(0).observer?.navigated('https://next.example/');
      expect(tabs.state.tabs[0]?.blockedCount).toBe(1);
      tabs.dispose();
    });

    it('hands a tab, its running page and all, to another window', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      const moving: TabId = id(1);
      const otherViews: FakePageViewFactory = new FakePageViewFactory();
      const other: TabManager = new TabManager({
        views: otherViews,
        ids: new TabIdSource(),
        homePage: (): string => home,
        newTabUrl: (): string | undefined => undefined,
        searchUrl: (): string => 'https://search.example/?q=%s',
        events: new RecordingTabEvents(),
        history: new RecordingHistory(),
        zoom: new MemoryZoomLevels(),
        siteIcons: new RecordingSiteIcons(),
        isPrivate: false,
        certificates: new CertificateGate(new HstsHosts()),
        upgrades: new HttpsUpgrades(),
        now: (): number => time,
        searchShortcuts: (): ReadonlyArray<SearchShortcut> => [],
      });
      other.ensureTab();

      const entry: ReturnType<TabManager['detach']> = tabs.detach(moving);
      expect(urls()).toEqual([home]);
      expect(tabs.state.activeTabId).toBe(id(0));
      expect(views.released).toEqual([views.at(1)]);
      if (entry === undefined) {
        throw new Error('The tab did not leave.');
      }
      other.adopt(entry, 0);
      expect(other.state.tabs.map((tab: TabState): TabId => tab.id)[0]).toBe(moving);
      expect(other.state.activeTabId).toBe(moving);
      expect(otherViews.adopted).toEqual([views.at(1)]);
      // Not reloaded: the page that was running is the one now shown.
      expect(views.at(1).loaded).toEqual(['https://b.example/']);
      // What the page reports now reaches its new window only.
      views.at(1).observer?.changed({
        url: 'https://b.example/next',
        title: 'Next',
        faviconUrl: undefined,
        isLoading: false,
        canGoBack: true,
        canGoForward: false,
        isAudible: true,
      });
      expect(other.tab(moving)?.title).toBe('Next');
      expect(tabs.tab(moving)).toBeUndefined();
      expect(tabs.detach(moving)).toBeUndefined();
    });

    it('offers reader view while the page looks like an article, until the next page', (): void => {
      tabs.ensureTab();
      tabs.pageReaderable(views.at(0).contentsId, true);
      tabs.pageReaderable(4242, true);
      expect(tabs.state.tabs[0]?.isReaderable).toBe(true);
      views.at(0).observer?.navigationStarted('https://next.example/');
      expect(tabs.state.tabs[0]?.isReaderable).toBe(false);
    });

    it('says how to leave full screen only for the tab showing', (): void => {
      tabs.ensureTab();
      tabs.newTab('b.example');
      views.at(0).observer?.fullScreenChanged(true);
      expect(events.fullScreens).toBe(0);
      views.at(1).observer?.fullScreenChanged(true);
      views.at(1).observer?.fullScreenChanged(false);
      expect(events.fullScreens).toBe(1);
    });

    it('shows a crashed page in its place, and reloads it', (): void => {
      tabs.ensureTab();
      tabs.setBounds(bounds);
      views.at(0).observer?.crashed('crashed');
      expect(tabs.state.tabs[0]?.error).toMatchObject({ kind: PageErrorKind.Crashed, url: home });
      expect(views.at(0).visibleAt).toBeUndefined();
      tabs.run(id(0), TabCommand.Reload);
      expect(views.at(0).loaded.at(-1)).toBe(home);
      expect(tabs.state.tabs[0]?.error).toBeUndefined();
    });

    it('ignores a load replaced by another', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.loadFailed({ code: -3, description: 'ERR_ABORTED', url: home });
      expect(tabs.state.tabs[0]?.error).toBeUndefined();
    });

    it('clears the error when the page goes somewhere else', (): void => {
      tabs.ensureTab();
      views.at(0).observer?.loadFailed({ code: -202, description: 'ERR_CERT_AUTHORITY_INVALID', url: home });
      expect(tabs.state.tabs[0]?.error?.kind).toBe(PageErrorKind.Certificate);
      views.at(0).observer?.navigationStarted('https://other.example/');
      expect(tabs.state.tabs[0]?.error).toBeUndefined();
    });
  });

  describe('history', (): void => {
    it('keeps a page left before it finished loading, with the title it had by then', (): void => {
      tabs.ensureTab();
      const slow: string = 'https://slow.example/';
      const next: string = 'https://next.example/';
      views.at(0).observer?.navigationStarted(slow);
      views.at(0).report({ url: slow, title: '', isLoading: true });
      expect(history.visits).toEqual([]);
      views.at(0).observer?.navigated(slow);
      views.at(0).report({ url: slow, title: 'Slow', isLoading: true });
      views.at(0).observer?.navigationStarted(next);
      views.at(0).observer?.navigated(next);
      views.at(0).observer?.navigated(next);
      expect(history.visits).toEqual([`${slow} ${slow}`, `${next} ${next}`]);
      expect(history.titles).toEqual([`${slow} Slow`]);
    });

    it('keeps nothing of an address that never arrives', (): void => {
      tabs.ensureTab();
      const lost: string = 'https://lost.example/';
      views.at(0).observer?.navigationStarted(lost);
      views.at(0).report({ url: lost, title: '', isLoading: true });
      views.at(0).observer?.loadFailed({ code: -105, description: 'ERR_NAME_NOT_RESOLVED', url: lost });
      views.at(0).report({ url: lost, title: '' });
      expect(history.visits).toEqual([]);
    });

    it('records each visit once, and its title when it arrives', (): void => {
      tabs.ensureTab();
      views.at(0).report({ url: home, title: home, isLoading: true });
      views.at(0).report({ url: home, title: home });
      views.at(0).report({ url: home, title: 'Home' });
      expect(history.visits).toEqual([`${home} ${home}`]);
      expect(history.titles).toEqual([`${home} Home`]);
    });
  });

  describe('zoom', (): void => {
    it('remembers the zoom of a site and applies it to its other tabs', (): void => {
      tabs.ensureTab();
      tabs.newTab('home.example/other');
      tabs.run(id(1), TabCommand.ZoomIn);
      expect(zoom.factorFor('home.example')).toBe(1.1);
      expect(views.at(0).zoomFactor).toBe(1.1);
      tabs.newTab('home.example/third');
      expect(tabs.state.tabs.find((tab: TabState): boolean => tab.id === id(2))?.zoomFactor).toBe(1.1);
      views.at(2).observer?.navigated('https://home.example/third');
      expect(views.at(2).zoomFactor).toBe(1.1);
      tabs.run(id(2), TabCommand.ZoomReset);
      expect(zoom.factorFor('home.example')).toBeUndefined();
    });

    it('zooms a page for its site only once it shows the site, never the site being left', (): void => {
      zoom.set('zoomed.example', 1.25);
      tabs.ensureTab();
      views.at(0).observer?.navigated(home);
      expect(views.at(0).zoomFactor).toBe(1);
      tabs.navigate(id(0), 'https://zoomed.example/');
      views.at(0).observer?.navigationStarted('https://zoomed.example/');
      // Still showing the home page: zooming now would zoom the home page's site.
      expect(views.at(0).zoomFactor).toBe(1);
      views.at(0).observer?.navigated('https://zoomed.example/');
      expect(views.at(0).zoomFactor).toBe(1.25);
    });
  });

  describe('sessions', (): void => {
    it('restores the last session, loading only the tab that was showing', (): void => {
      tabs.restoreOnStart({
        tabs: [
          { url: 'https://a.example/', title: 'A', isPinned: false },
          { url: 'https://b.example/', title: 'B', isPinned: true },
          { url: 'orbit://history', title: 'History', isPinned: false },
        ],
        activeIndex: 0,
      });
      const state: BrowserState = tabs.ensureTab();
      expect(state.tabs.map((tab: TabState): string => tab.title)).toEqual(['B', 'A', 'History']);
      expect(state.tabs[2]?.internalPage).toBe(InternalPage.History);
      expect(views.at(0).loaded).toEqual(['https://a.example/']);
      expect(views.at(1).loaded).toEqual([]);
      tabs.activate(id(0));
      expect(views.at(1).loaded).toEqual(['https://b.example/']);
    });

    it('keeps a snapshot of the tabs, including those not loaded yet', (): void => {
      tabs.restoreOnStart({
        tabs: [
          { url: 'https://a.example/', title: 'A', isPinned: false },
          { url: 'https://b.example/', title: 'B', isPinned: false },
        ],
        activeIndex: 1,
      });
      tabs.ensureTab();
      expect(tabs.snapshot()).toEqual({
        tabs: [
          { url: 'https://a.example/', title: 'A', isPinned: false },
          { url: 'https://b.example/', title: 'B', isPinned: false },
        ],
        activeIndex: 1,
      });
    });
  });
});
