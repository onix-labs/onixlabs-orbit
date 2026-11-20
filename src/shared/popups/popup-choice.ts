import type { DialogResult } from './dialog-result';
import type { PopupChoiceKind } from './popup-choice-kind';

/**
 * What the user did in a pop-up, for the content with the given sequence.
 */
export interface PopupChoice {
  readonly sequence: number;
  readonly kind: PopupChoiceKind;
  /** The menu item, suggestion index or notice button chosen. */
  readonly itemId?: string | undefined;
  readonly result?: DialogResult | undefined;
}
