import type { FormControl } from '@angular/forms';

/**
 * The calendar's quick add field.
 */
export interface QuickAddControls {
  readonly text: FormControl<string>;
}
