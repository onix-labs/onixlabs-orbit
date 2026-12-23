import type { MediaMenuState } from './media-menu-state';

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
  /** The video or sound under the pointer, or empty. */
  readonly mediaUrl?: string | undefined;
  readonly mediaKind?: 'video' | 'audio' | undefined;
  /** Whether the video or sound is playing, muted, looping…, for the items that change it. */
  readonly media?: MediaMenuState | undefined;
  /** Whether the pointer was in a frame inside the page, rather than the page itself. */
  readonly isInFrame?: boolean | undefined;
  /** The address of that frame, for View Frame Source. */
  readonly frameUrl?: string | undefined;
}
