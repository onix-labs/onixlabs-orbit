import type { FormControl } from '@angular/forms';

/**
 * The history page's search box.
 */
export interface HistorySearchControls {
  readonly text: FormControl<string>;
}
