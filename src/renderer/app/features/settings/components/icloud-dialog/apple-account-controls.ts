import type { FormControl } from '@angular/forms';

/**
 * The iCloud dialog's fields.
 */
export interface AppleAccountControls {
  readonly email: FormControl<string>;
  readonly password: FormControl<string>;
}
