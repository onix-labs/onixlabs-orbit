/**
 * What the browser's menu (the button at the end of the address bar) can do.
 */
export enum BrowserMenuCommand {
  NewTab = 'new-tab',
  NewWindow = 'new-window',
  NewPrivateWindow = 'new-private-window',
  History = 'history',
  Bookmarks = 'bookmarks',
  ImportBookmarks = 'import-bookmarks',
  ExportBookmarks = 'export-bookmarks',
  SitePermissions = 'site-permissions',
  ZoomOut = 'zoom-out',
  ZoomReset = 'zoom-reset',
  ZoomIn = 'zoom-in',
  Find = 'find',
  Print = 'print',
  TranslatePage = 'translate-page',
  SavePageToNotes = 'save-page-to-notes',
  SaveLinkToNotes = 'save-link-to-notes',
  AddPageAsTodo = 'add-page-as-todo',
  ClearBrowsingData = 'clear-browsing-data',
  KeepOnTop = 'keep-on-top',
  PinInPlace = 'pin-in-place',
  LockTabs = 'lock-tabs',
  LockLayout = 'lock-layout',
}
