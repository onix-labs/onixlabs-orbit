import type { FormControl } from '@angular/forms';

/**
 * The fields of a bookmark or folder being renamed in place.
 */
export interface BookmarkEditControls {
  readonly title: FormControl<string>;
  /** The address; left as it is for a folder. */
  readonly url: FormControl<string>;
}
