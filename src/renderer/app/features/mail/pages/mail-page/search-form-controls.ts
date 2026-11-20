import type { FormControl } from '@angular/forms';

/**
 * The mail search field.
 */
export interface SearchFormControls {
  readonly query: FormControl<string>;
}
