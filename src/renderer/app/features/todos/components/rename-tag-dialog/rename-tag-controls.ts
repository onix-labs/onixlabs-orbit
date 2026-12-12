import type { FormControl } from '@angular/forms';

/**
 * The "rename tag" dialog's field.
 */
export interface RenameTagControls {
  readonly name: FormControl<string>;
}
