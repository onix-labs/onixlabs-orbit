import type { DialogButton } from './dialog-button';
import type { DialogField } from './dialog-field';
import type { PopupKind } from './popup-kind';

/**
 * A small form over the page: a permission prompt, a bookmark's details, clearing browsing data.
 */
export interface DialogPopupContent {
  readonly kind: PopupKind.Dialog;
  readonly sequence: number;
  readonly title: string;
  readonly message?: string | undefined;
  /** A Tabler icon name shown beside the title. */
  readonly icon?: string | undefined;
  readonly fields: ReadonlyArray<DialogField>;
  readonly buttons: ReadonlyArray<DialogButton>;
}
