import { webUtils } from 'electron';
import type { BrowserApi } from '@shared/ipc/browser-api';
import type { DroppedFile } from '@shared/browser/dropped-file';
import type { EmptyResponse } from '@shared/ipc/empty-response';
import { openDroppedFileContract } from '@shared/ipc/contracts/open-dropped-file-contract';
import { activateTabContract } from '@shared/ipc/contracts/activate-tab-contract';
import { listEveryTabContract } from '@shared/ipc/contracts/list-every-tab-contract';
import { showTabAnywhereContract } from '@shared/ipc/contracts/show-tab-anywhere-contract';
import { proceedPastCertificateContract } from '@shared/ipc/contracts/proceed-past-certificate-contract';
import { addBookmarkContract } from '@shared/ipc/contracts/add-bookmark-contract';
import { addBookmarkFolderContract } from '@shared/ipc/contracts/add-bookmark-folder-contract';
import { bookmarksChangedContract } from '@shared/ipc/contracts/bookmarks-changed-contract';
import { browserStateChangedContract } from '@shared/ipc/contracts/browser-state-changed-contract';
import { clearBrowsingDataContract } from '@shared/ipc/contracts/clear-browsing-data-contract';
import { clearHistoryContract } from '@shared/ipc/contracts/clear-history-contract';
import { closeTabContract } from '@shared/ipc/contracts/close-tab-contract';
import { editTabBookmarkContract } from '@shared/ipc/contracts/edit-tab-bookmark-contract';
import { exportBookmarksContract } from '@shared/ipc/contracts/export-bookmarks-contract';
import { findContract } from '@shared/ipc/contracts/find-contract';
import { findResultContract } from '@shared/ipc/contracts/find-result-contract';
import { getBookmarksContract } from '@shared/ipc/contracts/get-bookmarks-contract';
import { getSiteIconsContract } from '@shared/ipc/contracts/get-site-icons-contract';
import { getBrowserStateContract } from '@shared/ipc/contracts/get-browser-state-contract';
import { getSignInWindowStateContract } from '@shared/ipc/contracts/get-sign-in-window-state-contract';
import { hideSuggestionsContract } from '@shared/ipc/contracts/hide-suggestions-contract';
import { importBookmarksContract } from '@shared/ipc/contracts/import-bookmarks-contract';
import { importFromNeoContract } from '@shared/ipc/contracts/import-from-neo-contract';
import { listSitePermissionsContract } from '@shared/ipc/contracts/list-site-permissions-contract';
import { moveBookmarkContract } from '@shared/ipc/contracts/move-bookmark-contract';
import { moveTabContract } from '@shared/ipc/contracts/move-tab-contract';
import { navigateContract } from '@shared/ipc/contracts/navigate-contract';
import { newTabContract } from '@shared/ipc/contracts/new-tab-contract';
import { getSearchSettingsContract } from '@shared/ipc/contracts/get-search-settings-contract';
import {
  createProfileContract,
  listProfilesContract,
  openProfileWindowContract,
  profilesChangedContract,
  removeProfileContract,
  updateProfileContract,
} from '@shared/ipc/contracts/profile-contracts';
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
import { shellCommandContract } from '@shared/ipc/contracts/shell-command-contract';
import { showAllTabsMenuContract } from '@shared/ipc/contracts/show-all-tabs-menu-contract';
import { showBrowserMenuContract } from '@shared/ipc/contracts/show-browser-menu-contract';
import { showAddressMenuContract } from '@shared/ipc/contracts/show-address-menu-contract';
import { showTabMenuContract } from '@shared/ipc/contracts/show-tab-menu-contract';
import { signInWindowStateChangedContract } from '@shared/ipc/contracts/sign-in-window-state-changed-contract';
import { stopFindContract } from '@shared/ipc/contracts/stop-find-contract';
import { suggestContract } from '@shared/ipc/contracts/suggest-contract';
import { suggestionChosenContract } from '@shared/ipc/contracts/suggestion-chosen-contract';
import { updateBookmarkContract } from '@shared/ipc/contracts/update-bookmark-contract';
import { updateSearchSettingsContract } from '@shared/ipc/contracts/update-search-settings-contract';
import { getBrowserPreferencesContract } from '@shared/ipc/contracts/get-browser-preferences-contract';
import { getDefaultBrowserContract } from '@shared/ipc/contracts/get-default-browser-contract';
import { makeDefaultBrowserContract } from '@shared/ipc/contracts/make-default-browser-contract';
import { getSpellCheckOptionsContract } from '@shared/ipc/contracts/get-spell-check-options-contract';
import { listBlockingExceptionsContract } from '@shared/ipc/contracts/list-blocking-exceptions-contract';
import { removeBlockingExceptionContract } from '@shared/ipc/contracts/remove-blocking-exception-contract';
import { showBlockingMenuContract } from '@shared/ipc/contracts/show-blocking-menu-contract';
import { showSiteMenuContract } from '@shared/ipc/contracts/show-site-menu-contract';
import { readArticleContract } from '@shared/ipc/contracts/read-article-contract';
import { listTopSitesContract } from '@shared/ipc/contracts/list-top-sites-contract';
import {
  changeShortcutContract,
  listShortcutsContract,
  pauseShortcutsContract,
  resetShortcutsContract,
} from '@shared/ipc/contracts/shortcut-contracts';
import { dragTabOutContract, dropTabContract, startTabDragContract } from '@shared/ipc/contracts/tab-drag-contracts';
import { importOtherBrowserContract, listOtherBrowsersContract } from '@shared/ipc/contracts/other-browser-contracts';
import {
  changeSavedLoginContract,
  importPasswordsContract,
  listSavedLoginsContract,
  removeSavedLoginContract,
  revealSavedLoginContract,
} from '@shared/ipc/contracts/saved-login-contracts';
import { listCookieSitesContract } from '@shared/ipc/contracts/list-cookie-sites-contract';
import { clearCookieSiteContract } from '@shared/ipc/contracts/clear-cookie-site-contract';
import { listCookieExceptionsContract } from '@shared/ipc/contracts/list-cookie-exceptions-contract';
import { removeCookieExceptionContract } from '@shared/ipc/contracts/remove-cookie-exception-contract';
import { updateBrowserPreferencesContract } from '@shared/ipc/contracts/update-browser-preferences-contract';
import { getBrowserLayoutContract } from '@shared/ipc/contracts/get-browser-layout-contract';
import { listUserAgentRulesContract } from '@shared/ipc/contracts/list-user-agent-rules-contract';
import { updateBrowserLayoutContract } from '@shared/ipc/contracts/update-browser-layout-contract';
import { removeUserAgentRuleContract } from '@shared/ipc/contracts/remove-user-agent-rule-contract';
import { setUserAgentRuleContract } from '@shared/ipc/contracts/set-user-agent-rule-contract';
import { siteIconsChangedContract } from '@shared/ipc/contracts/site-icons-changed-contract';

import { createEmptyInvoker } from './create-empty-invoker';
import { createInvoker } from './create-invoker';
import type { Invoker } from './invoker';
import { createSubscriber } from './create-subscriber';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the browser part of `window.orbit`: one method per contract, each checked on the way out
 * and on the way back.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createBrowserApi(port: IpcRendererPort): BrowserApi {
  const openDroppedFile: Invoker<DroppedFile, EmptyResponse> = createInvoker(port, openDroppedFileContract);
  return {
    getState: createEmptyInvoker(port, getBrowserStateContract),
    newTab: createInvoker(port, newTabContract),
    closeTab: createInvoker(port, closeTabContract),
    activateTab: createInvoker(port, activateTabContract),
    listEveryTab: createEmptyInvoker(port, listEveryTabContract),
    showTabAnywhere: createInvoker(port, showTabAnywhereContract),
    proceedPastCertificate: createInvoker(port, proceedPastCertificateContract),
    navigate: createInvoker(port, navigateContract),
    runCommand: createInvoker(port, runTabCommandContract),
    setPageBounds: createInvoker(port, setPageBoundsContract),
    onStateChanged: createSubscriber(port, browserStateChangedContract),
    moveTab: createInvoker(port, moveTabContract),
    reopenClosedTab: createEmptyInvoker(port, reopenClosedTabContract),
    showTabMenu: createInvoker(port, showTabMenuContract),
    showBrowserMenu: createInvoker(port, showBrowserMenuContract),
    showAddressMenu: createInvoker(port, showAddressMenuContract),
    showAllTabsMenu: createInvoker(port, showAllTabsMenuContract),
    find: createInvoker(port, findContract),
    stopFind: createInvoker(port, stopFindContract),
    onFindResult: createSubscriber(port, findResultContract),
    onShellCommand: createSubscriber(port, shellCommandContract),
    suggest: createInvoker(port, suggestContract),
    hideSuggestions: createEmptyInvoker(port, hideSuggestionsContract),
    onSuggestionChosen: createSubscriber(port, suggestionChosenContract),
    openWindow: createInvoker(port, openWindowContract),
    listProfiles: createEmptyInvoker(port, listProfilesContract),
    createProfile: createInvoker(port, createProfileContract),
    updateProfile: createInvoker(port, updateProfileContract),
    removeProfile: createInvoker(port, removeProfileContract),
    openProfileWindow: createInvoker(port, openProfileWindowContract),
    onProfilesChanged: createSubscriber(port, profilesChangedContract),
    setWindowLock: createInvoker(port, setWindowLockContract),
    searchHistory: createInvoker(port, searchHistoryContract),
    removeHistoryEntry: createInvoker(port, removeHistoryEntryContract),
    clearHistory: createEmptyInvoker(port, clearHistoryContract),
    getBookmarks: createEmptyInvoker(port, getBookmarksContract),
    addBookmark: createInvoker(port, addBookmarkContract),
    addBookmarkFolder: createInvoker(port, addBookmarkFolderContract),
    updateBookmark: createInvoker(port, updateBookmarkContract),
    moveBookmark: createInvoker(port, moveBookmarkContract),
    removeBookmark: createInvoker(port, removeBookmarkContract),
    importBookmarks: createEmptyInvoker(port, importBookmarksContract),
    importFromNeo: createInvoker(port, importFromNeoContract),
    exportBookmarks: createEmptyInvoker(port, exportBookmarksContract),
    editTabBookmark: createInvoker(port, editTabBookmarkContract),
    onBookmarksChanged: createSubscriber(port, bookmarksChangedContract),
    getSiteIcons: createEmptyInvoker(port, getSiteIconsContract),
    onSiteIconsChanged: createSubscriber(port, siteIconsChangedContract),
    listSitePermissions: createEmptyInvoker(port, listSitePermissionsContract),
    setSitePermission: createInvoker(port, setSitePermissionContract),
    removeSitePermission: createInvoker(port, removeSitePermissionContract),
    clearBrowsingData: createEmptyInvoker(port, clearBrowsingDataContract),
    getSearchSettings: createEmptyInvoker(port, getSearchSettingsContract),
    updateSearchSettings: createInvoker(port, updateSearchSettingsContract),
    getPreferences: createEmptyInvoker(port, getBrowserPreferencesContract),
    getDefaultBrowser: createEmptyInvoker(port, getDefaultBrowserContract),
    makeDefaultBrowser: createEmptyInvoker(port, makeDefaultBrowserContract),
    getSpellCheckOptions: createEmptyInvoker(port, getSpellCheckOptionsContract),
    listBlockingExceptions: createEmptyInvoker(port, listBlockingExceptionsContract),
    removeBlockingException: createInvoker(port, removeBlockingExceptionContract),
    showBlockingMenu: createInvoker(port, showBlockingMenuContract),
    showSiteMenu: createInvoker(port, showSiteMenuContract),
    listSavedLogins: createEmptyInvoker(port, listSavedLoginsContract),
    revealSavedLogin: createInvoker(port, revealSavedLoginContract),
    changeSavedLogin: createInvoker(port, changeSavedLoginContract),
    removeSavedLogin: createInvoker(port, removeSavedLoginContract),
    importPasswords: createEmptyInvoker(port, importPasswordsContract),
    listOtherBrowsers: createEmptyInvoker(port, listOtherBrowsersContract),
    readArticle: createInvoker(port, readArticleContract),
    startTabDrag: createInvoker(port, startTabDragContract),
    listTopSites: createEmptyInvoker(port, listTopSitesContract),
    listShortcuts: createEmptyInvoker(port, listShortcutsContract),
    changeShortcut: createInvoker(port, changeShortcutContract),
    resetShortcuts: createEmptyInvoker(port, resetShortcutsContract),
    pauseShortcuts: createInvoker(port, pauseShortcutsContract),
    dropTab: createInvoker(port, dropTabContract),
    dragTabOut: createInvoker(port, dragTabOutContract),
    openDroppedFile: async (file: File): Promise<void> => {
      // Only a file the user really dropped has a path; one a script made has none.
      const path: string = webUtils.getPathForFile(file);
      if (path !== '') {
        await openDroppedFile({ path });
      }
    },
    importOtherBrowser: createInvoker(port, importOtherBrowserContract),
    listCookieSites: createEmptyInvoker(port, listCookieSitesContract),
    clearCookieSite: createInvoker(port, clearCookieSiteContract),
    listCookieExceptions: createEmptyInvoker(port, listCookieExceptionsContract),
    removeCookieException: createInvoker(port, removeCookieExceptionContract),
    updatePreferences: createInvoker(port, updateBrowserPreferencesContract),
    getLayout: createEmptyInvoker(port, getBrowserLayoutContract),
    updateLayout: createInvoker(port, updateBrowserLayoutContract),
    listUserAgentRules: createEmptyInvoker(port, listUserAgentRulesContract),
    setUserAgentRule: createInvoker(port, setUserAgentRuleContract),
    removeUserAgentRule: createInvoker(port, removeUserAgentRuleContract),
    getSignInWindowState: createEmptyInvoker(port, getSignInWindowStateContract),
    onSignInWindowStateChanged: createSubscriber(port, signInWindowStateChangedContract),
  };
}
