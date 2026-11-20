import type { FormControl } from '@angular/forms';

/**
 * The message box.
 */
export interface ComposerFormControls {
  readonly text: FormControl<string>;
}
