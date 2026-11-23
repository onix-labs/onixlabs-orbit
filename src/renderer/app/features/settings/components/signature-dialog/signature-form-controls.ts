import type { FormControl } from '@angular/forms';

/**
 * The signature dialog's fields.
 */
export interface SignatureFormControls {
  readonly text: FormControl<string>;
  readonly isOnReplies: FormControl<boolean>;
}
