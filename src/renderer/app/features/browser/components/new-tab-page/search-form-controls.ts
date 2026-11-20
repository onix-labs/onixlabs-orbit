import type { FormControl } from '@angular/forms';

/**
 * The new tab page's search box.
 */
export interface SearchFormControls {
  readonly query: FormControl<string>;
}
