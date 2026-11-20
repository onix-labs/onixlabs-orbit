import type { FormControl } from '@angular/forms';

/**
 * The notebook name dialog's one field.
 */
export interface NotebookNameControls {
  readonly name: FormControl<string>;
}
