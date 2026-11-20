/**
 * What the page's context menu can do. A spelling suggestion's id is
 * `replace-misspelling:<index>` (see `spellingSuggestionId`).
 */
export enum PageMenuCommand {
  OpenLinkInNewTab = 'open-link-in-new-tab',
  OpenLinkInNewWindow = 'open-link-in-new-window',
  OpenLinkInPrivateWindow = 'open-link-in-private-window',
  SaveLink = 'save-link',
  CopyLink = 'copy-link',
  OpenImageInNewTab = 'open-image-in-new-tab',
  SaveImage = 'save-image',
  CopyImage = 'copy-image',
  CopyImageAddress = 'copy-image-address',
  ReplaceMisspelling = 'replace-misspelling',
  AddToDictionary = 'add-to-dictionary',
  Undo = 'undo',
  Redo = 'redo',
  Cut = 'cut',
  Copy = 'copy',
  Paste = 'paste',
  PasteAndMatchStyle = 'paste-and-match-style',
  SelectAll = 'select-all',
  SearchSelection = 'search-selection',
  Back = 'back',
  Forward = 'forward',
  Reload = 'reload',
  ViewSource = 'view-source',
  Inspect = 'inspect',
}
