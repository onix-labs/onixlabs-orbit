import type { FormControl } from '@angular/forms';

/**
 * The list's quick add and search fields.
 */
export interface QuickAddControls {
  readonly text: FormControl<string>;
  readonly search: FormControl<string>;
}
