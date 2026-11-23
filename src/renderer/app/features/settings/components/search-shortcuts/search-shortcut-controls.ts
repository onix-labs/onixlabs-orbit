import type { FormControl } from '@angular/forms';

/**
 * The fields of a new search shortcut.
 */
export interface SearchShortcutControls {
  readonly keyword: FormControl<string>;
  readonly name: FormControl<string>;
  readonly url: FormControl<string>;
}
