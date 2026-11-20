import type { FormControl } from '@angular/forms';

/**
 * The find bar's one field.
 */
export interface FindFormControls {
  readonly text: FormControl<string>;
}
