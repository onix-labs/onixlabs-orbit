import type { DialogButton } from './dialog-button';
import type { PopupKind } from './popup-kind';

/**
 * A brief notice over the page that never takes the keyboard, such as the zoom level or why a
 * passkey request was declined. It closes on its own.
 */
export interface NoticePopupContent {
  readonly kind: PopupKind.Notice;
  readonly sequence: number;
  readonly title?: string | undefined;
  readonly message: string;
  readonly icon?: string | undefined;
  readonly buttons: ReadonlyArray<DialogButton>;
}
