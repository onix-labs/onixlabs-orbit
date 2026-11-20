/**
 * Where a page was right-clicked and what was under the pointer, as Chromium reports it.
 */
export interface PageContextMenuRequest {
  /** Where, in the page, in CSS pixels. */
  readonly x: number;
  readonly y: number;
  /** The link under the pointer, or empty. */
  readonly linkUrl: string;
  /** The image under the pointer, or empty. */
  readonly imageUrl: string;
  readonly selectionText: string;
  readonly isEditable: boolean;
  readonly canCopy: boolean;
  readonly canPaste: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}
