import type { FormControl } from '@angular/forms';

/**
 * The background budget's fields. A limit left empty means no limit.
 */
export interface BudgetFormControls {
  readonly unit: FormControl<string>;
  readonly daily: FormControl<string>;
  readonly monthly: FormControl<string>;
}
