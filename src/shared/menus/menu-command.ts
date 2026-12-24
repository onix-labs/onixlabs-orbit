/**
 * What an item of the application menu that a part or the shell contributed asks the focused
 * window to do. Each is shown by going to a place in Orbit (`menuCommandTarget`).
 */
export enum MenuCommand {
  GoBrowser = 'go-browser',
  GoMail = 'go-mail',
  GoCalendar = 'go-calendar',
  GoTodos = 'go-todos',
  GoNotes = 'go-notes',
  GoAssistant = 'go-assistant',
  GoDownloads = 'go-downloads',
  OpenSettings = 'open-settings',
  /** Orbit › Check for Updates…: opens Settings › General and looks for a newer Orbit there. */
  CheckForUpdates = 'check-for-updates',
  /** Not on a menu: the notice that an update is ready, clicked, opens Settings › General. */
  ShowUpdate = 'show-update',
  NewMessage = 'new-message',
  /**
   * File › New (⌘N): something new in the part showing (a message, an event, a to-do, a note), or a
   * new window where the part has nothing to make (the browser, as in other browsers).
   */
  NewItem = 'new-item',
  /** File › Quick Add To-do: the small quick-add window, over whatever part is showing. */
  QuickAddTodo = 'quick-add-todo',
  /** Notes › Today's Note: opens today's daily note, making it first if need be. */
  TodaysNote = 'todays-note',
  /**
   * View › Show Assistant Panel: the assistant beside the part showing, or away again. With no window
   * open, the assistant's own page opens instead.
   */
  ToggleAssistantPanel = 'toggle-assistant-panel',
  /**
   * Not on a menu: the notice that background agents paused, clicked, opens the assistant's Usage
   * page, where the budget is set.
   */
  ShowBackgroundBudget = 'show-background-budget',
}
