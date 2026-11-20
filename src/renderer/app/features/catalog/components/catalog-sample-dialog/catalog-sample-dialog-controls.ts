import type { FormControl } from '@angular/forms';

/**
 * The catalog's sample dialog's one field.
 */
export interface CatalogSampleDialogControls {
  readonly name: FormControl<string>;
}
