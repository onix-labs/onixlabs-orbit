import type { FormControl } from '@angular/forms';

/**
 * The sidebar's "new list" field.
 */
export interface NewListControls {
  readonly name: FormControl<string>;
}
