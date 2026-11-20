import type { FormControl } from '@angular/forms';

/**
 * The bookmarks page's rename field.
 */
export interface RenameFormControls {
  readonly title: FormControl<string>;
}
