import type { FormControl } from '@angular/forms';

/**
 * Quick add's one field.
 */
export interface QuickAddControls {
  readonly text: FormControl<string>;
}
