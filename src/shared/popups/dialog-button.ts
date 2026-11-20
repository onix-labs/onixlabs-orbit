import type { DialogButtonRole } from './dialog-button-role';

/**
 * One button of a pop-up dialog or notice.
 */
export interface DialogButton {
  readonly id: string;
  readonly label: string;
  readonly role: DialogButtonRole;
}
