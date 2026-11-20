import type { PopupKind } from './popup-kind';
import type { Suggestion } from './suggestion';

/**
 * The list under the address bar. It never takes the keyboard from the address bar.
 */
export interface SuggestionsPopupContent {
  readonly kind: PopupKind.Suggestions;
  readonly sequence: number;
  readonly suggestions: ReadonlyArray<Suggestion>;
  /** The row the arrow keys have moved to, or -1. */
  readonly selectedIndex: number;
  /** The address bar's width, which the list matches. */
  readonly width: number;
}
