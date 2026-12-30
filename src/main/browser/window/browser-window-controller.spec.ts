import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import type { PageBounds } from '@shared/browser/page-bounds';
import { SearchEngine } from '@shared/browser/search-engine';
import type { SearchSettings } from '@shared/browser/search-settings';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { PermissionDecision } from '@shared/browser/permission-decision';
import { ShellCommand } from '@shared/browser/shell-command';
import { SitePermission } from '@shared/browser/site-permission';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { DialogRequest } from '@shared/popups/dialog-request';
import type { DialogResult } from '@shared/popups/dialog-result';
import type { MenuEntry } from '@shared/popups/menu-entry';
import type { NoticeRequest } from '@shared/popups/notice-request';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import type { PopupPlacement } from '@shared/popups/popup-placement';
import type { Suggestion } from '@shared/popups/suggestion';
import { beforeEach, describe, expect, it } from 'vitest';

import { PopupHost } from '../../popups/popup-host';
import { PopupParent } from '../../popups/popup-parent';
import type { PopupSurface } from '../../popups/popup-surface';
import { PopupSurfaceFactory } from '../../popups/popup-surface-factory';
import type { ScreenPoint } from '../../popups/screen-point';
import type { ScreenRectangle } from '../../popups/screen-rectangle';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { HistoryStore } from '../history/history-store';
import { AppCommand } from '../menus/app-command';
import { MemoryZoomLevels } from '../memory-zoom-levels';
import type { PageContextMenuRequest } from '../page-context-menu-request';
import type { ScreenSource } from '../permissions/screen-source';
import type { WindowPlacement } from '../session/window-placement';
import { browserMigrations } from '../storage/browser-migrations';
import { SearchSuggestionSource } from '../suggestions/search-suggestion-source';
import { SuggestionService } from '../suggestions/suggestion-service';
import { TabIdSource } from '../tab-id-source';
import { TabManager } from '../tab-manager';
import { FakePageViewFactory } from '../testing/fake-page-view-factory';
import { RecordingHistory } from '../testing/recording-history';
import { RecordingTabEvents } from '../testing/recording-tab-events';
import { BrowserCommands } from './browser-commands';
import { InternalPage } from '@shared/browser/internal-page';
import { BlockingControls } from '../blocking/blocking-controls';
import { SiteControls } from '../cookies/site-controls';
import { CertificateGate } from '../certificates/certificate-gate';
import { HttpsUpgrades } from '../https-first/https-upgrades';
import { HstsHosts } from '../certificates/hsts-hosts';
import { BrowserWindowController } from './browser-window-controller';
import type { MoveTarget } from './move-target';
import type { PageView } from '../page-view';
import type { PageToSave } from '../actions/page-to-save';
import type { SavedPage } from '../actions/saved-page';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { FieldEdit } from './field-edit';
import type { BrowsingDataChoice } from './browsing-data-choice';
import { ClipboardWriter } from './clipboard-writer';
import { DockedAppPages } from './docked-app-pages';
import { ShellEvents } from './shell-events';
import { WindowShell } from './window-shell';
import { NoSiteIconRecorder } from '../icons/no-site-icon-recorder';

class NoSurfaces extends PopupSurfaceFactory {
  public create(): PopupSurface {
    throw new Error('The scripted host draws nothing.');
  }
}

class StillParent extends PopupParent {
  public contentBounds(): ScreenRectangle {
    return { x: 0, y: 0, width: 1000, height: 800 };
  }

  public workAreaFor(): ScreenRectangle {
    return { x: 0, y: 0, width: 1440, height: 900 };
  }

  public pointer(): ScreenPoint {
    return { x: 0, y: 0 };
  }

  public focus(): void {
    // Nothing to focus.
  }

  public onDisplaced(): void {
    // Never moves.
  }

  public onBlur(): void {
    // Never loses focus.
  }
}

/** A pop-up host that answers from a script instead of drawing. */
class ScriptedPopups extends PopupHost {
  public readonly menus: Array<ReadonlyArray<MenuEntry>> = [];
  public readonly dialogs: Array<DialogRequest> = [];
  public readonly notices: Array<NoticeRequest> = [];
  public readonly noticeAnchors: Array<PopupAnchor> = [];
  public menuAnswer: string | undefined = undefined;
  /** Answers for the next menus in turn, before `menuAnswer`. */
  public readonly menuAnswers: Array<string | undefined> = [];
  public dialogAnswer: DialogResult | undefined = undefined;

  public constructor() {
    super(new NoSurfaces(), new StillParent());
  }

  public override async showMenu(
    _anchor: PopupAnchor,
    _placement: PopupPlacement,
    _label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined> {
    this.menus.push(entries);
    return Promise.resolve(this.menuAnswers.length > 0 ? this.menuAnswers.shift() : this.menuAnswer);
  }

  public override async showMenuAtPointer(
    _label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined> {
    this.menus.push(entries);
    return Promise.resolve(this.menuAnswer);
  }

  public override async showDialog(
    _anchor: PopupAnchor,
    _placement: PopupPlacement,
    request: DialogRequest,
  ): Promise<DialogResult | undefined> {
    this.dialogs.push(request);
    return Promise.resolve(this.dialogAnswer);
  }

  public override async showNotice(
    anchor: PopupAnchor,
    _placement: PopupPlacement,
    request: NoticeRequest,
  ): Promise<string | undefined> {
    this.notices.push(request);
    this.noticeAnchors.push(anchor);
    return Promise.resolve(undefined);
  }

  public override showSuggestions(): void {
    // Not drawn in these tests.
  }

  public readonly statuses: Array<string> = [];

  public override showStatus(anchor: PopupAnchor, text: string): void {
    this.statuses.push(`${String(anchor.x)},${String(anchor.y)} ${text}`);
  }

  public override hideStatus(): void {
    this.statuses.push('hidden');
  }

  public override hideSuggestions(): void {
    // Not drawn in these tests.
  }
}

class FakeDockedPages extends DockedAppPages {
  public shown: PageBounds | undefined = undefined;
  public zoom: number = 1;
  public readonly commands: Array<TabCommand> = [];

  public shownIn(_windowContentsId: number): PageBounds | undefined {
    return this.shown;
  }

  public run(_windowContentsId: number, command: TabCommand): number | undefined {
    if (this.shown === undefined) {
      return undefined;
    }
    this.commands.push(command);
    this.zoom = command === TabCommand.ZoomIn ? 1.1 : this.zoom;
    return this.zoom;
  }
}

class FakeShell extends WindowShell {
  public readonly contentsId: number = 1;
  public isOnTop: boolean = false;
  public isPinned: boolean = false;
  public isClosed: boolean = false;

  public setKeepOnTop(keepOnTop: boolean): void {
    this.isOnTop = keepOnTop;
  }

  public setPinnedInPlace(isPinned: boolean): void {
    this.isPinned = isPinned;
  }

  public placement(): WindowPlacement | undefined {
    return undefined;
  }

  public close(): void {
    this.isClosed = true;
  }

  public broughtToFront: number = 0;

  public bringToFront(): void {
    this.broughtToFront++;
  }

  public readonly edits: Array<FieldEdit> = [];

  public edit(edit: FieldEdit): void {
    this.edits.push(edit);
  }
}

class RecordingShellEvents extends ShellEvents {
  public readonly commands: Array<ShellCommand> = [];
  public readonly composed: Array<string> = [];

  public stateChanged(_state: BrowserState): void {
    // Not needed here.
  }

  public found(_result: FindResult): void {
    // Not needed here.
  }

  public readonly commandTabs: Array<TabId | undefined> = [];

  public command(command: ShellCommand, tabId?: TabId): void {
    this.commands.push(command);
    this.commandTabs.push(tabId);
  }

  public suggestionChosen(_suggestion: Suggestion): void {
    // Not needed here.
  }

  public composeMail(mailto: string): void {
    this.composed.push(mailto);
  }

  public browserShown: number = 0;

  public showBrowser(): void {
    this.browserShown++;
  }
}

class FakeSite extends SiteControls {
  public isBlocking: boolean = true;
  public canChangeExceptions: boolean = true;
  public readonly allowed: Set<string> = new Set<string>();
  public readonly cleared: Array<{ readonly site: string; readonly origins: ReadonlyArray<string> }> = [];
  public cookies: number = 2;
  public readonly counted: Array<string> = [];

  public isBlockingThirdPartyCookies(): boolean {
    return this.isBlocking;
  }

  public allowsThirdPartyCookies(host: string): boolean {
    return this.allowed.has(host);
  }

  public async setAllowsThirdPartyCookies(host: string, isAllowed: boolean): Promise<void> {
    if (isAllowed) {
      this.allowed.add(host);
    } else {
      this.allowed.delete(host);
    }
    await Promise.resolve();
  }

  public async countCookies(site: string): Promise<number> {
    this.counted.push(site);
    return Promise.resolve(this.cookies);
  }

  public async clearSite(site: string, origins: ReadonlyArray<string>): Promise<void> {
    this.cleared.push({ site, origins });
    await Promise.resolve();
  }
}

class FakeBlocking extends BlockingControls {
  public isOn: boolean = true;
  public readonly allowed: Set<string> = new Set<string>();

  public isEnabled(): boolean {
    return this.isOn;
  }

  public isAllowedSite(host: string): boolean {
    return this.allowed.has(host);
  }

  public async setAllowedSite(host: string, isAllowed: boolean): Promise<void> {
    if (isAllowed) {
      this.allowed.add(host);
    } else {
      this.allowed.delete(host);
    }
    await Promise.resolve();
  }
}

function tabIdOf(text: string): TabId {
  if (!isTabId(text)) {
    throw new Error(`${text} is not a tab id.`);
  }
  return text;
}

class RecordingCommands extends BrowserCommands {
  public readonly windows: Array<string> = [];
  public cleared: BrowsingDataChoice | undefined = undefined;
  public readonly kept: Array<string> = [];

  public profiles: ReadonlyArray<BrowserProfile> = [
    { id: defaultProfileId, name: 'Personal', color: ProfileColor.Blue },
  ];

  public openWindow(isPrivate: boolean, profileId: string): void {
    const kind: string = isPrivate ? 'private' : 'ordinary';
    this.windows.push(profileId === defaultProfileId ? kind : `${kind} in ${profileId}`);
  }

  public listProfiles(): ReadonlyArray<BrowserProfile> {
    return this.profiles;
  }

  public openUrlInNewWindow(url: string, isPrivate: boolean): void {
    this.windows.push(`${isPrivate ? 'private' : 'ordinary'} ${url}`);
  }

  public async importBookmarks(): Promise<number> {
    return Promise.resolve(0);
  }

  public async exportBookmarks(): Promise<boolean> {
    return Promise.resolve(false);
  }

  public async clearBrowsingData(choice: BrowsingDataChoice): Promise<void> {
    this.cleared = choice;
    await Promise.resolve();
  }

  public async savePageToNotes(page: PageToSave): Promise<SavedPage> {
    this.kept.push(`note ${page.url}`);
    return Promise.resolve({ title: page.title, hasArticle: true });
  }

  public async saveLinkToNotes(title: string, url: string): Promise<string> {
    this.kept.push(`link ${url}`);
    return Promise.resolve(title);
  }

  public async saveSelectionToNotes(title: string, url: string, selection: string): Promise<string> {
    this.kept.push(`selection ${url} ${selection}`);
    return Promise.resolve(title);
  }

  public async addPageAsTodo(title: string, url: string): Promise<string> {
    this.kept.push(`todo ${url}`);
    return Promise.resolve(title);
  }

  public readonly moves: Array<string> = [];
  public targets: ReadonlyArray<MoveTarget> = [];

  public moveTabToNewWindow(_from: BrowserWindowController, tabId: TabId): boolean {
    this.moves.push(`new window ${tabId}`);
    return true;
  }

  public moveTabToWindow(tabId: TabId, _to: BrowserWindowController, index?: number): boolean {
    this.moves.push(`here ${tabId} at ${String(index)}`);
    return true;
  }

  public moveTabToWindowId(tabId: TabId, windowId: number): boolean {
    this.moves.push(`window ${String(windowId)} ${tabId}`);
    return true;
  }

  public readonly savedPages: Array<string> = [];

  public async savePage(_view: PageView, title: string, isPdf: boolean): Promise<boolean> {
    this.savedPages.push(`${isPdf ? 'pdf' : 'page'} ${title}`);
    return Promise.resolve(true);
  }

  public windowsToMoveTo(): ReadonlyArray<MoveTarget> {
    return this.targets;
  }
}

class RecordingClipboard extends ClipboardWriter {
  public text: string = '';

  public writeText(text: string): void {
    this.text = text;
  }

  public clipboardText: string = '';

  public async readText(): Promise<string> {
    return Promise.resolve(this.clipboardText);
  }
}

class NoPhrases extends SearchSuggestionSource {
  public async suggest(): Promise<ReadonlyArray<string>> {
    return Promise.resolve([]);
  }
}

const plainRequest: PageContextMenuRequest = {
  x: 5,
  y: 5,
  pageUrl: 'https://home.example/',
  linkUrl: '',
  imageUrl: '',
  selectionText: '',
  isEditable: false,
  misspelledWord: '',
  dictionarySuggestions: [],
  canUndo: false,
  canRedo: false,
  canCut: false,
  canCopy: false,
  canPaste: false,
  canSelectAll: false,
  canGoBack: false,
  canGoForward: false,
};

describe('BrowserWindowController', (): void => {
  let views: FakePageViewFactory;
  let popups: ScriptedPopups;
  let shell: FakeShell;
  let events: RecordingShellEvents;
  let commands: RecordingCommands;
  let clipboard: RecordingClipboard;
  let bookmarks: BookmarkStore;
  let tabs: TabManager;
  let controller: BrowserWindowController;
  let dockedPages: FakeDockedPages;
  let blocking: FakeBlocking;
  let site: FakeSite;

  beforeEach(async (): Promise<void> => {
    blocking = new FakeBlocking();
    site = new FakeSite();
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    bookmarks = new BookmarkStore(database, defaultProfileId);
    await bookmarks.load();
    views = new FakePageViewFactory();
    popups = new ScriptedPopups();
    shell = new FakeShell();
    events = new RecordingShellEvents();
    commands = new RecordingCommands();
    clipboard = new RecordingClipboard();
    tabs = new TabManager({
      views,
      ids: new TabIdSource(),
      homePage: (): string => 'https://home.example/',
      newTabUrl: (): string | undefined => undefined,
      searchUrl: (): string => 'https://search.example/?q=%s',
      events: new RecordingTabEvents(),
      history: new RecordingHistory(),
      zoom: new MemoryZoomLevels(),
      siteIcons: new NoSiteIconRecorder(),
      isPrivate: false,
      certificates: new CertificateGate(new HstsHosts()),
      upgrades: new HttpsUpgrades(),
      now: Date.now,
      searchShortcuts: (): ReadonlyArray<never> => [],
    });
    dockedPages = new FakeDockedPages();
    controller = new BrowserWindowController({
      shell,
      dockedPages,
      blocking,
      site,
      tabs,
      popups,
      events,
      bookmarks,
      suggestions: new SuggestionService(
        new HistoryStore(database, defaultProfileId),
        bookmarks,
        new NoPhrases(),
        (): SearchSettings => ({
          engine: SearchEngine.Custom,
          customUrl: 'https://search.example/?q=%s',
          suggestionsEnabled: true,
        }),
      ),
      clipboard,
      commands,
      searchUrl: (): string => 'https://search.example/?q=%s',
      profileId: defaultProfileId,
      isPrivate: false,
      isPackaged: true,
      platform: 'darwin',
    });
    tabs.ensureTab();
  });

  function active(): TabId {
    const id: TabId | undefined = tabs.state.activeTabId;
    if (id === undefined) {
      throw new Error('No active tab.');
    }
    return id;
  }

  describe('the address bar', (): void => {
    it('pastes and goes to what the clipboard holds, in the tab showing', async (): Promise<void> => {
      clipboard.clipboardText = '  example.com  ';
      popups.menuAnswer = 'paste-and-go';
      await controller.showAddressMenu(false);
      expect(views.at(0).loaded.at(-1)).toBe('https://example.com/');
    });

    it('offers only what makes sense, and edits the field as chosen', async (): Promise<void> => {
      popups.menuAnswer = 'copy';
      await controller.showAddressMenu(false);
      const menu: ReadonlyArray<MenuEntry> = popups.menus[0] ?? [];
      const disabled: ReadonlyArray<string> = menu
        .filter((entry: MenuEntry): boolean => entry.disabled === true)
        .map((entry: MenuEntry): string => entry.label);
      expect(disabled).toEqual(['Cut', 'Copy', 'Paste', 'Paste and Go']);
      expect(shell.edits).toEqual([FieldEdit.Copy]);
    });

    it('offers to switch to a suggested page already open in another tab', async (): Promise<void> => {
      await bookmarks.add({ title: 'Open docs', url: 'https://docs.example/' });
      tabs.newTab('https://docs.example/');
      const first: TabId | undefined = tabs.state.tabs[0]?.id;
      if (first !== undefined) {
        tabs.activate(first);
      }
      const suggested: ReadonlyArray<Suggestion> = await controller.suggest(
        'open docs',
        { x: 0, y: 0, width: 0, height: 0 },
        -1,
      );
      expect(
        suggested.find((suggestion: Suggestion): boolean => suggestion.url === 'https://docs.example/'),
      ).toMatchObject({
        kind: SuggestionKind.Tab,
        tabId: tabs.state.tabs[1]?.id,
      });
    });
  });

  describe('the shield', (): void => {
    const anchor: PopupAnchor = { x: 1, y: 1, width: 1, height: 1 };

    it('says how many ads and trackers were blocked, and turns blocking off for the site', async (): Promise<void> => {
      for (let index: number = 0; index < 3; index++) {
        tabs.pageBlocked(views.at(0).contentsId, '');
      }
      popups.menuAnswer = 'toggle-blocking';
      await controller.showBlockingMenu(anchor);
      expect(popups.menus[0]?.map((entry: MenuEntry): string => entry.label)).toEqual([
        '3 ads and trackers blocked on this page',
        'Turn Off Blocking on home.example',
      ]);
      expect(blocking.allowed.has('home.example')).toBe(true);
      expect(views.at(0).commands).toContain('reload');
    });

    it('turns blocking back on for a site it was off for', async (): Promise<void> => {
      blocking.allowed.add('home.example');
      popups.menuAnswer = 'toggle-blocking';
      await controller.showBlockingMenu(anchor);
      expect(popups.menus[0]?.[0]?.label).toBe('Blocking is off on home.example');
      expect(blocking.allowed.has('home.example')).toBe(false);
    });

    it('says when blocking is off in Settings, and offers nothing to change', async (): Promise<void> => {
      blocking.isOn = false;
      await controller.showBlockingMenu(anchor);
      expect(popups.menus[0]?.map((entry: MenuEntry): string => entry.label)).toEqual([
        'Ad and tracker blocking is off in Settings',
      ]);
    });
  });

  describe('the padlock', (): void => {
    const anchor: PopupAnchor = { x: 1, y: 1, width: 1, height: 1 };

    it('says whether the connection is secure and how many cookies the site keeps', async (): Promise<void> => {
      tabs.navigate(active(), 'http://www.news.example.co.uk/story');
      await controller.showSiteMenu(anchor);
      expect(site.counted).toEqual(['example.co.uk']);
      expect(popups.menus[0]?.map((entry: MenuEntry): string => entry.label)).toEqual([
        'Connection is not secure',
        '2 cookies from example.co.uk',
        'Allow Cookies from Other Sites on www.news.example.co.uk',
        'Clear Cookies and Site Data for example.co.uk…',
        'Site Permissions',
      ]);
    });

    it('lets other sites’ cookies through on the site, and reloads it', async (): Promise<void> => {
      popups.menuAnswer = 'toggle-third-party-cookies';
      await controller.showSiteMenu(anchor);
      expect(site.allowed.has('home.example')).toBe(true);
      expect(views.at(0).commands).toContain('reload');
    });

    it('offers no exception in a private window, or while other sites’ cookies are allowed', async (): Promise<void> => {
      site.canChangeExceptions = false;
      await controller.showSiteMenu(anchor);
      site.canChangeExceptions = true;
      site.isBlocking = false;
      await controller.showSiteMenu(anchor);
      for (const menu of popups.menus) {
        expect(menu.map((entry: MenuEntry): string => entry.label)).not.toContain(
          'Allow Cookies from Other Sites on home.example',
        );
      }
    });

    it('clears the site’s data only once the user confirms, then reloads', async (): Promise<void> => {
      popups.menuAnswer = 'clear-site-data';
      popups.dialogAnswer = { buttonId: 'cancel', values: {} };
      await controller.showSiteMenu(anchor);
      expect(site.cleared).toEqual([]);
      popups.dialogAnswer = { buttonId: 'clear', values: {} };
      await controller.showSiteMenu(anchor);
      expect(site.cleared).toEqual([{ site: 'home.example', origins: ['https://home.example'] }]);
      expect(views.at(0).commands).toContain('reload');
    });

    it('shows nothing for Orbit’s own pages', async (): Promise<void> => {
      tabs.showInternal(InternalPage.History);
      await controller.showSiteMenu(anchor);
      expect(popups.menus).toEqual([]);
    });
  });

  it('applies the window lock to the window and its tabs', (): void => {
    controller.setLock({ ...unlockedWindow, keepOnTop: true, pinInPlace: true, lockTabs: true });
    expect(shell.isOnTop).toBe(true);
    expect(shell.isPinned).toBe(true);
    expect(tabs.state.lock.lockTabs).toBe(true);
  });

  it('carries out what is chosen in the tab menu', async (): Promise<void> => {
    popups.menuAnswer = 'pin';
    await controller.showTabMenu(active());
    expect(tabs.state.tabs[0]?.isPinned).toBe(true);
    popups.menuAnswer = 'duplicate';
    await controller.showTabMenu(active());
    expect(tabs.state.tabs).toHaveLength(2);
  });

  it('asks its page to dock the tab whose menu it was, not the one shown', async (): Promise<void> => {
    const clicked: TabId = active();
    tabs.newTab('b.example');
    popups.menuAnswer = 'dock';
    await controller.showTabMenu(clicked);
    expect(events.commands).toEqual([ShellCommand.DockTab]);
    expect(events.commandTabs).toEqual([clicked]);
  });

  it('hands a tab, page and all, to a new window, never a window’s only tab', async (): Promise<void> => {
    popups.menuAnswer = 'move-to-new-window';
    await controller.showTabMenu(active());
    expect(commands.moves).toEqual([]);
    tabs.newTab('b.example');
    await controller.showTabMenu(active());
    expect(commands.moves).toEqual([`new window ${active()}`]);
    // Nothing is reopened: the page itself moves.
    expect(commands.windows).toEqual([]);
  });

  it('offers the other windows in the tab menu, and moves the tab to the one chosen', async (): Promise<void> => {
    commands.targets = [{ windowId: 42, title: 'Inbox' }];
    popups.menuAnswer = 'move-to-window:42';
    await controller.showTabMenu(active());
    expect(popups.menus[0]?.map((entry: MenuEntry): string => entry.label)).toContain('Move Tab to “Inbox”');
    expect(commands.moves).toEqual([`window 42 ${active()}`]);
  });

  it('takes in a tab dragged onto its strip, unless its tabs are locked', (): void => {
    const elsewhere: TabId = tabIdOf('tab-999');
    controller.takeTab(elsewhere, 1);
    controller.setLock({ ...unlockedWindow, lockTabs: true });
    controller.takeTab(elsewhere, 1);
    expect(commands.moves).toEqual(['here tab-999 at 1']);
  });

  it('closes the tabs to the right from the tab menu', async (): Promise<void> => {
    tabs.newTab('b.example');
    tabs.newTab('c.example');
    tabs.activateAt(1);
    popups.menuAnswer = 'close-to-right';
    await controller.showTabMenu(active());
    expect(tabs.state.tabs).toHaveLength(1);
  });

  it('lists the tabs, shows the one chosen, and closes tabs until the list is dismissed', async (): Promise<void> => {
    tabs.newTab('b.example');
    tabs.newTab('c.example');
    const [first, second, third] = tabs.state.tabs.map((tab: TabState): TabId => tab.id);
    popups.menuAnswers.push(`close:${String(second)}`, `close:${String(third)}`, undefined);
    await controller.showAllTabsMenu({ x: 900, y: 0, width: 20, height: 20 });
    expect(popups.menus).toHaveLength(3);
    expect(tabs.state.tabs.map((tab: TabState): TabId => tab.id)).toEqual([first]);
    tabs.newTab('d.example');
    popups.menuAnswers.push(`show:${String(first)}`);
    await controller.showAllTabsMenu({ x: 900, y: 0, width: 20, height: 20 });
    expect(tabs.state.activeTabId).toBe(first);
  });

  it('toggles the window lock from the browser menu', async (): Promise<void> => {
    popups.menuAnswer = 'keep-on-top';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    expect(shell.isOnTop).toBe(true);
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    expect(shell.isOnTop).toBe(false);
  });

  it('keeps the page in notes and to-dos from the browser menu, and says so', async (): Promise<void> => {
    const url: string = tabs.state.tabs.find((tab: TabState): boolean => tab.id === active())?.url ?? '';
    popups.menuAnswer = 'save-page-to-notes';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    popups.menuAnswer = 'save-link-to-notes';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    popups.menuAnswer = 'add-page-as-todo';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    expect(commands.kept).toEqual([`note ${url}`, `link ${url}`, `todo ${url}`]);
    expect(popups.notices.map((notice: NoticeRequest): string | undefined => notice.title)).toEqual([
      'Saved to notes',
      'Saved to notes',
      'Added as a to-do',
    ]);
  });

  it('asks the window’s page to translate the page, from the browser menu and the page menu', async (): Promise<void> => {
    popups.menuAnswer = 'translate-page';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    await controller.showPageMenu(active(), plainRequest);
    expect(events.commands).toEqual([ShellCommand.TranslatePage, ShellCommand.TranslatePage]);
  });

  it('opens a private window from the browser menu', async (): Promise<void> => {
    popups.menuAnswer = 'new-private-window';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 10, height: 10 });
    expect(commands.windows).toEqual(['private']);
  });

  it('copies a link and opens one in a background tab from the page menu', async (): Promise<void> => {
    const request: PageContextMenuRequest = { ...plainRequest, linkUrl: 'https://linked.example/' };
    popups.menuAnswer = 'copy-link';
    await controller.showPageMenu(active(), request);
    expect(clipboard.text).toBe('https://linked.example/');
    popups.menuAnswer = 'open-link-in-new-tab';
    await controller.showPageMenu(active(), request);
    expect(tabs.state.tabs.map((tab: TabState): string => tab.url)).toContain('https://linked.example/');
    expect(tabs.state.tabs[0]?.url).toBe('https://home.example/');
  });

  it('opens a link in a private window, and saves it through the page', async (): Promise<void> => {
    const request: PageContextMenuRequest = { ...plainRequest, linkUrl: 'https://linked.example/' };
    popups.menuAnswer = 'open-link-in-private-window';
    await controller.showPageMenu(active(), request);
    popups.menuAnswer = 'save-link';
    await controller.showPageMenu(active(), request);
    expect(commands.windows).toEqual(['private https://linked.example/']);
    expect(views.at(0).commands).toContain('download:https://linked.example/');
  });

  it('saves the page, as a PDF too, prints it, and copies a video’s address', async (): Promise<void> => {
    popups.menuAnswer = 'save-page';
    await controller.showPageMenu(active(), plainRequest);
    popups.menuAnswer = 'save-pdf';
    await controller.showPageMenu(active(), plainRequest);
    popups.menuAnswer = 'print';
    await controller.showPageMenu(active(), plainRequest);
    popups.menuAnswer = 'copy-media-address';
    await controller.showPageMenu(active(), { ...plainRequest, mediaUrl: 'https://home.example/clip.mp4' });
    await Promise.resolve();
    expect(commands.savedPages).toHaveLength(2);
    expect(commands.savedPages[1]).toMatch(/^pdf /);
    expect(views.at(0).commands).toContain('print');
    expect(clipboard.text).toBe('https://home.example/clip.mp4');
  });

  it('pauses and loops a video from the page menu, in the page', async (): Promise<void> => {
    const request: PageContextMenuRequest = {
      ...plainRequest,
      mediaUrl: 'https://home.example/clip.mp4',
      mediaKind: 'video',
      media: {
        isPaused: false,
        isMuted: false,
        hasAudio: true,
        isLooping: true,
        canLoop: true,
        isControlsVisible: false,
        canToggleControls: true,
        canShowPictureInPicture: true,
        isShowingPictureInPicture: false,
        isInError: false,
      },
    };
    popups.menuAnswer = 'pause-media';
    await controller.showPageMenu(active(), request);
    popups.menuAnswer = 'loop-media';
    await controller.showPageMenu(active(), request);
    expect(views.at(0).commands).toEqual(expect.arrayContaining(['media:pause', 'media:loop-off']));
  });

  it('saves the selected text to notes from the page menu, and says so', async (): Promise<void> => {
    popups.menuAnswer = 'save-selection-to-notes';
    await controller.showPageMenu(active(), { ...plainRequest, selectionText: 'Comets have tails.' });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(commands.kept).toEqual([`selection ${plainRequest.pageUrl} Comets have tails.`]);
    expect(popups.notices.map((notice: NoticeRequest): string | undefined => notice.title)).toEqual(['Saved to notes']);
  });

  it('opens and copies an image from the page menu', async (): Promise<void> => {
    const request: PageContextMenuRequest = { ...plainRequest, imageUrl: 'https://home.example/cat.png' };
    popups.menuAnswer = 'copy-image';
    await controller.showPageMenu(active(), request);
    expect(views.at(0).commands).toContain('copy-image:5,5');
    popups.menuAnswer = 'open-image-in-new-tab';
    await controller.showPageMenu(active(), request);
    expect(tabs.state.tabs.map((tab: TabState): string => tab.url)).toContain('https://home.example/cat.png');
  });

  it('puts the chosen spelling in the field, or adds the word to the dictionary', async (): Promise<void> => {
    const request: PageContextMenuRequest = {
      ...plainRequest,
      isEditable: true,
      misspelledWord: 'teh',
      dictionarySuggestions: ['the', 'tea'],
    };
    popups.menuAnswer = 'replace-misspelling:1';
    await controller.showPageMenu(active(), request);
    popups.menuAnswer = 'replace-misspelling:7';
    await controller.showPageMenu(active(), request);
    popups.menuAnswer = 'add-to-dictionary';
    await controller.showPageMenu(active(), request);
    expect(views.at(0).commands).toEqual(['replace:tea', 'add-word:teh']);
  });

  it('runs the editing commands in a field', async (): Promise<void> => {
    for (const command of ['undo', 'redo', 'cut', 'copy', 'paste', 'paste-and-match-style', 'select-all']) {
      popups.menuAnswer = command;
      await controller.showPageMenu(active(), { ...plainRequest, isEditable: true });
    }
    expect(views.at(0).commands).toEqual([
      'undo',
      'redo',
      'cut',
      'copy',
      'paste',
      'paste-and-match-style',
      'select-all',
    ]);
  });

  it('opens the page’s source in a tab beside it, from the menu and the shortcut', async (): Promise<void> => {
    popups.menuAnswer = 'view-source';
    await controller.showPageMenu(active(), plainRequest);
    expect(tabs.activeTab?.url).toBe('view-source:https://home.example/');
    tabs.activateAt(1);
    await controller.runAppCommand(AppCommand.ViewSource, 0);
    expect(tabs.state.tabs.filter((tab: TabState): boolean => tab.url.startsWith('view-source:'))).toHaveLength(2);
  });

  it('asks for a permission and reads the answer', async (): Promise<void> => {
    popups.dialogAnswer = { buttonId: PermissionDecision.Allow, values: {} };
    await expect(
      controller.askPermission('https://meet.example', [SitePermission.Camera, SitePermission.Microphone]),
    ).resolves.toBe(PermissionDecision.Allow);
    expect(popups.dialogs[0]).toMatchObject({
      title: 'meet.example wants to',
      message: 'Use your camera\nUse your microphone',
    });
    popups.dialogAnswer = undefined;
    await expect(controller.askPermission('https://meet.example', [SitePermission.Camera])).resolves.toBeUndefined();
  });

  it('asks which screen to share, and shares nothing unless Share is pressed', async (): Promise<void> => {
    const sources: ReadonlyArray<ScreenSource> = [
      { id: 'screen:0:0', name: 'Entire screen' },
      { id: 'window:2:0', name: 'Notes' },
    ];
    popups.dialogAnswer = { buttonId: 'share', values: { source: 'window:2:0' } };
    await expect(controller.chooseScreen('meet.example', sources)).resolves.toBe('window:2:0');
    expect(popups.dialogs[0]).toMatchObject({ title: 'meet.example wants to share your screen' });
    popups.dialogAnswer = { buttonId: 'cancel', values: { source: 'window:2:0' } };
    await expect(controller.chooseScreen('meet.example', sources)).resolves.toBeUndefined();
    popups.dialogAnswer = { buttonId: 'continue', values: {} };
    await expect(controller.confirmScreenShare('meet.example')).resolves.toBe(true);
    popups.dialogAnswer = undefined;
    await expect(controller.confirmScreenShare('meet.example')).resolves.toBe(false);
  });

  it('bookmarks the page, then files it in the folder chosen', async (): Promise<void> => {
    tabs.navigate(active(), 'https://a.example/');
    await bookmarks.addFolder({ parentId: BookmarkFolderId.Root, title: 'Work' });
    const folder: string | undefined = bookmarks.bookmarks.root.children[0]?.id;
    popups.dialogAnswer = { buttonId: 'done', values: { title: 'A page', folder: folder ?? '' } };
    await controller.editBookmark(active(), { x: 0, y: 0, width: 10, height: 10 });
    expect(bookmarks.bookmarks.root.children[0]?.children[0]).toMatchObject({
      title: 'A page',
      url: 'https://a.example/',
    });
  });

  it('removes the bookmark when asked', async (): Promise<void> => {
    tabs.navigate(active(), 'https://a.example/');
    popups.dialogAnswer = { buttonId: 'remove', values: {} };
    await controller.editBookmark(active(), { x: 0, y: 0, width: 10, height: 10 });
    expect(bookmarks.bookmarks.root.children).toEqual([]);
  });

  it('clears the browsing data chosen', async (): Promise<void> => {
    popups.dialogAnswer = {
      buttonId: 'clear',
      values: { history: 'true', siteData: 'false', cache: 'true', permissions: 'false', zoom: 'false' },
    };
    await controller.clearBrowsingData();
    expect(commands.cleared).toEqual({ history: true, siteData: false, cache: true, permissions: false, zoom: false });
  });

  it('clears history from the time range chosen', async (): Promise<void> => {
    popups.dialogAnswer = {
      buttonId: 'clear',
      values: {
        range: 'hour',
        history: 'true',
        siteData: 'false',
        cache: 'false',
        permissions: 'false',
        zoom: 'false',
      },
    };
    const before: number = Date.now();
    await controller.clearBrowsingData();
    const since: number = commands.cleared?.historySince ?? 0;
    expect(since).toBeGreaterThanOrEqual(before - 60 * 60 * 1000);
    expect(since).toBeLessThanOrEqual(Date.now() - 60 * 60 * 1000);
  });

  it('carries out keyboard shortcuts', async (): Promise<void> => {
    await controller.runAppCommand(AppCommand.NewTab, 0);
    expect(tabs.state.tabs).toHaveLength(2);
    expect(events.commands).toEqual([ShellCommand.FocusAddress]);
    await controller.runAppCommand(AppCommand.ShowTab, 1);
    expect(tabs.state.activeTabId).toBe(tabs.state.tabs[0]?.id);
    await controller.runAppCommand(AppCommand.Find, 0);
    expect(events.commands.at(-1)).toBe(ShellCommand.Find);
  });

  it('closes the window for Command-W when the browser is not showing', async (): Promise<void> => {
    await controller.runAppCommand(AppCommand.CloseTab, 0);
    expect(shell.isClosed).toBe(true);
  });

  it('closes the tab for Command-W while the browser shows', async (): Promise<void> => {
    controller.setBounds({ x: 0, y: 0, width: 800, height: 600, isVisible: true });
    tabs.newTab('b.example');
    await controller.runAppCommand(AppCommand.CloseTab, 0);
    expect(tabs.state.tabs).toHaveLength(1);
    expect(shell.isClosed).toBe(false);
  });

  it('never opens the developer tools in a packaged app', async (): Promise<void> => {
    await controller.runAppCommand(AppCommand.InspectPage, 0);
    expect(views.at(0).commands).not.toContain('inspect');
  });

  it('shows the hovered link’s address at the foot of the page while the page shows', (): void => {
    controller.setBounds({ x: 80, y: 100, width: 800, height: 600, isVisible: true });
    controller.showLinkPreview('https://linked.example/');
    controller.showLinkPreview('');
    controller.setBounds({ x: 80, y: 100, width: 800, height: 600, isVisible: false });
    controller.showLinkPreview('https://linked.example/');
    expect(popups.statuses).toEqual(['84,696 https://linked.example/', 'hidden', 'hidden', 'hidden']);
  });

  it('tells the user the zoom after zooming', async (): Promise<void> => {
    await controller.runAppCommand(AppCommand.ZoomIn, 0);
    expect(popups.notices[0]?.message).toBe('Zoom 110%');
  });

  it('zooms the docked app the window shows, and tells the user by its page', async (): Promise<void> => {
    dockedPages.shown = { x: 300, y: 80, width: 900, height: 600, isVisible: true };
    await controller.runAppCommand(AppCommand.ZoomIn, 0);
    await controller.runAppCommand(AppCommand.Reload, 0);
    expect(dockedPages.commands).toEqual([TabCommand.ZoomIn, TabCommand.Reload]);
    expect(popups.notices.map((notice: NoticeRequest): string => notice.message)).toEqual(['Zoom 110%']);
    expect(popups.noticeAnchors[0]).toMatchObject({ x: 1192, y: 80 });
    expect(controller.state.tabs.map((tab: TabState): number => tab.zoomFactor)).toEqual([1]);
  });

  it('offers a window in each other profile, and opens it there', async (): Promise<void> => {
    commands.profiles = [
      ...commands.profiles,
      { id: 'work', name: 'Work', color: ProfileColor.Coral },
      { id: 'home', name: 'Home', color: ProfileColor.Teal },
    ];
    popups.menuAnswer = 'open-profile:work';
    await controller.showBrowserMenu({ x: 0, y: 0, width: 0, height: 0 });
    expect(commands.windows).toEqual(['ordinary in work']);
    expect(JSON.stringify(popups.menus.at(-1))).toContain('New Window in Home');
    expect(JSON.stringify(popups.menus.at(-1))).not.toContain('New Window in Personal');
  });
});
