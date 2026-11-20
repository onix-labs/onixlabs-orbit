import type { FormControl } from '@angular/forms';

/**
 * The address bar's one field.
 */
export interface AddressFormControls {
  readonly address: FormControl<string>;
}
