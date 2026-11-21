import type { PopupKind } from './popup-kind';

/**
 * A one-line status at the foot of the page, such as the address of the link under the pointer.
 * It never takes the keyboard or the pointer.
 */
export interface StatusPopupContent {
  readonly kind: PopupKind.Status;
  readonly sequence: number;
  readonly text: string;
}
