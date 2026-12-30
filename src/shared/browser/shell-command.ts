/**
 * Something the application menu asks the window's own page to do, because only the page can: the
 * keyboard shortcuts work even when a web page has the keyboard.
 */
export enum ShellCommand {
  FocusAddress = 'focus-address',
  Find = 'find',
  FindNext = 'find-next',
  FindPrevious = 'find-previous',
  ToggleSidePanel = 'toggle-side-panel',
  /** Opens tab search: find a tab in any window by its title or address. */
  SearchTabs = 'search-tabs',
  /** Hands the page on screen to the assistant, with a question asking for it in the user's language. */
  TranslatePage = 'translate-page',
  /** Asks about docking a tab as an app, the one the event names. */
  DockTab = 'dock-tab',
}
