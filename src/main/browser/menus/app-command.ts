/**
 * What the application menu (and its keyboard shortcuts) can do. The shortcuts live in the menu so
 * they work even while a web page has the keyboard.
 */
export enum AppCommand {
  NewTab = 'new-tab',
  NewWindow = 'new-window',
  NewPrivateWindow = 'new-private-window',
  CloseTab = 'close-tab',
  CloseWindow = 'close-window',
  ReopenClosedTab = 'reopen-closed-tab',
  ReopenClosedWindow = 'reopen-closed-window',
  FocusAddress = 'focus-address',
  Find = 'find',
  FindNext = 'find-next',
  FindPrevious = 'find-previous',
  Print = 'print',
  Reload = 'reload',
  ReloadIgnoringCache = 'reload-ignoring-cache',
  Back = 'back',
  Forward = 'forward',
  ZoomIn = 'zoom-in',
  ZoomOut = 'zoom-out',
  ZoomReset = 'zoom-reset',
  ToggleSidePanel = 'toggle-side-panel',
  BookmarkPage = 'bookmark-page',
  ShowBookmarks = 'show-bookmarks',
  ShowHistory = 'show-history',
  NextTab = 'next-tab',
  PreviousTab = 'previous-tab',
  ShowTab = 'show-tab',
  SearchTabs = 'search-tabs',
  ViewSource = 'view-source',
  InspectPage = 'inspect-page',
  /** Save Page As (⌘S, while the browser shows). */
  SavePage = 'save-page',
}
