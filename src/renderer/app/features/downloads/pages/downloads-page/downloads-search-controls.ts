import type { FormControl } from '@angular/forms';

/**
 * The downloads page's search field.
 */
export interface DownloadsSearchControls {
  readonly query: FormControl<string>;
}
