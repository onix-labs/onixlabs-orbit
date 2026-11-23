/**
 * What the address bar's right-click menu can do.
 */
export enum AddressMenuCommand {
  Cut = 'cut',
  Copy = 'copy',
  Paste = 'paste',
  /** Pastes what is on the clipboard and goes there (or searches for it) at once. */
  PasteAndGo = 'paste-and-go',
  SelectAll = 'select-all',
}
