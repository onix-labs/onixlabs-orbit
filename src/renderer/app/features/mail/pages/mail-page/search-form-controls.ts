import type { FormControl } from '@angular/forms';

/**
 * The mail search field, and its filters.
 */
export interface SearchFormControls {
  readonly query: FormControl<string>;
  /** A {@link SearchScope}. */
  readonly scope: FormControl<string>;
  readonly from: FormControl<string>;
  readonly to: FormControl<string>;
  /** A {@link SearchPeriod}. */
  readonly period: FormControl<string>;
}
