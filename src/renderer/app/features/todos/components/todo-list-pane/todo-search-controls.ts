import type { FormControl } from '@angular/forms';

/**
 * The list's search field.
 */
export interface TodoSearchControls {
  readonly search: FormControl<string>;
}
