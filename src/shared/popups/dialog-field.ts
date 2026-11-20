import type { DialogFieldKind } from './dialog-field-kind';
import type { DialogOption } from './dialog-option';

/**
 * One field of a pop-up dialog. A checkbox's value is `true` or `false`.
 */
export interface DialogField {
  readonly id: string;
  readonly kind: DialogFieldKind;
  readonly label: string;
  readonly value: string;
  readonly required?: boolean | undefined;
  /** The choices of a select field. */
  readonly options?: ReadonlyArray<DialogOption> | undefined;
}
