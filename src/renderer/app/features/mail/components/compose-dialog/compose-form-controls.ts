import type { FormControl } from '@angular/forms';

/**
 * The compose dialog's fields.
 */
export interface ComposeFormControls {
  readonly accountId: FormControl<string>;
  readonly to: FormControl<string>;
  readonly cc: FormControl<string>;
  readonly bcc: FormControl<string>;
  readonly subject: FormControl<string>;
  readonly body: FormControl<string>;
}
