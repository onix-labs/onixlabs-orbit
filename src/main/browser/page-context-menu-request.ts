/**
 * Where a page was right-clicked and what was under the pointer, as Chromium reports it.
 */
export interface PageContextMenuRequest {
  /** Where, in the page, in CSS pixels. */
  readonly x: number;
  readonly y: number;
  /** The address of the page itself, for View Page Source. */
  readonly pageUrl: string;
  /** The link under the pointer, or empty. */
  readonly linkUrl: string;
  /** The image under the pointer, or empty. */
  readonly imageUrl: string;
  readonly selectionText: string;
  readonly isEditable: boolean;
  /** The misspelt word under the pointer in a field, or empty. */
  readonly misspelledWord: string;
  /** The spell checker's suggestions for the misspelt word, best first. */
  readonly dictionarySuggestions: ReadonlyArray<string>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly canCut: boolean;
  readonly canCopy: boolean;
  readonly canPaste: boolean;
  readonly canSelectAll: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}
