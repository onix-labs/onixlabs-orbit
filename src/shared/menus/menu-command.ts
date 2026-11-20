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
  NewMessage = 'new-message',
}
