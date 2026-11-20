import type { FormControl } from '@angular/forms';

/**
 * The catalog's sample form, which shows every Pebble form control working with typed reactive forms.
 */
export interface CatalogFormControls {
  readonly name: FormControl<string>;
  readonly email: FormControl<string>;
  readonly password: FormControl<string>;
  readonly search: FormControl<string>;
  readonly signature: FormControl<string>;
  readonly account: FormControl<string>;
  readonly remember: FormControl<boolean>;
  readonly blockTrackers: FormControl<boolean>;
  readonly readingPane: FormControl<string>;
  readonly zoom: FormControl<number>;
}
