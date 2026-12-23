import type { AnchorRequest } from '@shared/browser/anchor-request';
import type { BookmarkRequest } from '@shared/browser/bookmark-request';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BrowserLayout } from '@shared/browser/browser-layout';
import type { BrowserState } from '@shared/browser/browser-state';
import type { FindRequest } from '@shared/browser/find-request';
import type { HistoryEntry } from '@shared/browser/history-entry';
import type { HistoryEntryRequest } from '@shared/browser/history-entry-request';
import type { HistoryQuery } from '@shared/browser/history-query';
import type { MoveBookmarkRequest } from '@shared/browser/move-bookmark-request';
import type { NeoImportRequest } from '@shared/browser/neo-import-request';
import type { NeoImportResult } from '@shared/browser/neo-import-result';
import type { MoveTabRequest } from '@shared/browser/move-tab-request';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewBookmarkFolderRequest } from '@shared/browser/new-bookmark-folder-request';
import type { NewBookmarkRequest } from '@shared/browser/new-bookmark-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { OpenWindowRequest } from '@shared/browser/open-window-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { SearchSettings } from '@shared/browser/search-settings';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';
import type { SitePermissionKey } from '@shared/browser/site-permission-key';
import type { SuggestRequest } from '@shared/browser/suggest-request';
import type { TabAnchorRequest } from '@shared/browser/tab-anchor-request';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabRequest } from '@shared/browser/tab-request';
import type { UpdateBookmarkRequest } from '@shared/browser/update-bookmark-request';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import type { UserAgentRuleEntry } from '@shared/browser/user-agent-rule-entry';
import type { UserAgentRuleHostRequest } from '@shared/browser/user-agent-rule-host-request';
import type { WindowLock } from '@shared/browser/window-lock';
import { activateTabContract } from '@shared/ipc/contracts/activate-tab-contract';
import { listEveryTabContract } from '@shared/ipc/contracts/list-every-tab-contract';
import { showTabAnywhereContract } from '@shared/ipc/contracts/show-tab-anywhere-contract';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import { proceedPastCertificateContract } from '@shared/ipc/contracts/proceed-past-certificate-contract';
import { addBookmarkContract } from '@shared/ipc/contracts/add-bookmark-contract';
import { addBookmarkFolderContract } from '@shared/ipc/contracts/add-bookmark-folder-contract';
import { clearBrowsingDataContract } from '@shared/ipc/contracts/clear-browsing-data-contract';
import { clearHistoryContract } from '@shared/ipc/contracts/clear-history-contract';
import { closeTabContract } from '@shared/ipc/contracts/close-tab-contract';
import { editTabBookmarkContract } from '@shared/ipc/contracts/edit-tab-bookmark-contract';
import { exportBookmarksContract } from '@shared/ipc/contracts/export-bookmarks-contract';
import { findContract } from '@shared/ipc/contracts/find-contract';
import { getBookmarksContract } from '@shared/ipc/contracts/get-bookmarks-contract';
import { getBrowserStateContract } from '@shared/ipc/contracts/get-browser-state-contract';
import { getSearchSettingsContract } from '@shared/ipc/contracts/get-search-settings-contract';
import { hideSuggestionsContract } from '@shared/ipc/contracts/hide-suggestions-contract';
import { importBookmarksContract } from '@shared/ipc/contracts/import-bookmarks-contract';
import { importFromNeoContract } from '@shared/ipc/contracts/import-from-neo-contract';
import { listSitePermissionsContract } from '@shared/ipc/contracts/list-site-permissions-contract';
import { moveBookmarkContract } from '@shared/ipc/contracts/move-bookmark-contract';
import { moveTabContract } from '@shared/ipc/contracts/move-tab-contract';
import { navigateContract } from '@shared/ipc/contracts/navigate-contract';
import { newTabContract } from '@shared/ipc/contracts/new-tab-contract';
import { openWindowContract } from '@shared/ipc/contracts/open-window-contract';
import { removeBookmarkContract } from '@shared/ipc/contracts/remove-bookmark-contract';
import { removeHistoryEntryContract } from '@shared/ipc/contracts/remove-history-entry-contract';
import { removeSitePermissionContract } from '@shared/ipc/contracts/remove-site-permission-contract';
import { reopenClosedTabContract } from '@shared/ipc/contracts/reopen-closed-tab-contract';
import { runTabCommandContract } from '@shared/ipc/contracts/run-tab-command-contract';
import { searchHistoryContract } from '@shared/ipc/contracts/search-history-contract';
import { setPageBoundsContract } from '@shared/ipc/contracts/set-page-bounds-contract';
import { setSitePermissionContract } from '@shared/ipc/contracts/set-site-permission-contract';
import { setWindowLockContract } from '@shared/ipc/contracts/set-window-lock-contract';
import { showAllTabsMenuContract } from '@shared/ipc/contracts/show-all-tabs-menu-contract';
import { showBrowserMenuContract } from '@shared/ipc/contracts/show-browser-menu-contract';
import { showTabMenuContract } from '@shared/ipc/contracts/show-tab-menu-contract';
import { stopFindContract } from '@shared/ipc/contracts/stop-find-contract';
import { suggestContract } from '@shared/ipc/contracts/suggest-contract';
import { updateBookmarkContract } from '@shared/ipc/contracts/update-bookmark-contract';
import { updateSearchSettingsContract } from '@shared/ipc/contracts/update-search-settings-contract';
import { getBrowserLayoutContract } from '@shared/ipc/contracts/get-browser-layout-contract';
import { listUserAgentRulesContract } from '@shared/ipc/contracts/list-user-agent-rules-contract';
import { updateBrowserLayoutContract } from '@shared/ipc/contracts/update-browser-layout-contract';
import { removeUserAgentRuleContract } from '@shared/ipc/contracts/remove-user-agent-rule-contract';
import { setUserAgentRuleContract } from '@shared/ipc/contracts/set-user-agent-rule-contract';
import type { Suggestion } from '@shared/popups/suggestion';

import type { BrowserWindows } from '../../browser/browser-windows';
import { defaultUserAgentOverrides } from '../../browser/identity/default-user-agent-overrides';
import { listUserAgentRules } from '@shared/browser/list-user-agent-rules';
import type { ProfileBrowsing } from '../../browser/profiles/profile-browsing';
import type { UserAgentRuleStore } from '../../browser/identity/user-agent-rule-store';
import type { BrowserLayoutStore } from '../../browser/layout/browser-layout-store';
import type { SearchSettingsStore } from '../../browser/search/search-settings-store';
import type { BrowserPreferencesStore } from '../../browser/preferences/browser-preferences-store';
import type { BlockingExceptionRequest } from '@shared/browser/blocking-exception-request';
import { listBlockingExceptionsContract } from '@shared/ipc/contracts/list-blocking-exceptions-contract';
import { removeBlockingExceptionContract } from '@shared/ipc/contracts/remove-blocking-exception-contract';
import { showBlockingMenuContract } from '@shared/ipc/contracts/show-blocking-menu-contract';
import { showSiteMenuContract } from '@shared/ipc/contracts/show-site-menu-contract';
import { showAddressMenuContract } from '@shared/ipc/contracts/show-address-menu-contract';
import type { AddressMenuRequest } from '@shared/browser/address-menu-request';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { getBrowserPreferencesContract } from '@shared/ipc/contracts/get-browser-preferences-contract';
import { updateBrowserPreferencesContract } from '@shared/ipc/contracts/update-browser-preferences-contract';
import type { BrowserWindowController } from '../../browser/window/browser-window-controller';
import type { IpcInvocation } from '../ipc-invocation';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the browser requests: tab requests for the window that sent them; history, bookmarks and
 * site permissions for that window's profile; and the choices every window shares.
 */
export class BrowserHandlers {
  public constructor(
    private readonly windows: BrowserWindows,
    private readonly search: SearchSettingsStore,
    private readonly userAgentRules: UserAgentRuleStore,
    private readonly layout: BrowserLayoutStore,
    private readonly preferences: BrowserPreferencesStore,
  ) {}

  public register(registry: IpcRegistry): void {
    this.registerTabs(registry);
    this.registerPopups(registry);
    this.registerHistory(registry);
    this.registerSearch(registry);
    this.registerUserAgentRules(registry);
    registry.handle(getBrowserLayoutContract, async (): Promise<BrowserLayout> => Promise.resolve(this.layout.layout));
    registry.handle(updateBrowserLayoutContract, async (layout: BrowserLayout): Promise<BrowserLayout> =>
      this.layout.update(layout),
    );
    this.registerBookmarks(registry);
    this.registerPermissions(registry);
  }

  private window(sender: IpcInvocation): BrowserWindowController {
    return this.windows.forSender(sender.senderId);
  }

  private profile(sender: IpcInvocation): ProfileBrowsing {
    return this.windows.browsingOf(sender.senderId);
  }

  private registerTabs(registry: IpcRegistry): void {
    registry.handle(
      getBrowserStateContract,
      async (_request: undefined, sender: IpcInvocation): Promise<BrowserState> =>
        Promise.resolve(this.window(sender).tabs.ensureTab()),
    );
    registry.handle(newTabContract, async (request: NewTabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).tabs.newTab(request.input)),
    );
    registry.handle(closeTabContract, async (request: TabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).tabs.close(request.tabId)),
    );
    registry.handle(
      proceedPastCertificateContract,
      async (request: TabRequest, sender: IpcInvocation): Promise<BrowserState> =>
        Promise.resolve(this.window(sender).tabs.proceedPastCertificate(request.tabId)),
    );
    registry.handle(
      listEveryTabContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<TabListing>> =>
        Promise.resolve(this.windows.listEveryTab(this.window(sender))),
    );
    registry.handle(
      showTabAnywhereContract,
      async (request: WindowTabRequest, sender: IpcInvocation): Promise<undefined> => {
        this.windows.showTabAnywhere(this.window(sender), request);
        return Promise.resolve(undefined);
      },
    );
    registry.handle(activateTabContract, async (request: TabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).tabs.activate(request.tabId)),
    );
    registry.handle(navigateContract, async (request: NavigateRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).tabs.navigate(request.tabId, request.input)),
    );
    registry.handle(
      runTabCommandContract,
      async (request: TabCommandRequest, sender: IpcInvocation): Promise<BrowserState> =>
        this.window(sender).runTabCommand(request.tabId, request.command),
    );
    registry.handle(setPageBoundsContract, async (bounds: PageBounds, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).setBounds(bounds)),
    );
    registry.handle(moveTabContract, async (request: MoveTabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).tabs.move(request.tabId, request.index)),
    );
    registry.handle(
      reopenClosedTabContract,
      async (_request: undefined, sender: IpcInvocation): Promise<BrowserState> =>
        Promise.resolve(this.window(sender).tabs.reopenClosed()),
    );
    registry.handle(findContract, async (request: FindRequest, sender: IpcInvocation): Promise<undefined> => {
      this.window(sender).tabs.find(request.tabId, request.text, request.forward, request.findNext);
      return Promise.resolve(undefined);
    });
    registry.handle(stopFindContract, async (request: TabRequest, sender: IpcInvocation): Promise<undefined> => {
      this.window(sender).tabs.stopFinding(request.tabId);
      return Promise.resolve(undefined);
    });
    registry.handle(
      openWindowContract,
      async (request: OpenWindowRequest, sender: IpcInvocation): Promise<undefined> => {
        this.windows.openWindow(request.isPrivate, this.windows.profileOf(sender.senderId));
        return Promise.resolve(undefined);
      },
    );
    registry.handle(setWindowLockContract, async (lock: WindowLock, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.window(sender).setLock(lock)),
    );
  }

  private registerPopups(registry: IpcRegistry): void {
    registry.handle(showTabMenuContract, async (request: TabRequest, sender: IpcInvocation): Promise<undefined> => {
      await this.window(sender).showTabMenu(request.tabId);
      return undefined;
    });
    registry.handle(
      showAddressMenuContract,
      async (request: AddressMenuRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).showAddressMenu(request.hasSelection);
        return undefined;
      },
    );
    registry.handle(
      showBlockingMenuContract,
      async (request: AnchorRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).showBlockingMenu(request.anchor);
        return undefined;
      },
    );
    registry.handle(showSiteMenuContract, async (request: AnchorRequest, sender: IpcInvocation): Promise<undefined> => {
      await this.window(sender).showSiteMenu(request.anchor);
      return undefined;
    });
    registry.handle(
      showBrowserMenuContract,
      async (request: AnchorRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).showBrowserMenu(request.anchor);
        return undefined;
      },
    );
    registry.handle(
      showAllTabsMenuContract,
      async (request: AnchorRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).showAllTabsMenu(request.anchor);
        return undefined;
      },
    );
    registry.handle(
      suggestContract,
      async (request: SuggestRequest, sender: IpcInvocation): Promise<ReadonlyArray<Suggestion>> =>
        this.window(sender).suggest(request.input, request.anchor, request.selectedIndex),
    );
    registry.handle(hideSuggestionsContract, async (_request: undefined, sender: IpcInvocation): Promise<undefined> => {
      this.window(sender).hideSuggestions();
      return Promise.resolve(undefined);
    });
    registry.handle(
      editTabBookmarkContract,
      async (request: TabAnchorRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).editBookmark(request.tabId, request.anchor);
        return undefined;
      },
    );
    registry.handle(
      clearBrowsingDataContract,
      async (_request: undefined, sender: IpcInvocation): Promise<undefined> => {
        await this.window(sender).clearBrowsingData();
        return undefined;
      },
    );
  }

  private registerSearch(registry: IpcRegistry): void {
    registry.handle(getSearchSettingsContract, async (): Promise<SearchSettings> =>
      Promise.resolve(this.search.settings),
    );
    registry.handle(updateSearchSettingsContract, async (settings: SearchSettings): Promise<SearchSettings> =>
      this.search.update(settings),
    );
    registry.handle(
      listBlockingExceptionsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<string>> =>
        Promise.resolve(this.profile(sender).blockingExceptions.sites),
    );
    registry.handle(
      removeBlockingExceptionContract,
      async (request: BlockingExceptionRequest, sender: IpcInvocation): Promise<ReadonlyArray<string>> => {
        await this.profile(sender).blockingExceptions.remove(request.host);
        return this.profile(sender).blockingExceptions.sites;
      },
    );
    registry.handle(getBrowserPreferencesContract, async (): Promise<BrowserPreferences> =>
      Promise.resolve(this.preferences.preferences),
    );
    registry.handle(
      updateBrowserPreferencesContract,
      async (preferences: BrowserPreferences): Promise<BrowserPreferences> => this.preferences.update(preferences),
    );
  }

  private registerUserAgentRules(registry: IpcRegistry): void {
    const list: () => ReadonlyArray<UserAgentRuleEntry> = (): ReadonlyArray<UserAgentRuleEntry> =>
      listUserAgentRules(defaultUserAgentOverrides, this.userAgentRules.rules);
    registry.handle(listUserAgentRulesContract, async (): Promise<ReadonlyArray<UserAgentRuleEntry>> =>
      Promise.resolve(list()),
    );
    registry.handle(
      setUserAgentRuleContract,
      async (rule: UserAgentRule): Promise<ReadonlyArray<UserAgentRuleEntry>> => {
        await this.userAgentRules.set(rule);
        return list();
      },
    );
    registry.handle(
      removeUserAgentRuleContract,
      async (request: UserAgentRuleHostRequest): Promise<ReadonlyArray<UserAgentRuleEntry>> => {
        await this.userAgentRules.remove(request.host);
        return list();
      },
    );
  }

  private registerHistory(registry: IpcRegistry): void {
    registry.handle(
      searchHistoryContract,
      async (query: HistoryQuery, sender: IpcInvocation): Promise<ReadonlyArray<HistoryEntry>> =>
        this.profile(sender).history.search(query),
    );
    registry.handle(
      removeHistoryEntryContract,
      async (request: HistoryEntryRequest, sender: IpcInvocation): Promise<undefined> => {
        await this.profile(sender).history.remove(request.id);
        return undefined;
      },
    );
    registry.handle(clearHistoryContract, async (_request: undefined, sender: IpcInvocation): Promise<undefined> => {
      await this.profile(sender).history.clear();
      return undefined;
    });
  }

  private registerBookmarks(registry: IpcRegistry): void {
    registry.handle(getBookmarksContract, async (_request: undefined, sender: IpcInvocation): Promise<Bookmarks> =>
      Promise.resolve(this.profile(sender).bookmarks.bookmarks),
    );
    registry.handle(
      addBookmarkContract,
      async (request: NewBookmarkRequest, sender: IpcInvocation): Promise<Bookmarks> =>
        this.profile(sender).bookmarks.add(request),
    );
    registry.handle(
      addBookmarkFolderContract,
      async (request: NewBookmarkFolderRequest, sender: IpcInvocation): Promise<Bookmarks> =>
        this.profile(sender).bookmarks.addFolder(request),
    );
    registry.handle(
      updateBookmarkContract,
      async (request: UpdateBookmarkRequest, sender: IpcInvocation): Promise<Bookmarks> =>
        this.profile(sender).bookmarks.update(request),
    );
    registry.handle(
      moveBookmarkContract,
      async (request: MoveBookmarkRequest, sender: IpcInvocation): Promise<Bookmarks> =>
        this.profile(sender).bookmarks.move(request),
    );
    registry.handle(
      removeBookmarkContract,
      async (request: BookmarkRequest, sender: IpcInvocation): Promise<Bookmarks> =>
        this.profile(sender).bookmarks.remove(request.id),
    );
    registry.handle(importBookmarksContract, async (_request: undefined, sender: IpcInvocation): Promise<number> =>
      this.windows.importBookmarks(this.windows.profileOf(sender.senderId)),
    );
    registry.handle(
      importFromNeoContract,
      async (request: NeoImportRequest, sender: IpcInvocation): Promise<NeoImportResult> =>
        this.profile(sender).neo.import(request),
    );
    registry.handle(exportBookmarksContract, async (_request: undefined, sender: IpcInvocation): Promise<boolean> =>
      this.windows.exportBookmarks(this.windows.profileOf(sender.senderId)),
    );
  }

  private registerPermissions(registry: IpcRegistry): void {
    registry.handle(
      listSitePermissionsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<SitePermissionEntry>> =>
        Promise.resolve(this.profile(sender).permissions.list()),
    );
    registry.handle(
      setSitePermissionContract,
      async (entry: SitePermissionEntry, sender: IpcInvocation): Promise<ReadonlyArray<SitePermissionEntry>> => {
        await this.profile(sender).permissions.remember(entry);
        return this.profile(sender).permissions.list();
      },
    );
    registry.handle(
      removeSitePermissionContract,
      async (key: SitePermissionKey, sender: IpcInvocation): Promise<ReadonlyArray<SitePermissionEntry>> => {
        await this.profile(sender).permissions.forget(key.origin, key.permission);
        return this.profile(sender).permissions.list();
      },
    );
  }
}
