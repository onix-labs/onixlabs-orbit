import type { FormControl } from '@angular/forms';

/**
 * A model's price as the user types it, in US dollars per million tokens.
 */
export interface ModelPriceFormControls {
  readonly input: FormControl<string>;
  readonly output: FormControl<string>;
}
