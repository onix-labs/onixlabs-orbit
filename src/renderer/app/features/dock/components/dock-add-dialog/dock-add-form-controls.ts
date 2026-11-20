import type { FormControl } from '@angular/forms';

/**
 * The add dialog's fields.
 */
export interface DockAddFormControls {
  readonly name: FormControl<string>;
  readonly homeUrl: FormControl<string>;
  readonly copySignIn: FormControl<boolean>;
}
