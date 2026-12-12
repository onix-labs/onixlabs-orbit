import type { FormControl } from '@angular/forms';

/**
 * The name dialog's field.
 */
export interface NameDialogControls {
  readonly name: FormControl<string>;
}
